import { operations } from "../core/protocol";
import type { Domain } from "../core/session";

export type Gears = {
	topic: "gears";
	number: number;
	claw: boolean;
	time: number;
};
export const order = ["一", "十", "百", "千"];
const start = 0.15,
	duration = 0.62,
	delay = 0.53,
	end = 2.6;
/** Wheel zero is the units wheel. A 9 releases the pawl just before the detent. */
export function wheels(m: Gears) {
	let driven = true;
	return order.map((name, i) => {
		const digit = Math.floor(m.number / 10 ** i) % 10;
		const active = driven;
		const carry = active && m.claw && digit === 9;
		driven = carry;
		const t = active
			? Math.max(0, Math.min(1, (m.time - start - delay * i) / duration))
			: 0;
		const angle = t * t * (3 - 2 * t);
		return {
			name,
			digit,
			active,
			carry,
			angle,
			current: (digit + Math.round(angle)) % 10,
			final: (digit + Number(active)) % 10,
		};
	});
}
export function display(m: Gears, final = false) {
	return wheels(m)
		.map((w) => (final ? w.final : w.current))
		.reverse()
		.join("");
}
const op = operations<Gears>();
export const gears: Domain<Gears> = {
	initial: () => ({ topic: "gears", number: 999, claw: true, time: 0 }),
	commands: {
		number: op.number("最初の数。これに1を加える", 0, 999, 1, (m, number) =>
			m.number === number ? m : { ...m, number, time: 0 },
		),
		claw: op.choice("繰り上げの爪を付けるon・外すoff", ["on", "off"], (m, v) =>
			m.claw === (v === "on") ? m : { ...m, claw: v === "on", time: 0 },
		),
	},
	at: (m, time) => ({ ...m, time }),
	timeline: (m) => ({
		position: m.time,
		end,
		step: 0.01,
		loop: false,
		rate: 0.64,
		format: (t) => t.toFixed(2) + "秒",
	}),
	context: (m) =>
		`${m.number} + 1・爪${m.claw ? "あり" : "なし"}・${m.time.toFixed(2)}秒`,
	summary: (m) =>
		`${m.claw ? "爪あり" : "爪なし"}　現在 ${display(m)}　停止時 ${display(m, true)}`,
	describe(m, focus) {
		if (focus === "hint")
			return "右端の数字が9から0に変わるとき、隣の歯車を押すものを探しましょう。";
		const changed = wheels(m)
			.filter((w) => w.active)
			.map((w) => w.name + "の位");
		const result = `${m.number} から右端を一目盛り進めると、表示は ${display(m, true)} になります。`;
		const why =
			m.number % 10 !== 9
				? "一の位が9ではないので、今回は爪があっても繰り上がりません。"
				: m.claw
					? "9から0に戻るたびに爪が左隣の歯車を一目盛り押します。"
					: `爪がないため、一の位が0に戻っても、十の位には伝わりません。正しい和は ${m.number + 1} です。`;
		return (
			result +
			"\n" +
			why +
			(focus === "result" ? "" : "\n動く順番　" + changed.join(" → "))
		);
	},
	playText: (m) =>
		"右端から歯車の動きを追います。\n" + gears.describe(m, "steps"),
	unavailable: "最初の数を設定してください。",
	clarify:
		"最初の数を0〜999で指定するか、繰り上げの爪を付けるか外すかを教えてください。",
	unsupported: "この計算機では0〜999の数に1を足すしくみを試せます。",
};
