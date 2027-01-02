/** An old game as it goes on a screen: where the ball and the bats are at a second follows from that alone. */
import { mix, smooth, type V } from "../../algorithms/vector";
import { ink } from "./ink";
import type { Of } from "./plan";
import type { Own, Shown } from "./window";

/** At a second it is there; between two of them it goes straight on. */
type Way = readonly (readonly [second: number, x: number, y: number])[];
function along(way: Way, t: number): readonly [number, number] {
	const next = way.findIndex(([at]) => at > t);
	if (next < 0) return [way.at(-1)![1], way.at(-1)![2]];
	if (!next) return [way[0]![1], way[0]![2]];
	const [[a, x, y], [b, u, v]] = [way[next - 1]!, way[next]!];
	const much = (t - a) / (b - a);
	return [mix(x, u, much), mix(y, v, much)];
}

const [SIDE, EDGE] = [1.42, 0.86] as const;
const [BROAD, LONG] = [0.055, 0.34] as const;
const BALL = 0.042;
const OWN: V = [0.5, 0.78, 0.56];
const OTHER: V = [0.86, 0.6, 0.42];
const LIGHT: V = [0.9, 0.9, 0.86];

/** It misses: the ball comes, and its bat goes the other way. */
const MISSED: Way = [
	[0, 0.5, -0.5],
	[0.85, -SIDE + 0.07, 0.36],
	[2, SIDE, -0.44],
	[2.25, 1.9, -0.62],
];
const SCORED: Way = [
	[0, -0.5, 0.62],
	[0.12, -0.62, 0.68],
	[0.4, -SIDE + 0.07, 0.2],
	[1.5, SIDE - 0.07, -0.26],
	[3, -SIDE, 0.52],
	[3.25, -1.9, 0.64],
];

/** One ball after the other that it hits and the other bat misses: when each point is won, up to the ninth. */
const ON = (() => {
	const way: [number, number, number][] = [];
	const won: number[] = [];
	let t = 0;
	for (let k = 0; k < 8; k++) {
		const lasts = Math.max(0.8, 1.5 - 0.13 * k);
		const [from, hit, to] = [0, 1, 2].map(
			(i) => 0.55 * Math.sin(2.4 * k + 2.1 * i + 0.6),
		) as [number, number, number];
		way.push(
			[t, 0, from],
			[t + 0.36 * lasts, SIDE - 0.07, hit],
			[t + 0.92 * lasts, -SIDE, to],
			[t + 0.999 * lasts, -1.9, to + 0.1 * (to - hit)],
		);
		won.push(t + 0.96 * lasts);
		t += lasts;
	}
	return { way: way as Way, won };
})();

/** The bricks: so many across, so many rows; and which of them the ball breaks when, as it goes to and fro behind them. */
const [ACROSS, ROWS] = [14, 6] as const;
const [TOP, HIGH] = [0.62, 0.085] as const;
const WIDE = 3 / ACROSS;
const spotOf = (i: number) =>
	[
		((i % ACROSS) - (ACROSS - 1) / 2) * WIDE,
		TOP - (Math.floor(i / ACROSS) + 0.5) * HIGH,
	] as const;
/** The gap that it has made at the end of them. */
const GAP = ACROSS - 1;
const { way: BROKEN, gone } = (() => {
	const way: [number, number, number][] = [
		[0, 0.1, 0.04],
		[0.55, 0.62, -EDGE + 0.1],
		[1.62, spotOf(GAP)[0], TOP + 0.04],
		[1.7, spotOf(GAP)[0] - 0.02, EDGE - 0.04],
	];
	const gone = new Map<number, number>();
	let [t, x, step] = [1.7, spotOf(GAP)[0], -0.2];
	for (let k = 0; k < 46; k++) {
		if (Math.abs(x + step) > 1.42) step = -step;
		x += step;
		const column = Math.min(
			ACROSS - 1,
			Math.max(0, Math.round(x / WIDE + (ACROSS - 1) / 2)),
		);
		const row = Array.from({ length: ROWS }, (_, r) => r).find(
			(r) => column !== GAP && !gone.has(r * ACROSS + column),
		);
		// (Where there is none left it would fall out: it turns before that.)
		if (row === undefined) {
			step = -step;
			continue;
		}
		const y = TOP - row * HIGH + BALL;
		const lasts = 0.09 + 0.05 * row;
		way.push([t + lasts, x, y]);
		gone.set(row * ACROSS + column, t + lasts);
		t += 2 * lasts;
		x += step * 0.4;
		way.push([t, x, EDGE - 0.04]);
	}
	return { way: way as Way, gone };
})();

export function paddlegame(own: Own, does: Of<"paddlegame">): Shown {
	const sheet = ink(own, 6000);
	const field = () => {
		for (const y of [-1, 1])
			sheet.box(0, y * (EDGE + 0.05), 3.3, 0.03, [0.34, 0.38, 0.46]);
	};
	const count = (words: string, x: number, colour: V, flash = 0) => {
		if (flash) sheet.glow(x, 0.58, 0.5, colour, 0.5 * flash);
		sheet.words(words, x, 0.58, 0.26 * (1 + 0.25 * flash), colour);
	};
	const shakes = (t: number) =>
		0.05 * Math.sin(31 * t) +
		0.1 * Math.sin(13 * t + 1) +
		0.06 * Math.sin(47 * t);
	const court = (
		way: Way,
		t: number,
		[left, right]: readonly [number, number],
	) => {
		field();
		for (let i = 0; i < 15; i++)
			sheet.box(0, -EDGE + 0.06 + i * 0.1145, 0.016, 0.055, [0.34, 0.38, 0.46]);
		sheet.box(-SIDE, left, BROAD, LONG, OTHER);
		sheet.box(SIDE, right, BROAD, LONG, OWN);
		const [x, y] = along(way, t);
		if (Math.abs(x) < 1.75) sheet.disc(x, y, BALL, LIGHT);
	};
	const draw: Record<typeof does, (t: number) => void> = {
		"bat-misses"(t) {
			const right = mix(0.12, 0.5, smooth(0.9, 2, t)) + shakes(t);
			court(MISSED, t, [
				along(MISSED, Math.min(t, 0.85))[1] * smooth(0, 0.8, t),
				right,
			]);
			const lost = t >= 2.15;
			count(
				lost ? "21" : "20",
				-0.5,
				OTHER,
				lost ? Math.exp(-(t - 2.15) / 0.3) : 0,
			);
			count("0", 0.5, OWN);
		},
		"first-point"(t) {
			// (It still shakes, and is there all the same.)
			const near = smooth(0.7, 1.4, t);
			const right = mix(0.3, -0.24, near) + shakes(t) * mix(1, 0.24, near);
			const left = mix(0.2, -0.3, smooth(1.7, 2.8, t));
			court(SCORED, t, [left, right]);
			const got = t >= 3.15;
			count("0", -0.5, OTHER);
			count(got ? "1" : "0", 0.5, OWN, got ? Math.exp(-(t - 3.15) / 0.6) : 0);
			const hit = t > 1.5 ? Math.exp(-(t - 1.5) / 0.18) : 0;
			if (hit > 0.02) sheet.glow(SIDE - 0.07, -0.26, 0.3, LIGHT, 0.7 * hit);
		},
		"wins-on"(t) {
			const { way, won } = ON;
			// (Its bat is where the ball will be; the other goes there too late.)
			const [after, before] = [
				way.find(([at, x]) => x > 1 && at >= t) ?? way.at(-3)!,
				way.findLast(([at, x]) => x > 1 && at < t) ?? way[1]!,
			];
			const much = smooth(before[0], after[0], t);
			const right =
				before === after ? after[2] : mix(before[2], after[2], much);
			court(way, t, [-0.6 * along(way, t - 0.25)[1], right]);
			const many = won.filter((at) => at <= t).length;
			const last = won[many - 1];
			count("0", -0.5, OTHER);
			count(
				`${1 + many}`,
				0.5,
				OWN,
				last === undefined ? 0 : Math.exp(-(t - last) / 0.3),
			);
		},
		tunnel(t) {
			field();
			const colours: readonly V[] = [
				[0.76, 0.42, 0.38],
				[0.82, 0.54, 0.38],
				[0.82, 0.68, 0.42],
				[0.55, 0.68, 0.46],
				[0.42, 0.6, 0.66],
				[0.46, 0.52, 0.72],
			];
			for (let i = 0; i < ACROSS * ROWS; i++) {
				if (i % ACROSS === GAP) continue;
				const broken = gone.get(i) ?? 1e6;
				const [x, y] = spotOf(i);
				if (t < broken)
					sheet.box(
						x,
						y,
						WIDE - 0.014,
						HIGH - 0.014,
						colours[Math.floor(i / ACROSS)]!,
					);
				else if (t < broken + 0.16)
					sheet.box(x, y, WIDE, HIGH, LIGHT, 1 - (t - broken) / 0.16);
			}
			const [x, y] = along(BROKEN, t);
			const bat = along(BROKEN, Math.min(t, 0.55))[0];
			sheet.box(
				bat + 0.16 * Math.sin(0.8 * Math.max(0, t - 0.55)),
				-EDGE + 0.02,
				0.42,
				BROAD,
				OWN,
			);
			sheet.disc(x, y, BALL, LIGHT);
		},
	};
	return {
		objects: [sheet.object],
		set(t) {
			sheet.clear();
			draw[does](t);
			sheet.done();
		},
		dispose: () => sheet.dispose(),
	};
}
