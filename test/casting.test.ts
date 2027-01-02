/** Who speaks in the works that are kept here (docs/voices.md): each of them with one voice of the theatre's, that nobody else has. */
import { expect, test } from "bun:test";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { registered } from "../scripts/play/registered";
import { cast, heights, TELLS } from "../scripts/sound/casting";
import { saidIn } from "../scripts/sound/score";
import { scoreOf, voicesAlone } from "../scripts/sound/score-of";
import { voices } from "../scripts/sound/shelf";
import theater from "../scripts/sound/theater-voices.json" with { type: "json" };
import { writtenIn } from "../scripts/sound/written";
import { check, form, type Work } from "../src/play";

const root = join(import.meta.dir, "../scripts/play");
const files = readdirSync(join(root, "tales"))
	.filter((it) => it.endsWith(".json"))
	.map((it) => `tales/${it}`);
const works: [string, Work][] = await Promise.all(
	files.map(async (it): Promise<[string, Work]> => [
		it,
		form.parse(await Bun.file(join(root, it)).json()),
	]),
);
/** One person under two names: disguised, or many years later. */
const alike = [
	["student", "demis"],
	["friend", "friend-later"],
	["odysseus", "beggar"],
	["thor", "bride"],
	["loki", "flyer", "maid"],
	["semmelweis", "semmelweis-older"],
	["akiva", "akiva-young"],
	["genpaku", "genpaku-old"],
	["musk", "musk-later"],
	["mid", "young", "late", "old"],
	["faraday-29", "faraday-21", "faraday-39", "faraday-65"],
	["socrates", "socrates-then"],
	["laches", "laches-then"],
	["turing", "turing-23", "turing-war", "turing-34", "turing-run"],
	["newman", "newman-later"],
	["champ", "champ18", "champ-temple"],
	["yona", "yona-back"],
];
const oneOf = (id: string) => alike.find((it) => it.includes(id))?.[0] ?? id;

test("the theatre has twenty voices, by the names that LARM knows them by", () => {
	const ids = theater.voices.map(({ id }) => id);
	expect(new Set(ids).size).toBe(20);
	for (const id of ids)
		expect(voices[id]).toMatchObject({ voice: id, model: "theater-ja" });
	const former = Object.keys(voices).filter((it) => voices[it]!.former);
	expect(Object.keys(voices)).toEqual([...ids, ...former]);
});

test("whoever speaks has a voice of the theatre's, and in one work no two persons have the same", () => {
	const ids = new Set(theater.voices.map(({ id }) => id));
	for (const [file, { cast, scenes, sound }] of works) {
		const events = scenes.flatMap(({ beats }) =>
			beats.flatMap(({ events }) => events),
		);
		const speak = new Set(
			events.flatMap((it) => (it.do === "say" ? [it.who] : [])),
		);
		const has = new Map([["", sound?.told?.name]]);
		for (const { id, voice } of cast) {
			if (!speak.has(id)) continue;
			const one = oneOf(id);
			expect(has.get(one) ?? voice?.name, `${file} ${id}`).toBe(voice?.name);
			has.set(one, voice?.name);
		}
		for (const [who, voice] of has) {
			if (file === "tales/socrates.json" && who === "socrates")
				expect(voice, `${file} ${who}`).toBe("dandy");
			else expect(ids.has(voice ?? ""), `${file} ${who}`).toBe(true);
		}
		expect(new Set(has.values()).size, file).toBe(has.size);
		// (They are the same in all works, so that these are heard as told by one.)
		expect(has.get(""), file).toBe("young-woman-calm");
	}
});

test.each(works)("%s names its voices and is played as before", (_, work) => {
	expect(check(work, registered).faults).toEqual([]);
});

test("a tale can have all its lines said by its script alone", async () => {
	const { work, out, heard, sounds, chosen } = await voicesAlone(
		"scripts/play/magic-lesson.json",
	);
	expect(sounds).toEqual({});
	expect(out).toBe("verification-reports/sound/magic-lesson");
	const tale = form.parse(await Bun.file(join(root, "../..", work)).json());
	const texts = tale.scenes.flatMap(({ beats }) =>
		beats.flatMap(({ events }) =>
			events.flatMap((it) => ("text" in it ? [it.text] : [])),
		),
	);
	const said = saidIn(tale, heard);
	expect(said.map((it) => it.text)).toEqual(texts);
	for (const { voice } of said) expect(voice.model).toBe("theater-ja");
	expect(chosen.map(({ id }) => id)).toEqual(["", "master", "pupil"]);
});

test("a script is found by its file, and one that has a score is heard with that", async () => {
	const file = join(root, "tales/eight-barrels.json");
	expect(await scoreOf(file)).toBe(await scoreOf("eight-barrels"));
	const alone = await scoreOf(join(root, "tea.json"));
	expect(alone.work).toBe("scripts/play/tea.json");
	await expect(scoreOf("no-such-tale")).rejects.toThrow("name the file");
	await expect(scoreOf("no-such.json")).rejects.toThrow("there is no script");
	const elsewhere = mkdtempSync(join(tmpdir(), "script-"));
	try {
		const same = join(elsewhere, "eight-barrels.json");
		await Bun.write(same, Bun.file(file));
		await expect(scoreOf(same)).rejects.toThrow("another work is called");
	} finally {
		rmSync(elsewhere, { recursive: true });
	}
});

/** A work in which so many people speak, all of them where the others are unless their scene is said. */
const crowd = (
	people: { person: object; scene?: string; voice?: { name: string } }[],
): Work => {
	const scenes = Map.groupBy(
		people.map((it, i) => ({ scene: "here", ...it, id: `p${i}` })),
		({ scene }) => scene,
	);
	return form.parse({
		format: 2,
		title: "",
		seed: 1,
		cast: people.map(({ person, voice }, i) => ({
			id: `p${i}`,
			name: "",
			person: { seed: i + 1, ...person },
			voice,
		})),
		props: [],
		scenes: [...scenes].map(([id, own]) => ({
			id,
			title: "",
			stage: "kitchen",
			time: "day",
			begins: { at: {} },
			beats: own.map(({ id: who }) => ({
				id: `${who}-says`,
				events: [{ id: `${who}-line`, do: "say", who, text: "はい。" }],
			})),
		})),
	});
};
const voicesOf = (work: Work) =>
	cast(work).work.cast.map(({ voice }) => voice?.name);

test("whoever has no voice is given one of their sex and age, and nobody the one that tells", () => {
	const old = { sex: -1, age: 74 };
	expect(
		voicesOf(
			crowd([
				{ person: { sex: 1, age: 24 } },
				{ person: old },
				{ person: { sex: -1, age: 27 } },
			]),
		),
		// (The bright one is about as high as the old one's.)
	).toEqual(["young-man-bright", "older-woman-warm", "young-woman-dry"]);
	const women = voicesOf(
		crowd(Array(9).fill({ person: { sex: -1, age: 18 } })),
	);
	expect(new Set(women).size).toBe(7);
	expect(women).not.toContain(TELLS);
	for (const name of women) expect(name).toContain("woman");
});

test("who has a voice keeps it, and the others are told apart from it", () => {
	const man = { sex: 1, age: 24 };
	const work = crowd([
		{ person: man },
		{ person: man, voice: { name: "young-man-bright" } },
	]);
	expect(voicesOf(work)).toEqual(["young-man-serious", "young-man-bright"]);
	expect(cast(work).chosen.map(({ id }) => id)).toEqual(["p0"]);
});

test("the same face in another scene has the same voice, unless it is a younger one's", () => {
	const at = (age: number, scene: string) => ({
		person: { seed: 7, sex: 1, age },
		scene,
	});
	const [young, later] = voicesOf(crowd([at(30, "then"), at(66, "now")]));
	expect(later).toBe(young);
	const [old, grandson] = voicesOf(crowd([at(66, "then"), at(30, "now")]));
	expect(grandson).not.toBe(old);
	const [one, other] = voicesOf(crowd([at(30, "now"), at(30, "now")]));
	expect(other).not.toBe(one);
});

test("up to twelve years one has the voice of a child, and another one once grown", () => {
	const children = new Map(
		theater.voices
			.filter(({ group }) => group === "children")
			.map(({ id, age }) => [id, age.includes("男の子")]),
	);
	const at = (age: number, sex: number, scene = "here", seed = 7) => ({
		person: { seed, sex, age },
		scene,
	});
	const [girl, boy, youth, woman] = voicesOf(
		crowd([at(6, -1), at(12, 1, "here", 8), at(13, 1, "here", 9), at(40, -1)]),
	);
	expect(children.get(girl!)).toBeFalse();
	expect(children.get(boy!)).toBeTrue();
	for (const grown of [youth, woman]) expect(children.has(grown!)).toBeFalse();
	// The same one, years later.
	const [then, still, now] = voicesOf(
		crowd([at(6, 1, "then"), at(11, 1, "still"), at(30, 1, "now")]),
	);
	expect(children.has(then!)).toBeTrue();
	expect(still).toBe(then);
	expect(children.has(now!)).toBeFalse();
});

test("how high each voice of the theatre's is, is known", () => {
	expect(Object.keys(heights).toSorted()).toEqual(
		theater.voices.map(({ id }) => id).toSorted(),
	);
});

test("of a text without a word nothing is said", async () => {
	const work = crowd([{ person: { sex: 1, age: 30 } }]);
	const [event] = work.scenes[0]!.beats[0]!.events;
	if (event?.do === "say") event.text = "……。";
	const { work: script } = cast(work);
	expect(saidIn(script, writtenIn(script, { steps: {}, wet: [] }))).toEqual([]);
});
