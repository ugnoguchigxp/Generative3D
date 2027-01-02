/** Two pictures of the tale of the fluff: what a car sounds like within, as a wave, and five thousand small lights. */
import { mix, smooth, type V } from "../../algorithms/vector";
import { ink } from "./ink";
import { type Of, SOUNDS } from "./plan";
import type { Own, Shown } from "./window";

const PALE: V = [0.86, 0.88, 0.88];
const DIM: V = [0.3, 0.35, 0.42];
const LINE: V = [0.52, 0.76, 0.78];
const LAMP: V = [0.96, 0.78, 0.46];

/** From 0 to 1, the same for the same number. */
const chance = (n: number) => {
	const it = Math.sin(n * 127.1 + 311.7) * 43758.5453;
	return it - Math.floor(it);
};

// --- the wave ---

/** So many bars from the left to the right. */
const BARS = 110;
const { first: FROM, second: SECOND, lasts: PLAYS, both: BOTH } = SOUNDS;
const [LEFT, RIGHT, TALL] = [-1.42, 1.62, 0.3] as const;
/** As loud as the other one, though no two of its bars are alike: the highest of each is as high. */
const loud = (which: 1 | 2, i: number) => {
	const own = chance(i + 1000 * which);
	const slow = 0.5 + 0.5 * Math.sin(i * 0.31 + which * 2.1);
	return Math.min(1, 0.34 + 0.4 * own + 0.26 * slow * (0.5 + 0.5 * own));
};

export function soundwaves(own: Own): Shown {
	const sheet = ink(own, 1400);
	const wave = (which: 1 | 2, y: number, much: number, tall: number) => {
		sheet.words(`${which}`, -1.61, y, 0.2, PALE);
		sheet.box((LEFT + RIGHT) / 2, y, RIGHT - LEFT, 0.008, DIM);
		for (let i = 0; i < BARS; i++) {
			const at = (i + 0.5) / BARS;
			if (at > much) break;
			// (The one that sounds now is brighter.)
			const now = much < 1 ? Math.max(0, 1 - (much - at) * 30) : 0;
			sheet.box(
				mix(LEFT, RIGHT, at),
				y,
				0.016,
				2 * tall * loud(which, i),
				[0, 1, 2].map((k) => mix(LINE[k]!, PALE[k]!, now)) as unknown as V,
			);
		}
		if (much > 0 && much < 1)
			sheet.box(mix(LEFT, RIGHT, much), y, 0.01, 2.3 * tall, LAMP);
	};
	const compares = (t: number) => {
		if (t < FROM + PLAYS + 0.15) return wave(1, 0, (t - FROM) / PLAYS, 0.62);
		if (t < BOTH) return wave(2, 0, (t - SECOND) / PLAYS, 0.62);
		const [up, down] = [0.44, -0.44];
		wave(1, up, 1, TALL);
		wave(2, down, 1, TALL);
		// (From one end to the other: neither is higher.)
		const much = smooth(BOTH + 0.6, BOTH + 2, t);
		if (much > 0)
			for (const y of [up, down])
				for (const side of [-1, 1])
					sheet.box(
						LEFT + ((RIGHT - LEFT) * much) / 2,
						y + side * (TALL + 0.012),
						(RIGHT - LEFT) * much,
						0.014,
						LAMP,
					);
	};
	return {
		objects: [sheet.object],
		set(t) {
			sheet.clear();
			compares(t);
			sheet.done();
		},
		dispose: () => sheet.dispose(),
	};
}

// --- five thousand ---

const [ACROSS, UP] = [100, 50] as const;
const APART = 0.0345;
const dots = Array.from({ length: ACROSS * UP }, (_, i) => {
	const [a, b] = [i % ACROSS, Math.floor(i / ACROSS)];
	return {
		x: (a - (ACROSS - 1) / 2) * APART,
		y: (b - (UP - 1) / 2) * APART * 1.08,
	};
});
/** Twenty of them, far enough from each other that one can count them: five across and four up, each a little off its place. */
const TWENTY = Array.from({ length: 20 }, (_, k) => {
	const a = Math.round(8 + (k % 5) * 20.5 + 9 * (chance(k + 3) - 0.5));
	const b = Math.round(
		6 + Math.floor(k / 5) * 12.3 + 6 * (chance(k + 40) - 0.5),
	);
	return b * ACROSS + a;
});
const first = new Set(TWENTY);
/** When each is lit as all of them are: from where the first twenty are outwards, some sooner and some later. */
const [BEGINS, LASTS] = [0.8, 4.6] as const;
const lit = (() => {
	const far = dots.map(({ x, y }) =>
		Math.min(...TWENTY.map((k) => Math.hypot(x - dots[k]!.x, y - dots[k]!.y))),
	);
	const most = Math.max(...far);
	return far.map((it, i) =>
		first.has(i)
			? -1
			: BEGINS + LASTS * (0.78 * (it / most) + 0.22 * chance(i + 7)),
	);
})();

export function fivethousand(own: Own, does: Of<"fivethousand">): Shown {
	const sheet = ink(own, 2 * dots.length + 20 * 14 + 40);
	return {
		objects: [sheet.object],
		set(t) {
			sheet.clear();
			if (does === "twenty")
				for (const [k, i] of TWENTY.entries()) {
					const much = smooth(0.6 + 0.09 * k, 0.8 + 0.09 * k, t);
					const { x, y } = dots[i]!;
					if (much > 0) sheet.glow(x, y, 0.12 * much, LAMP, 0.55 * much);
				}
			for (const [i, { x, y }] of dots.entries()) {
				const at =
					does === "all-lit"
						? lit[i]!
						: first.has(i)
							? 0.6 + 0.09 * TWENTY.indexOf(i)
							: Number.POSITIVE_INFINITY;
				const much = t >= at ? Math.min(1, (t - at) / 0.2 + 0.2) : 0;
				// (As it comes on it is brighter than it stays.)
				const flash = much ? Math.exp(-(t - at) / 0.35) : 0;
				const wide = mix(0.011, 0.021 + 0.007 * flash, much);
				sheet.box(
					x,
					y,
					wide,
					wide,
					[0, 1, 2].map((k) =>
						mix(DIM[k]!, mix(LAMP[k]!, 1, 0.5 * flash), much),
					) as unknown as V,
				);
			}
			sheet.done();
		},
		dispose: () => sheet.dispose(),
	};
}
