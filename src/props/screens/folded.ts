/** One string that folds, a wall of them, and what is on the screens of those who look for their shapes. */
import { mix, smooth, type V } from "../../algorithms/vector";
import { EACH, foldOf, type Recipe } from "./fold";
import { ink, type Ink } from "./ink";
import { HIGH, type Of, WIDE } from "./plan";
import { type Cell, strand, strands, wallOf } from "./strands";
import type { Own, Shown } from "./window";

/** The one that is seen from near; on the wall it is the one in the middle. */
const HERO: Recipe = { of: "both", many: 4, loose: [2.35, 0.8] };
const PLACES = 460;
const heroFold = () => foldOf(HERO, PLACES, 3);
const AMBER: V = [0.96, 0.74, 0.4];
const BLUE: V = [0.47, 0.62, 0.82];
const PALE: V = [0.84, 0.86, 0.88];

export function foldstring(own: Own, does: Of<"foldstring">): Shown {
	const hero = strand(own, heroFold());
	const spots = ink(own, 400);
	const muchAt: Record<typeof does, (t: number) => number> = {
		"folds-up": (t) => smooth(0, 5.5, t),
		snaps: (t) => smooth(0, 0.33, t),
		docks: (t) => smooth(0, 1.6, t),
		loosens: (t) => 1 - smooth(0, 1.8, t),
	};
	return {
		objects: [hero.object, spots.object],
		set(t) {
			const much = muchAt[does](t);
			// (Folded in one go it gives a start, and is still.)
			const start =
				does === "snaps" ? Math.exp(-Math.max(0, t - 0.2) / 0.16) : 0;
			const size = 1.7 * (1 + 0.08 * start * smooth(0.1, 0.33, t));
			// (Its hollow stays where one sees into it.)
			const turned =
				does === "docks"
					? 0.36 + 0.06 * Math.sin(0.6 * t)
					: 0.34 * Math.sin(0.5 * t) * much;
			hero.set({
				much,
				second: t,
				turned,
				size: mix(1, size, much),
				lit: mix(0.86, 1, much) + 0.5 * start * smooth(0.1, 0.33, t),
			});
			spots.clear(0.1);
			if (does === "docks") {
				// It comes from the right, slows down, and is drawn in.
				const t1 = smooth(1.9, 3, t);
				const t2 = smooth(3, 3.2, t);
				const from: readonly [number, number] = [1.3, 0.94];
				const near: readonly [number, number] = [0.12, 0.62];
				const at = [0, 1].map((k) =>
					mix(mix(from[k]!, near[k]!, t1), [0.03, 0.2][k]!, t2),
				) as [number, number];
				const seen = smooth(1.7, 2, t);
				const flash = t > 3.2 ? Math.exp(-(t - 3.2) / 0.5) : 0;
				spots.glow(
					...at,
					0.34 + 0.5 * flash,
					AMBER,
					seen * (0.25 + 0.5 * flash),
				);
				spots.disc(...at, 0.105, [0.1, 0.08, 0.07], seen, 28);
				spots.disc(...at, 0.09, AMBER, seen, 28);
				spots.disc(
					at[0] - 0.028,
					at[1] + 0.03,
					0.024,
					[1, 0.93, 0.76],
					seen,
					14,
				);
			}
			spots.done();
		},
		dispose() {
			hero.dispose();
			spots.dispose();
		},
	};
}

/** So many strings there are across the wall and up it, and how far one is from the next. */
const [ACROSS, UP] = [160, 90] as const;
const APART = WIDE / ACROSS;
const NEVER = 1e6;
/** The kinds of strings on the wall. */
const KINDS: readonly Recipe[] = [
	{ of: "both", many: 4, loose: [0.94, 0.6] },
	{ of: "coils", many: 4, loose: [0.94, 0.62] },
	{ of: "both", many: 3, loose: [0.94, 0.6] },
	{ of: "bands", many: 5, loose: [0.94, 0.64] },
	{ of: "coils", many: 5, loose: [0.94, 0.6] },
	{ of: "both", many: 5, loose: [0.94, 0.62] },
];
const placeOf = (x: number, y: number) =>
	[
		(x + 0.5) * APART - WIDE / 2,
		HIGH / 2 - (y + 0.5) * APART * (HIGH / UP / APART),
	] as const;
/** Goes from one zoom to another as if one went away from it at one speed. */
const zoomed = (from: number, to: number, t: number) => from * (to / from) ** t;

export function foldwall(own: Own, does: Of<"foldwall">): Shown {
	const wall = wallOf();
	/** When each of them folds and lights up. */
	const whenOf = (x: number, y: number): readonly [number, number] => {
		if (does === "shared-out") return [-NEVER, -NEVER];
		if (does === "all-fold") {
			// One, two, four, eight …: as many again every 0.435 seconds, from the upper left corner on.
			const far = Math.hypot(x, y * 1.02 + ((x * 7 + y * 3) % 5) * 0.12);
			const before = (Math.PI * far * far) / 4;
			const at = 0.6 + 0.435 * Math.log2(Math.max(1, before + 1));
			return [at, at + 0.1];
		}
		if (does === "one-more")
			return y !== 45
				? [NEVER, NEVER]
				: x === 79
					? [-NEVER, -NEVER]
					: x === 80
						? [2.05, 0.3]
						: [NEVER, NEVER];
		const near = x >= 58 && x < 62 && y >= 48 && y < 51;
		return near ? [-NEVER, -NEVER] : [NEVER, NEVER];
	};
	const cells: Cell[] = Array.from({ length: ACROSS * UP }, (_, i) => {
		const [x, y] = [i % ACROSS, Math.floor(i / ACROSS)];
		const [folds, lights] = whenOf(x, y);
		return { at: placeOf(x, y), folds, lights };
	});
	const all = strands(
		own,
		KINDS.map((it, i) => foldOf(it, 40, i + 2)),
		cells,
		APART * 0.92,
		wall,
	);
	const shared = does === "shared-out" ? sharing(own) : undefined;
	const look = (zoom: number, x: number, y: number) => {
		// (Never beyond the edge of the wall.)
		const [wide, high] = [WIDE, HIGH].map(
			(it) => (it / 2) * (1 - 1 / zoom),
		) as [number, number];
		wall.uZoom.value = zoom;
		wall.uThick.value = mix(2.5, 1, smooth(1, 12, zoom));
		wall.uMiddle.value.set(
			Math.min(wide, Math.max(-wide, x)),
			Math.min(high, Math.max(-high, y)),
		);
	};
	const set: Record<typeof does, (t: number) => void> = {
		"one-more"(t) {
			const back = smooth(3.4, 10, t);
			look(zoomed(34, 1, back), ...([0, placeOf(0, 45)[1]] as const));
			// (The others are there from the moment that one goes back from the two.)
			// (So small they would be all but black.)
			wall.uDim.value = smooth(3.2, 5, t) * mix(1, 2.2, back);
		},
		"few-known"(t) {
			const back = smooth(1.2, 7, t);
			look(zoomed(15, 1, back), ...placeOf(59.5, 49));
			wall.uDim.value = mix(0.9, 2.2, back);
		},
		"all-fold"(t) {
			// (All that is lit so far is in the picture, and as much again.)
			look(zoomed(22, 1, smooth(1.4, 6.4, t)), -WIDE / 2, HIGH / 2);
			wall.uDim.value = 0.9;
			wall.uBright.value = 1 + 0.25 * Math.exp(-(((t - 6.8) / 0.5) ** 2));
		},
		"shared-out"(t) {
			look(zoomed(3.2, 1.6, smooth(0, 5, t)), 0, 0);
			wall.uBright.value = mix(0.75, 0.16, smooth(0, 1.6, t));
		},
	};
	return {
		objects: [all.object, ...(shared?.objects ?? [])],
		set(t) {
			wall.uSecond.value = t;
			set[does](t);
			shared?.set(t);
		},
		dispose() {
			all.dispose();
			shared?.dispose();
		},
	};
}

/** Windows as they are in one country or another, about their middle: the outline from below on the left, round to the right, and its bars. */
type Window = {
	at: readonly [number, number];
	wide: number;
	high: number;
	head: "flat" | "round" | "pointed" | "disc";
	bars: readonly [across: number, up: number];
};
const WINDOWS: readonly Window[] = [
	{ at: [-1.28, 0.52], wide: 0.52, high: 0.62, head: "pointed", bars: [2, 1] },
	{ at: [-0.52, 0.6], wide: 0.6, high: 0.46, head: "flat", bars: [3, 2] },
	{ at: [0.22, 0.56], wide: 0.5, high: 0.5, head: "disc", bars: [2, 2] },
	{ at: [0.96, 0.6], wide: 0.66, high: 0.42, head: "flat", bars: [1, 1] },
	{ at: [-1.36, -0.42], wide: 0.6, high: 0.46, head: "flat", bars: [2, 1] },
	{ at: [-0.68, -0.38], wide: 0.42, high: 0.66, head: "round", bars: [2, 3] },
	{ at: [0.04, -0.44], wide: 0.7, high: 0.5, head: "flat", bars: [4, 3] },
	{ at: [0.76, -0.38], wide: 0.42, high: 0.66, head: "round", bars: [1, 1] },
	{ at: [1.38, -0.42], wide: 0.48, high: 0.56, head: "pointed", bars: [2, 2] },
];
function outlineOf({ wide, high, head }: Window, more = 0): [number, number][] {
	const [a, b] = [wide / 2 + more, high / 2 + more];
	const steps = 14;
	const arc = (from: number, to: number, y: number, r: number) =>
		Array.from({ length: steps + 1 }, (_, i): [number, number] => {
			const t = from + ((to - from) * i) / steps;
			return [r * Math.cos(t), y + r * Math.sin(t)];
		});
	if (head === "disc") return arc(0, 2 * Math.PI, 0, a).slice(1);
	const foot: [number, number][] = [
		[-a, -b],
		[a, -b],
	];
	if (head === "flat") return [...foot, [a, b], [-a, b]];
	if (head === "round") return [...foot, ...arc(0, Math.PI, b - a, a)];
	return [
		...foot,
		[a, b - a * 1.1],
		[a * 0.72, b - a * 0.5],
		[0, b],
		[-a * 0.72, b - a * 0.5],
		[-a, b - a * 1.1],
	];
}
function drawnWindow(sheet: Ink, one: Window, much: number, warm: number) {
	const [x, y] = one.at;
	const grown = (places: readonly [number, number][]) =>
		places.map(([a, b]) => [x + a * much, y + b * much] as const);
	const inner = outlineOf(one);
	sheet.poly(grown(outlineOf(one, 0.035)), [0.36, 0.3, 0.27]);
	sheet.poly(grown(inner), [
		mix(0.14, 0.6, warm),
		mix(0.15, 0.46, warm),
		mix(0.2, 0.29, warm),
	]);
	return () => {
		const [across, up] = one.bars;
		const top = one.head === "round" ? one.high / 2 - 0.05 : one.high / 2;
		for (let i = 1; i < across; i++) {
			const a = one.wide * (i / across - 0.5);
			const cut =
				one.head === "disc"
					? Math.sqrt(Math.max(0, (one.wide / 2) ** 2 - a * a))
					: top;
			sheet.line(
				[x + a * much, y - cut * much],
				[x + a * much, y + cut * much],
				0.014,
				[0.36, 0.3, 0.27],
			);
		}
		for (let i = 1; i < up; i++) {
			const b = one.high * (i / up - 0.5);
			const cut =
				one.head === "disc"
					? Math.sqrt(Math.max(0, (one.wide / 2) ** 2 - b * b))
					: one.wide / 2;
			sheet.line(
				[x - cut * much, y + b * much],
				[x + cut * much, y + b * much],
				0.014,
				[0.36, 0.3, 0.27],
			);
		}
	};
}
function sharing(own: Own): Shown {
	const under = ink(own, 900);
	const all = WINDOWS.map((_, i) =>
		strand(own, foldOf(KINDS[i % KINDS.length]!, 190, i + 2)),
	);
	return {
		objects: [under.object, ...all.map(({ object }) => object)],
		set(t) {
			// (The wall is behind the windows.)
			under.clear(0.16);
			for (const [i, one] of WINDOWS.entries()) {
				const opens = smooth(0.5 + 0.16 * i, 1.1 + 0.16 * i, t);
				const goes = smooth(1.2 + 0.2 * i, 2.6 + 0.2 * i, t);
				if (opens) drawnWindow(under, one, opens, goes)();
				// (Each comes from a place of its own on the wall, in a bow.)
				const [a, b] = one.at;
				const from = [
					0.35 * Math.sin(i * 2.4),
					0.2 * Math.cos(i * 1.7),
				] as const;
				const bow = 0.3 * Math.sin(Math.PI * goes) * (i % 2 ? 1 : -1);
				all[i]!.set({
					much: 1,
					turned: 0.7 * Math.sin(0.5 * t + i),
					at: [
						mix(from[0], a, goes) + bow * 0.4,
						mix(from[1], b, goes) + bow,
						0.32,
					],
					size: mix(0.05, 0.36, smooth(0.6 + 0.2 * i, 2.4 + 0.2 * i, t)),
					lit: smooth(0.7 + 0.2 * i, 1.4 + 0.2 * i, t),
				});
			}
			under.done();
		},
		dispose() {
			for (const it of [under, ...all]) it.dispose();
		},
	};
}

/** Where the moon is, and where the ladder stands. */
const MOON = [0.86, 0.5] as const;
const FOOT = [-0.72, -0.84] as const;
/**
 * The first ten of 2018, by what is summed up on predictioncenter.org/casp13/zscores_final.cgi of the 43 problems with
 * next to nothing to go by (FM and TBM/FM, first models, GDT_TS, over 0). Only the first says who it is.
 */
const BARS = [78.3, 54.3, 50.7, 46.2, 42.8, 42.3, 40.4, 38.3, 38.1, 37.6];
export function shapescreen(own: Own, does: Of<"shapescreen">): Shown {
	const sheet = ink(own, 24_000);
	const main = strand(
		own,
		heroFold(),
		!["misfit", "far-off", "closes-in"].includes(does),
	);
	const second = strand(own, heroFold(), false);
	/** Where the parts are that the first of two shapes has not got. */
	const missing = (u: number) =>
		(u > 0.13 && u < 0.24) || (u > 0.46 && u < 0.56) || (u > 0.8 && u < 0.9);
	const cloud = (alpha: number) => {
		// (Blurred, as what was measured is.)
		for (let i = 0; i < PLACES; i += 3) {
			const from = i * EACH;
			for (let k = 0; k < 2; k++) {
				const a = Math.sin(i * 12.9898 + k * 78.2) * 43_758.5;
				const off = (it: number) => (it - Math.floor(it) - 0.5) * 0.1;
				sheet.glow(
					1.5 * (cloudAt[from]! + off(a)),
					1.5 * (cloudAt[from + 1]! + off(a * 1.7)),
					0.05 + 0.03 * Math.abs(off(a * 2.3)) * 10,
					PALE,
					alpha,
				);
			}
		}
	};
	const cloudAt = new Float32Array(PLACES * EACH);
	heroFold().at(cloudAt, 1);
	const draw: Record<typeof does, (t: number) => void> = {
		misfit: (t) => laid(t, 1),
		"far-off": (t) => laid(t, 3.4),
		// (Each time some of what is wrong is put right.)
		"closes-in": (t) =>
			laid(
				t,
				[1, 2, 3, 4].reduce(
					(left, at) => left * (1 - 0.62 * smooth(at, at + 0.45, t)),
					3.4,
				),
			),
		ranking(t) {
			for (const [i, long] of BARS.entries()) {
				const much = smooth(
					0.1 * (BARS.length - i) * 0.8,
					0.1 * (BARS.length - i) * 0.8 + 0.7,
					t,
				);
				const y = 0.78 - i * 0.172;
				const wide = (long / BARS[0]!) * 2.35 * much;
				sheet.box(-0.72, y, 0.05, 0.05, i ? BLUE : AMBER, i ? 0.4 : 1);
				if (wide > 0.001)
					sheet.box(
						-0.62 + wide / 2,
						y,
						wide,
						i ? 0.1 : 0.125,
						i ? BLUE : AMBER,
						i ? 0.55 : 1,
					);
			}
			sheet.words("AlphaFold", -1.24, 0.78, 0.115, AMBER);
		},
		fits(t) {
			const down = smooth(1, 2.4, t);
			cloud(mix(0.3, 0.44, down) * (0.86 + 0.14 * Math.sin(1.7 * t)));
			main.set({
				much: 1,
				size: 1.5,
				at: [mix(0.5, 0, down), mix(1.75, 0, down), 0.15],
				colour: AMBER,
				lit: t > 2.4 ? 1 + 0.5 * Math.exp(-(t - 2.4) / 0.4) : 1,
			});
		},
		gaps(t) {
			const over = smooth(0.8, 2.4, t);
			main.set({
				much: 1,
				size: 1.5,
				colour: BLUE,
				there: (u) => !missing(u),
				at: [0, 0, -0.1],
				lit: mix(0.3, 1, over),
			});
			second.set({
				much: 1,
				size: 1.5,
				colour: AMBER,
				at: [mix(2.6, 0, over), 0, 0.02],
				lit: t > 2.4 ? 1 + 0.6 * Math.exp(-(t - 2.4) / 0.5) : 1,
				// (Where both are, the one that was measured stays before the other.)
				...(t > 2.4 && { there: (u) => u > 0.11 && missing(u) }),
			});
			// (What was measured is seen as through a mist, until the other lies on it.)
			sheet.at(0.4);
			cloud(0.4 * (1 - over));
		},
		"shape-turns"(t) {
			main.set({ much: 1, size: 1.5, turned: 0.55 * t });
		},
		card(t) {
			const much = smooth(0.8, 1.5, t);
			const across = Math.cos(Math.PI * much);
			const wide = 2.5 * Math.max(0.012, Math.abs(across));
			const front = across > 0;
			sheet.box(0, 0, wide + 0.06, 1.12, [0.3, 0.29, 0.3]);
			sheet.box(
				0,
				0,
				wide,
				1.06,
				front ? [0.86, 0.84, 0.78] : [0.24, 0.32, 0.46],
			);
			sheet.words(
				front ? "427" : "AlphaFold",
				0,
				0,
				front ? 0.58 : 0.36,
				front ? [0.2, 0.21, 0.25] : [0.96, 0.8, 0.5],
				{ across: Math.abs(across) },
			);
		},
		/** From the ground towards the moon: as long as it is, it ends far below it. */
		"far-moon"(t) {
			for (let i = 0; i < 46; i++) {
				const [x, y] = [
					1.62 * Math.sin(12.9 * i + 1),
					-0.62 + 0.77 * (1 + Math.sin(7.7 * i * i + 2)),
				];
				if (Math.hypot(x - MOON[0], y - MOON[1]) < 0.34) continue;
				sheet.disc(x, y, 0.005 + 0.005 * ((i * 7) % 3), PALE, 0.55, 5);
			}
			sheet.glow(...MOON, 0.6, AMBER, 0.2);
			sheet.disc(...MOON, 0.23, [0.88, 0.84, 0.72], 1, 40);
			for (const [x, y, round] of [
				[-0.08, 0.06, 0.05],
				[0.07, -0.05, 0.065],
				[0.05, 0.11, 0.03],
				[-0.09, -0.09, 0.035],
			] as const)
				sheet.disc(MOON[0] + x, MOON[1] + y, round, [0.76, 0.72, 0.62]);
			// (It goes up by fits and starts, and trembles a little when it can go no farther.)
			const much = [0.4, 1.3, 2.2].reduce(
				(all, at) => all + smooth(at, at + 0.7, t) / 3,
				0,
			);
			const lean =
				Math.atan2(MOON[1] - FOOT[1], MOON[0] - FOOT[0]) +
				(t > 2.9 ? 0.012 * Math.sin(9 * t) * Math.exp(-(t - 2.9) / 0.8) : 0);
			const [u, v] = [Math.cos(lean), Math.sin(lean)];
			const at = (up: number, side: number) =>
				[FOOT[0] + u * up - v * side, FOOT[1] + v * up + u * side] as const;
			const long = 0.06 + 0.9 * much;
			for (let up = 0.05; up < long; up += 0.062)
				sheet.line(at(up, -0.05), at(up, 0.05), 0.014, [0.7, 0.55, 0.38]);
			for (const side of [-0.05, 0.05])
				sheet.line(at(-0.04, side), at(long, side), 0.018, [0.8, 0.64, 0.45]);
			sheet.disc(-0.4, -4.93, 4.1, [0.2, 0.27, 0.27], 1, 160);
		},
		"noughts-300": (t) => noughts(300, 38, t),
	};
	/** One shape on the other, and how far from right it is: 1 is nearly the same, some of it off by as much as the string is broad, and more. */
	function laid(t: number, wrong: number) {
		const turned = 0.3 * Math.sin(0.45 * t);
		second.set({
			much: 1,
			turned,
			size: 1.5,
			colour: PALE,
			lit: 0.62,
			at: [0, 0, -0.1],
		});
		main.set({
			much: 1 - 0.1 * wrong,
			turned: turned + 0.16 * wrong,
			size: 1.5 + 0.02 * wrong,
			colour: AMBER,
			at: [0.05 * wrong, -0.03 * wrong, 0.12],
		});
	}
	/** Row after row, from the upper left on. */
	function noughts(all: number, across: number, t: number) {
		const rows = Math.ceil((all + 1) / across);
		const apart = 3.3 / across;
		const many = Math.floor(Math.min(1, t / 6) * all) + 1;
		for (let i = 0; i < many; i++) {
			const [x, y] = [i % across, Math.floor(i / across)];
			const at = [
				(x - (across - 1) / 2) * apart,
				((rows - 1) / 2 - y) * apart * 1.75,
			] as const;
			sheet.words(i ? "0" : "1", ...at, apart * 1.02, i ? PALE : AMBER, {
				alpha: i ? 0.88 : 1,
			});
		}
	}
	return {
		objects: [second.object, main.object, sheet.object],
		set(t) {
			for (const it of [main, second]) it.object.visible = false;
			sheet.clear(does === "gaps" || does === "fits" ? -0.3 : 0);
			draw[does](t);
			sheet.done();
		},
		dispose() {
			for (const it of [main, second, sheet]) it.dispose();
		},
	};
}
