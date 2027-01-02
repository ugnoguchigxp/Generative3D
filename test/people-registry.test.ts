/** People on file (../catalog/people): each may be found by name, and acts as they do in the works. */
import { Database } from "bun:sqlite";
import { describe, expect, test } from "bun:test";
import type { Asked } from "../src/people/asked";
import {
	apart,
	askFor,
	merged,
	type OnFile,
	person,
} from "../scripts/cast/form";
import { gathered, meant } from "../scripts/cast/gather";
import { sifted, twins } from "../scripts/cast/enter";
import { called, type Facts } from "../scripts/cast/facts";
import { assigned, followed } from "../scripts/cast/keep";
import { card, making, told } from "../scripts/cast/make";
import { documentsOf, ranked } from "../scripts/cast/seek";
import { colour, inWords } from "../scripts/cast/words";
import { indexText, textSearch } from "../scripts/notes/search";
import { everybody, named, plain } from "../scripts/cast/store";
import { understood } from "../src/people";
import { misasked } from "../scripts/play/asked";

const all = await everybody();
test("the four Renaissance profiles can be found by period and workshop outfit", () => {
	const artists = [
		"ダビンチ",
		"ミケランジェロ",
		"ラファエロ",
		"ボッティチェリ",
	].map((name) => {
		const found = named(all, name);
		expect(found).toHaveLength(1);
		const actor = found[0]!;
		const usual = askFor(actor);
		expect(usual.age).toBe(Number(actor.usual));
		expect(askFor(actor, usual.age, usual.costume)).toEqual(usual);
		return actor;
	});
	const documents = documentsOf(artists);
	for (const doc of documents) {
		expect(doc.passages.some((line) => line.includes("工房の作業着"))).toBe(
			true,
		);
		expect(doc.details).not.toContain("renaissance.workshop");
	}
	using db = new Database(":memory:");
	indexText(db, documents);
	for (const term of ["ルネサンス", "ルネッサンス", "工房の作業着"]) {
		expect(
			textSearch(db, term, 5)
				.map(({ name }) => name)
				.sort(),
		).toEqual(artists.map(({ id }) => id).sort());
	}
});

test("the painter profiles can be found by movement and portrait details", () => {
	const painters =
		"ゴッホ モネ マネ モリゾ カサット ルノワール ドガ ピサロ セザンヌ"
			.split(" ")
			.map((name) => named(all, name)[0]!);
	using db = new Database(":memory:");
	indexText(db, documentsOf(painters));
	const found = (term: string) =>
		textSearch(db, term, 20)
			.map(({ name }) => name)
			.sort();
	for (const term of [
		"印象派",
		"印象主義",
		"Impressionism",
		"アトリエ",
		"戸外制作",
		"外出着",
	])
		expect(found(term)).toEqual(painters.map(({ id }) => id).sort());
	for (const term of ["ポスト印象派", "後期印象派", "Post-Impressionism"])
		expect(found(term)).toEqual(["paul-cezanne", "vincent-van-gogh"]);
	expect(found("赤ひげ 麦わら帽子")).toEqual(["vincent-van-gogh"]);
	expect(found("睡蓮 ベレー帽")).toEqual(["claude-monet"]);
	expect(found("シルクハット 蝶ネクタイ")).toEqual(["edouard-manet"]);
	expect(found("スミレ")).toEqual(["berthe-morisot"]);
});

test("the Three Kingdoms cast is named and Liu Bei visits in his travelling clothes", () => {
	const cast =
		"孔明 劉備 関羽 張飛 趙雲 曹操 周瑜 孫権 諸葛瑾 黄忠 曹仁 夏侯惇 呂布"
			.split(" ")
			.map((name) => {
				const found = named(all, name);
				expect(found).toHaveLength(1);
				const actor = found[0]!;
				expect(actor.kind).toBe("real");
				expect(askFor(actor).costume).toStartWith("threeKingdoms.");
				return actor;
			});
	expect(new Set(cast.map((p) => p.id)).size).toBe(13);
	const liu = cast[1]!;
	const usual = askFor(liu);
	const visit = askFor(liu, 46);
	expect(usual).toMatchObject({ age: 60, costume: "threeKingdoms.liuBei" });
	expect(visit).toMatchObject({
		seed: usual.seed,
		face: usual.face,
		age: 46,
		costume: "threeKingdoms.liuBeiVisit",
	});
	expect(visit.hair?.hat).toBeUndefined();
	expect(visit.wear?.top).toBeUndefined();
	expect(liu.card?.outfits).toEqual([
		{ label: "三顧の礼", age: 46, costume: "threeKingdoms.liuBeiVisit" },
		{ label: "合戦の鎧", age: 60, costume: "threeKingdoms.liuBeiBattle" },
	]);
});

test("a change of clothes keeps the same person and does not replace the usual look of that age", () => {
	for (const id of [
		"zhang-fei",
		"guan-yu",
		"zhao-yun",
		"huang-zhong",
		"cao-ren",
		"xiahou-dun",
		"lu-bu",
		"liu-bei",
		"cao-cao",
		"sun-quan",
		"zhou-yu",
	]) {
		const actor = all.find((p) => p.id === id)!;
		const usual = askFor(actor);
		const age = usual.age!;
		const battle = usual.costume + "Battle";
		const robe = usual.costume + "Robe";
		const outfits = actor.card!.outfits!;
		const hasRobe = [
			"zhang-fei",
			"guan-yu",
			"zhao-yun",
			"huang-zhong",
			"cao-ren",
			"xiahou-dun",
			"lu-bu",
		].includes(id);
		expect(outfits.filter((o) => o.age === age).map((o) => o.costume)).toEqual(
			hasRobe ? [robe, battle] : [battle],
		);
		for (const costume of hasRobe ? [robe, battle] : [battle]) {
			const chosen = askFor(actor, age, costume);
			expect(chosen.costume).toBe(costume);
			expect(chosen.age).toBe(age);
			expect(chosen.seed).toBe(usual.seed);
			expect(chosen.face).toEqual(usual.face);
			expect(chosen.look).toEqual(usual.look);
			expect(chosen.wear?.over).toBeUndefined();
		}
		expect(askFor(actor, age)).toEqual(usual);
		const changed = person.parse(followed(actor, [{ ...usual, pose: "left" }]));
		expect(askFor(changed, age, battle)).toEqual(askFor(actor, age, battle));
	}
});

const young: OnFile = person.parse({
	id: "some-body",
	names: ["ある・人", "Some Body", "ある"],
	kind: "fiction",
	line: "試験のための人",
	face: "imagined",
	base: { seed: 1, face: { jawWide: 0.2 } },
	variants: { "20": { age: 20, hair: { kind: "bob" } }, "60": { age: 60 } },
	usual: "60",
});

describe("the form", () => {
	test("what is taken apart comes together again, whoever plays", async () => {
		const seeds = Map.groupBy(await gathered(), (it) => it.person.seed);
		expect(seeds.size).toBeGreaterThan(400);
		for (const some of seeds.values()) {
			const { base, over } = apart(some.map((it) => it.person as Asked));
			expect(over.map((it) => merged(base, it))).toEqual(
				some.map((it) => it.person as Asked),
			);
		}
	});
	test("a name that nobody knows is left out, and changes nobody", () => {
		const person = {
			seed: 3,
			age: 40,
			wear: { bottom: "trousers", top: "shirt" },
			look: { hair: "ash" },
		};
		const own = meant(person);
		expect(own).toEqual({ seed: 3, age: 40, wear: { top: "shirt" }, look: {} });
		expect(understood(own)).toEqual(understood(person));
		expect(meant(own)).toBe(own);
	});
	test("an age that is asked for gets the nearest there is", () => {
		expect(askFor(young).age).toBe(60);
		expect(askFor(young, 31)).toEqual({
			seed: 1,
			age: 20,
			face: { jawWide: 0.2 },
			hair: { kind: "bob" },
		});
	});
	test("nobody real goes without sources, or lives after death", () => {
		const real = {
			...young,
			kind: "real",
			living: true,
			profile: "生まれも仕事も分かっている人。",
		};
		expect(person.safeParse(real).success).toBe(false);
		const known = { ...real, sources: ["https://www.wikidata.org/wiki/Q1"] };
		expect(person.safeParse(known).success).toBe(true);
		expect(person.safeParse({ ...known, died: 1900 }).success).toBe(false);
	});
});

describe("who was changed in a work", () => {
	const at = (age: number) => askFor(young, age);
	test("stays as they are while the work has them so", () => {
		expect(followed(young, [at(20), at(60)])).toBeUndefined();
	});
	test("is changed on file at that age, and nowhere else", () => {
		const other = { ...at(60), face: { jawWide: 0.5 } } as Asked;
		const now = person.parse(followed(young, [other]));
		expect(askFor(now, 60)).toEqual(other);
		expect(askFor(now, 20)).toEqual(at(20));
		expect(now.usual).toBe("60");
	});
	test("keeps the look their picture was looked at for", () => {
		const drawn = { ...young, card: {} };
		const other = { ...at(60), pose: "left" } as Asked;
		const now = person.parse(followed(drawn, [other]));
		expect(askFor(now)).toEqual(at(60));
		expect(Object.keys(now.variants).sort()).toEqual(["20", "60", "60b"]);
	});
	test("has both looks when two works differ at the same age", () => {
		const other = { ...at(60), hair: { kind: "bun" } } as Asked;
		const now = person.parse(followed(young, [at(60), other]));
		expect(Object.keys(now.variants).sort()).toEqual(["20", "60", "60b"]);
		expect(merged(now.base, now.variants["60b"]!)).toEqual(other);
	});
});

describe("the parts", () => {
	const other: OnFile = {
		...young,
		id: "somebody-else",
		base: { seed: 2, face: { jawWide: -0.4 } },
		roles: ["tales/a#x", "tales/a#y"],
	};
	const part = (role: string, of: OnFile, more: Asked = {}) => ({
		role,
		person: { ...askFor(of), ...more } as Record<string, unknown>,
	});
	test("stay with whose face was changed, and go to whoever took them", () => {
		const { roles, moved, strangers } = assigned(
			[young, other],
			[
				part("tales/a#x", other, { face: { jawWide: 0.9 } }),
				part("tales/a#y", young, { pose: "left" }),
				part("tales/b#z", young),
			],
		);
		expect(roles).toEqual(
			new Map([
				["somebody-else", ["tales/a#x"]],
				["some-body", ["tales/a#y", "tales/b#z"]],
			]),
		);
		expect(moved).toHaveLength(2);
		expect(strangers).toEqual([]);
	});
	test("of somebody not on file are told of, though the number is the same", () => {
		const { roles, gone, strangers } = assigned(
			[young, other],
			[part("tales/a#x", young, { face: { jawWide: 0.9 } })],
		);
		expect(roles.size).toBe(0);
		expect(strangers).toEqual([{ role: "tales/a#x", from: "somebody-else" }]);
		expect(gone).toEqual([{ role: "tales/a#y", from: "somebody-else" }]);
	});
});

describe("nobody", () => {
	const as = (id: string, over: Partial<OnFile>) =>
		({
			...young,
			id,
			names: [id],
			base: { seed: id.length },
			...over,
		}) as OnFile;
	test("is on file twice", () => expect(twins(all)).toEqual([]));
	test("is told of twice without being noticed", () => {
		const page = { sources: ["https://www.wikidata.org/wiki/Q1"] };
		expect(twins([as("a", page), as("bb", page)])).toEqual([
			{ why: "同じ Wikidata", ids: ["a", "bb"] },
		]);
		const same = { base: { seed: 7, face: { jawWide: 0.1 } } };
		expect(twins([as("a", same), as("bb", same)])).toEqual([
			{ why: "同じ顔", ids: ["a", "bb"] },
		]);
		const name = { names: ["アルキメデス"] };
		expect(twins([as("a", { ...name, kind: "real" }), as("bb", name)])).toEqual(
			[{ why: "同じ名前", ids: ["a", "bb"] }],
		);
		// Two students of two works are two people.
		expect(twins([as("a", name), as("bb", name)])).toEqual([]);
	});
});

describe("a life", () => {
	const poet = {
		...young,
		id: "a-poet",
		kind: "real",
		profile: "海辺の町に生まれた詩人。旅をして書いた。",
		born: 1900,
		roles: ["tales/a#poet"],
		base: { sex: -1, wear: { top: "kimono", topColour: "#8c3f3c" } },
		variants: { 30: { hair: { kind: "bun", hat: "strawHat" } } },
		usual: "30",
	} as OnFile;
	test("is embedded one matter at a time, in words and without the numbers", () => {
		expect(documentsOf([poet])).toEqual([
			{
				name: "a-poet",
				source: "catalog/people/a-poet.json",
				title: "ある・人、Some Body、ある",
				about: "試験のための人",
				details:
					"海辺の町に生まれた詩人。旅をして書いた。\n女性、1900年生まれ\nおだんご、麦わら帽子\n赤い着物\ntales/a#poet",
				passages: [
					"試験のための人\n海辺の町に生まれた詩人。旅をして書いた。",
					"海辺の町に生まれた詩人。",
					"旅をして書いた。",
					"試験のための人\n女性、1900年生まれ",
					"女性。髪: おだんご、麦わら帽子",
					"女性。服: 赤い着物",
				],
			},
		]);
	});
	test("goes into the index once, however often it is made", () => {
		using db = new Database(":memory:");
		const count = (table: string) =>
			db.query<{ n: number }, []>(`SELECT count(*) AS n FROM ${table}`).get()!
				.n;
		indexText(db, documentsOf([poet, young]));
		const before = [count("parts"), count("passages")];
		indexText(db, documentsOf([poet, young]));
		indexText(db, documentsOf([{ ...poet, line: "別の説明" }, young]));
		expect(before[0]).toBe(2);
		expect([count("parts"), count("passages")]).toEqual(before);
	});
	test("or a part of a work without one is found by words", () => {
		using db = new Database(":memory:");
		indexText(db, documentsOf([poet, young]));
		const found = (query: string) =>
			textSearch(db, query, 5).map(({ name }) => name);
		expect(found("着物 詩人")).toEqual(["a-poet"]);
		expect(found("麦わら帽子")).toEqual(["a-poet"]);
		expect(found("Some Body").sort()).toEqual(["a-poet", young.id]);
		expect(found("tales/a#poet")).toEqual(["a-poet"]);
		expect(found("消防")).toEqual([]);
	});
	test("is told with what is seen of somebody and when they lived", () => {
		const { who, face, hair, clothes } = inWords({
			...young,
			region: "west",
			born: -300,
			died: -240,
			base: {
				sex: -1,
				look: { beard: "circle", hair: "white" },
				hair: { bald: "horseshoe" },
				wear: { glasses: "round", necklace: "none" },
			},
			card: {
				looks: {
					traits: {
						length: { level: "veryHigh", importance: "main" },
						noseWidth: { level: "low", importance: "main" },
						jaw: "high",
					},
				},
			},
		});
		expect(who).toBe(
			"女性、欧米、紀元前300年生まれ、紀元前240年没、口ひげとあごひげ、眼鏡（丸めがね）、はげ頭",
		);
		expect(face).toBe("面長、鼻が細い、口ひげとあごひげ、眼鏡（丸めがね）");
		expect(hair).toBe("白髪、はげ頭");
		expect(clothes).toBe("");
	});
	test("has colours by the name one asks for", () => {
		expect(
			[
				"#8c3f3c",
				"#f4f1ea",
				"#1f1c1c",
				"#24324f",
				"#35504a",
				"#6f7478",
				"#7a5a3a",
			].map((it) => colour(it)),
		).toEqual(["赤い", "白い", "黒い", "紺色の", "緑の", "灰色の", "茶色の"]);
		expect(colour(undefined)).toBeUndefined();
	});
	test("that is found in both ways comes before one found in one", () => {
		const as = (...names: string[]) =>
			names.map((name) => ({ name, source: "", title: "" }));
		expect(ranked([as("a", "b", "c"), as("c", "d")], 3)).toEqual([
			"c",
			"a",
			"b",
		]);
	});
});

const written = {
	id: "a-writer",
	region: "west",
	line: "試験のための作家",
	profile:
		"海辺の町に生まれ、働きながら書いた作家。長い旅の話で知られ、のちに若い書き手を育てた。",
	face: "photo",
	blend: "southEuropean",
	costume: "today.office",
	looks: {
		age: 40,
		sex: "man",
		traits: {
			length: { level: "veryHigh", importance: "main" },
			noseLength: "veryHigh",
		},
	},
	hair: { kind: "sidePart" },
	wear: {
		top: "shirt",
		topColour: "#ffffff",
		over: "none",
		bottom: "straight",
	},
};
const facts: Facts = {
	asked: "en:A Writer",
	qid: "Q1",
	names: ["A Writer", "A. Writer"],
	born: 1900,
	died: 1970,
	dead: true,
	human: true,
	intro: "",
	sources: ["https://www.wikidata.org/wiki/Q1"],
};
describe("a card", () => {
	test("gives the features that the search found, and those written over them", async () => {
		const make = await making();
		const kindsOf = (it: OnFile) => askFor(it).kinds ?? {};
		const found = kindsOf(make(card.parse(written), facts));
		expect(Object.keys(found).length).toBeGreaterThan(1);
		const over = { kinds: { ears: "pointed" } };
		const now = kindsOf(make(card.parse({ ...written, over }), facts));
		expect(now).toEqual({ ...found, ears: "pointed" });
	});
	test("puts right what Wikidata has wrong", () => {
		const it = card.parse({ ...written, name: "作家", born: 1901, died: null });
		const { names, born, died, living } = told(it, facts);
		expect(names).toEqual(["作家", "A Writer", "A. Writer"]);
		expect([born, died, living]).toEqual([1901, undefined, false]);
	});
	test("a younger outfit can change facial hair and lines without changing the usual portrait", async () => {
		const make = await making();
		const early = {
			age: 23,
			label: "若い頃",
			costume: "jidaigeki.ashigaru",
			look: { beard: "none", foreheadLines: 0 },
		};
		const makeWith = (outfit: typeof early) =>
			make(
				card.parse({
					...written,
					over: {
						look: { beard: "goatee", foreheadLines: 0.6, brow: "short" },
					},
					outfits: [outfit],
				}),
				facts,
			);
		const actor = makeWith(early);
		expect(askFor(actor, 23).look).toMatchObject({
			...early.look,
			brow: "short",
		});
		expect(askFor(actor).look).toMatchObject({
			beard: "goatee",
			foreheadLines: 0.6,
		});
		expect(() =>
			makeWith({ ...early, look: { ...early.look, beard: "unknown" } }),
		).toThrow("look.beard");
	});
	test("is of one person: made, told anew, or refused", () => {
		const { base, variants, usual } = young;
		const it = card.parse(written);
		const was = person.parse({ ...told(it, facts), base, variants, usual });
		const by = new Map([
			["a-writer", facts],
			["same-writer", facts],
		]);
		const of = (cards: unknown[], all: OnFile[], more = {}) => {
			const { same, retold, fresh, wrong } = sifted(cards, all, by, more);
			return [same, retold, fresh, wrong].map(({ length }) => length);
		};
		expect(of([written], [])).toEqual([0, 0, 1, 0]);
		expect(of([written], [was])).toEqual([1, 0, 0, 0]);
		expect(of([written], [was], { again: true })).toEqual([0, 0, 1, 0]);
		const { retold } = sifted([{ ...written, names: ["書き手"] }], [was], by);
		expect(retold).toEqual([{ ...was, names: [...was.names, "書き手"] }]);
		// Somebody's own work is not written over, and nobody is there twice.
		const { card: _, ...handmade } = was;
		expect(of([written], [handmade])).toEqual([0, 0, 0, 1]);
		expect(of([written], [handmade], { force: true })).toEqual([0, 0, 1, 0]);
		expect(of([written], [{ ...was, roles: ["tales/a#x"] }])[3]).toBe(1);
		expect(of([written, written], [])).toEqual([0, 0, 1, 1]);
		expect(of([{ ...written, id: "same-writer" }], [was])[3]).toBe(1);
		expect(of([{ ...written, id: "nobody-knows" }], [])[3]).toBe(1);
	});
	test("of a myth needs no facts, but names", () => {
		const myth = { ...written, id: "a-giant", kind: "legend" };
		const of = (it: object) => sifted([it], [], new Map());
		expect(of(myth).wrong).toHaveLength(1);
		expect(of({ ...myth, names: ["巨人"] }).fresh).toHaveLength(1);
		const sources = ["https://example.org/edda"];
		expect(
			told(card.parse({ ...myth, names: ["巨人"], sources })).sources,
		).toEqual(sources);
	});
	test("says so when hair or clothes stand where they would be lost", () => {
		const said = card.shape.over.safeParse({ wear: { glasses: "round" } });
		expect(said.success).toBe(false);
		expect(card.shape.over.parse({ look: { brow: "thin" } })).toEqual({
			look: { brow: "thin" },
		});
	});
});

describe("a name", () => {
	test("typed carelessly is not taken over, unless it is the title itself", () => {
		expect(
			called([
				"王貞治",
				"Sadaharu Oh",
				"王",
				"世界の王",
				"oh s.",
				"Oh, Sadaharu",
			]),
		).toEqual(["王貞治", "Sadaharu Oh", "世界の王"]);
		expect(called(["王", "Catherine, Princess of Wales"])).toHaveLength(2);
	});
	test("is found however it is written", () => {
		for (const name of [
			"ある人",
			"ある 人さん",
			"some body",
			"ＳＯＭＥ　ＢＯＤＹ",
		])
			expect(named([young], name)).toEqual([young]);
	});
	test("that is only like another finds nobody", () => {
		for (const name of ["あるひと", "Some", "人", " "])
			expect(named([young], name)).toEqual([]);
	});
});

test("everybody on file can be played, and is on file once", () => {
	expect(all.length).toBeGreaterThan(0);
	for (const it of all)
		for (const [age, over] of Object.entries(it.variants))
			expect([
				it.id,
				age,
				misasked(merged(it.base, over) as Record<string, unknown>),
			]).toEqual([it.id, age, []]);
	const pages = all.flatMap((it) =>
		(it.sources ?? []).filter((s) => s.includes("wikidata.org")),
	);
	expect(new Set(pages).size).toBe(pages.length);
	const first = all
		.filter((it) => it.kind === "real")
		.map((it) => plain(it.names[0]!));
	expect(new Set(first).size).toBe(first.length);
});
