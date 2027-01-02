import {
	templateNames,
	expand,
	templates,
} from "../../src/explain/core/templates";
import { parse } from "../../src/explain/core/scenario";
/** Whatever in a note a machine can tell is wrong (docs/catalog.md), and what somebody should look at. */
import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { root } from "../film/build";
import { nameOf, propNameOf } from "../play/japanese";
import { block, inWorks, misfits, takenOut, tried } from "./example";
import {
	editionOf,
	episodeNoteSource,
	fileOf,
	fixturesOf,
	hasScript,
	known,
	movesAlone,
	noteOf,
	planOf,
	propOf,
	read,
	usedIn,
	wardrobeOf,
} from "./known";
import { type Doing, doneWith } from "./uses";
import { wayFaults } from "./ways";

/** What every note has, in this order; others may stand between the last two. */
const labels = ["使える所", "別名", "向く", "向かない", "置き方", "近い物"];
/** What may be left out of the note of a prop that only moves of itself. */
const spare = ["向かない", "近い物"];
/** What is written in scripts and nowhere else: what is done there, and with which of the ways to do it. */
const deeds = [
	...read("src/play/script.ts").matchAll(/do: z\.literal\("([\w-]+)"\)/g),
];
const scripted = new Set([
	...deeds.map((it) => it[1]!),
	...Object.values(known.props).flatMap((it) => it.uses ?? []),
	"as-film",
	"by-rule",
	"seen",
	"begins",
	"beats",
	"events",
	"how",
]);
/** How near a picture is, in the words of whoever reads: a script has others for it. */
const nearness: Readonly<Record<string, string>> = {
	close: "顔だけの寄り",
	chest: "胸までの寄り",
	knees: "膝までの寄り",
	whole: "全身",
	far: "引き",
};
/** The names that a model itself has: of its values and what they may be, of marks, shots, and what is built in. */
function namesOf(name: string) {
	const plan = planOf(name);
	const it: object = plan ? known[plan.kind][plan.own]! : {};
	const of = (key: string) =>
		key in it ? Object.keys((it as Record<string, object>)[key] ?? {}) : [];
	const values = "values" in it ? Object.values(it.values as object) : [];
	return new Set([
		...["values", "marks", "places", "fixtures", "streams", "shots"].flatMap(
			of,
		),
		...values.flatMap((one: { of?: readonly string[] }) => one.of ?? []),
	]);
}
/** What is before the example: all that has to stay true whatever a script looks like. */
const aboveOf = (text: string) =>
	text.split("```")[0]!.replace(/^<!-- .*$/m, "");
const fieldsOf = (text: string) =>
	[...aboveOf(text).matchAll(/^- ([^:\n]+): (\S.*)/gm)].map((it) => ({
		label: it[1]!,
		text: it[2]!,
	}));
const editionIn = (text: string) =>
	/^<!-- 確かめた版 (\S+) -->$/m.exec(text)?.[1];

function formFaults(name: string, text: string) {
	const faults: string[] = [];
	if (!/^# \S.*\n\n[^\s#`|-]/.test(text))
		faults.push("題と、その下の見た目の文がありません");
	const fields = fieldsOf(text);
	const order = labels.map((it) => fields.findIndex((one) => one.label === it));
	// (What else there is may have been told of where it says what this is not for.)
	const told = namesIn(fields, "向かない").length > 0;
	for (const [i, at] of order.entries())
		if (
			at < 0 &&
			!(movesAlone(name) && spare.includes(labels[i]!)) &&
			!(told && labels[i] === "近い物")
		)
			faults.push(`「${labels[i]}」がありません`);
	if (order.some((at, i) => at >= 0 && order.slice(0, i).some((it) => it > at)))
		faults.push(`欄の順は ${labels.join("、")} です`);
	const where = templateNames.has(name)
		? "Generative3D の対話型解説"
		: hasScript(name)
			? "JSON の台本"
			: inWorks;
	const said = fields.find((it) => it.label === labels[0]);
	if (said && !said.text.startsWith(where))
		faults.push(`「使える所」は、今は「${where}」です`);
	const empty = [...text.matchAll(/〔([^〕]*)〕/g)].map((it) => it[1]!);
	if (empty.length)
		faults.push(
			`〔〕がまだ ${empty.length} か所あります: ${empty.map((it) => it.slice(0, 16)).join(" / ")}`,
		);
	const work =
		/確かめた|確認した|確認済|未確認|未了|試した|試すと|台本で[^。]*撮った|見本の|絵では/.exec(
			aboveOf(text),
		);
	if (work)
		faults.push(`書いた人の作業は書きません。物のことだけにします: ${work[0]}`);
	const names = namesOf(name);
	const at = /\d秒の(?:寄り|絵)|\d秒の?時点の絵/.exec(aboveOf(text));
	if (at) faults.push(`撮った絵の秒は書きません: ${at[0]}`);
	for (const [, it] of aboveOf(text).matchAll(/`([^`\n]+)`/g))
		if (nearness[it!] && !names.has(it!))
			faults.push(`寄りの大きさは言葉で書きます: ${it} → ${nearness[it!]}`);
		else if (/["(]/.test(it!) || (scripted.has(it!) && !names.has(it!)))
			faults.push(`台本や関数の書き方は、例と変え方だけに書きます: ${it}`);
		else if (!names.has(it!)) {
			const whole = [`props/${it}`, `stages/${it}`].find(planOf);
			if (whole && !it!.includes("/"))
				faults.push(`物の名前は種類から書きます: ${it} → ${whole}`);
		}
	if (!editionIn(text))
		faults.push(
			`最後の行に <!-- 確かめた版 ${editionOf(name)} --> がありません`,
		);
	return faults;
}
function pointerFaults(name: string, text: string) {
	const faults: string[] = [];
	if (/\/Users\/|\/home\/|\b\d{1,3}(?:\.\d{1,3}){3}\b/.test(text))
		faults.push("手元のパスかアドレスがあります");
	for (const [, to] of text.matchAll(/\]\(([^)#]+)[^)]*\)/g))
		if (!existsSync(resolve(root, dirname(noteOf(name)), to!)))
			faults.push(`リンク先がありません: ${to}`);
	const words = text.replace(/```[\s\S]*?```/g, "");
	for (const [, it] of words.matchAll(/`([a-z][\w-]*(?:\/[\w.-]+)+)`/g))
		if (!planOf(it!) && !fileOf(it!)) faults.push(`指す物がありません: ${it}`);
	return faults;
}
type Scene = {
	stage: string;
	seen?: string;
	begins?: { at?: Record<string, string> };
	beats: { id: string; events: Doing[] }[];
};
/** Beats of an example of which nobody can tell what is seen: a scene told as a film goes back to its widest shot with each. */
const unseenIn = (script: { scenes: Scene[] }) =>
	script.scenes
		.filter((it) => it.seen === "as-film")
		.flatMap(({ beats }) => beats)
		.filter(({ events }) => !events.some((it) => it.do === "shot"))
		.map(
			({ id }) =>
				`例の ${id} に shot がありません。無い拍は引きの絵に戻り、物が切れます。どの拍にも書きます`,
		);
async function exampleFaults(name: string, text: string) {
	const scene = templateNames.get(name);
	if (scene) {
		if (
			editionIn(text) !== scene ||
			!aboveOf(text).includes(scene + "。") ||
			!text.startsWith("# " + templates[scene].title + "\n")
		)
			return ["登録中のシーンの版と題を確認してください"];
		try {
			const data = parse(block(text, "json") ?? "");
			if (
				data.template !== scene ||
				Object.keys(data).length !== 2 ||
				!data.args
			)
				return ["シーンの例に template と args が必要です"];
			expand(scene, data.args as Record<string, unknown>);
			return [];
		} catch {
			return ["登録された引数でシーンの例を展開できません"];
		}
	}

	const plan = planOf(name);
	const file = await takenOut(name, text);
	if (movesAlone(name))
		return file
			? ["ひとりでに動くだけの小道具に、例と変え方は書きません。消します"]
			: [];
	if (!file)
		return [
			`${hasScript(name) ? "JSON の台本" : "作品の JSON"}の例がありません`,
		];
	const world = wardrobeOf(name);
	if (!plan && !world) return misfits(file);
	const json = block(text, "json")!;
	const faults: string[] = [];
	if (plan) {
		const { kind, own } = plan;
		const built = kind === "props" && known.props[own]!.built;
		const names = built ? fixturesOf(own).map((it) => it.fixture) : [own];
		if (!names.some((it) => json.includes(`"${it}"`)))
			faults.push(`例に ${names.join(" か ")} が出てきません`);
	}
	try {
		const script = JSON.parse(json);
		if (world) {
			const costumes = new Set([
				world.name,
				...world.roles.map((r) => world.name + "." + r.name),
			]);
			if (
				!script.cast?.some(
					(actor: { person?: { costume: string } }) =>
						actor.person && costumes.has(actor.person.costume),
				)
			)
				faults.push(`例に ${world.name} の衣装を着た演者がいません`);
		}
		const found = (await tried(script)).faults;
		return [
			...faults,
			...found,
			...(found.length ? [] : [...unseenIn(script), ...wayFaults(name, text)]),
		];
	} catch (error) {
		return [...faults, `例を読めません: ${String(error)}`];
	}
}

export async function faultsOf(name: string, text: string) {
	const prop = propOf(name);
	if (prop) return [`台本から使える物です。${noteOf(prop)} に書きます`];
	const source = episodeNoteSource(name);
	if (source) {
		const faults: string[] = [];
		if (!/^# \S.*\n\n[^\s#`|-]/.test(text))
			faults.push("題と、その下の見た目の文がありません");
		const fields = new Set(fieldsOf(text).map(({ label }) => label));
		for (const label of ["使える所", "別名", "向く", "確認範囲"])
			if (!fields.has(label)) faults.push(`「${label}」がありません`);
		const [, evidence = ""] = text.split(/^## 出典と確認\s*$/m, 2);
		if (!evidence.includes("/scenes?template="))
			faults.push("「出典と確認」に図鑑のリンクがありません");
		const cited =
			source.kind === "tale"
				? evidence.includes(source.file) &&
					evidence.includes(`\`${source.scene}\``)
				: (evidence.includes(source.file) || evidence.includes(source.main)) &&
					(evidence.includes(`\`${source.preview}\``) ||
						evidence.includes(`第${source.chapter}章`));
		if (!cited)
			faults.push(
				`「出典と確認」に原本と対象の場面・章がありません: ${source.file}`,
			);
		return [...faults, ...pointerFaults(name, text)];
	}
	if (!templateNames.has(name) && !planOf(name) && !fileOf(name))
		return [`この名前の物がありません: ${name}`];
	return [
		...formFaults(name, text),
		...pointerFaults(name, text),
		...(await exampleFaults(name, text)),
	];
}

/** Fields and signs that a note has as a rule at the most. */
const [FIELDS, LONG] = [12, 130];
let names: Map<string, string> | undefined;
/** Words that are what something else is called: who looks for that would find this first. */
function othersIn(name: string, text: string) {
	names ??= new Map(
		(["props", "stages"] as const).flatMap((kind) =>
			Object.keys(known[kind]).flatMap((own) =>
				(kind === "props" ? propNameOf : nameOf)(own)
					.split(/[・、]/)
					.map((it) => [it, `${kind}/${own}`] as const),
			),
		),
	);
	const words = fieldsOf(text).find((it) => it.label === "別名")?.text ?? "";
	return words.split("、").flatMap((it) => {
		const other = names!.get(it.trim());
		return other && other !== name ? [`${it.trim()}（${other}）`] : [];
	});
}
/** What is not said of the places that a note names: on which stage they are, and that a room has some only if it is deep and has no table. */
function placeHints(text: string) {
	const said = fieldsOf(text).find((it) => it.label === "置き方")?.text ?? "";
	const room = known.stages.room!;
	const usual = Object.keys(room.marks);
	const bare = Object.keys(
		room.as!({ table: "none", wide: 12, deep: 10 }).marks,
	);
	const named = [...said.matchAll(/`([\w-]+)`/g)].map((it) => it[1]!);
	const cleared = named.filter(
		(it) => bare.includes(it) && !usual.includes(it),
	);
	return [
		...(named.some((it) => bare.includes(it) || usual.includes(it)) &&
		!/`stages\//.test(said)
			? ["「置き方」に、どの舞台の場所かがありません（`stages/room` など）"]
			: []),
		...(cleared.length &&
		!/(?:table|机).*奥行き|\d+[×x]\d+ m.*机|奥行き.*(?:table|机)/.test(said)
			? [
					`${cleared.join("、")} は、机が無く（値 table を none）、奥行き9 m以上の部屋にだけある場所です。「置き方」に、その2つを書きます`,
				]
			: []),
	];
}
/** What works do with it most, if its example does not: whoever reads that takes it over. */
const OFTEN = 3;
function deedHints(name: string, text: string) {
	const plan = planOf(name);
	const json = block(text, "json");
	if (plan?.kind !== "props" || !json) return [];
	const [most] = doneWith(plan.own, usedIn("props", plan.own).map(read));
	const [does, times] = most ?? ["", 0];
	return times < OFTEN || doneWith(plan.own, [json]).some(([it]) => it === does)
		? []
		: [
				`作品で一番多い使い方（${does}、${times}回）が、例にありません。例は、その使い方を見せる物にします`,
			];
}
/** The models that a field names. */
const namesIn = (fields: ReturnType<typeof fieldsOf>, label: string) => [
	...new Set(
		fields
			.filter((it) => it.label === label)
			.flatMap((it) => it.text.match(/`[a-z]+\/[\w/-]+`/g) ?? []),
	),
];
export function hintsOf(name: string, text: string) {
	const edition = editionIn(text);
	const fields = fieldsOf(text).filter((it) => it.label !== "別名");
	return [
		...(edition && edition !== editionOf(name)
			? [
					`物が変わりました。読み直して、最後の行を <!-- 確かめた版 ${editionOf(name)} --> にします`,
				]
			: []),
		...(fields.length > FIELDS ? [`欄が ${fields.length} 行あります`] : []),
		...fields
			.filter((it) => it.text.length > LONG)
			.map((it) => `「${it.label}」が ${it.text.length} 文字あります`),
		...placeHints(aboveOf(text)),
		...deedHints(name, text),
		...othersIn(name, text).map(
			(it) => `別名の ${it} は、別の物の名前です。この物を指さないなら消します`,
		),
		...namesIn(fields, "近い物")
			.filter((it) => namesIn(fields, "向かない").includes(it))
			.map(
				(it) =>
					`${it} が「向かない」と「近い物」の両方にあります。片方にまとめます`,
			),
	];
}
