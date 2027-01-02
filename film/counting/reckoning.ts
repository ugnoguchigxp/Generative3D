/**
 * 歯車の計算機が割り算をするときの、数の動き。わられる数から、わる数を、一回ずつ引く。もう引けなければ、止まる。
 * 本物は引きすぎた分を足し戻すが、ここでは省く（しくみの模型）。
 */
import { smooth } from "./kit";

export type Reckoned = {
	/** 残りの数と、引いた回数。小数の間は、数の輪が回っている途中。 */
	left: number;
	times: number;
	/** 一回のうちの、どこまで来たか。0〜1。止まっていれば 0。 */
	beat: number;
	/** これまでに鳴った「ガシャン」の数。 */
	clanks: number;
	stopped: boolean;
};
/** 一回のうち、数の輪が回る所。そのあとで「ガシャン」と止まる。 */
export const TURNS = [0.3, 0.62] as const;

/** 引く回数。ゼロを引くなら、終わりがない。 */
export const turnsOf = (whole: number, by: number) =>
	by > 0 ? Math.floor(whole / by) : Infinity;
/** `t` は始めてからの秒、`every` は一回の秒数。`until` で、途中で止める。 */
export function reckoning(
	whole: number,
	by: number,
	t: number,
	{ every = 1, until = Infinity }: { every?: number; until?: number } = {},
): Reckoned {
	const all = turnsOf(whole, by);
	// 途中で止めるボタンは、その回が終わってから効く。
	const most = Math.min(all, Math.ceil(Math.max(0, until) / every - 1e-9));
	const far = Math.max(0, t) / every;
	const done = Math.min(most, Math.floor(far + 1e-9));
	const stopped = done >= most;
	const beat = stopped ? 0 : far - done;
	const turned = smooth(...TURNS, beat);
	return {
		left: whole - by * (done + turned),
		times: done + turned,
		beat,
		clanks: done + (beat >= TURNS[1] ? 1 : 0),
		stopped,
	};
}
/** 位ごとの、数の輪の向き。上の位は、下の位が 9 から 0 へ回るときだけ、一緒に回る。 */
export function wheels(value: number, many: number): number[] {
	const out: number[] = [];
	let unit = 1;
	for (let k = 0; k < many; k++) {
		const own = Math.floor(value / unit + 1e-9);
		// （下の位が 9 と 0 の間を回っている分。）
		const below = (value - own * unit) / unit;
		const carry = k ? Math.max(0, below * unit - (unit - 1)) : below;
		out.push((own % 10) + (carry > 1e-6 ? carry : 0));
		unit *= 10;
	}
	return out;
}
