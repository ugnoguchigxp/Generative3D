import { sky, type Sky } from "../../src/explain/models/seasons";
import {
	town,
	places,
	place,
	original,
	type Town,
} from "../../src/explain/models/bridges";
import { gears, type Gears } from "../../src/explain/models/gears";
import { drive, type Drive } from "../../src/explain/models/drive";
import { type Op, guide, rulesFor } from "../../src/explain/core/protocol";

export type Model = Sky | Town | Gears | Drive;
export type Request = {
	question: string;
	now: Model;
	previous?: Model;
	compared: boolean;
	priorQuestion?: string;
};
const lessons = {
	drive: () => guide(new Map(Object.entries(drive.commands))),
	sky: () => guide(new Map(Object.entries(sky.commands))),
	town: () =>
		guide(new Map(Object.entries(town.commands))) +
		"\n地点 " +
		places.map((id) => id + "=" + place[id]).join(" ") +
		"。橋 " +
		original.map((l) => l.id + "=" + l.name).join(" ") +
		"。左上と左下には二本ずつある。どちらか特定できなければclarify。中央は島間のe。",
	gears: () => guide(new Map(Object.entries(gears.commands))),
};
export const commonLessonCommands = () => guide(rulesFor({}));
export const lessonDetails = (key: string, includeCommon = true) =>
	(includeCommon ? commonLessonCommands() + "\n" : "") +
	lessons[key as Model["topic"]]();
export const topics: string[] = [
	"sky",
	"town",
	"gears",
	"drive",
] satisfies Model["topic"][];
export const normalize = (s: string) =>
	s.normalize("NFKC").replace(/[\s、。!?！？]/gu, "");
const single = (op: string, value?: number | string): Op[] => [
	value === undefined ? { op } : { op, value },
];
const targetRef = /この橋|それ|これ|その橋|選んだ|選択中|選択した/;
function candidates(q: string) {
	const ids: string[] = [];
	if (/中央|真ん中|島同士|島どうし/.test(q)) ids.push("e");
	if (/右上/.test(q)) ids.push("f");
	if (/右下/.test(q)) ids.push("g");
	for (const [side, west, east] of [
		["左上", "a", "b"],
		["左下", "c", "d"],
	] as const)
		if (q.includes(side)) {
			if (!q.includes("東") || q.includes("西")) ids.push(west);
			if (!q.includes("西") || q.includes("東")) ids.push(east);
		}
	for (const v of q.matchAll(/[a-h]/gi)) ids.push(v[0]!.toLowerCase());
	return [...new Set(ids)];
}
function parseSky(q: string, m: Sky): Op[] {
	const ops: Op[] = [];
	let rest = q;
	const eat = (
		re: RegExp,
		op: string,
		read: (v: string) => number | string,
	) => {
		rest = rest.replace(re, (_, value: string) => {
			ops.push({ op, value: read(value) });
			return "";
		});
	};
	eat(
		/(?:地軸(?:の傾き)?[をは]?|傾き[をは]?)(まっすぐ|真っ直ぐ|垂直|[+-]?\d+(?:\.\d+)?)(?:度|°)?(?:にして|にする|に|で)?/,
		"tilt",
		(v) => (Number.isNaN(+v) ? 0 : +v),
	);
	eat(
		/((?:南緯|北緯|緯度)[+-]?\d+)(?:度|°)?(?:にして|にする|に|では|で|は|と)?/,
		"lat",
		(v) => +v.slice(2) * (v.startsWith("南") ? -1 : 1),
	);
	eat(
		/(春分|夏至|秋分|冬至|半年後)(?:にして|にする|に|では|は|と)?/,
		"phase",
		(v) =>
			v === "半年後"
				? (m.phase + 180) % 360
				: ["春分", "夏至", "秋分", "冬至"].indexOf(v) * 90,
	);
	eat(
		/(宇宙|地上|足元|地面|外)から(?:見る|見たい|見せて|見て)?/,
		"view",
		(v) => (v === "宇宙" || v === "外" ? "globe" : "ground"),
	);
	eat(/(\d+)時(?:にして|に|では|は)?/, "hour", Number);
	if (ops.length && !rest) return ops;
	return [];
}
function parseTown(q: string, m: Town): Op[] {
	const found = places.filter((id) => q.includes(place[id]));
	if (
		/^(?:北岸|南岸|右島|左島)(?:と|から)(?:北岸|南岸|右島|左島)(?:をつなぐ|を結んで|に橋を架けて|に一本増やして|をつないで)$/.test(
			q,
		) &&
		found.length === 2
	)
		return single("add", found.join(""));
	const direction =
		/^(?:(?:真ん中|中央|右上|右下|左[上下](?:の?[東西]側?)?|選択中|選んだ|選択した|[A-Ha-h])(?:の橋|の|橋)?|橋[A-Ha-h]|これ|それ|この橋|その橋)を?(?:外して|外す|消して|消す|取り除いて|取って|撤去して|なくして)$/;
	if (direction.test(q)) {
		const ids = candidates(q),
			id = targetRef.test(q)
				? m.selected
				: ids.length === 1
					? ids[0]
					: undefined;
		return id ? single("remove", id) : single("clarify");
	}
	if (
		/^(北岸|南岸|左島|右島)(から|を出発点に)(出発|出発して|出発したい|スタート|して)?$/.test(
			q,
		)
	)
		return single("start", found[0]);
	if (/^橋?[a-h]を?選(ぶ|んで|択して)$/i.test(q))
		return single("select", candidates(q)[0]);
	return [];
}
export function parseDrive(q: string): Op[] {
	const request = q.replace(/^(?:4輪|四輪)?ラジコン(?:カー)?(?:を|で|の)?/, "");
	if (
		/^(左折|右折|直進)(?:させて|して|する|の走行|を見せて|させるとどこまで進む)?$/.test(
			request,
		) ||
		/^(左|右)に曲が(?:って|る)$/.test(request)
	)
		return single(
			"direction",
			request.startsWith("左")
				? "left"
				: request.startsWith("右")
					? "right"
					: "straight",
		);
	const floor =
		/^(?:床の)?摩擦(?:係数)?を?(0\.8|0\.35)(?:にして|に|では)?$/.exec(request);
	if (floor) return single("friction", floor[1]);
	if (
		/^(?:4輪|四輪)?ラジコン(?:カー)?(?:の走行を見せて|を走らせて|の走行)$/.test(
			q,
		)
	)
		return single("direction", "left");
	return [];
}
function parseGears(q: string): Op[] {
	if (
		/^(?:繰り上げの)?爪を?(?:外す|外して|なしにして|なくして|取って)$/.test(q)
	)
		return single("claw", "off");
	if (/^爪を?(?:付ける|付けて|戻して|つけて|ありにして)$/.test(q))
		return single("claw", "on");
	const n = q.match(
		/^(?:(?:最初の数|初期値)を)?(\d+)(?:から|にして|では|に1を足して|に1を足すと|から始めて|\+1)$/,
	);
	return n ? single("number", +n[1]!) : [];
}
export function local(text: string, m: Model, comparing = false): Op[] {
	const q = normalize(text);
	if (
		/^(初期化|初期条件に戻す|最初に戻して|リセット|元の七本に戻す|やり直す)$/.test(
			q,
		)
	)
		return single("reset");
	if (
		/^(?:一つ|ひとつ|元に|前に)?(?:戻す|戻して|もどして|取り消す|取消)$/.test(q)
	)
		return single("undo");
	if (/^(止めて|停止|一時停止|ストップ)$/.test(q)) return single("pause");
	if (
		/^(なぜ.*|理由を教えて|教えて|どうして.*|説明して|どこから出発できる|一筆書きできる)$/.test(
			q,
		)
	)
		return single("explain");
	const tail = q.match(
		/(?:前と比べて|さっきと比べて|比較を終える|比較して|比較|比べて|並べて|再生して|再生|歩いてみて|回して|動かして)$/,
	)?.[0];
	const rest = tail ? q.slice(0, -tail.length) : q;
	const ops =
		m.topic === "sky"
			? parseSky(rest, m)
			: m.topic === "town"
				? parseTown(rest, m)
				: m.topic === "drive"
					? parseDrive(rest)
					: parseGears(rest);
	if (rest && !ops.length)
		return single(
			/どちら|どれ|どっち|これ|この橋|左上|左下|それ/.test(q)
				? "clarify"
				: "unsupported",
		);
	if (
		tail &&
		/比|並/.test(tail) &&
		!ops.length &&
		comparing !== tail.includes("終")
	)
		return single("explain");
	if (tail) ops.push({ op: /比|並/.test(tail) ? "compare" : "play" });
	return ops.length ? ops : single("unsupported");
}
