/**
 * The tales in scripts/play/tales: each is told in about three minutes or in what its story takes, can be
 * played as it stands, and leaves nobody who watches waiting long for a word.
 */
import { expect, test } from "bun:test";
import { join } from "node:path";
import { readPart } from "../scripts/film/json/source";
import { castOf } from "../src/acting";
import { registered } from "../scripts/play/registered";
import { feet } from "../scripts/sound/common";
import { scores } from "../scripts/sound/scores";
import {
	check,
	lulls,
	sceneAt,
	type Spot,
	type Timetable,
	timetables,
	type Work,
} from "../src/play";
import { stepsIn } from "../src/player";
import { roomFor } from "../src/stages/rooms/plan";
import { body } from "./play.fixture";

const folder = join(import.meta.dir, "../scripts/play/tales");
const files = [...new Bun.Glob("*.json").scanSync(folder)].sort();
/** Of people who lived or live, or of what was in the news: what is made up has to be told as such. */
const real = [
	"archimedes",
	"bee-map",
	"circle-and-cross",
	"clever-hans",
	"ether",
	"falling-together",
	"faraday",
	"five-feeble-blasts",
	"fourth-launch",
	"game-boy-and-proteins",
	"hairy-patients",
	"hisashige",
	"mendeleev",
	"pretending-to-be-human",
	"seven-bridges",
	"show-me-it-moves",
	"socrates",
	"tesla-at-sunset",
	"the-fluff-robot",
	"two-ounces",
	"two-wards",
	"unread-letters",
	"water-for-one",
	"which-light",
	"who-remembers-the-speed",
	"without-going-there",
];
/** Seconds that one of them may take. */
const ABOUT_THREE_MINUTES = [140, 220] as const;
/** (Told in three minutes, it came to those who weep, and to the wedding, out of nowhere.) */
const longer: Readonly<Record<string, readonly [number, number]>> = {
	"archimedes.json": [290, 370],
	"bee-map.json": [790, 980],
	"circle-and-cross.json": [840, 1060],
	"clever-hans.json": [600, 860],
	"ether.json": [560, 900],
	"eight-barrels.json": [420, 600],
	"falling-together.json": [430, 620],
	"faraday.json": [740, 1000],
	"five-feeble-blasts.json": [480, 640],
	"fourth-launch.json": [560, 740],
	"game-boy-and-proteins.json": [820, 1100],
	"hairy-patients.json": [180, 260],
	"hisashige.json": [900, 1140],
	"mendeleev.json": [580, 820],
	"seven-bridges.json": [820, 1020],
	"pretending-to-be-human.json": [900, 1120],
	"show-me-it-moves.json": [700, 960],
	"socrates.json": [600, 860],
	"tesla-at-sunset.json": [220, 320],
	"the-fluff-robot.json": [380, 500],
	"thor-the-bride.json": [480, 660],
	"two-ounces.json": [680, 1000],
	"two-wards.json": [600, 900],
	"unread-letters.json": [800, 1000],
	"water-for-one.json": [600, 840],
	"which-light.json": [480, 700],
	"who-remembers-the-speed.json": [380, 540],
	"without-going-there.json": [660, 1000],
};

test("all twenty-nine tales are present, including those of real people", () => {
	expect(files).toHaveLength(29);
	expect(files).toEqual(expect.arrayContaining(real.map((it) => `${it}.json`)));
});

test.each(files)("%s can be played, without a long silence", async (file) => {
	const judged = check(await Bun.file(join(folder, file)).json(), registered);
	expect(judged.faults).toEqual([]);
	if (!judged.work) throw new Error("no work");
	// (Everybody goes at the same pace: to dress each as they are takes far longer than all the rest.)
	const bodies = Object.fromEntries(
		judged.work.cast.map(({ id }) => [id, body]),
	);
	const tables = timetables(judged, registered, { bodies });
	// (To walk or to lift is no sound either.)
	const heard = tables.map((table) => ({ ...table, people: new Map() }));
	expect(lulls(heard)).toEqual([]);
	// (What is told, without the title before it and the picture that stands still after it.)
	const [first, last] = [tables[0]!, tables.at(-1)!];
	expect(
		(last.ends?.still ?? last.to) - (first.title ? first.to : 0),
	).toBeWithin(...(longer[file] ?? ABOUT_THREE_MINUTES));
	// Wherever somebody walks, or steps round to face another, their feet are heard.
	const { steps } = scores[file.replace(".json", "")]!.heard;
	const there = stepsIn(judged.work, steps);
	const mute = tables.filter(
		({ stage, people }) =>
			!there[stage] &&
			[...people.values()].some(({ moves }) =>
				moves.some(({ act }) => act === "walk"),
			),
	);
	expect(mute.map(({ scene }) => scene)).toEqual([]);
	expect(tables.flatMap((it) => against(it, judged.work!))).toEqual([]);
});

test.each([
	["hisashige", "fifty-days", 3],
	["water-for-one", "two-friends", 7],
	["circle-and-cross", "way-home", 6],
	["pretending-to-be-human", "running", 2],
	["unread-letters", "the-gate-in-the-sand", 2],
] as const)("%s walks straight through %s", async (file, scene, count) => {
	const judged = check(
		await Bun.file(join(folder, `${file}.json`)).json(),
		registered,
	);
	expect(judged.faults).toEqual([]);
	if (!judged.work) throw new Error("no work");
	const bodies = Object.fromEntries(
		judged.work.cast.map(({ id }) => [id, body]),
	);
	const table = timetables(judged, registered, { bodies }).find(
		(t) => t.scene === scene,
	)!;
	const walks = [...table.people.values()].flatMap(({ moves }) =>
		moves.flatMap((move) =>
			move.act === "walk" && move.steps.at(-1)!.gone > 0 ? [move.steps] : [],
		),
	);
	expect(walks).toHaveLength(count);
	for (const steps of walks) {
		const [x, z] = steps[0]!.at;
		expect(steps.at(-1)!.at[0]).toBeGreaterThan(x);
		for (const step of steps) expect(step.at[1]).toBeCloseTo(z, 8);
	}
});

/** Tales from before a scene could be taken as a film: in these, those who speak are turned to the viewer. None is to be added. */
const staged = ["eight-barrels", "the-bed-that-cannot-move"];
test("whoever speaks with somebody is taken as in a film, but for the old tales, and where a board is shown", async () => {
	const all = await Promise.all(
		files.map(async (file) => {
			const { scenes, props }: Work = await Bun.file(join(folder, file)).json();
			const boards = props.filter(({ prop }) => prop === "board");
			const old = scenes.filter(({ seen, begins, beats }) => {
				const said = beats.flatMap(({ events }) =>
					events.flatMap((it) => (it.do === "say" ? [it.who] : [])),
				);
				const shows =
					typeof begins === "object" &&
					boards.some(({ id }) => id in begins.at);
				return seen !== "as-film" && new Set(said).size > 1 && !shows;
			});
			return old.length ? [file.replace(".json", "")] : [];
		}),
	);
	expect(all.flat()).toEqual(staged);
});

/** Metres behind their mark to which whoever sits down on the ground comes: hair, and hands. */
const SITS = 0.95;
/**
 * Who sits down with a start where there is no room for it: with their back in a wall or a table, or onto a chair, somebody
 * else or what lies there. Which way they face then is how they last turned, and not only how their mark does.
 */
function against(table: Timetable, { scenes, stages }: Work): string[] {
	const scene = scenes.find(({ id }) => id === table.scene)!;
	const own = stages?.[scene.stage];
	const room =
		(own?.like ?? scene.stage) === "room" ? roomFor(own?.values) : undefined;
	return scene.beats
		.flatMap(({ events }) => events)
		.flatMap((event) => {
			if (event.do !== "startle") return [];
			if (event.how !== "down" && event.how !== "slip") return [];
			const { from } = table.events.find(({ id }) => id === event.id)!;
			const { people, things } = sceneAt(table, from + 1);
			const { at, yaw } = people.get(event.who)!;
			const others = [
				...[...people].filter(([id, it]) => id !== event.who && !it.gone),
				...things,
			].flatMap(([, it]) => ("at" in it && it.at ? [it.at] : []));
			const [x, z] = [-Math.sin(yaw), -Math.cos(yaw)];
			const hits = [0.3, 0.45, 0.6, 0.75, SITS].some((far) =>
				[-0.2, 0, 0.2].some((aside) => {
					const to: Spot = [
						at[0] + x * far + z * aside,
						at[1] + z * far - x * aside,
					];
					return (
						(room && room.placed.free(to) < 0.02) ||
						others.some((it) => Math.hypot(it[0] - to[0], it[1] - to[1]) < 0.2)
					);
				}),
			);
			return hits ? [`${table.scene}: ${event.who} (${event.id})`] : [];
		});
}

test("feet in a room are heard as its floor is, whichever a work lays there", () => {
	const usual = registered.stages.room!.values!.floorStuff!;
	const floors = "of" in usual ? usual.of : [];
	expect(floors.length).toBeGreaterThan(5);
	const steps = Object.fromEntries(
		Object.entries(feet).map(([on, { name }]) => [on, [name]]),
	);
	const heardOn = (values?: Record<string, string>) =>
		stepsIn(
			{
				stages: {
					own: { name: "own", like: "room", ...(values && { values }) },
				},
				scenes: [{ stage: "own" }],
			} as unknown as Parameters<typeof stepsIn>[0],
			steps,
		).own?.[0];
	for (const floorStuff of floors) {
		expect(steps[floorStuff]).toBeDefined();
		expect([heardOn({ floorStuff })]).toEqual(steps[floorStuff]!);
	}
	expect([heardOn()]).toEqual(steps[String(usual.usual)]!);
});

test.each(files)(
	"%s closes with a source credit outside all spoken lines",
	async (file) => {
		const { scenes, ends }: Work = await Bun.file(join(folder, file)).json();
		const said = scenes
			.flatMap(({ beats }) => beats.flatMap(({ events }) => events))
			.flatMap((it) =>
				it.do === "say" || it.do === "narrate" ? [it.text] : [],
			);
		expect(ends?.still).toBe(10);
		expect(ends?.fades).toBe(2);
		expect(ends?.note).toMatch(/^.+をもとに、.+。$/u);
		expect(
			said.filter((it) => it.includes("創作") || it === ends?.note),
		).toEqual([]);
		expect(said.at(-1)?.length).toBeGreaterThan(0);
	},
);

/** Tales that are actually about Muslims, where Muslim religious attire may be used. */
const muslimTales = new Set(["which-light"]);
const muslimAttire = {
	hats: new Set(["hijab", "turban"]),
	tops: new Set(["abaya", "thawb"]),
	costumes: new Set([
		"today.headscarf",
		"today.turban",
		"lands.abaya",
		"lands.thawb",
	]),
};

test("tales avoid Muslim religious attire unless the story is about Muslims", async () => {
	const hits: string[] = [];
	for (const file of files) {
		const id = file.replace(".json", "");
		if (muslimTales.has(id)) continue;
		const work = (await Bun.file(join(folder, file)).json()) as Work;
		for (const member of work.cast) {
			const p = castOf(member.person);
			if (
				muslimAttire.hats.has(p.hair.hat) ||
				muslimAttire.tops.has(p.wear.top) ||
				(p.costume && muslimAttire.costumes.has(p.costume))
			)
				hits.push(
					`${id}:${member.id}(costume=${p.costume ?? "-"},hat=${p.hair.hat},top=${p.wear.top})`,
				);
		}
	}
	expect(hits).toEqual([]);
});

test("everyone seen on stage keeps an individually shaped portrait", async () => {
	const missing: string[] = [];
	for (const file of files) {
		const work = (await Bun.file(join(folder, file)).json()) as Work;
		const seen = new Set(
			work.scenes.flatMap(({ begins }) =>
				begins === "as-left" ? [] : Object.keys(begins.at),
			),
		);
		for (const { id, person } of work.cast) {
			if (!seen.has(id)) continue;
			const p = castOf(person);
			if (!p.portrait || !Object.keys(p.face).length || !p.look.relief)
				missing.push(`${file}:${id}`);
		}
	}
	expect(missing).toEqual([]);
});

test("mob and supporting cast across tales keep diverse costumes, garments, hair and patterns", async () => {
	const worlds = new Set<string>();
	const tops = new Set<string>();
	const overs = new Set<string>();
	const hairs = new Set<string>();
	const hats = new Set<string>();
	const patterns = new Set<string>();
	let patterned = 0;
	for (const file of files) {
		const work = (await Bun.file(join(folder, file)).json()) as Work;
		for (const member of work.cast) {
			const p = castOf(member.person);
			if (p.costume) worlds.add(p.costume.split(".")[0]!);
			tops.add(p.wear.top);
			overs.add(p.wear.over);
			hairs.add(p.hair.kind);
			hats.add(p.hair.hat);
			patterns.add(p.wear.pattern);
			patterns.add(p.wear.overPattern);
			patterns.add(p.wear.bottomPattern);
			if (
				p.wear.pattern !== "plain" ||
				p.wear.overPattern !== "plain" ||
				p.wear.bottomPattern !== "plain" ||
				p.wear.blocks !== "none" ||
				p.wear.overBlocks !== "none"
			)
				patterned++;
		}
	}
	expect(worlds.size).toBeGreaterThanOrEqual(6);
	expect(tops.size).toBeGreaterThanOrEqual(30);
	expect(overs.size).toBeGreaterThanOrEqual(18);
	expect(hairs.size).toBeGreaterThanOrEqual(30);
	expect(hats.size).toBeGreaterThanOrEqual(8);
	expect(patterns.size).toBeGreaterThanOrEqual(12);
	expect(patterned).toBeGreaterThanOrEqual(60);
});

test("no tale or film episode carries a series name or episode number", async () => {
	const banned =
		/巨人の肩|世界の種明かし|人類の知恵をめぐる冒険|世界の神話と伝説|第[0-9０-９一二三四五六七八九十]+[話回]|最終[話回]/;
	const found: string[] = [];
	for (const file of files) {
		const work: Work = await Bun.file(join(folder, file)).json();
		if (banned.test(work.title)) found.push(`${file} title: ${work.title}`);
		const { lead = "", main = "", under = "" } = work.scenes[0]?.poster ?? {};
		for (const value of [lead, main, under])
			if (banned.test(value)) found.push(`${file} poster: ${value}`);
		for (const scene of work.scenes) {
			for (const beat of scene.beats) {
				for (const event of beat.events) {
					if ("gloss" in event && event.gloss && banned.test(event.gloss.term))
						found.push(`${file} gloss.term: ${event.gloss.term}`);
				}
			}
		}
	}
	const worksDir = join(import.meta.dir, "../works");
	const episodes = [...new Bun.Glob("*/episode.json").scanSync(worksDir)];
	for (const rel of episodes.sort()) {
		const mod = await readPart<{
			episode: { title: string; about?: string };
		}>(join(worksDir, rel));
		if (banned.test(mod.episode.title))
			found.push(`works/${rel} title: ${mod.episode.title}`);
		if (mod.episode.about && banned.test(mod.episode.about))
			found.push(`works/${rel} about: ${mod.episode.about}`);
	}
	expect(found).toEqual([]);
});
