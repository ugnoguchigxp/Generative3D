import { sources } from "../../src/explain/core/evidence";
import { normalize } from "./requests";

type Calculation =
	| { kind: "missing"; fields: string[] }
	| { kind: "graph" }
	| { kind: "table"; bars: boolean; table: boolean }
	| { kind: "ratio"; teeth: number; others: number; showPairFirst: boolean };

/** The complete forms understood by the offline calculations. */
export function calculation(question: string): Calculation | undefined {
	const q = normalize(question);
	let rest = "";
	const { rows, links, incomplete } = sources(question, (tail) => {
		rest = normalize(tail).replace(/[,:]/g, "");
	});
	if (incomplete) return { kind: "missing", fields: [incomplete] };
	if (rows && links)
		return { kind: "missing", fields: ["data", "connections"] };
	if (rows || links) {
		const caption = links
			? /^(?:(?:廊下|経路|廊下の経路|通路)?(?:を|は)?(?:全部)?(?:(?:一度ずつ|一回ずつ)(?:通れる|歩ける)|一筆書き(?:できる|の判定))?)$/
			: /^(?:(?:値段|価格)?(?:の差)?(?:を)?(?:表(?:と棒グラフ)?|棒グラフ)(?:で|にして)?)?$/;
		if (!caption.test(rest))
			return { kind: "missing", fields: [rows ? "data" : "connections"] };
		if (links) return { kind: "graph" };
		const bars = /グラフ/.test(q);
		return { kind: "table", bars, table: !bars || /表/.test(q) };
	}
	const pair =
		/^(?:歯車[はを])?(\d+)枚?と(\d+)枚?(?:の歯車)?(?:の回転比は|にして|を立体で|を表で|の歯数比|を回して)?$/.exec(
			q,
		);
	if (pair)
		return {
			kind: "ratio",
			teeth: Number(pair[1]),
			others: Number(pair[2]),
			showPairFirst: /立体|回して/.test(q),
		};
}
