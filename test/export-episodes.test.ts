import { expect, test } from "bun:test";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
	checkSubtitles,
	configuredExclusions,
	eachEpisode,
	episodesIn,
	exportTurn,
	includedEpisodes,
	numberedName,
	orderedEpisodes,
	saveOutput,
} from "../scripts/film/export-episodes";

test("configured exclusions retain the theater's original episode numbers", () => {
	const episodes = [
		{ kind: "film" as const, id: "a" },
		{ kind: "film" as const, id: "b" },
		{ kind: "film" as const, id: "c" },
	];
	const ordered = orderedEpisodes(episodes, [
		{ id: "a", title: "A" },
		{ id: "b", title: "B" },
		{ id: "c", title: "C" },
	]);
	const selected = includedEpisodes(
		ordered,
		new Set(configuredExclusions({ exclude: ["b"] })),
	);
	expect(selected.map(numberedName)).toEqual(["01_A.mp4", "03_C.mp4"]);
	expect(() => configuredExclusions({ exclude: ["../bad"] })).toThrow();
	expect(() => configuredExclusions({ exclude: "b" })).toThrow();
});

test("a missing movie is regenerated and its old subtitles are replaced", async () => {
	const dir = await mkdtemp(join(tmpdir(), "export-pair-"));
	try {
		const movie = join(dir, "new.part");
		const subtitle = join(dir, "new-srt.part");
		const destination = join(dir, "03_movie.mp4");
		const oldSubtitle = join(dir, "03_movie.ja.srt");
		await Bun.write(movie, "movie");
		await Bun.write(subtitle, "new subtitle");
		await Bun.write(oldSubtitle, "old subtitle");
		await saveOutput(movie, destination, subtitle);
		expect(await Bun.file(destination).text()).toBe("movie");
		expect(await Bun.file(oldSubtitle).text()).toBe("new subtitle");
		await Bun.write(subtitle, "other subtitle");
		await expect(saveOutput(movie, destination, subtitle)).rejects.toThrow();
		expect(await Bun.file(oldSubtitle).text()).toBe("new subtitle");
	} finally {
		await rm(dir, { recursive: true, force: true });
	}
});

test("another process cannot start an export until the first releases its lock", async () => {
	const kind = `export-test-${crypto.randomUUID()}`;
	const leave = await exportTurn(kind);
	try {
		const program =
			'import { exportTurn } from "./scripts/film/export-episodes"; try { const leave = await exportTurn(process.argv[1]); leave(); } catch (e) { console.error(e.message); process.exitCode = 1; }';
		const child = Bun.spawn([process.execPath, "-e", program, kind], {
			stdout: "pipe",
			stderr: "pipe",
		});
		const [code, error] = await Promise.all([
			child.exited,
			new Response(child.stderr).text(),
		]);
		expect(code).toBe(1);
		expect(error).toContain("既に実行中");
	} finally {
		leave();
	}
	const next = await exportTurn(kind);
	next();
});

test("requires a usable timed SRT instead of silently accepting missing subtitles", () => {
	const srt =
		"1\r\n00:00:01,000 --> 00:00:02,500\r\nこんにちは\r\n\r\n2\r\n00:00:03,000 --> 00:00:04,000\r\n世界\r\n";
	expect(() => checkSubtitles(srt)).not.toThrow();
	expect(() => checkSubtitles("")).toThrow();
	expect(() => checkSubtitles("1\nこんにちは")).toThrow();
});

test("uses the theater's numbering and safe titles, and rejects unknown or duplicate entries", () => {
	const episodes = [
		{ kind: "film" as const, id: "one" },
		{ kind: "sound" as const, id: "two" },
		{ kind: "film" as const, id: "excluded" },
	];
	const ordered = orderedEpisodes(episodes, [
		{ id: "two", title: "馬の話" },
		{ id: "one", title: "水/光" },
	]);
	expect(ordered.map(numberedName)).toEqual(["01_馬の話.mp4", "02_水_光.mp4"]);
	expect(ordered.map((item) => item.id)).toEqual(["two", "one"]);
	expect(() =>
		orderedEpisodes(episodes, [
			{ id: "two", title: "馬" },
			{ id: "two", title: "馬" },
		]),
	).toThrow();
	expect(() =>
		orderedEpisodes(episodes, [{ id: "missing", title: "不明" }]),
	).toThrow();
});

test("episode inventory includes both source formats even without prepared playback data", async () => {
	const root = await mkdtemp(join(tmpdir(), "episodes-"));
	try {
		await mkdir(join(root, "works", "one"), { recursive: true });
		await mkdir(join(root, "scripts", "play", "tales"), { recursive: true });
		await writeFile(join(root, "works", "one", "episode.json"), "{}");
		await writeFile(join(root, "scripts", "play", "tales", "two.json"), "{}");
		expect(episodesIn(root)).toEqual([
			{ kind: "film", id: "one" },
			{ kind: "sound", id: "two" },
		]);
	} finally {
		await rm(root, { recursive: true, force: true });
	}
});

test("exports one at a time and stops at the first failure", async () => {
	const entries = [
		{ kind: "film" as const, id: "one" },
		{ kind: "sound" as const, id: "two" },
		{ kind: "film" as const, id: "three" },
	];
	const visited: string[] = [];
	const failed: string[] = [];
	let active = 0;
	const count = await eachEpisode(
		entries,
		async ({ id }) => {
			expect(++active).toBe(1);
			await Promise.resolve();
			visited.push(id);
			active--;
			if (id === "two") throw new Error("missing playback data");
		},
		({ id }) => failed.push(id),
	);
	expect(visited).toEqual(["one", "two"]);
	expect(failed).toEqual(["two"]);
	expect(count).toBe(1);
});
