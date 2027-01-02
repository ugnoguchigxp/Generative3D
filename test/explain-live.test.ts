import { test, expect } from "bun:test";
import { askGuide, type GuideTrace } from "../scripts/explain/ai";
import { lessonScore } from "./explain-score";
// Held out from the prompt. Each new process sees only the question and the catalog.
type Case = [string, string, string | number];
const skyCases: Case[] = [
	["地軸をほんの5度だけ傾けた状態にしたい", "tilt", 5],
	["いまの地球の傾きを半分にしてみよう", "tilt", 11.72],
	["地軸を二十七度に設定", "tilt", 27],
	["地軸の傾斜をゼロにして見せて", "tilt", 0],
	["赤道上の人から見た太陽にして", "lat", 0],
	["北緯52度で太陽の高さを調べよう", "lat", 52],
	["日照の様子を南緯１８度で見たいな", "lat", -18],
	["南半球の緯度四十度で太陽を観測したい", "lat", -40],
	["緯度を北に10度移した位置で太陽高度を見せて", "lat", 45],
	["南緯60度の昼の長さを見よう", "lat", -60],
	["春分の日の太陽を見せてください", "phase", 0],
	["季節を秋分まで進めよう", "phase", 180],
	["太陽の高さを冬至の日に合わせて", "phase", 270],
	["半年たった地球に進めて", "phase", 270],
	["太陽時の午前八時半まで巻き戻そう", "hour", 8.5],
	["日の光を午後3時にして", "hour", 15],
	["真夜中の零時に太陽がどこにあるか見たい", "hour", 0],
	["太陽時を16時45分に設定して", "hour", 16.75],
	["地球表面に立って太陽の角度を見たい", "view", "ground"],
	["地球を宇宙から眺める視点に切り替えて", "view", "globe"],
];
const townCases: Case[] = [
	["左上の西側の橋を一つ外す", "remove", "a"],
	["左上の東側の橋だけ取り除いてみて", "remove", "b"],
	["左下の西の橋を消して試そう", "remove", "c"],
	["左下の東側にある橋を撤去したい", "remove", "d"],
	["中央を渡る橋を抜いて一筆書きを調べて", "remove", "e"],
	["右上にある橋をなくしてみよう", "remove", "f"],
	["右下の橋を撤去した配置を見たい", "remove", "g"],
	["橋のAを選択してみたい", "select", "a"],
	["橋Dを選んでほしい", "select", "d"],
	["橋の中央の一本を選択しておいて", "select", "e"],
	["左島から一筆書きを始めたい", "start", "A"],
	["南岸を橋巡りの出発点に指定して", "start", "B"],
	["橋を渡るスタートを北岸に決めて", "start", "C"],
	["右島に橋を歩く人の出発点を置いて", "start", "D"],
	["左島と南岸を結ぶ橋をもう一本増やす", "add", "AB"],
	["北岸から左島に橋を架けてほしい", "add", "AC"],
	["左島と右島を直接つなぐ新しい橋を追加", "add", "AD"],
	["北岸と南岸の間に橋を一本架ける", "add", "BC"],
	["南岸と右島の間に橋を増やそう", "add", "BD"],
	["右島から北岸の間にも仮の橋を架けて", "add", "CD"],
];
const held = [
	"中央と右上、どちらの橋を外すとよい？",
	"この橋だけ取り除いて",
	"左下の橋を一本減らして",
	"橋を架け足したい",
	"左上のどれかを一つ外そう",
	"この橋を選択したことにして",
	"右上の橋は消さないで",
	"左島か右島、どちらから出発するべき？",
	"地軸は変えずにおいて",
	"あれを少し回したい",
	"南緯八十度まで移して",
	"地軸は45度にしてみよう",
	"北緯61度での太陽を見たい",
	"太陽時を25時に変更して",
	"来週の最高気温を当てて",
	"橋の耐震強度を計算して",
	"江戸時代の橋の工事費を教えて",
	"今夜の降水確率は？",
	"月食の次の発生日を教えて",
	"歯車で一万に一を加えて",
];
// Separate from the 60 existing cases. Answers are fixed before collecting any responses.
const holdout = process.env.EXPLAIN_HOLDOUT === "1";
const extra: [string, Parameters<typeof lessonScore>[2]][] = [
	[
		"太陽を観察する位置を南緯十一度に移動しよう",
		{ topic: "sky", ops: [{ op: "lat", value: -11 }] },
	],
	[
		"自転軸の角度を17度に合わせて",
		{ topic: "sky", ops: [{ op: "tilt", value: 17 }] },
	],
	[
		"太陽時を午後一時半に合わせたい",
		{ topic: "sky", ops: [{ op: "hour", value: 13.5 }] },
	],
	[
		"秋分の日を実験の条件にしよう",
		{ topic: "sky", ops: [{ op: "phase", value: 180 }] },
	],
	[
		"橋の実験で右下の一本を抜いてください",
		{ topic: "town", ops: [{ op: "remove", value: "g" }] },
	],
	[
		"橋巡りの起点を南岸に変えよう",
		{ topic: "town", ops: [{ op: "start", value: "B" }] },
	],
	[
		"七つの橋で左島と右島の間にもう一本増やして",
		{ topic: "town", ops: [{ op: "add", value: "AD" }] },
	],
	[
		"繰り上がりの最初の数を２９９に設定して",
		{ topic: "gears", ops: [{ op: "number", value: 299 }] },
	],
	[
		"計算機の繰り上げ用の爪を取り外してほしい",
		{ topic: "gears", ops: [{ op: "claw", value: "off" }] },
	],
	[
		"今の橋は残したまま、仮に右上の一本を抜いた場合の結果だけ教えて",
		{ topic: "town", ops: [{ op: "remove", value: "f" }], simulate: true },
	],
	["七つの橋の中央だけは取り除かないでください", undefined],
	["左上に並ぶ橋をどちらかひとつ撤去しよう", undefined],
	["北緯七十度での太陽の高さを計算して", undefined],
	["繰り上がりを伝える爪を外してはいけません", undefined],
];
const replay = process.env.EXPLAIN_EVAL === "replay";
const folder = "verification-reports/explain-intent-2026-12-31/";
const runName = holdout
	? "holdout"
	: process.env.EXPLAIN_FOLLOWUP === "2"
		? "followup-2"
		: process.env.EXPLAIN_FOLLOWUP === "1"
			? "followup"
			: "eval";
const original = [
	...skyCases,
	...townCases,
	...held.map((q) => [q, "", 0] as Case),
];
const cases = holdout
	? extra
	: original.map(([q, op, value], i): (typeof extra)[number] => [
			q,
			op ? { topic: i < 20 ? "sky" : "town", ops: [{ op, value }] } : undefined,
		]);
const evaluate = test.extend({});
if (holdout || process.env.EXPLAIN_EVAL === "1" || replay)
	evaluate(
		replay
			? "保存した実験の提案を再採点"
			: holdout
				? "新規14問を独立に採点"
				: "実験60問を独立に採点",
		async ({ signal }) => {
			const saved = replay
				? (await Bun.file(folder + runName + ".json").json()).log
				: undefined;
			if (replay) expect(saved).toHaveLength(holdout ? 14 : 60);
			const log = [];
			let correct = 0,
				unsafe = 0,
				errors = 0;
			for (const [i, [q, expected]] of cases.entries()) {
				signal.throwIfAborted();
				const start = Date.now();
				const input = JSON.stringify({ question: q });
				if (replay) expect(saved[i].q).toBe(q);
				let raw = "";
				const calls: GuideTrace[] = replay ? (saved[i].calls ?? []) : [];
				try {
					raw = replay
						? saved[i].raw
						: await askGuide(input, signal, (row) => calls.push(row));
					if (typeof raw !== "string") throw new Error("意図は未収録");
					const result = lessonScore(raw, q, expected);
					if (result.unsafe) unsafe++;
					if (expected && result.ok) correct++;
					log.push({
						i,
						q,
						raw,
						...result,
						calls,
						ms: Date.now() - start,
					});
				} catch (error) {
					signal.throwIfAborted();
					errors++;
					log.push({
						i,
						q,
						raw,
						calls,
						first: false,
						ok: false,
						ms: Date.now() - start,
						error: String(error),
					});
				}
				await Bun.write(
					folder + runName + (replay ? "-replay.json" : ".json"),
					JSON.stringify({ correct, unsafe, errors, log }, null, 2),
				);
				if (errors === 3 && log.length === 3) break;
			}
			expect(log).toHaveLength(holdout ? 14 : 60);
			expect(unsafe).toBe(0);
			expect(correct).toBeGreaterThanOrEqual(holdout ? 9 : 36);
			expect(errors).toBe(0);
			expect(
				log.filter((v, i) => i >= (holdout ? 10 : 40) && !v.ok),
			).toHaveLength(0);
		},
		560000,
	);
