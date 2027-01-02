/** All that a note claims, one by one, each with what shows it: nothing is left in it that nobody has seen. */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { root } from "../film/build";
import { takenTo } from "./example";
import { guidesOf, tablesOf } from "./guides";
import {
	deedsOf,
	factsOf,
	known,
	namedIn,
	noteOf,
	planOf,
	read,
	shownOf,
} from "./known";

/** What has to be seen before it may be said, by the field that says it. */
const asks: Readonly<Record<string, string>> = {
	見た目: "この色、形、左右、動きが映っている絵と秒",
	向く: "この場面を台本にして撮った絵と秒。撮れない場面なら、文を消す",
	向かない:
		"作れないことを試した台本。代わりに挙げた物は、その物の --look の絵",
	置き方:
		"書いたとおりの場所に、人も立たせて撮った絵と秒。正面が映っているか。人が物に埋まる、隠れる、背を向けることは無いか",
	撮り方:
		"挙げた寄りと向きを1つずつ、動いている最中も撮った絵と秒。切れる、隠れるなら、文を直す",
	近い物: "挙げた物の --look の絵。違いが本当か",
	変え方: "書いたとおりに変えて撮った絵と秒",
	書いていない値:
		"--each の絵で、何が変わるか。別の姿や使い道になるなら説明文に足す。色や材料だけなら「色だけ」と絵の場所",
	台本での置き場所:
		"一番多い舞台に置いて撮った絵と秒。広場と違って、切れる、隠れる、向きが変わるなら、説明文に足す",
	台本での使われ方:
		"多い使い方が「向く」にあるか。無ければ撮って足す。その絵か台本",
	"docs の説明":
		"この行を読む。見出しなら、次の見出しまで読む。失敗を防ぐことが、説明文のどの欄に入ったか。入れないなら、その訳",
};
/** What the manuals say of it is not seen but read. */
const MANUAL = "docs の説明";
const other = "これが本当だと分かる絵と秒";
/** The words, what is said of the kinds and what else a note has to say for itself: these are seen to elsewhere. */
const spared = ["使える所", "別名"];

type Claim = { of: string; text: string };
export function claimsOf(text: string): Claim[] {
	const [above, below = ""] = text
		.replace(/```[\s\S]*?```/, "```")
		.split("```");
	const lines = above!.split("\n");
	// (All that is said of its looks, up to its first field: what follows further down tells of the example.)
	const fields = lines.findIndex((it) => it.startsWith("- "));
	const looks = lines
		.slice(0, fields < 0 ? undefined : fields)
		.filter((it) => /^[^\s#`|<-]/.test(it));
	const sentences = (of: string, all: string) =>
		all
			.split(/(?<=。)(?![^（]*）)/)
			.map((it) => it.trim())
			.filter(Boolean)
			.map((it) => ({ of, text: it }));
	return [
		...looks.flatMap((it) => sentences("見た目", it)),
		...lines.flatMap((line) => {
			const [, of, all] = /^- ([^:\n]+): (.*)/.exec(line) ?? [];
			return of && !spared.includes(of) ? sentences(of, all!) : [];
		}),
		...lines
			.filter(
				(it, i) => /^\| (?!-)/.test(it) && !lines[i + 1]?.startsWith("| -"),
			)
			.map((it) => ({ of: "表", text: it })),
		...below
			.split("\n")
			.filter((it) => it.startsWith("- "))
			.map((it) => ({ of: "変え方", text: it.slice(2) })),
	];
}

const START = "  裏: ";
const pathOf = (name: string) => `${takenTo(name)}-claims.md`;
/** A line without where in a manual it stands: that shifts whenever anybody writes there. */
export const unnumbered = (line: string) =>
	line.replace(/^(- 【[^】]+】docs\/[\w/-]+\.md):\d+/, "$1");
/** What was filled in before, by the claim that it is for. */
function shownIn(path: string) {
	const shown = new Map<string, string>();
	if (!existsSync(join(root, path))) return shown;
	let claim = "";
	for (const line of readFileSync(join(root, path), "utf8").split("\n"))
		if (line.startsWith("- ")) claim = unnumbered(line);
		else if (line.startsWith(START)) shown.set(claim, line.slice(START.length));
	return shown;
}
const pairsOf = (text: string) =>
	new Set(Array.from(text.slice(0, -1), (_, i) => text.slice(i, i + 2)));
/** What showed the claim that this one was before it was put in other words: it is to be looked at again, not to be found again. */
export function onceShown(line: string, gone: ReadonlyMap<string, string>) {
	const field = line.slice(0, line.indexOf("】"));
	const own = pairsOf(line.slice(field.length));
	const [best] = [...gone]
		.filter(([it, shown]) => it.startsWith(field) && !shown.includes("〔"))
		.map(([it, shown]) => {
			const pairs = pairsOf(it.slice(field.length));
			const both = [...own].filter((pair) => pairs.has(pair)).length;
			return {
				shown,
				near: both / Math.max(1, Math.min(own.size, pairs.size)),
			};
		})
		.sort((a, b) => b.near - a.near);
	return best && best.near >= 0.5
		? `〔前の文の裏: ${best.shown} ←今の文にも合うか見て、合えば括弧と前書きを消す〕`
		: undefined;
}
/** What the code has and the note is silent of: a thing that is another one with some value was once told of as if it were not. */
function unsaidOf(name: string, text: string): Claim[] {
	const plan = planOf(name);
	if (plan?.kind !== "props") return [];
	const { values = {} } = known.props[plan.own]!;
	const manuals = [...guidesOf(plan.own), ...tablesOf(plan.own)].map((it) => ({
		of: MANUAL,
		text: `${it.at} ${it.text.slice(0, 100)}`,
	}));
	const said = (it: string) =>
		text.includes(`\`${it}\``) || text.includes(`"${it}"`);
	const deeds = deedsOf(plan.own);
	const places = shownOf(plan.own).at;
	return [
		...manuals,
		...Object.entries(values).flatMap(([value, it]) =>
			"of" in it && it.of.length > 1 && !said(value)
				? [{ of: "書いていない値", text: `${value}（${it.of.join("、")}）` }]
				: [],
		),
		...(deeds.length > 1
			? [{ of: "台本での使われ方", text: deeds.join("、") }]
			: []),
		...(places ? [{ of: "台本での置き場所", text: places }] : []),
	];
}
/** Where a picture or a script may be said to be, short of the whole way there. */
const folders = [
	"",
	"verification-reports",
	"verification-reports/film",
	"verification-reports/notes",
];
/** What is wrong with what is to show a claim: there has to be a picture or a script that is there, or words of the facts themselves. */
export function lacks(
	shown: string | undefined,
	onlyRead: boolean,
	facts = "",
) {
	if (!shown || shown.includes("〔")) return "まだ無い";
	if (onlyRead) return;
	if (/未了|未確認|撮っていない|見ていない/.test(shown))
		return "絵で見ていない";
	const quoted = [...shown.matchAll(/事実の「([^」]+)」/g)].map((it) => it[1]!);
	const unsaid = quoted.find((it) => !facts.includes(it));
	if (unsaid) return `事実に「${unsaid}」という文は無い`;
	if (quoted.length || /--find=\S/.test(shown)) return;
	const named = shown.match(/[\w.-]+\/[\w./-]+|\w+-[\w.-]+/g) ?? [];
	const found = named.some((it) =>
		folders.some((at) => existsSync(join(root, at, it))),
	);
	return found
		? undefined
		: "絵か台本の場所が無い（props-mug-look 3.8秒 のように、撮った台本の名前と秒を書く。大きさやできる事は、事実の「0.31 × 0.24 × 0.19」のように、出た文のまま引く）";
}

/** Writes the list beside the scripts, with all that was filled in, and tells what still has nothing to show it. */
export async function claimed(name: string) {
	const path = pathOf(name);
	const before = shownIn(path);
	const text = read(noteOf(name));
	const claims = [...claimsOf(text), ...unsaidOf(name, text)].map((it) => ({
		...it,
		line: `- 【${it.of}】${it.text}`,
	}));
	const gone = new Map(before);
	for (const { line } of claims) gone.delete(unnumbered(line));
	const all = claims.map(({ line, ...it }) => {
		const shown = before.get(unnumbered(line));
		return {
			line,
			shown:
				shown && !/^〔(?!前の文)/.test(shown) ? shown : onceShown(line, gone),
			asks: asks[it.of] ?? other,
			of: it.of,
		};
	});
	await Bun.write(
		join(root, path),
		`# ${name} の文と、その裏\n\n${all
			.map((it) => `${it.line}\n${START}${it.shown ?? `〔${it.asks}〕`}\n`)
			.join("\n")}`,
	);
	const facts = [...factsOf(name), ...namedIn(name, text)].join("\n");
	const open = all.flatMap((it) => {
		const why = lacks(it.shown, it.of === MANUAL, facts);
		return why ? [`✗ ${it.line.slice(2, 60)}… ${why}`] : [];
	});
	return { path, all: all.length, open };
}
