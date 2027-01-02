/**
 * What a work lacks of what it is heard with (scripts/sound/missing.ts), and how that is made (scripts/sound/fill.ts): one
 * at a time, whichever program asks (scripts/sound/larm.ts).
 */
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, spyOn, test } from "bun:test";
import { Ill, sayAll } from "../scripts/sound/fill";
import { createLarm } from "../scripts/sound/larm";
import { faultOf, unsaid, works } from "../scripts/sound/missing";

const linesOf = (...reads: string[]) =>
	reads.map((read) => ({
		read,
		voice: { voice: "man-calm" },
		file: `/nowhere/${read}.mp3`,
	}));
const said = new Uint8Array(1);

/** Runs it without a word, and tells what was asked for and kept, in this order. */
async function done(
	reads: string[],
	fails: readonly string[] = [],
	wanted?: () => boolean,
) {
	const told: string[] = [];
	const quiet = spyOn(console, "log").mockImplementation(() => {});
	try {
		const missing = await sayAll(
			linesOf(...reads),
			async ({ read }) => {
				told.push(`asks ${read}`);
				await Bun.sleep(1);
				if (fails.includes(read)) throw new Error("LARM: 500");
				return said;
			},
			wanted,
			async (_, file) => {
				await Bun.sleep(1);
				told.push(`has ${file.slice(9, -4)}`);
			},
		).catch((why: unknown) => why);
		return { told, missing };
	} finally {
		quiet.mockRestore();
	}
}

test("a line is asked for when the one before it is kept", async () => {
	expect(await done(["a", "b"])).toEqual({
		told: ["asks a", "has a", "asks b", "has b"],
		missing: 0,
	});
});

test("one line that fails is left out, two in a row end it", async () => {
	expect(await done(["a", "b", "c", "d"], ["a", "c"])).toEqual({
		told: ["asks a", "asks b", "has b", "asks c", "asks d", "has d"],
		missing: 2,
	});
	const ill = await done(["a", "b", "c"], ["a", "b"]);
	expect(ill.told).toEqual(["asks a", "asks b"]);
	expect(ill.missing).toBeInstanceOf(Ill);
});

test("nothing more is said of a script that has been changed", async () => {
	let left = 1;
	expect(await done(["a", "b", "c"], [], () => left-- > 0)).toEqual({
		told: ["asks a", "has a"],
		missing: 2,
	});
});

test("LARM is asked for the next when the one before has come, whoever asks", async () => {
	let last = Promise.resolve();
	const turn = async () => {
		const { promise, resolve } = Promise.withResolvers<void>();
		const before = last;
		last = promise;
		await before;
		return resolve;
	};
	let [now, most, asked] = [0, 0, 0];
	const wav = new Uint8Array(44 + 16_000);
	wav.set(new TextEncoder().encode("RIFF"));
	new DataView(wav.buffer).setUint32(28, 16_000, true);
	const larm = () =>
		createLarm({
			base: "http://larm.test:1",
			key: "secret",
			turn,
			fetch: async () => {
				most = Math.max(most, ++now);
				await Bun.sleep(5);
				now--;
				// (The first of all fails: the next has its turn all the same.)
				return asked++
					? new Response(wav)
					: new Response("{}", { status: 500 });
			},
		});
	const [one, other] = [larm(), larm()];
	const voice = { model: "m", voice: "v" };
	const all = await Promise.allSettled(
		[one, other, one, other].map((it) => it.say("はい", voice)),
	);
	expect(all.map(({ status }) => status)).toEqual([
		"rejected",
		"fulfilled",
		"fulfilled",
		"fulfilled",
	]);
	expect(most).toBe(1);
});

test("a file that is not there, is no sound or breaks off is found", async () => {
	const voices = join(import.meta.dir, "../scripts/play/morning-coffee/voices");
	const [voice] = new Bun.Glob("voice-*.mp3").scanSync(voices);
	const [there, folder] = [
		join(voices, voice!),
		mkdtempSync(join(tmpdir(), "sound-fill-")),
	];
	try {
		const broken = join(folder, "broken.mp3");
		await Bun.write(broken, "nothing to be heard");
		expect(await faultOf(undefined)).toBe("無い");
		expect(await faultOf(join(folder, "none.mp3"))).toBe("無い");
		expect(await faultOf(broken)).toBe("壊れている");
		expect(await faultOf(there, "はい")).toBeUndefined();
		expect(await faultOf(there, "はい".repeat(200))).toBe("途中で切れている");
		const lineOf = (file: string) => ({
			...linesOf("はい")[0]!,
			at: "e1",
			text: "はい",
			file,
		});
		const lines = [lineOf(there), lineOf(broken)];
		expect(await unsaid(lines)).toEqual([lines[1]!]);
	} finally {
		rmSync(folder, { recursive: true });
	}
});

test("every work that is heard is gone through, and says what it needs", async () => {
	const all = await works();
	const names = all.map(({ name }) => name);
	expect(new Set(names).size).toBe(names.length);
	const root = join(import.meta.dir, "..");
	const tales = Array.from(
		new Bun.Glob("*.json").scanSync(join(root, "scripts/play/tales")),
		(it) => it.slice(0, -5),
	);
	const films = Array.from(
		new Bun.Glob("*/voices/").scanSync({
			cwd: join(root, "works"),
			onlyFiles: false,
		}),
		(it) => `works/${it.split("/")[0]}`,
	);
	expect(films.length).toBeGreaterThan(10);
	expect(names).toEqual(expect.arrayContaining([...tales, ...films]));
	const needs = async (name: string) =>
		all.find((it) => it.name === name)!.heard();
	for (const name of ["tesla-at-sunset", "works/bread", "works/pascal"]) {
		const { lines } = await needs(name);
		expect(lines.length, name).toBeGreaterThan(10);
		expect(new Set(lines.map(({ file }) => file)).size).toBe(lines.length);
	}
	for (const name of ["tesla-at-sunset", "works/pascal"]) {
		const { sounds } = await needs(name);
		const kinds = new Set(sounds.map(({ kind }) => kind));
		expect(kinds, name).toEqual(new Set(["効果音", "BGM"]));
	}
	// (These are the sounds of a tale.)
	const shared = (await needs("works/helen-on-stage")).sounds;
	expect(shared.map(({ file }) => file)).toContain(
		join(root, "scripts/play/tales/archimedes/wash-3.mp3"),
	);
});

test("a script is looked up by its file, and a work that is not there is told", async () => {
	const [tea] = await works(["scripts/play/tea.json"]);
	const { lines } = await tea!.heard();
	expect(lines.length).toBeGreaterThan(3);
	expect(lines[0]!.file).toContain("scripts/play/tea/voices/voice-");
	expect(works(["no-such-work"])).rejects.toThrow("no-such-work");
});
