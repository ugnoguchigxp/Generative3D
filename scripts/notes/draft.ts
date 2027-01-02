/** The beginning of a note: its form, all that the code knows, and an example that runs. What is left to be said stands between 〔 and 〕. */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { check } from "../../src/play";
import { root } from "../film/build";
import { registered } from "../play/registered";
import { inWorks } from "./example";
import { runsOf } from "./guides";
import {
	editionOf,
	fileOf,
	fixturesOf,
	known,
	movesAlone,
	planOf,
	usedIn,
	wardrobeOf,
} from "./known";
import { lookAt } from "./look";

type Event = Record<string, unknown>;
const ann = { id: "ann", name: "アン", person: { seed: 1, sex: 0, age: 30 } };
const scriptOf = (
	stage: string,
	at: Record<string, string>,
	props: readonly object[],
	beats: readonly (readonly Event[])[],
	film = true,
) => {
	let events = 0;
	return {
		format: 2,
		title: "見本",
		seed: 1,
		cast: [ann],
		props,
		scenes: [
			{
				id: "s1",
				title: "見本",
				stage,
				time: "day",
				...(film && { seen: "as-film" }),
				begins: { at },
				beats: beats.map((all, i) => ({
					id: `b${i + 1}`,
					events: all.map((it) => ({ id: `e${++events}`, ...it })),
				})),
			},
		],
	};
};
const fits = (it: unknown) => !check(it, registered).faults.length;
const near = { do: "shot", on: "it", size: "chest" };
const both = { do: "shot", on: "ann", with: "it", size: "whole" };
const stay = { do: "wait", long: "long" };

/** On what this is used in the scripts that have it; else on what is named where the code says what it is. */
function onWhat(own: string, how: string) {
	const said = usedIn("props", own).flatMap((path) => {
		if (!path.endsWith(".json")) return [];
		const { props = [], scenes = [] } = JSON.parse(
			readFileSync(join(root, path), "utf8"),
		);
		const kinds = new Map<unknown, string>(
			props.map((it: Event) => [it.id, it.prop]),
		);
		return scenes
			.flatMap((it: { beats: { events: Event[] }[] }) =>
				it.beats.flatMap((beat) => beat.events),
			)
			.filter(
				(it: Event) =>
					it.do === "use" && it.how === how && kinds.get(it.what) === own,
			)
			.flatMap((it: Event) => kinds.get(it.on) ?? []);
	});
	const named = Object.keys(known.props).filter(
		(it) =>
			it.length > 2 &&
			it !== own &&
			new RegExp(`\\b${it}\\b`).test(known.props[own]!.means),
	);
	return [...new Set<string>([...said, ...named, "mug"])];
}
function propScripts(own: string) {
	const { can, uses = [], wears } = known.props[own]!;
	const it = { id: "it", name: "物", prop: own };
	// (Where those who watch are at +Z: elsewhere the camera takes the back of a thing for its front.)
	const here = { ann: "centre", it: "centre" };
	const lone = (...beats: (readonly Event[])[]) =>
		scriptOf("stone-town", here, [it], beats);
	const taken = { do: "pickUp", who: "ann", what: "it" };
	const hold = can.includes("pickUp") ? [[both, taken]] : [];
	const used = (how: string, on?: string) => ({
		do: "use",
		who: "ann",
		what: "it",
		how,
		...(on && { on }),
	});
	// (What is in somebody's hands is seen with them: a picture of it alone has no head, and shows its back.)
	const large = Math.max(...(known.props[own]!.room?.({}).size ?? [1])) > 0.6;
	const inHand = (how?: string) => ({
		do: "shot",
		on: "ann",
		size: large ? "whole" : how === "show" ? "chest" : "knees",
	});
	const all: unknown[] = [];
	for (const how of uses.filter((one) => one !== "close")) {
		const does = [both, used(how)];
		all.push(
			hold.length
				? lone(...hold, [inHand(how), used(how)])
				: lone(does, [near, stay]),
			lone(does, [near, stay], ...hold),
		);
		for (const on of onWhat(own, how))
			all.push(
				scriptOf(
					"kitchen",
					{ ann: "dining", it: "dining", other: "table-corner" },
					[it, { id: "other", name: "相手の物", prop: on }],
					[
						[{ do: "shot", shot: "medium" }, taken],
						[{ do: "shot", shot: "tabletop" }, used(how, "other")],
					],
					false,
				),
				scriptOf(
					"stone-town",
					{ ...here, other: "centre" },
					[it, { id: "other", name: "相手の物", prop: on }],
					[
						...hold,
						[both, used(how, "other")],
						[{ ...near, on: "other", height: "high" }, stay],
					],
				),
			);
	}
	if (can.includes("open"))
		all.push(
			lone(
				[both, { do: "open", who: "ann", what: "it" }],
				[{ ...near, height: "above" }, stay],
			),
		);
	if (can.includes("drift"))
		all.push(
			scriptOf(
				"stone-bridge",
				{ ann: "right-bank", it: "upriver" },
				[it],
				[
					[
						{ do: "shot", shot: "low-over-the-water" },
						{ do: "drift", what: "it", along: "towards-us" },
					],
				],
				false,
			),
		);
	if (wears) all.push(lone(...hold, [both, used("put-on")]));
	const sits = { do: "sit", who: "ann", on: "it" };
	all.push(
		lone([both, sits], [both, stay]),
		lone(...hold, [inHand(), stay]),
		lone([both, stay], [near, stay]),
		scriptOf(
			"stone-town",
			{ ann: "centre", it: "right" },
			[it],
			[
				[both, stay],
				[near, stay],
			],
		),
	);
	return all;
}
function stageScripts(own: string) {
	const { marks, shots, opening } = known.stages[own]!;
	const all = Object.keys(marks);
	const nearer = Object.keys(shots).filter((it) => it !== opening);
	const ways = all.flatMap((from) =>
		all.filter((to) => to !== from).map((to) => [from, to] as const),
	);
	return [...ways, ...all.map((it) => [it, it] as const)].map(([from, to]) =>
		scriptOf(
			own,
			{ ann: from },
			[],
			[
				[
					{ do: "shot", shot: opening },
					to === from ? stay : { do: "walk", who: "ann", to },
				],
				[{ do: "shot", shot: nearer[0] ?? opening }, stay],
			],
			false,
		),
	);
}
/** An example that runs, if one can be made: whoever writes the note has only to change it into what it is mostly for. */
function exampleOf(name: string) {
	const { kind, own } = planOf(name)!;
	if (kind === "spells") return lookAt(name);
	return (kind === "stages" ? stageScripts(own) : propScripts(own)).find(fits);
}

/** Written as in the other notes: a line for each beat, and one for each thing before them. */
function written(script: any) {
	const flat = (it: unknown): string =>
		Array.isArray(it)
			? `[${it.map(flat).join(", ")}]`
			: it && typeof it === "object"
				? `{ ${Object.entries(it)
						.map(([key, one]) => `${JSON.stringify(key)}: ${flat(one)}`)
						.join(", ")} }`
				: JSON.stringify(it);
	const { cast, props, scenes, ...head } = script;
	const scene = ({ beats, ...it }: any) =>
		`${flat(it).slice(0, -2)},\n    "beats": [\n${beats
			.map((beat: unknown) => `      ${flat(beat)}`)
			.join(",\n")}] }`;
	return `${flat(head).slice(0, -2)},
  "cast": ${flat(cast)},
  "props": ${flat(props)},
  "scenes": [${scenes.map(scene).join(",\n    ")}] }`;
}

/** What one may choose there that has it look or go otherwise: each of these has to be told of. */
function kindsOf(own: string) {
	const { values = {}, room } = known.props[own]!;
	const goes = new Set(runsOf(own).map((it) => it.kind));
	return Object.entries(values).flatMap(([value, it]) => {
		if (!("of" in it) || it.of.length < 2 || it.of.length > 14) return [];
		const sizes = new Set(
			it.of.map((one) => JSON.stringify(room?.({ [value]: one }).size)),
		);
		const own = it.of.some((one) => goes.has(String(one)));
		return own || sizes.size > 1 ? [{ value, of: it.of }] : [];
	})[0];
}
/** Where it stands in the script that was tried, and whoever is there with it. */
function placedIn(script: any) {
	const { stage, begins } = script?.scenes?.[0] ?? {};
	const { ann, it } = begins?.at ?? {};
	return ann && it
		? `\`stages/${stage}\` なら、人は \`${ann}\`、これは \`${it}\`。`
		: "";
}
/** An example of a model that no script can name: a part of a work, which puts it in the scene as it is of itself. */
function partOf(name: string) {
	const file = fileOf(name)!.replace(/\.ts$/, "");
	const own = file.slice(file.lastIndexOf("/") + 1);
	return `{
	"format": "film",
	"needs": {
		"../../film/counting/kit": ["built"],
		"../../${file}": ["${own}"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "it": { "$": ["built", { "$": ["${own}", {}] }] } } },
				["scene.add", "=it"]
			]
		}
	]
}
`;
}
const ACT = "〔だれが何をする台本か〕。このまま動く。";
export function draftOf(name: string) {
	const world = wardrobeOf(name);
	const plan = planOf(name);
	const scripted = plan || world;
	const light = movesAlone(name);
	const runs = plan?.kind === "props" ? runsOf(plan.own) : [];
	const seconds = [...new Set(runs.map((it) => it.seconds.toFixed(1)))];
	const example = world
		? lookAt(name)
		: plan && !light
			? exampleOf(name)
			: undefined;
	const place = placedIn(
		plan?.kind === "props" ? (example ?? lookAt(name)) : undefined,
	);
	const table = plan?.kind === "props" ? kindsOf(plan.own) : undefined;
	const rows = world
		? `\n| 値 | 名前 | 呼び名 | 見た目 |\n| --- | --- | --- | --- |\n${world.roles.map((r) => `| \`${world.name}.${r.name}\` | ${r.label} | 〔別名〕 | 〔姿〕 |`).join("\n")}\n`
		: table
			? `\n| 値 \`${table.value}\` | ${light ? "起きること" : "姿"} |\n| --- | --- |\n${table.of
					.map((it) => `| \`${it}\` | 〔--each の絵で見たこと〕 |`)
					.join("\n")}\n`
			: "";
	const built = plan?.kind === "props" && fixturesOf(plan.own).length > 0;
	return `# 〔探す人が使う言葉で、何か。登録名は書かない〕

〔絵で見たことを2〜4文。何が見えるか、何が動くか、いつの、どこの物か、どんな絵柄か〕

- 使える所: ${scripted ? "JSON の台本" : inWorks}
- 別名: 〔この物を指す言葉を10語ほど。言い換え、もっと広い言葉、英語名〕
- 向く: 〔だれが何をする場面か。撮れる場面だけを2〜3つ〕
- 向かない: 〔似ているのに使えない場面を1〜2つと、代わりの物の名前〕
- 置き方: ${place}〔${place ? "この置き方で正面が映ったか。ほかに気を付けること" : "立ち位置、正面の向き、人の立つ所"}〕
${light && seconds.length ? `- 時間: 動き出してから約${seconds.join("、")}秒で、最後の形になる〔値で違えば、どの値が何秒か〕\n` : ""}- 撮り方: 〔よく映った寄りと、切れたり隠れたりした寄り。例の絵で見たこと〕
- 近い物: 〔「似た物」から、迷いそうな物の名前と、選び分け〕
${rows}${light ? "" : `\n${scripted ? ACT : "`works/<作品名>/` に置くファイル。〔何を置く例か〕。このまま動く。"}\n\n${scripted ? `\`\`\`json\n${example ? written(example) : `〔例。${built ? "舞台の備え付けを使う台本" : "この物を使う台本"}〕`}\n\`\`\`` : `\`\`\`json\n${partOf(name)}\`\`\``}\n`}
<!-- 確かめた版 ${editionOf(name)} -->
`;
}
