/**
 * Motions that were recorded of people, as few numbers as they can be told by: each is a list of moments, and at each where
 * the hips and the feet are, in lengths of a leg, and which way the trunk and the arms go. So any body does them on its own
 * legs. scripts/play/takes makes them out of the recordings.
 */
import { Quaternion, Vector3 } from "three";
import type { Side } from "../people";

/** What is told of each moment, in this order, and how many numbers it has. */
export const CHANNELS = [
	["hips", 3],
	["hipsTurn", 3],
	["chestTurn", 3],
	...(["left", "right"] as const).flatMap((side) => [
		[`${side}Foot`, 3] as const,
		[`${side}FootTurn`, 3] as const,
		[`${side}Toes`, 1] as const,
		[`${side}Knee`, 3] as const,
		[`${side}Upper`, 3] as const,
		[`${side}Fore`, 3] as const,
		[`${side}Palm`, 3] as const,
		[`${side}Fingers`, 3] as const,
	]),
] as const;
export const WIDTH = CHANNELS.reduce((sum, [, size]) => sum + size, 0);
/** Steps of one, of each number: places are told to a millimetre, and ways and turns as finely as anybody sees. */
export const FINE = CHANNELS.flatMap(([name, size]) =>
	Array.from({ length: size }, () =>
		/^(hips|leftFoot|rightFoot)$/.test(name) ? 1000 : 200,
	),
);

export type Take = {
	/** Hundredths of a second from when the ball is met, of each moment. */
	moments: readonly number[];
	/** All the numbers, one channel after the other, each as its first and then by how much it changes. */
	told: string;
};
type Limb = {
	foot: Vector3;
	footTurn: Quaternion;
	toes: number;
	knee: Vector3;
	upper: Vector3;
	fore: Vector3;
	palm: Vector3;
	fingers: Vector3;
};
export type Caught = {
	hips: Vector3;
	hipsTurn: Quaternion;
	chestTurn: Quaternion;
} & Record<Side, Limb>;

/** Small whole numbers as letters: the smaller, the fewer. */
const LETTERS =
	"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
export function letters(all: readonly number[]) {
	let out = "";
	for (const it of all) {
		let n = it < 0 ? -2 * it - 1 : 2 * it;
		do {
			const more = n > 31;
			out += LETTERS[(n & 31) | (more ? 32 : 0)];
			n >>= 5;
		} while (n);
	}
	return out;
}
export function numbers(told: string) {
	const out: number[] = [];
	let n = 0;
	let shift = 0;
	for (const letter of told) {
		const bits = LETTERS.indexOf(letter);
		n |= (bits & 31) << shift;
		shift += 5;
		if (bits & 32) continue;
		out.push(n & 1 ? -(n + 1) / 2 : n / 2);
		n = shift = 0;
	}
	return out;
}

type Row = { second: number; of: number[] };
const read = new WeakMap<Take, Row[]>();
function rowsOf(take: Take) {
	let rows = read.get(take);
	if (!rows) {
		const all = numbers(take.told);
		const { moments } = take;
		rows = moments.map((at) => ({ second: at / 100, of: [] }));
		for (let c = 0; c < WIDTH; c++) {
			let sum = 0;
			for (const [i, row] of rows.entries())
				row.of.push((sum += all[c * moments.length + i]!) / FINE[c]!);
		}
		read.set(take, rows);
	}
	return rows;
}
/** Through all of them, as a limb goes that is never still: by where it was and where it is going. */
export function through(rows: readonly Row[], t: number) {
	const last = rows.length - 1;
	if (t <= rows[0]!.second) return rows[0]!.of;
	if (t >= rows[last]!.second) return rows[last]!.of;
	const k = rows.findIndex(({ second }) => second > t) - 1;
	const [a, b] = [rows[k]!, rows[k + 1]!];
	const long = b.second - a.second;
	const s = (t - a.second) / long;
	return a.of.map((from, i) => {
		const to = b.of[i]!;
		const at = (n: number) => {
			const [p, q, r] = [rows[n - 1], rows[n]!, rows[n + 1]];
			const before = p && (q.of[i]! - p.of[i]!) / (q.second - p.second);
			const after = r && (r.of[i]! - q.of[i]!) / (r.second - q.second);
			if (before === undefined || after === undefined) return 0;
			const [m, n_] = [q.second - p!.second, r!.second - q.second];
			return (before * n_ + after * m) / (m + n_);
		};
		const [m, n] = [at(k) * long, at(k + 1) * long];
		return (
			from * (1 + 2 * s) * (1 - s) ** 2 +
			m * s * (1 - s) ** 2 +
			to * s * s * (3 - 2 * s) +
			n * s * s * (s - 1)
		);
	});
}
/** A turn by the axis that it is about, as long as it is far. */
export const turnOf = (v: Vector3) => {
	const angle = v.length();
	return angle < 1e-6
		? new Quaternion()
		: new Quaternion().setFromAxisAngle(v.clone().divideScalar(angle), angle);
};
/** What they do at a second; of somebody whose strong side is the left, all of it the other way round. */
export function caughtAt(take: Take, second: number, strong: Side): Caught {
	const of = through(rowsOf(take), second);
	const turned = strong === "left" ? -1 : 1;
	let n = 0;
	const place = () => new Vector3(turned * of[n++]!, of[n++]!, of[n++]!);
	const turn = () =>
		turnOf(new Vector3(of[n++]!, turned * of[n++]!, turned * of[n++]!));
	const way = () => place().normalize();
	const limb = (): Limb => ({
		foot: place(),
		footTurn: turn(),
		toes: of[n++]!,
		knee: way(),
		upper: way(),
		fore: way(),
		palm: way(),
		fingers: way(),
	});
	const [hips, hipsTurn, chestTurn] = [place(), turn(), turn()];
	const [a, b] = [limb(), limb()];
	return {
		hips,
		hipsTurn,
		chestTurn,
		left: turned < 0 ? b : a,
		right: turned < 0 ? a : b,
	};
}
