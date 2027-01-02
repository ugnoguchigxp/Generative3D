/** How a work begins with its title and comes to its end: the letters, when all of it happens, and what is seen and heard then. */
import { join } from "node:path";
import { expect, test } from "bun:test";
import { Box3, Mesh, type Object3D, PerspectiveCamera, Vector3 } from "three";
import { readLetters, carved, printed } from "../src/algorithms/writing";
import { strokesOf } from "../src/algorithms/writing/print";
import {
	check,
	darkAt,
	form,
	lulls,
	sceneAt,
	seenAt,
	tableAt,
	timetables,
} from "../src/play";
import { TITLE } from "../src/play/ends";
import { cuesOf, type Track } from "../src/player";
import { besides } from "../src/player/poster";
import { createTitlepiece } from "../src/props/titlepiece";
import { laid, TIMES } from "../src/props/titlepiece/layout";
import {
	grounds,
	motions,
	type Moving,
	saidOf,
	sizeOf,
} from "../src/props/titlepiece/plan";
import { scores } from "../scripts/sound/scores";
import { withTitle } from "../scripts/sound/title-music";
import { themes } from "../scripts/sound/title-themes";
import { beat, bodies, registered, twoScenes } from "./play.fixture";
import { theatre } from "./show.fixture";

const letters = readLetters(
	await Bun.file(
		join(import.meta.dir, "../src/parts/writing/assets/neat.bin"),
	).bytes(),
);

/** Two scenes, with one before them in which there is nothing but the bank. */
const titled = (more: object = {}) => {
	const work = twoScenes();
	const { beats: _, ...first } = work.scenes[0]!;
	return {
		...work,
		...more,
		scenes: [
			{
				...first,
				id: "title",
				as: "title",
				beats: [beat("t1", { id: "te1", do: "shot", shot: "above" })],
			},
			...work.scenes,
		],
	};
};
const tablesOf = (raw: unknown) => {
	const judged = check(raw, registered);
	expect(judged.faults).toEqual([]);
	if (!judged.work) throw new Error("no work");
	return timetables(judged, registered, { bodies });
};

test("a title is seen for five seconds, is no silence, and moves all the rest by that", () => {
	const plain = tablesOf(twoScenes());
	const [title, ...others] = tablesOf(titled());
	expect([title!.from, title!.to, title!.title]).toEqual([0, TITLE, true]);
	for (const [i, { from, to, title }] of others.entries()) {
		expect(from).toBeCloseTo(plain[i]!.from + TITLE, 6);
		expect(to).toBeCloseTo(plain[i]!.to + TITLE, 6);
		expect(title).toBeUndefined();
	}
	expect(lulls([title!], 1)).toEqual([]);
	expect(lulls([{ ...title!, title: undefined! }], 1)).toHaveLength(1);
});

test("only the first scene is a title", () => {
	const work = titled();
	work.scenes.reverse();
	const { success, error } = form.safeParse(work);
	expect(success).toBe(false);
	expect(error!.issues.map(({ path }) => path.join("."))).toEqual([
		"scenes.2.as",
	]);
});

test("a title has a poster with one of the cast, and no other scene has one", () => {
	const poster = { lead: "川の", main: "二人", who: "boy" };
	const [first] = twoScenes().cast;
	const work = (more: object) => {
		const all = titled();
		Object.assign(all.scenes[0]!, { poster: { ...poster, who: first!.id } });
		return { ...all, ...more };
	};
	const [title, ...others] = tablesOf(work({}));
	expect(title!.poster).toEqual({ ...poster, who: first!.id });
	expect(others.some((it) => it.poster)).toBe(false);
	const faults = (raw: unknown) =>
		form.safeParse(raw).error?.issues.map(({ path }) => path.join("."));
	const stranger = titled();
	Object.assign(stranger.scenes[0]!, { poster: { ...poster, who: "nobody" } });
	expect(faults(stranger)).toEqual(["scenes.0.poster.who"]);
	const late = titled();
	Object.assign(late.scenes[1]!, { poster: { ...poster, who: first!.id } });
	expect(faults(late)).toEqual(["scenes.1.poster"]);
});

test("what a title is about is drawn beside whoever looks at it, and as much smaller", () => {
	const seen = { eye: [0, 1.5, 8], to: [0, 1, 0], fov: 30 } as const;
	for (const aspect of [16 / 9, 9 / 16]) {
		const from = besides(seen, aspect, 0);
		const lens = new PerspectiveCamera(from.fov, aspect);
		lens.position.set(...from.eye);
		lens.lookAt(...from.to);
		lens.updateMatrixWorld(true);
		const { x, y } = new Vector3(...seen.to).project(lens);
		expect(x).toBeGreaterThan(0.1);
		expect(x).toBeLessThan(0.45);
		expect(Math.abs(y)).toBeLessThan(0.25);
		expect(from.fov).toBeGreaterThan(seen.fov);
		expect(besides(seen, aspect, 1).fov).toBeLessThan(from.fov);
	}
});

test("at its end a work stands still, and goes dark with all that is heard", () => {
	const plain = tablesOf(twoScenes());
	const tables = tablesOf({ ...twoScenes(), ends: { still: 10, fades: 2 } });
	const [was, last] = [plain.at(-1)!, tables.at(-1)!];
	expect(tables[0]!.ends).toBeUndefined();
	expect(last.ends).toEqual({ still: was.to, dark: was.to + 10 });
	expect(last.to).toBe(was.to + 12);
	const told = (second: number) => {
		const { people, things, shot, words } = sceneAt(last, second);
		return JSON.stringify([[...people], [...things], shot, words]);
	};
	for (const later of [1, 9.9, 12, 40]) {
		expect(seenAt(last, was.to + later)).toBe(was.to);
		expect(told(was.to + later)).toBe(told(was.to));
	}
	expect(seenAt(last, was.to - 1)).toBe(was.to - 1);
	expect(sceneAt(last, was.to + 1).words).toBeUndefined();
	expect(
		[0, 10, 11, 12, 13].map((later) => darkAt(last, was.to + later)),
	).toEqual([0, 0, 0.5, 1, 1]);
	expect(darkAt(was, was.to)).toBe(0);
	expect(tableAt(tables, was.to + 11)).toBe(last);
	// (How long it stands is no silence, whatever there was before that.)
	expect(lulls(tables)).toEqual(lulls(plain));

	const track: Track = {
		clips: { birds: { data: "", seconds: 9, loops: true } },
		voices: [],
		scenes: Object.fromEntries(
			tables.map(({ scene }) => [scene, { around: ["birds"], music: [] }]),
		),
		deeds: [],
		steps: {},
		wet: [],
	};
	const heard = (of: typeof tables) => cuesOf(of, track, () => []);
	expect(heard(tables)).toEqual([
		{
			clip: "birds",
			kind: "effect",
			from: 0,
			to: last.to,
			soft: true,
			fades: 2,
		},
	]);
	expect(heard(plain)[0]!.fades).toBeUndefined();
});

test("music of its own is heard under the last picture, instead of that of the last scene", () => {
	const tables = tablesOf({ ...twoScenes(), ends: { still: 10, fades: 2 } });
	const last = tables.at(-1)!;
	const { still } = last.ends!;
	const clip = (seconds: number) => ({ data: "", seconds });
	const heard = (music: string[], closing?: string) =>
		cuesOf(
			tables,
			{
				clips: { tune: clip(300), other: clip(300), home: clip(12) },
				voices: [],
				scenes: { [last.scene]: { around: [], music } },
				deeds: [],
				steps: {},
				wet: [],
				...(closing && { closing }),
			},
			() => [],
		).map(({ clip, piece, from, to, soft, fades }) => [
			clip,
			piece,
			from,
			to,
			soft,
			fades,
		]);
	// (It begins as it was made, and goes with the picture.)
	expect(heard(["tune", "other"], "home")).toEqual([
		["tune", 0, last.from, still, true, undefined],
		["other", 1, last.from, still, true, undefined],
		["home", 0, still, last.to, undefined, 2],
		["home", 1, still, last.to, undefined, 2],
	]);
	expect(heard([], "home")).toEqual([
		["home", 0, still, last.to, undefined, 2],
	]);
	expect(heard(["tune"])).toEqual([["tune", 0, last.from, last.to, true, 2]]);
});

test("the piece of a title is heard from its first note, and one that goes on after it comes softly", () => {
	const raw = twoScenes();
	const tables = tablesOf({
		...raw,
		scenes: raw.scenes.map((it, i) => (i ? it : { ...it, as: "title" })),
	});
	const [title, next] = tables;
	const heard = (seconds: number) =>
		cuesOf(
			tables,
			{
				clips: { tune: { data: "", seconds } },
				voices: [],
				scenes: Object.fromEntries(
					tables.map(({ scene }) => [scene, { around: [], music: ["tune"] }]),
				),
				deeds: [],
				steps: {},
				wet: [],
			},
			() => [],
		).map(({ from, to, soft }) => [from, to, soft]);
	expect(title!.title).toBe(true);
	expect(heard(title!.to)).toEqual([
		[0, title!.to, undefined],
		[next!.from, next!.to, true],
	]);
	expect(heard(300)).toEqual([[0, next!.to, true]]);
});

test("a tale that cannot be read yet stops none of the others", () => {
	const [name] = Object.keys(themes);
	const read = () => {
		throw new Error("not yet");
	};
	const score = {
		title: "",
		work: "scripts/play/tales/not-there.json",
		out: "",
		get sounds() {
			return read();
		},
		get heard() {
			return read();
		},
	};
	const own = withTitle(name!, score);
	expect(own.work).toBe(score.work);
	expect(() => own.heard).toThrow();
});

test("a tale with a title shows its own, and is heard from its beginning, and one with a theme to its end", async () => {
	expect(Object.keys(themes).filter((it) => !scores[it])).toEqual([]);
	for (const [name, { work, heard, sounds }] of Object.entries(scores)) {
		const {
			title: called,
			scenes,
			ends,
		} = form.parse(await Bun.file(join(import.meta.dir, "..", work)).json());
		const [title, next] = scenes;
		if (title?.as !== "title") continue;
		// (What is in brackets at its end is said for those who choose among the works.)
		const { lead, main } = title.poster!;
		// A short name is all of the large line, below a few words that draw to it.
		expect([lead + main, main], name).toContain(
			called.replace(/（[^）]*）$/, ""),
		);
		const own = heard.scenes[title.id];
		expect(own?.music, name).toHaveLength(1);
		expect(own?.around, name).toEqual(heard.scenes[next!.id]!.around);
		if (!ends || !themes[name]) continue;
		expect(heard.closing, name).toBe("music-end-1");
		// (It has to last until the picture is dark.)
		expect(sounds["music-end"]!.seconds, name).toBe(ends.still + ends.fades);
	}
});

test("a credit uses the real playhead while the picture stands still, even when seeking back", async () => {
	const { show } = theatre(registered);
	const note = "神話をもとに、会話を加えました。";
	const judged = check(
		{ ...twoScenes(), ends: { still: 10, fades: 2, note } },
		registered,
	);
	if (!judged.work) throw new Error("no work");
	await show.put(judged, 0);
	const last = show.tables().at(-1)!;
	const { still, dark } = last.ends!;
	for (const time of [still, dark - 0.01, still + 0.99, still + 1]) {
		expect(show.draw(time)?.scene.words).toEqual(
			time < still + 1 ? undefined : { text: note, credit: true },
		);
	}
	expect(sceneAt(last, dark).words).toBeUndefined();
	expect(sceneAt(last, dark + 1).words).toBeUndefined();
	expect(last.words.some((w) => w.text === note)).toBe(false);
});

test("nobody is seen with their eyes shut by a blink as long as the picture stands still", async () => {
	const { show, stood } = theatre(registered);
	const judged = check(
		{ ...twoScenes(), ends: { still: 10, fades: 2 } },
		registered,
	);
	if (!judged.work) throw new Error("no work");
	await show.put(judged, 0);
	const { still } = show.tables().at(-1)!.ends!;
	const told = (second: number) => {
		stood.length = 0;
		show.draw(second);
		return new Set(
			stood.map(({ second, around }) => [second, around.still].join()),
		);
	};
	expect(told(still - 1)).toEqual(new Set([`${still - 1},`]));
	// (There is nothing here that could draw how dark it gets after that.)
	for (const later of [0, 4, 9.9])
		expect(told(still + later)).toEqual(new Set([`${still},true`]));
});

test("a work that cannot be played to its end does not come to one", () => {
	const work = { ...twoScenes(), ends: { still: 10, fades: 2 } };
	work.scenes[1]!.beats.push(
		beat("never", { id: "no", do: "shot", shot: "from-nowhere" }),
	);
	const judged = check(work, registered);
	expect(judged.faults).not.toEqual([]);
	if (!judged.work) throw new Error("no work");
	for (const { ends } of timetables(judged, registered, { bodies }))
		expect(ends).toBeUndefined();
});

test("solid letters cover what printed ones do, each stroke once", () => {
	for (const type of ["heavy", "round", "brush", "fine"] as const) {
		const asked = { words: "一滴の、中ぬ回Ａ", type, high: 1, most: 20 };
		const signs = carved(asked, letters);
		expect(signs).toHaveLength(8);
		const { places } = printed(asked, letters);
		for (const k of [0, 1] as const) {
			const flat = places.map((it) => it[k]);
			const own = signs.flatMap((it) => (k ? it.y : it.x));
			expect(Math.min(...own)).toBeCloseTo(Math.min(...flat), 1);
			expect(Math.max(...own)).toBeCloseTo(Math.max(...flat), 1);
		}
		const holes = signs.map(({ drawings }) =>
			drawings.reduce((sum, rings) => sum + rings.length - 1, 0),
		);
		// (一 and the comma have none; 中 has two, and 回 one round another.)
		expect([holes[0], holes[3]]).toEqual([0, 0]);
		expect([holes[4], holes[6]]).toEqual([2, 2]);
	}
	expect(
		carved({ words: " ", type: "heavy", high: 1, most: 9 }, letters),
	).toEqual([]);
});

test("a stroke that goes the same way twice round a corner takes nothing away", () => {
	for (const type of ["heavy", "brush"] as const)
		for (const words of "獗莚葦蓋薫虜橾芦") {
			const setting = { words, type, high: 1, most: 9 };
			const [sign] = carved(setting, letters);
			/** What the outlines have in them, by places all over the sign. */
			const has = (x: number, y: number) =>
				sign!.drawings.some(
					(rings) =>
						rings.filter((ring) =>
							ring.reduce((inside, [a, b], i) => {
								const [c, d] = ring[(i + 1) % ring.length]!;
								const crosses =
									b > y !== d > y && x < a + ((c - a) * (y - b)) / (d - b);
								return crosses ? !inside : inside;
							}, false),
						).length % 2,
				);
			// All along the middle of each stroke there is something.
			const gone = strokesOf(setting, letters).flatMap(({ line }) =>
				line
					.slice(1)
					.map(([x, y], i) => [(x + line[i]![0]) / 2, (y + line[i]![1]) / 2])
					.filter(([x, y]) => !has(x!, y!)),
			);
			expect(gone, `${words} ${type}`).toEqual([]);
		}
});

const asked = [
	{
		title: "一滴の中を、／追いかけろ",
		names: "アントニ・ファン・レーウェンフック",
	},
	{ title: "ＡＩ", names: "" },
	{
		title: "とても長い題名のお話の／その二つめの行と／三つめ",
		names: "キャサリン・ジョンソン／ドロシー・ヴォーン／メアリー・ジャクソン",
	},
	{ title: "切れ目を入れなかった".repeat(4), names: "薫" },
];
test.each(asked)(
	"%j stays within its rim, and comes in the order it is read",
	(words) => {
		for (const on of ["round", "board"] as const) {
			const said = saidOf({ ...words, on });
			const { title, when, plate } = laid(said, letters);
			expect(title).toHaveLength(words.title.split("／").length);
			const { wide, high } = grounds[on];
			for (const { signs } of title)
				for (const [x, y] of signs.flatMap(({ drawings }) => drawings.flat(2)))
					if (on === "round") expect(Math.hypot(x, y)).toBeLessThan(wide);
					else expect(Math.abs(x) < wide && Math.abs(y) < high).toBe(true);
			const all = when.flat();
			expect(all).toEqual(all.toSorted((a, b) => a - b));
			expect(all[0]!).toBeGreaterThanOrEqual(TIMES.first);
			expect(all.at(-1)!).toBeLessThanOrEqual(TIMES.last);
			expect(plate?.names.length ?? 0).toBe(
				words.names ? words.names.split("／").length : 0,
			);
			if (!plate) continue;
			// (It may go over the rim, which it is fixed to, and not over what there is room for.)
			expect(plate.wide).toBeLessThan(sizeOf({ on, with: "letters-alone" })[0]);
			const lowest = Math.min(
				...title.flatMap(({ signs }) => signs.map(({ y }) => y[0])),
			);
			expect(lowest).toBeGreaterThan(plate.y + plate.high / 2);
		}
	},
);

test("the letters come once it comes open, and are all there after two and a half seconds", async () => {
	const own = createTitlepiece({ ...asked[0], with: "swimmers" });
	await own.ready;
	const inner = own.object.children[0]!;
	const seen = () => inner.children.filter(({ visible }) => visible).length;
	const counts = [-1, 0, 0.8, 1.4, 2.5, 5].map((second) => {
		own.runs!(second);
		return seen();
	});
	expect(counts[0]).toBe(counts[1]!);
	expect(counts).toEqual(counts.toSorted((a, b) => a - b));
	// Eleven signs and the plate.
	expect(counts[4]! - counts[0]!).toBe(12);
	expect(counts[5]).toBe(counts[4]!);
	// It takes up what it says that it does, from its foot up.
	const whole = new Box3();
	const grow = (it: Object3D) => {
		it.updateMatrixWorld(true);
		whole.setFromObject(it);
	};
	grow(own.object);
	const [, high] = sizeOf({ on: "round", with: "swimmers" });
	expect(whole.min.y).toBeCloseTo(-own.lies, 2);
	expect(whole.max.y).toBeCloseTo(high - own.lies, 2);
	own.dispose();
});

test.each(Object.keys(motions) as Moving[])(
	"with %s, a second looks the same whatever was seen before, and the title is there after two and a half",
	async (which) => {
		for (const on of ["round", "board"] as const) {
			const own = createTitlepiece({
				title: "動く題を／確かめる",
				names: "薫",
				on,
				with: which,
			});
			await own.ready;
			const inner = own.object.children[0]!;
			const seen = (second: number) => {
				own.runs!(second);
				const told: unknown[] = [];
				inner.traverseVisible(({ position, quaternion, scale }) =>
					told.push([
						...position.toArray(),
						...quaternion.toArray(),
						...scale.toArray(),
					]),
				);
				return `${told.length} ${Bun.hash(JSON.stringify(told))}`;
			};
			const before = [0, 0.7, 2.5].map(seen);
			for (const second of [5, 1.3, 9]) seen(second);
			expect([0, 0.7, 2.5].map(seen)).toEqual(before);
			expect(before[1]).not.toBe(before[0]);
			// It keeps to what it says that it takes up, but for what flies or opens past its sides.
			const whole = new Box3();
			for (const second of [2.5, 5]) {
				own.runs!(second);
				own.object.updateMatrixWorld(true);
				// (What is not seen by then may be anywhere.)
				whole.makeEmpty();
				own.object.traverseVisible((it) => {
					if (it instanceof Mesh) whole.expandByObject(it);
				});
				const [, high] = sizeOf({ on, with: which });
				expect(whole.max.y + own.lies).toBeLessThan(high + 0.03);
				expect(whole.min.y + own.lies).toBeGreaterThan(-0.01);
			}
			own.dispose();
		}
	},
);

test("the one that the letters come after goes on evenly, however short a row is", async () => {
	const own = createTitlepiece({
		title: "波／という名の長い題名",
		with: "swimmers",
	});
	await own.ready;
	const first = own.object.children[0]!.children.at(-1)!;
	const places = Array.from({ length: 250 }, (_, i) => {
		own.runs!(i / 100);
		return first.position.clone();
	});
	const steps = places.slice(1).map((it, i) => it.distanceTo(places[i]!));
	expect(Math.max(...steps)).toBeLessThan(0.3);
	own.dispose();
});

test("what is not said of a title has its letters with it too", async () => {
	const { wordsIn } = await import("../scripts/play/build");
	const usual = saidOf({}).title;
	const words = (values?: object) =>
		wordsIn({ props: [{ prop: "titlepiece", ...(values && { values }) }] });
	expect(words()).toContain(usual);
	expect(words({ names: "薫" })).toContain(usual);
	expect(words({ names: "薫" })).toContain("薫");
});
