import { afterAll, expect, test } from "bun:test";
import { mkdirSync, readFileSync, rmSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { partIn } from "../film/json/form";
import { headOf, madeIn, valueOf } from "../film/json/formula";
import { moduleOf } from "../film/json/module";
import { episodePage } from "../scripts/film/episode-page";
import { dataOf } from "../scripts/play/library";
import { keeper } from "../scripts/play/program";
import { nextSource, reports, source } from "../scripts/film/build";
import { isOwnPlayer } from "../scripts/film/own-player";
import { keepPart } from "../scripts/film/json/keep";
import { readPart } from "../scripts/film/json/source";
import { linesOf } from "../scripts/film/lines";
import { lay, loudness, speak } from "../scripts/film/mix";
import { feet } from "../scripts/sound/common";
import { around } from "../scripts/sound/kinds";
import { scoresIn, taleScore } from "../scripts/sound/tale";
import { themesIn } from "../scripts/sound/title-themes";
import { settled } from "../src/people/asked";

const root = resolve(import.meta.dir, "..");
const files = (glob: string) => [
	...new Bun.Glob(glob).scanSync({ cwd: root, onlyFiles: true, dot: true }),
];
/** (A name of its own for each run: others may test in this checkout as well.) */
const trial = join(reports, `film-json-test-${process.pid}`);
mkdirSync(trial, { recursive: true });
afterAll(() => rmSync(trial, { recursive: true, force: true }));

let written = 0;
/** Runs what a part does, and hands over what it gives. */
async function run(part: object, name = `part-${written++}`) {
	const path = join(trial, `${name}.json`);
	await Bun.write(path, JSON.stringify({ format: "film", ...part }));
	return readPart<Record<string, any>>(path);
}
const faultsOf = (part: object) => {
	try {
		moduleOf(partIn({ format: "film", ...part }));
		return "";
	} catch (error) {
		return (error as Error).message;
	}
};

test("no work brings a page or a player of its own", () => {
	const { exitCode, stderr } = Bun.spawnSync({
		cmd: ["bun", "scripts/film/own-player.ts"],
		stderr: "pipe",
	});
	expect(stderr.toString()).toBe("");
	expect(exitCode).toBe(0);
	const own = (path: string) => isOwnPlayer(path, (name) => name === "pascal");
	for (const path of [
		"works/pascal/play.html",
		"works/new-tale/player.ts",
		"scripts/film/pascal/play.html",
		"scripts/film/pascal/page.html",
		"scripts/pascal/play.html",
		"scripts/pascal/player.ts",
		"scripts/play/tales/new/player.html",
		"examples/film/train/index.html",
	])
		expect(own(path), path).toBe(true);
	for (const path of [
		"works/pascal/main.json",
		"scripts/play/page.html",
		"scripts/film/solar.html",
		"scripts/pascal/page.html",
		"scripts/pascal/voices.ts",
		"film/player.ts",
	])
		expect(own(path), path).toBe(false);
});
test("a page is made of main.json and episode.json", async () => {
	const work = join(trial, "in-typescript");
	await Bun.write(join(work, "main.ts"), "export default {};");
	await Bun.write(join(work, "episode.ts"), "export const episode = {};");
	await expect(episodePage(join(work, "main.ts"))).rejects.toThrow("main.json");
	await Bun.write(join(work, "main.json"), '{"format":"film","film":{}}');
	await expect(episodePage(join(work, "main.json"))).rejects.toThrow(
		"episode.json",
	);
});
test("what mixes new works does not touch an older one, which has a script of its own", () => {
	const { exitCode, stderr } = Bun.spawnSync({
		cmd: ["bun", "scripts/film/mix.ts", "works/dna", "--lengths"],
		stderr: "pipe",
		stdout: "ignore",
	});
	expect(exitCode).not.toBe(0);
	expect(stderr.toString()).toContain("専用の mix.ts");
});
test("a film is asked for by its JSON", () => {
	expect(source("examples/film/cup/main.json")).toEndWith("cup/main.json");
	expect(source("works/pascal/main.json")).toEndWith("pascal/main.json");
	expect(() => nextSource("cup/main.md", root)).toThrow();
});
test("every part in the repository can be read, and names only what is there", async () => {
	const parts = [...files("works/**/*.json"), ...files("examples/**/*.json")];
	let read = 0;
	for (const path of parts) {
		const json = await Bun.file(join(root, path)).json();
		if (json?.format !== "film") continue;
		moduleOf(partIn(json));
		read++;
	}
	expect(read).toBeGreaterThan(0);
});
test("the parts that the documents show can be read", () => {
	const shown = [
		...files("docs/*.md"),
		...files(".claude/skills/**/*.md"),
		...files(".agents/skills/**/*.md"),
	].flatMap((path) =>
		[
			...readFileSync(join(root, path), "utf8").matchAll(
				/```json\n(\{\s*"format": "film"[\s\S]*?)```/g,
			),
		].map(([, json]) => JSON.parse(json!)),
	);
	expect(shown.length).toBeGreaterThan(4);
	for (const part of shown) moduleOf(partIn(part));
});

test("values stand as they are, and formulas behind an equals sign", async () => {
	const { all, dear } = await run({
		gives: ["all", "dear"],
		do: [
			{
				let: {
					n: 3,
					all: {
						n: "=n + 1",
						less: -2,
						text: "n + 1",
						sign: "'=n",
						list: [1, "=...[n, n * 2]", { "$...": ["a"] }],
						"...": "={ kept: true }",
						"wide-key": null,
						chosen: JSON.parse(
							'{ "$if": "n > 2", "then": "yes", "else": "no" }',
						),
						sum: { "$+": ["=n", { "$*": [2, 5] }] },
						either: { "$??": [null, "=n"] },
						chain: { $then: [[3, 1, 2], [".toSorted"], [".at", -1]] },
					},
					dear: { $: ["new Map", [["a", 1]]] },
				},
			},
		],
	});
	expect(all).toEqual({
		n: 4,
		less: -2,
		text: "n + 1",
		sign: "=n",
		list: [1, 3, 6, "a"],
		kept: true,
		"wide-key": null,
		chosen: "yes",
		sum: 13,
		either: 3,
		chain: 3,
	});
	expect(dear.get("a")).toBe(1);
});
test("steps do what a program does", async () => {
	const { told, later, made, Box, failed } = await run({
		gives: ["told", "later", "made", "Box", "failed"],
		do: [
			{ let: { told: [], x: 1, failed: "" } },
			{ note: "読む人へのことば" },
			{ set: { x: 5, "x +": 2 } },
			{ set: { count: 4 }, of: "=told" },
			{ for: "i", from: 0, below: 3, do: [["told.push", "=i"]] },
			{
				for: "[key, value]",
				of: "=Object.entries({ a: 1, b: 2, c: 3 })",
				do: [
					{ if: 'key === "b"', do: ["continue"] },
					["told.push", "=key + value"],
				],
			},
			{
				label: "outer",
				do: [
					{
						...JSON.parse(
							'{ "loop": "let i = 0, j = 9", "while": "i < j", "then": "i++, j--" }',
						),
						do: [
							{
								for: "k",
								of: [1, 2],
								do: [{ if: "i > 1", do: [{ break: "outer" }] }],
							},
							["told.push", "=i * j"],
						],
					},
				],
			},
			{
				choose: "=x",
				cases: [
					{ is: 7, do: [["told.push", "seven"], "break"] },
					{ do: [["told.push", "none"]] },
				],
			},
			{
				try: [{ fail: '=new Error("broken")' }],
				catch: "error",
				do: [{ set: { failed: "=error.message" } }],
			},
			{
				async: "later",
				takes: ["n", "{ by = n }"],
				do: [{ give: { $await: "=Promise.resolve(n * by)" } }],
			},
			{
				gen: "counted",
				takes: [],
				do: [{ run: "=yield 1" }, { run: "=yield 2" }],
			},
			{
				let: {
					made: {
						n: 2,
						twice: { $fn: [], method: true, do: [{ give: "=this.n * 2" }] },
						all: "=[...counted()]",
					},
				},
			},
			{
				class: "Box",
				members: [
					{ field: "side", is: 2 },
					{
						constructor: "constructor",
						takes: ["high"],
						keeps: ["high"],
						do: [],
					},
					{ get: "size", takes: [], do: [{ give: "=this.side * this.high" }] },
				],
			},
		],
	});
	expect(told.count).toBe(4);
	expect([...told]).toEqual([0, 1, 2, "a1", "c3", 0, 8, "seven"]);
	expect(await later(3, {})).toBe(9);
	expect([made.twice(), made.all]).toEqual([4, [1, 2]]);
	expect(new Box(5).size).toBe(10);
	expect(failed).toBe("broken");
});
test("what stands side by side in a program does not run into one another", async () => {
	const found = await run({
		gives: ["said", "B", "told", "plan", "all"],
		do: [
			{ let: { a: true, told: [] } },
			{
				let: {
					said: JSON.parse(
						'{ "$if": "a ? false : true", "then": "yes", "else": "no" }',
					),
					plan: { flags: { method: true } },
				},
			},
			{
				for: "kind",
				of: [1, 2],
				do: [
					{
						choose: "kind",
						cases: [
							{
								is: 1,
								do: [{ let: { p: "one" } }, ["told.push", "=p"], "break"],
							},
							{ do: [{ let: { p: "other" } }, ["told.push", "=p"]] },
						],
					},
				],
			},
			{
				label: "outer",
				do: [
					{ note: "ことばは数えない" },
					{
						for: "i",
						from: 0,
						below: 2,
						do: [
							{
								for: "k",
								of: [1, 2],
								do: [["told.push", "=i"], { continue: "outer" }],
							},
						],
					},
				],
			},
			{
				class: "A",
				members: [
					{ constructor: "constructor", takes: ["n"], keeps: ["n"], do: [] },
					{ method: "twice", takes: [], do: [{ give: "=this.n * 2" }] },
				],
			},
			{
				class: "B",
				of: "A",
				members: [
					{
						constructor: "constructor",
						takes: ["n", "more"],
						keeps: ["more"],
						do: [
							["super", "=n"],
							["told.push", "=this.more"],
						],
					},
					{
						method: "twice",
						takes: [],
						do: [{ give: "=super.twice() + this.more" }],
					},
				],
			},
			{ gen: "few", takes: [], do: [{ run: "=yield 1" }] },
			{
				gen: "more",
				takes: [],
				do: [{ run: "=yield* few()" }, { run: "=yield" }],
			},
			{ let: { all: "=[...more()]" } },
		],
	});
	expect(found.said).toBe("no");
	expect(found.plan).toEqual({ flags: { method: true } });
	expect(new found.B(3, 1).twice()).toBe(7);
	expect(found.told).toEqual(["one", "other", 0, 1, 1]);
	expect(found.all).toEqual([1, undefined]);
});
test("a part takes from another, from data, and from TypeScript, and says where files lie", async () => {
	await run({ gives: ["two"], do: [{ let: { two: 2 } }] }, "two");
	await Bun.write(join(trial, "data.json"), '{ "n": 40 }');
	const { sum, at } = await run({
		needs: {
			"./two": ["two"],
			"./data.json": ["default as data"],
			"../../../film/ease": ["* as ease"],
		},
		gives: ["sum", "at"],
		do: [
			{
				let: {
					sum: "=two + data.n",
					at: { $asset: "./sea.mp3" },
					kinds: "=typeof ease",
				},
			},
		],
	});
	expect(sum).toBe(42);
	expect((at as URL).pathname).toEndWith(`${trial}/sea.mp3`);
});
test("what is wrong is told with its place, before anything is drawn", () => {
	const inside = (step: object) =>
		faultsOf({
			do: [{ let: { n: 1 } }, { def: "f", takes: ["t"], do: [step] }],
		});
	expect(inside({ give: "=t * n" })).toBe("");
	expect(inside({ give: "=t * m" })).toContain("do[1].do[0].give：「m」");
	expect(inside({ gives: 1 })).toContain(
		'do[1].do[0]：知らない書き方です　{"gives":1}',
	);
	expect(inside({ give: "=t *" })).toContain("値がありません");
	expect(inside({ if: "t > 1", do: [["f", { $: [3] }]] })).toContain(
		"do[1].do[0].do[0][1]",
	);
	expect(faultsOf({ gives: ["lost"] })).toContain(
		"「lost」は、この部品にありません",
	);
	expect(faultsOf({ needs: { "https://example.com/a.js": ["a"] } })).not.toBe(
		"",
	);
	expect(faultsOf({ note: "" })).toContain("知らない項目「note」");
	// Nothing of the page, the net, the clock or chance: a frame is the same each time.
	for (const word of [
		"window",
		"fetch",
		"Date.now()",
		"new Date()",
		"new Date(...[])",
		"eval",
		"globalThis",
		"performance",
	])
		expect(inside({ give: `=${word}` }), word).toContain(
			"という名前がありません",
		);
	for (const word of ["Math.random()", "document.defaultView", "f.constructor"])
		expect(inside({ give: `=${word}` }), word).toContain("使えません");
	expect(inside({ give: "=new Date(1878, 5, 19, 8).getTime()" })).toBe("");
	expect(inside({ give: "=t // 秒" })).toContain("note に書いてください");
	// Nothing that is written is left out without a word.
	expect(inside({ try: [], do: [] })).not.toBe("");
	expect(inside({ give: { $fn: [], give: 1, do: [] } })).toContain(
		"知らない項目",
	);
	expect(inside({ give: { $fn: [] } })).toContain("do[1].do[0].give");
	const two = faultsOf({ do: [{ let: { "1a": 1 } }, ["lost"]] });
	expect(two).toContain("do[0].let");
	expect(two).toContain("「lost」");
	expect(inside({ give: "=import(n)" })).toContain("式に書けません");
	expect(inside({ give: "=() => { return n }" })).not.toBe("");
});
test("a formula tells the names that it takes, and those that it makes", () => {
	const uses = (text: string) => [...valueOf(text).uses].toSorted();
	expect(uses("a.b[c]?.(d, ...e) ?? `x${f}y`")).toEqual([
		"a",
		"c",
		"d",
		"e",
		"f",
	]);
	expect(uses("list.map(({ x, y: [z = w] }, i) => x + z + i + out)")).toEqual([
		"list",
		"out",
		"w",
	]);
	expect(uses("{ a, b: c, [d]: /[/)]+/g.test(e) }")).toEqual([
		"a",
		"c",
		"d",
		"e",
	]);
	expect(uses("-x ** 2 / 3 > 1 ? new T.Mesh(g) : !y")).toEqual([
		"T",
		"g",
		"x",
		"y",
	]);
	expect(madeIn("{ a, b: { c = d }, ...rest }").binds).toEqual([
		"a",
		"c",
		"rest",
	]);
	expect(headOf("let i = 0, j = n").binds).toEqual(["i", "j"]);
	for (const wrong of [
		"a b",
		"(a",
		"a +",
		"`${a",
		"{ a() {} }",
		"a => { b }",
		"x;y",
	])
		expect(() => valueOf(wrong), wrong).toThrow();
});

test("what is heard of a tale is told in JSON, beside its script", async () => {
	const tales = join(trial, "tales");
	const kinds = relative(join(tales, "tea"), join(root, "scripts/sound/kinds"));
	await Bun.write(
		join(tales, "tea.json"),
		Bun.file(join(root, "scripts/play/tales/faraday.json")),
	);
	const write = (walks: string[]) =>
		Bun.write(
			join(tales, "tea/score.json"),
			JSON.stringify({
				format: "film",
				needs: { [kinds]: ["around"] },
				gives: ["score"],
				do: [
					{
						let: {
							score: {
								walks,
								sounds: { room: { $: ["around", "静かな部屋", "Quiet", -46] } },
								scenes: { s1: { around: ["room-1"], music: [] } },
								sung: { ら: { clip: "song-1", from: 0, to: 2 } },
								deeds: [["s1-1", "room-1", 0.5]],
							},
						},
					},
				],
			}),
		);
	await write(["slab-floor"]);
	const { tea } = await scoresIn(tales);
	expect(tea!.work).toBe("scripts/play/tales/tea.json");
	expect(tea!.sounds.room).toEqual(around("静かな部屋", "Quiet", -46));
	expect(Object.keys(tea!.sounds)).toContain(feet["slab-floor"].name);
	expect(tea!.heard.scenes).toEqual({ s1: { around: ["room-1"], music: [] } });
	expect(tea!.heard.sung).toEqual({ ら: { clip: "song-1", from: 0, to: 2 } });
	expect(tea!.heard.deeds).toEqual([
		{ event: "s1-1", clip: "room-1", after: 0.5 },
	]);
	// The recordings of a tale that is gone may still lie there, with its score.
	rmSync(join(tales, "tea.json"));
	expect(await scoresIn(tales)).toEqual({});
	const theme = { by: "harp", home: [60, 60] };
	await Bun.write(join(tales, "tea/theme.json"), JSON.stringify(theme));
	expect(themesIn(tales)).toEqual({ tea: theme } as never);
	expect(() =>
		taleScore("tea", { title: "" }, {
			walks: ["no-such-floor"],
			sounds: {},
			scenes: {},
			deeds: [],
		} as never),
	).toThrow("no-such-floor");
});
test("a film in JSON updates only its data alongside the shared theater", async () => {
	const name = `film-json-page-${process.pid}`;
	const work = join(trial, name);
	const write = (name: string, part: object) =>
		Bun.write(join(work, name), JSON.stringify({ format: "film", ...part }));
	await write("main.json", {
		needs: { [relative(work, join(root, "src/people/asked"))]: ["settled"] },
		film: {
			duration: 26,
			fps: 24,
			size: [64, 36],
			seed: 1,
			person: '=settled({kit: "japan-2026"})',
			create: {
				$fn: [],
				give: { draw: { $fn: [], do: [] }, dispose: { $fn: [], do: [] } },
			},
		},
	});
	await write("episode.json", {
		gives: ["episode"],
		do: [
			{
				let: {
					episode: {
						title: "お茶の題",
						titleAt: 1,
						scenes: [{ name: "一", from: 0, to: 26, lines: [] }],
						props: [],
					},
				},
			},
		],
	});
	try {
		const { path, url, sound } = await episodePage(join(work, "main.json"));
		expect(sound).toBe(false);
		expect(path).toEndWith("theater/play.html");
		expect(url).toEndWith("#sample/" + name);
		expect(await Bun.file(path).text()).not.toContain("お茶の題");
		expect(await Bun.file(join(reports, name, "play.html")).exists()).toBe(
			false,
		);
		const packet = join(path, "../sample", name + ".js");
		const script = await Bun.file(packet).text();
		expect(script).toContain("お茶の題");
		const preview: {
			theaterAssets: Record<string, string>;
			theaterThree: typeof import("three");
			episodeScene?: () => Promise<{
				film: { person: ReturnType<typeof settled> };
			}>;
		} = { theaterAssets: {}, theaterThree: await import("three") };
		new Function("window", "Worker", keeper + script)(preview, class {});
		expect((await preview.episodeScene!()).film.person).toEqual(
			settled({ kit: "japan-2026" }),
		);
		// The previous HTML may be the last copy of the mix after a cleanup.
		const mix = (
			await Bun.file(join(root, "works/pascal/fx/room.mp3")).bytes()
		).toBase64();
		const old = join(reports, name, "play.html");
		await Bun.write(old, `<audio src="data:audio/mpeg;base64,${mix}"></audio>`);
		expect((await episodePage(join(work, "main.json"))).sound).toBe(true);
		expect(await dataOf(packet)).toBe(mix);
		rmSync(old);
		expect((await episodePage(join(work, "main.json"))).url).toBe(url);
		expect(await dataOf(packet)).toBe(mix);
		expect(await Bun.file(old).exists()).toBe(false);
	} finally {
		rmSync(join(reports, name), { recursive: true, force: true });
		rmSync(join(reports, "../theater/sample", name + ".js"), { force: true });
	}
});

test("lines are kept by their words and their voice", () => {
	const said = [
		{ id: "1-1", text: "管を、一本。" },
		{ id: "1-2", text: "そうか。", who: "先生" },
	];
	const make = (dictionary = {}) =>
		linesOf({
			kept: new URL("file:///voices/"),
			said,
			readers: { 語り: "young-woman-calm", 先生: "man-calm" },
			dictionary,
		});
	const [first, second] = make({ 管: "くだ" });
	expect([first!.who, first!.read, second!.who]).toEqual([
		"語り",
		"くだを、一本。",
		"先生",
	]);
	expect(first!.file).toMatch(/^\/voices\/voice-.+\.mp3$/);
	expect(make()[0]!.file).not.toBe(first!.file);
	expect(make()[1]!.file).toBe(second!.file);
	expect(() =>
		linesOf({ kept: new URL("file:///voices/"), said, readers: {} }),
	).toThrow("1-1");
});
test("sounds lie where they are asked for, and give way to a voice", () => {
	const RATE = 48_000;
	const tone = (seconds: number, loud: number, ears = 2) =>
		Float32Array.from(
			{ length: seconds * RATE * ears },
			(_, i) => loud * Math.sin(Math.floor(i / ears) * 0.05),
		);
	const track = new Float32Array(2 * 6 * RATE);
	const heard = (from: number, to: number) =>
		loudness(track.subarray(2 * from * RATE, 2 * to * RATE));
	lay(track, tone(1, 0.5), {
		at: 1,
		long: 4,
		loops: true,
		peak: 0.1,
		fades: [0.1, 0.1],
	});
	expect(heard(0, 1).peak).toBe(0);
	expect(heard(2, 4).peak).toBeCloseTo(0.1, 1);
	expect(heard(5.01, 6).peak).toBe(0);
	const before = heard(1.2, 1.8).rms;
	speak(track, tone(1, 0.5, 1), 3);
	expect(heard(3.1, 3.9).rms).toBeGreaterThan(before * 1.3);
	expect(heard(1.2, 1.8).rms).toBeCloseTo(before, 5);
	const round = new Float32Array(2 * 20 * RATE);
	const even = new Float32Array(2 * 10 * RATE).fill(1);
	lay(round, even, {
		at: 0,
		long: 20,
		loops: true,
		peak: 0.5,
		fades: [3, 0.5],
	});
	expect(loudness(round).peak).toBeCloseTo(0.5, 3);
	expect(round[2 * 9 * RATE]).toBeCloseTo(0.5, 3);
	expect(round[2 * 19 * RATE]).toBeCloseTo(0.5, 3);
	const left = new Float32Array(2 * RATE);
	lay(left, tone(1, 0.5), { at: 0, pan: -1 });
	expect(left.filter((_, i) => i % 2).every((it) => it === 0)).toBe(true);
	expect(() =>
		lay(track, tone(1, 0.5), { at: 0, long: 3, music: true }),
	).toThrow("足りません");
	expect(() => lay(track, new Float32Array(RATE), { at: 0 })).toThrow("無音");
});

test("what a script has measured is kept as a part that says the same", async () => {
	const file = join(trial, "takes.json");
	const takes = [
		{ id: "1-1", url: { $asset: "./voices/a.mp3" }, seconds: 1.25 },
		{ id: "1-2", text: "=そのまま", other: "'も", none: null },
	];
	await keepPart(file, "測った秒数。", { takes, rate: 24000 });
	const kept = await Bun.file(file).json();
	expect(kept.gives).toEqual(["takes", "rate"]);
	expect(kept.do[0]).toEqual({ note: "測った秒数。" });
	const read = await readPart<{ takes: { url: URL }[]; rate: number }>(file);
	expect(read.rate).toBe(24000);
	expect(read.takes[0]!.url.href).toEndWith("/voices/a.mp3");
	expect(read.takes[1]).toEqual(takes[1] as never);
});
