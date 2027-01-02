/** Wheels, lying on their inner side: their middle at the origin, and their outer face looking up. */
import {
	plate,
	post,
	rounds,
	spun,
	swept,
	type Flat,
	type Row,
	type Solid,
} from "../solid";
import { mix, type V } from "../vector";
import { box, put, quad } from "./panels";
import type { CarValues } from "./frame";
import type { StuffName } from "./kit";

export type Wheel = {
	tyre: Solid;
	rim: Solid;
	dark: Solid;
	/** What is over its middle, if that is of something else. */
	cap: Solid;
	/** What its rim is of. */
	stuff: StuffName;
};
/** Those that are asked for, and two of older cars: spokes of wood, and a painted disc with a bright cap. */
export type WheelName = CarValues["wheel"] | "wood" | "cap";
export function wheeled(
	kind: WheelName,
	r: number,
	wide: number,
	share: number,
	twin = false,
	/** One to be seen from afar: rounder than it needs to be is of no use there. */
	far = false,
): Wheel {
	const about = (many: number) => (far ? Math.ceil(many * 0.45) : many);
	const [tyre, rim, dark, middle] = [box(), box(), box(), box()];
	const h = wide / 2;
	const bead = r * share;
	const cheek = (r - bead) * 0.45;
	/** (The inner one of two has no more to it than its round: nobody sees its side.) */
	const tread = (from: number, to: number, outer = !far) => {
		const grooves = (outer ? [0.36, 0.64] : []).flatMap(
			(t): [number, number, number?][] => {
				const y = mix(from, to, t);
				return [
					[r, y - 0.005],
					[r - 0.007, y - 0.004],
					[r - 0.007, y + 0.004],
					[r, y + 0.005],
				];
			},
		);
		const rows = rounds(
			[
				[bead, from + 0.012],
				[bead + cheek, from, cheek],
				[r - 0.004, from + h * 0.24, h * 0.28],
				...grooves,
				[r - 0.004, to - h * 0.24, h * 0.28],
				[bead + cheek, to, cheek],
				// (A rib round the rim, that keeps the kerb off it)
				...((!outer
					? []
					: [
							[bead + 0.024, to - 0.006, 0.003],
							[bead + 0.02, to - 0.012],
						]) as [number, number, number?][]),
				[bead, to - 0.012],
			],
			far ? 1 : 2,
		);
		spun(tyre, rows, about(36));
		if (!outer) return;
		// Slots across its shoulders, a little over the skin that they follow
		const [rough, middle] = [r > 0.37, (from + to) / 2];
		const many = rough ? 26 : 34;
		const half = rough ? 0.0085 : 0.005;
		for (const s of [1, -1]) {
			const under = rows.filter(
				([out, up]) =>
					out > bead + cheek * 1.35 &&
					(up - middle) * s > h * 0.28 + 0.0049 &&
					// (Not the ground of the groove beside it)
					(out > r - 0.005 || (up - middle) * s > h * 0.4),
			);
			// (Four places of it are enough for that.)
			const few = [0, 1, 2, 3].map(
				(k) => under[Math.round((k / 3) * (under.length - 1))]!,
			);
			const line = (s > 0 ? few : few.toReversed()).map(
				([out, up, a, b]): Row => {
					const long = Math.hypot(a, b) || 1;
					return [out + (a / long) * 0.0018, up + (b / long) * 0.0018, a, b];
				},
			);
			for (let k = 0; k < many; k++) {
				const turn = ((k + (s > 0 ? 0 : 0.5)) / many) * Math.PI * 2;
				const [c, d] = [Math.cos(turn), Math.sin(turn)];
				const ids = line.map(([out, up, a, b]) =>
					[-half, half].map((x) =>
						put(
							dark,
							[out * c - x * d, up, out * d + x * c],
							[a * c, b, a * d],
						),
					),
				);
				for (let i = 0; i + 1 < ids.length; i++) {
					const [p, q] = [ids[i]!, ids[i + 1]!];
					if (s > 0) quad(dark, p[0]!, q[0]!, q[1]!, p[1]!);
					else quad(dark, p[1]!, q[1]!, q[0]!, p[0]!);
				}
			}
		}
	};
	tread(-h, h);
	if (twin) tread(-h * 3.15, -h * 1.15, false);
	const lip = bead + 0.004;
	const barrel = bead - 0.014;
	spun(
		rim,
		rounds(
			[
				[lip, h - 0.016],
				[lip, h - 0.004, 0.004],
				[barrel, h - 0.006, 0.004],
				[barrel - 0.012, h - 0.03, 0.006],
				// (One sees through between spokes of wood: there the rim goes on round to its inner side.)
				...(kind === "wood"
					? ([
							[barrel - 0.012, -h + 0.03, 0.006],
							[barrel, -h + 0.006, 0.004],
							[lip, -h + 0.004, 0.004],
							[lip, -h + 0.016],
						] as [number, number, number?][])
					: ([[barrel - 0.012, -h * 0.6]] as [number, number][])),
			],
			2,
		),
		about(36),
	);
	if (kind !== "wood")
		spun(
			dark,
			rounds([
				[bead + 0.002, -h + 0.011],
				[barrel - 0.013, -h * 0.55],
				[0, -h * 0.55],
			]),
			about(28),
		);
	// The brake
	if (kind !== "wood")
		spun(
			rim,
			rounds([
				[bead * 0.7, -h * 0.42],
				[bead * 0.7, -h * 0.3],
				[bead * 0.4, -h * 0.3],
			]),
			about(28),
		);
	const hub = bead * 0.2;
	const face = h * 0.62;
	const spokes = (
		many: number,
		wide0: number,
		wide1: number,
		turn = 0,
		twist = 0,
	) => {
		for (let k = 0; k < many; k++) {
			const a = ((k + turn) / many) * Math.PI * 2;
			const on = (t: number): V => {
				const far = mix(hub * 0.6, barrel - 0.004, t);
				const own = a + twist * t * t;
				return [
					far * Math.cos(own),
					mix(face * 0.86, face, Math.sin(t * Math.PI * 0.8)) - 0.012,
					far * Math.sin(own),
				];
			};
			swept(
				rim,
				on,
				[(t) => mix(0.042, 0.03, t), (t) => mix(wide0, wide1, t)],
				{ rows: twist ? about(5) : about(4), sides: about(7), up: [0, 1, 0] },
			);
		}
	};
	const cap = (far: number, up: number) =>
		spun(
			rim,
			rounds([
				[far, up - 0.03],
				[far, up, 0.008],
				[far * 0.55, up + 0.004, 0.004],
				[0, up + 0.004],
			]),
			about(24),
		);
	if (kind === "wood") {
		for (let k = 0; k < 12; k++) {
			const a = (k / 12) * Math.PI * 2;
			swept(
				rim,
				(t) => {
					const far = mix(hub * 0.8, barrel, t);
					return [far * Math.cos(a), 0, far * Math.sin(a)];
				},
				[(t) => mix(0.026, 0.034, t), (t) => mix(0.034, 0.024, t)],
				{ rows: about(3), sides: about(8), up: [0, 1, 0] },
			);
		}
		spun(
			middle,
			rounds([
				[hub, -h],
				[hub, h * 0.5, 0.006],
				[hub * 0.6, h * 0.6, 0.006],
				[hub * 0.55, h * 1.1, 0.008],
				[0, h * 1.15],
			]),
			about(24),
		);
	} else if (kind === "cap") {
		spun(
			rim,
			rounds([
				[barrel - 0.01, face * 0.5],
				[bead * 0.82, face * 0.45, 0.02],
				[bead * 0.6, face * 0.85, 0.03],
				[0, face * 0.7],
			]),
			about(40),
		);
		for (let k = 0; k < 10; k++) {
			const a = (k / 10) * Math.PI * 2;
			post(
				dark,
				[bead * 0.74 * Math.cos(a), face * 0.4, bead * 0.74 * Math.sin(a)],
				[bead * 0.74 * Math.cos(a), face * 0.62, bead * 0.74 * Math.sin(a)],
				[0.024, 0.024],
				{ sides: 8, bevel: 0 },
			);
		}
		spun(
			middle,
			rounds([
				[bead * 0.54, face * 0.72],
				[bead * 0.5, face * 0.95, 0.012],
				[bead * 0.3, face * 1.25, 0.03],
				[0, face * 1.34],
			]),
			about(32),
		);
	} else if (kind === "five") {
		spokes(5, bead * 0.34, bead * 0.2);
		cap(hub, face);
	} else if (kind === "eight") {
		spokes(8, bead * 0.17, bead * 0.21);
		cap(hub * 1.3, face);
	} else if (kind === "ten") {
		spokes(5, bead * 0.14, bead * 0.09, 0.14);
		spokes(5, bead * 0.14, bead * 0.09, -0.14);
		cap(hub, face);
	} else if (kind === "turbine") {
		spokes(9, bead * 0.16, bead * 0.24, 0, 0.42);
		cap(hub * 1.1, face);
	} else {
		// A pressed disc with windows in it
		const steel = kind === "steel";
		spun(
			rim,
			rounds([
				[barrel - 0.01, face * 0.55],
				[bead * 0.8, face * 0.75, 0.02],
				[bead * 0.52, steel ? face * 0.35 : face * 0.92, 0.03],
				[bead * 0.34, steel ? face * 0.35 : face * 0.95, 0.02],
				[bead * 0.28, steel ? face * 0.9 : face * 0.99, 0.015],
				[0, steel ? face * 0.95 : face],
			]),
			about(40),
		);
		const many = steel ? 8 : 12;
		for (let k = 0; k < many; k++) {
			const a = (k / many) * Math.PI * 2;
			const [c, s] = [Math.cos(a), Math.sin(a)];
			const far = bead * (steel ? 0.67 : 0.7);
			const [ra, rb] = steel
				? [bead * 0.085, bead * 0.085]
				: [bead * 0.13, bead * 0.03];
			const hole = Array.from({ length: 12 }, (_, i): Flat => {
				const t = (i / 12) * Math.PI * 2;
				const [p, q] = [far + ra * Math.cos(t), rb * Math.sin(t)];
				return [p * c - q * s, p * s + q * c];
			});
			const y = steel ? face * 0.6 : face * 0.86;
			plate(dark, hole, "y", [y - 0.02, y + 0.012]);
		}
	}
	if (!["disc", "wood", "cap"].includes(kind))
		for (let k = 0; k < 5; k++) {
			const a = ((k + 0.5) / 5) * Math.PI * 2;
			const far = kind === "steel" ? bead * 0.42 : hub * 0.62;
			const up = kind === "steel" ? face * 0.35 : face;
			post(
				dark,
				[far * Math.cos(a), up - 0.01, far * Math.sin(a)],
				[far * Math.cos(a), up + 0.008, far * Math.sin(a)],
				[0.016, 0.014],
				{ sides: 6, bevel: 0 },
			);
		}
	return {
		tyre,
		rim,
		dark,
		cap: middle,
		stuff:
			kind === "steel"
				? "steel"
				: kind === "wood"
					? "wood"
					: kind === "cap"
						? "paint"
						: "alu",
	};
}
