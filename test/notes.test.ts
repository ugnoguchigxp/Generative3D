/** Every note of a model (../catalog, docs/catalog.md) has the form that they all have, names what there is, and its example can be played. */
import { expect, test } from "bun:test";
import { join } from "node:path";
import {
	block,
	faultsIn,
	inWorks,
	misfits,
	momentsOf,
	putBack,
	takenOut,
	tried,
} from "../scripts/notes/example";
import {
	claimsOf,
	lacks,
	onceShown,
	unnumbered,
} from "../scripts/notes/claims";
import { doneWith } from "../scripts/notes/uses";
import { draftOf } from "../scripts/notes/draft";
import { fromNote } from "../scripts/notes/documents";
import { drawnOf } from "../scripts/notes/draw";
import { faultsOf, hintsOf } from "../scripts/notes/faults";
import { guidesOf, runsOf } from "../scripts/notes/guides";
import {
	fixturesOf,
	editionOf,
	factsOf,
	fileOf,
	filesOf,
	foundBy,
	kinds,
	known,
	like,
	movesAlone,
	namedIn,
	noted,
	shownOf,
	wardrobeOf,
	wordsIn,
} from "../scripts/notes/known";
import { lookAt, lookThere, unseen } from "../scripts/notes/look";
import { besideOf, hashOf } from "../scripts/notes/sources";
import { wayFaults, waysOf } from "../scripts/notes/ways";

const read = (name: string) =>
	Bun.file(join(import.meta.dir, `../catalog/${name}.md`)).text();

test.each(noted())("the note of %s is as a note has to be", async (name) => {
	expect(await faultsOf(name, await read(name))).toEqual([]);
	expect(factsOf(name)).not.toEqual([]);
});

test("the Three Kingdoms wardrobe has one searchable row per costume and a playable example", async () => {
	const name = "people/worlds/three-kingdoms";
	const world = wardrobeOf(name)!;
	const note = await read(name);
	const [, ...rows] = fromNote(name, note).passages;
	const values = rows.map((row) =>
		row.split("\n").at(-1)!.split("|")[1]!.trim(),
	);
	expect(values.sort()).toEqual(
		world.roles.map((role) => world.name + "." + role.name).sort(),
	);
	expect(filesOf(name)).toContain("src/people/worlds/han-hats.ts");
	expect(filesOf(name)).toContain("src/people/worlds/han-finishes.ts");
	expect(hintsOf(name, note)).toEqual([]);
	expect(wardrobeOf("people/worlds/han-hats")).toBeUndefined();
	const draft = draftOf(name);
	const example = JSON.parse(block(draft, "json")!);
	expect(example.cast[0].person.costume).toBe(world.name);
	expect((await tried(example)).faults).toEqual([]);
});

test("an episode note identifies its source and chapter or scene", async () => {
	const tale = "scenes/tale-mendeleev-six-into-one";
	const film = "scenes/film-carry-the-one-chapter-1";
	const wrongTale = (await read(tale)).replaceAll("`six-into-one`", "`later`");
	const wrongFilm = (await read(film)).replace("第1章", "第2章");
	expect(await faultsOf(tale, wrongTale)).toEqual([
		"「出典と確認」に原本と対象の場面・章がありません: scripts/play/tales/mendeleev.json",
	]);
	expect(await faultsOf(film, wrongFilm)).toEqual([
		"「出典と確認」に原本と対象の場面・章がありません: works/carry-the-one/episode.json",
	]);
});
/** A note as one has to be, that stays as it is here whatever becomes of those in the catalog. */
const sound = (name: string, example: string, where: string) => `# 橋

水路に架かる鋼の橋。

- 使える所: ${where}
- 別名: 跳ね橋
- 向く: 船を通す場面
- 向かない: 石の橋は \`stages/stone-bridge\`
- 置き方: 左岸の \`left-bank\`。[立ち位置](../../docs/grounds.md)
- 近い物: \`stages/dutch-canal\`

${example}
<!-- 確かめた版 ${editionOf(name)} -->
`;
const bridge = "stages/bascule-bridge";
const script = {
	format: 2,
	title: "橋",
	seed: 1,
	cast: [{ id: "ann", name: "アン", person: { seed: 1, sex: 0, age: 30 } }],
	props: [],
	stages: { canal: { name: "水路", like: "bascule-bridge" } },
	scenes: [
		{
			id: "s1",
			title: "水路",
			stage: "canal",
			time: "day",
			begins: { at: { ann: "left-bank" } },
			beats: [{ id: "b1", events: [{ id: "e1", do: "wait", long: "long" }] }],
		},
	],
};
const good = sound(
	bridge,
	`\`\`\`json\n${JSON.stringify(script)}\n\`\`\`\n`,
	"JSON の台本",
);
test("a note that has gone wrong is told of", async () => {
	const after = (was: string, is: string) => {
		expect(good).toContain(was);
		return faultsOf(bridge, good.replace(was, is));
	};
	expect(await faultsOf(bridge, good)).toEqual([]);
	expect(await after("- 別名:", "- ほか:")).toEqual(["「別名」がありません"]);
	expect(await after("stages/dutch-canal", "stages/no-canal")).toEqual([
		"指す物がありません: stages/no-canal",
	]);
	expect(await after("docs/grounds.md", "docs/no-grounds.md")).toEqual([
		"リンク先がありません: ../../docs/no-grounds.md",
	]);
	expect(await after("`left-bank`", '`"at": 0`')).toEqual([
		'台本や関数の書き方は、例と変え方だけに書きます: "at": 0',
	]);
	expect((await after('"left-bank"', '"nowhere"'))[0]).toContain("nowhere");
	expect(await faultsOf("stages/nowhere", "")).toEqual([
		"この名前の物がありません: stages/nowhere",
	]);
	expect(await faultsOf("things/chest", "")).toEqual([
		"台本から使える物です。catalog/props/chest.md に書きます",
	]);
});
test("what is only written in scripts, or tells of the writer, has no place above the example", async () => {
	const said = (it: string) =>
		faultsOf(bridge, good.replace("船を通す場面", `船を通す場面。${it}`));
	expect((await said("`turn-on` にする"))[0]).toContain("turn-on");
	expect((await said("絵で確かめた"))[0]).toContain("確かめた");
	expect((await said("〔だれが〕"))[0]).toContain("〔〕");
	expect(await said("`left-bank` に立つ")).toEqual([]);
	expect((await said("`tub` を使う"))[0]).toContain("props/tub");
	expect((await said("1.3秒の絵のとおり"))[0]).toContain("秒");
	expect((await said("`chest` で撮る"))[0]).toContain("胸まで");
});
test("a beat that nobody chose a picture for is told of", async () => {
	const { scenes } = script;
	const after = async (
		stage: string,
		events: readonly object[],
		at: string,
	) => {
		const json = JSON.stringify({
			...script,
			scenes: [
				{
					...scenes[0]!,
					stage,
					seen: "as-film",
					begins: { at: { ann: at } },
					beats: [{ id: "b1", events }],
				},
			],
		});
		return faultsOf(bridge, good.replace(block(good, "json")!, `${json}\n`));
	};
	const wait = { id: "e1", do: "wait", long: "long" };
	const shot = { id: "e2", do: "shot", on: "ann", size: "whole" };
	expect(await after("canal", [shot, wait], "left-bank")).toEqual([]);
	expect(await after("canal", [wait], "left-bank")).toEqual([
		expect.stringContaining("例の b1 に shot がありません"),
	]);
});
test("a draft has an example that runs, and is a note once its gaps are filled", async () => {
	for (const name of ["stages/old-house", "props/shovel", "props/kettle"]) {
		const draft = draftOf(name);
		const { faults, beats } = await tried(JSON.parse(block(draft, "json")!));
		expect(faults).toEqual([]);
		expect(beats.length).toBeGreaterThan(1);
		expect(await faultsOf(name, draft)).toEqual([
			expect.stringContaining("〔〕がまだ"),
		]);
		expect(await faultsOf(name, draft.replace(/〔[^〕]*〕/g, "橋"))).toEqual(
			[],
		);
	}
	expect(block(draftOf("props/shovel"), "json")).toContain('"how": "dig"');
	const light = draftOf("props/crownscale");
	expect(light).not.toContain("```");
	expect(light).toContain("| `swap` |");
	expect(light).toContain("これは `right`");
});
test("each sentence of a note is a claim of its own, but for the words that it is found by", () => {
	const more = good.replace(
		"\n<!-- 確かめた版",
		"\n- 夜にする: `time` を `night` にする\n\n<!-- 確かめた版",
	);
	const claims = claimsOf(more.replace("船を通す場面", "船を通す。夜の川。"));
	expect(claims.map((it) => it.of)).toEqual([
		"見た目",
		"向く",
		"向く",
		"向かない",
		"置き方",
		"置き方",
		"近い物",
		"変え方",
	]);
	expect(claims[2]!.text).toBe("夜の川。");
	const told = claimsOf(
		"# 橋\n\n石の橋。\n二つ目の行。\n\n次の段落。\n\n- 向く: 川\n",
	);
	expect(told.map((it) => it.of)).toEqual([
		"見た目",
		"見た目",
		"見た目",
		"向く",
	]);
	const table =
		"\n| 値 `top` | 姿 |\n| --- | --- |\n| 値 `top` が `oak` | 茶 |\n";
	expect(claimsOf(table).map((it) => it.text)).toEqual([
		"| 値 `top` が `oak` | 茶 |",
	]);
});
test("a model that no script can name has an example that is a part of a work in JSON", async () => {
	const draft = draftOf("things/bench");
	expect(draft).toContain(`- 使える所: ${inWorks}\n`);
	const faultsWith = async (from: string, to: string) => {
		const file = await takenOut("things/bench", draft.replace(from, to));
		expect(file).toBe("verification-reports/notes/things-bench/main.json");
		return misfits(file!);
	};
	expect(await faultsWith("", "")).toEqual([]);
	for (const [from, to, why] of [
		["scene.add", "scen.add", "「scen」という名前がありません"],
		['["bench", {}]', '["bench", { "colour": 1 }]', "'colour' does not exist"],
		["things/bench", "things/bank", "Cannot find module"],
	] as const)
		expect((await faultsWith(from, to)).join()).toContain(why);
	// What another work has in JSON is no file that the check of types knows.
	const needs = '"needs": {';
	const track = (name: string) =>
		`${needs} "../../works/horse-in-motion/track": ["${name}"],`;
	expect(await faultsWith(needs, track("apparatus"))).toEqual([]);
	expect((await faultsWith(needs, track("rack"))).join()).toContain(
		"works/horse-in-motion/track は「rack」を出しません",
	);
});
test("what showed a sentence stays beside it when it is put in other words", () => {
	const gone = new Map([
		["- 【置き方】広場の `tower` に置くと、全体が入る", "props-mug-look 3.8秒"],
		["- 【撮り方】膝までの寄りで全体が入る", "props-mug-look 6.3秒"],
	]);
	expect(
		onceShown("- 【置き方】広場の `tower` に置くと、全体が正面から入る", gone),
	).toContain("〔前の文の裏: props-mug-look 3.8秒 ");
	expect(onceShown("- 【置き方】机の上に載せる", gone)).toBeUndefined();
	expect(onceShown("- 【注意】膝までの寄りで全体が入る", gone)).toBeUndefined();
});
test("what showed a line of a manual stays when that line moves", () => {
	const at = (line: number) =>
		unnumbered(`- 【docs の説明】docs/things.md:${line} | \`kettle\` やかん |`);
	expect(at(64)).toBe(at(69));
	expect(unnumbered("- 【注意】9:30 に始まる")).toBe("- 【注意】9:30 に始まる");
});

test("what the facts say needs no picture, if they do say it", () => {
	const facts = "大きさ: 高さ 0.24 m";
	expect(lacks("事実の「高さ 0.24 m」", false, facts)).toBeUndefined();
	expect(lacks("事実の「高さ 2 m」", false, facts)).toContain("という文は無い");
	expect(lacks("高さは事実で見た", false, facts)).toContain("絵か台本の場所");
	expect(lacks("--find=混ぜる で mixeddish", false, facts)).toBeUndefined();
});

test("what scripts do with a thing is counted, and not how often it is seen", () => {
	const shot = (on: string) => ({ do: "shot", on });
	const lifts = { do: "pickUp", who: "ann", what: "it" };
	const beats = [[shot("it"), lifts], [shot("it")], [shot("ann")]].map(
		(events, i) => ({ id: `b${i + 1}`, events }),
	);
	const script = JSON.stringify({
		props: [{ id: "it", prop: "letter" }],
		scenes: [
			{ beats: [...beats, { events: [{ ...lifts, do: "use", how: "show" }] }] },
		],
	});
	expect(doneWith("letter", [script, script])).toEqual([
		["pickUp", 2],
		["use show", 2],
	]);
	expect(draftOf("props/letter")).not.toContain('"on": "it", "size"');
});
test("the facts tell what the guides say, how long it goes on, and what is like it", () => {
	const facts = factsOf("props/crownscale").join("\n");
	expect(facts).toContain("docs/play.md:");
	expect(facts).toContain("one 3.5秒");
	expect(facts).toContain("wreathscale");
	expect(runsOf("chest")).toEqual([]);
	expect(
		namedIn(bridge, "`props/boat` と `stages/bascule-bridge` と `props/boat`"),
	).toEqual([expect.stringContaining("props/boat: ")]);
});
test("an example that is not in JSON is none", async () => {
	const name = "things/keyboard";
	const code = `\`\`\`ts
import { keyboard } from "../../src/things/keyboard";
scene.add(keyboard({ like: "flat" }));
\`\`\`
`;
	const note = sound(name, code, inWorks);
	expect((await faultsOf(name, note)).join()).toContain("例がありません");
});
test("what is wrong with an example is read as it is written for agents, and for people", () => {
	const [file, wrong] = ["out/main.ts", "Property 'y' does not exist."];
	for (const said of [
		(it: string) =>
			`<error file="${it}" line="2" column="7" code="TS2339">\n${wrong}\n<source>`,
		(it: string) => `${it}(2,7): error TS2339: ${wrong}`,
	]) {
		const all = `${said("src/other.ts")}\n${said(file)}\nFound 2 errors`;
		expect(faultsIn(all, file).join()).toEndWith(wrong);
		expect(faultsIn(all, file)).toHaveLength(1);
	}
});
test("a script that was changed goes back into its note, and nothing else there changes", () => {
	const changed = block(good, "json")!.replace("水路", "運河");
	expect(putBack(good, `${changed}\n`)).toBe(
		good.replace(block(good, "json")!, changed),
	);
});
test("a note that was written for a model before it changed is to be read again", () => {
	const old = good.replace(/確かめた版 \S+/, "確かめた版 0");
	expect(hintsOf(bridge, old).join()).toContain("読み直して");
	expect(hintsOf(bridge, good).join()).not.toContain("読み直して");
});
test("the version of a model takes in what it is made of, and not what all have", () => {
	const made = (name: string) => filesOf(name).join(" ");
	expect(made(bridge)).toContain("src/algorithms/bridge/deck.ts");
	expect(made("stages/waterfall")).toContain("src/stages/waterfalls/gorge.ts");
	expect(made("props/boat")).toContain("src/algorithms/boat/hull.ts");
	expect(made("props/podium")).toContain("podium-ring.glb");
	expect(made("props/chest")).toBe("src/things/chest.ts src/things/kit/box.ts");
	const none = kinds.flatMap((kind) =>
		Object.keys(known[kind]).filter((it) => !filesOf(`${kind}/${it}`).length),
	);
	// All are out of the box of household things that all have.
	expect(none).toEqual([
		"milk",
		"coffee-tin",
		"groceries",
		"small-thing",
		"toy",
		"pan",
		"handbag",
		"armful",
		"appliance",
		"furnishing",
		"shelves",
		"kitchenette",
		"worksite",
		"oldstore",
		"lanterns",
		"wallthing",
		"tabletop",
		"camp",
		"studiogear",
	]);
});
for (const [name, value] of [
	["props/boat"],
	["props/chest"],
	["props/kettle", "stuff"],
	["props/boat", "rig"],
	["props/laptop", "open"],
	["stages/waterfall"],
	["stages/waterfall", "falls"],
	["spells/ice"],
] as const)
	test(`a script that shows ${name} ${value ?? "from all sides"} can be played as it is`, async () => {
		const { faults, events } = await tried(lookAt(name, value));
		expect(faults).toEqual([]);
		expect(events.length).toBeGreaterThan(1);
	});
test("what opens is seen open, and what is built in has no script of its own", () => {
	expect(JSON.stringify(lookAt("props/chest"))).toContain('"open"');
	expect(JSON.stringify(lookAt("props/unseenlines", "does"))).toContain(
		"comeOpen",
	);
	const phone = lookAt("props/flip-phone");
	expect(JSON.stringify(phone)).toContain('"how":"open"');
	expect(unseen("props/flip-phone", phone)).toEqual(["pickUp"]);
	expect(JSON.stringify(lookAt("props/boat", "rig"))).toContain(
		'"kind":"sail"',
	);
	expect(lookAt("props/boat", "nothing")).toBeUndefined();
	expect(lookAt("props/tap")).toBeUndefined();
});
test("what is built in is found, though a room has it only if one asks for it", () => {
	expect(fixturesOf("room-door")).toEqual([
		{ stage: "room（entrance swing）", fixture: "door" },
	]);
	expect(fixturesOf("tap")).toEqual([{ stage: "kitchen", fixture: "tap" }]);
	expect(fixturesOf("toggle").map((it) => it.stage)).not.toContain(
		"room（entrance swing）",
	);
});

test("what goes on for long is seen until it ends, and what is soon over is not looked at for as long", async () => {
	const last = async (name: string) =>
		Math.max(...momentsOf((await tried(lookAt(name))).events));
	const teaches = runsOf("fixchart").find((it) => it.kind === "teaches")!;
	expect(teaches.seconds).toBeGreaterThan(25);
	expect(await last("props/fixchart")).toBeGreaterThan(12.5 + teaches.seconds);
	expect(await last("props/unseenlines")).toBeLessThan(25);
	expect(momentsOf([])).toEqual([0]);
});
test("a thing is shown where works have it, and in a room if none does", async () => {
	const stages = async (name: string) => {
		const look = lookThere(name)!;
		expect((await tried(look)).faults).toEqual([]);
		return JSON.stringify(look);
	};
	expect(await stages("props/fixchart")).toContain('"like":"ship-bridge"');
	const alone = Object.keys(known.props).find(
		(it) => !shownOf(it).at && movesAlone(`props/${it}`),
	)!;
	expect(await stages(`props/${alone}`)).toContain('"it":"floor-middle"');
	expect(lookThere("props/tap")).toBeUndefined();
});
test("what a row of a manual sends its reader on to is told of as well", () => {
	const told = guidesOf("bow").map((it) => it.text);
	expect(told).toContain("### 弓");
});
const near = (more: string) =>
	`# 弓\n\n木の弓。\n\n- 向かない: 人形は \`props/bowdoll\`\n${more}`;
test("what this is not for may tell of all else there is, but nothing is told of twice", () => {
	const twice = "- 近い物: 人形が射る `props/bowdoll`\n";
	expect(hintsOf("props/bow", near(twice)).join()).toContain("両方");
	expect(hintsOf("props/bow", near("")).join()).not.toContain("両方");
});
test("there are no pictures of what was never drawn", () => {
	const file = "verification-reports/notes/never-drawn.json";
	expect(drawnOf(file, "props/chest")).toBeUndefined();
});
test("of many words it is told which find a note as what it is, and not as what it is not", () => {
	const words = ["ボート", "ゴンドラ", "Rowboat"];
	const found = wordsIn("props/boat", words).filter((it) => it.found);
	expect(found.map((it) => it.word)).toEqual(["ボート", "Rowboat"]);
});
test("a word finds what is that, and tells apart what is only beside it", () => {
	const found = foundBy("ゴンドラ").join("\n");
	expect(found).toMatch(
		/ほかの物として挙げている（\d+）:(\n {2}.+)*\n {2}props\/boat/,
	);
	expect(found).not.toContain("この物だと言っている");
	expect(foundBy("hubble").join("\n")).toContain("models/rockets/hubble");
});
test("what is called just that comes before all that only has the word", () => {
	for (const [word, name] of [
		["箱", "props/chest"],
		["水がめ", "props/waterjar"],
		["ランプ", "props/handlamp"],
	] as const) {
		const found = foundBy(word).slice(1, 4).join("\n");
		expect(found).toContain(`  ${name}: `);
	}
});
test("what has no note yet is found by its Japanese name, by all of several words, and by what one may choose of it", () => {
	expect(foundBy("やかん").join("\n")).toContain("props/kettle");
	expect(foundBy("開く 箱").join("\n")).toContain("props/chest");
	expect(foundBy("無い言葉 やかん").join("\n")).toContain("「やかん」だけで");
	expect(foundBy("水がめ ろば しっぽ").join("\n")).toContain(
		"props/packdonkey",
	);
	expect(foundBy("yakata").join("\n")).toContain(
		"props/boat（説明文あり） の値 kind",
	);
	// (However many more there come to be: what is a drawbridge comes before what is only seen beside one.)
	expect(foundBy("跳ね橋").join("\n")).toMatch(
		/この物だと言っている（\d+）:\n(?: {2}.*\n)*? {2}stages\/bascule-bridge.*\n(?: {2}.*\n)*説明文が、使う場面に挙げている（\d+）:\n(?: {2}.*\n)*? {2}props\/boat/,
	);
	expect(like("props/kettel")).toContain("props/kettle");
});
test("a prop that only moves of itself needs neither an example nor what it is not for", async () => {
	const name = "props/unseenlines";
	expect(movesAlone(name)).toBe(true);
	expect(movesAlone("props/chest")).toBe(false);
	const light = good
		.replace(/- (?:向かない|近い物): .*\n/g, "")
		.replace(/```json[\s\S]*```\n/, "");
	expect(await faultsOf(name, light)).toEqual([]);
	expect(await faultsOf(name, light.replace("- 向く:", "- ほか:"))).toEqual([
		"「向く」がありません",
	]);
});

test("a way to change an example is made of it as it is told, and tried", async () => {
	const good = await read("props/horse");
	const example = block(good, "json")!;
	const ways = (line: string) =>
		`# 馬\n\n\`\`\`json\n${example}\`\`\`\n\n- ${line}\n`;
	const valuesOf = (line: string) =>
		waysOf("props/horse", ways(line))[0]!.script?.props?.find(
			(it) => it.prop === "horse",
		)?.values;
	const own = JSON.parse(example).props.find(
		(it: { prop: string }) => it.prop === "horse",
	).values;
	expect(valuesOf('子馬: `values` に `"age": 0.1` を足す')).toEqual({
		...own,
		age: 0.1,
	});
	expect(valuesOf("鞍: `values` の `tack` を `saddle` にする")).toEqual({
		...own,
		tack: "saddle",
	});
	expect(valuesOf('鞍を消す: `values` を `{ "tack": "none" }` にする')).toEqual(
		{
			tack: "none",
		},
	);
	expect(valuesOf("初めの馬: `values` を消す")).toEqual({});
	// What is more than other values has to be made by hand.
	expect(valuesOf('立たせる: `b1` を消し、`"age": 1` を足す')).toBeUndefined();
	expect(
		wayFaults("props/horse", ways("鞍: `values` の `tack` を `sofa` にする")),
	).toEqual([expect.stringContaining("変え方「鞍」を例に当てると")]);
});

test("an example without what works do with it most is told of, and a place without its stage", () => {
	const note = (place: string, how: string) =>
		`# 紙\n\n見た目。\n\n- 置き方: ${place}\n\n\`\`\`json\n${JSON.stringify({
			props: [{ id: "it", prop: "letter" }],
			scenes: [{ beats: [{ events: [{ do: "use", what: "it", how }] }] }],
		})}\n\`\`\`\n`;
	const hints = (place: string, how = "write") =>
		hintsOf("props/letter", note(place, how)).join("\n");
	expect(hints("`stages/room` の `floor-middle`")).toBe("");
	expect(hints("`stages/room` の `floor-middle`", "stow")).toContain(
		"一番多い使い方（use write",
	);
	expect(hints("部屋の `floor-middle`")).toContain("どの舞台の場所か");
	expect(hints("`stages/room` の `behind-the-middle`")).toContain("奥行き9 m");
	expect(
		hints("`stages/room`（机無し、奥行き10 m）の `behind-the-middle`"),
	).toBe("");
});
test("a part of a work is known by its name in JSON as well, and is another one once what it needs is", async () => {
	const name = "works/island-harvest/kitchen";
	expect(fileOf(name)).toBe(`${name}.json`);
	expect(factsOf(name)).toContain(`作り元: ${name}.json`);
	expect(besideOf(`${name}.json`)).toContain("works/island-harvest/kit.json");
	const at = "verification-reports/notes/part-of-a-test";
	const hashed = async (note: string, long: number) => {
		const path = `${at}-${note}-${long}.json`;
		const part = { format: "film", do: [{ note }, { let: { long } }] };
		await Bun.write(path, JSON.stringify(part, null, note.length));
		const hash = hashOf([path]);
		await Bun.file(path).delete();
		return hash;
	};
	const [first, retold, longer] = [
		await hashed("a", 1),
		await hashed("bb", 1),
		await hashed("a", 2),
	];
	expect(retold).toBe(first);
	expect(longer).not.toBe(first);
});
