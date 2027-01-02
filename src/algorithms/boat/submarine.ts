import { counted, within } from "../limits";
import { randomOf } from "../random";
import { mix, unit, type V } from "../vector";
import { limitsOf, type ShipPlan } from "./ship";
import type { Piece } from "./shaped";
import { paint, iron, steel, dulled, type Painter } from "./paint";
import {
	dark,
	foil,
	graphite,
	hatch,
	scope,
	screw,
	skin,
	tower,
} from "./submarine-parts";
import { oldHull, oldDeck, oldSection } from "./uboat";

const designs = {
	"u-boat": {
		long: 67,
		wide: 6.2,
		draught: 4.67,
		depth: 5.95,
		shafts: [
			[-1.27, 2.37, -29.07],
			[1.27, 2.37, -29.07],
		],
	},
	"modern-sub": {
		long: 84,
		wide: 9.1,
		draught: 8.5,
		depth: 10.3,
		shafts: [[0, 5.15, -41.28]],
	},
} as const;
type Kind = keyof typeof designs;
export const submarineKinds = Object.keys(designs) as Kind[];
export type SubmarinePlan = {
	rig: "submarine";
	asked: {
		kind: Kind;
		long: number;
		wide: number;
		draught: number;
		freeboard: number;
	};
	seed: number;
	fittings: ShipPlan["fittings"];
	sails?: never;
	shafts: V[];
};
export type VesselPlan = ShipPlan | SubmarinePlan;

export function submarine(
	{ kind, long, wide }: { kind: Kind; long?: number; wide?: number },
	seed: number,
): SubmarinePlan {
	if (!submarineKinds.includes(kind)) throw RangeError("unknown submarine");
	counted("seed", seed, 0, 9999);
	const d = designs[kind];
	function size(name: "long" | "wide", n: number = d[name]) {
		const { least, most } = limitsOf(d[name]);
		within(name, n, Number(least.toFixed(5)), Number(most.toFixed(5)));
		return n;
	}
	const length = size("long", long),
		width = size("wide", wide),
		k = width / d.wide;
	return {
		rig: "submarine",
		seed,
		asked: {
			kind,
			long: length,
			wide: width,
			draught: d.draught * k,
			freeboard: (d.depth - d.draught) * k,
		},
		fittings: [],
		shafts: d.shafts.map(([x, y, z]) => [x * k, y * k, (z * length) / d.long]),
	};
}

// Relative radius. Long run aft, very short rounded nose. The last metre and a half houses the screw.
function radius(z: number) {
	if (z < -19) {
		const u = (-19 - z) / 21.8;
		return 1 - 0.863 * u * u * (2.05 - 1.05 * u);
	}
	if (z < 29) return 1;
	return Math.sqrt(Math.max(0, 1 - ((z - 29) / 13) ** 2));
}
const belly = (z: number, a: number, gap = 0): V => [
	(radius(z) * 4.55 + gap) * Math.sin(a),
	5.15 + (radius(z) * 5.15 + gap) * Math.cos(a),
	z,
];

function modernHull(p: Painter, rand: () => number) {
	const courses = [
		-40.8, -39, -37, -35, -33, -31, -29, -27, -25, -23, -21, -19, -16, -13, -10,
		-7, -4, -1, 2, 5, 8, 11, 14, 17, 20, 23, 26, 29, 31, 33, 35, 37, 38.5, 39.8,
		40.8, 41.43, 41.83, 41.96, 41.998, 42,
	];
	const colours = courses.map(() => dulled(graphite, 0.87 + rand() * 0.16));
	skin(
		p,
		courses.length,
		48,
		(i, _, a) => {
			const z = courses[i]!;
			return belly(z, a, z === 42 ? 0.005 : 0);
		},
		(i, j) => dulled(colours[i]!, j === 0 || j === 1 || j === 47 ? 0.68 : 1),
	);
	// Thin seams follow the same rings as the fairing. The lighter draft ticks cross the seam.
	for (const z of courses.slice(4, -7)) {
		skin(
			p,
			2,
			48,
			(i, _, a) => belly(z + i * 0.032, a, 0.012),
			() => dark,
		);
	}
	for (const s of [-1, 1]) {
		function patch(
			z: number,
			width: number,
			a: number,
			h: number,
			colour: V,
			gap = 0.023,
		) {
			const at = (z: number, t: number) => belly(z, s * t, gap);
			p.panel(
				colour,
				at(z, a),
				at(z + width * s, a),
				at(z + width * s, a + h),
				at(z, a + h),
			);
		}
		for (const a of [2, 4, 7, 10, 14, 18]) {
			const angle = (a * Math.PI) / 24;
			for (let i = 4; i < courses.length - 6; i++) {
				const z = courses[i]!,
					end = courses[i + 1]!;
				patch(s > 0 ? z : end, end - z, angle, 0.0057, dark);
			}
		}
		for (const z of [34, -27])
			for (let i = 0; i < 11; i++)
				patch(z, i % 2 ? 0.16 : 0.28, 1.04 + i * 0.091, 0.016, steel, 0.04);
		for (const start of [-18.8, -8, 22]) {
			for (let i = 0; i < 12; i++)
				patch(start + i * 0.18, 0.085, 0.365, 0.064, dark, 0.035);
		}
		for (const z of [-22, -4, 20])
			for (let i = 0; i < 2; i++) patch(z + i * 3.18, 0.04, 0.17, 0.18, dark);
	}
}
function modernDeck(deck: Painter, t: Painter, m: Painter) {
	const cladding: V = [0.041, 0.052, 0.063];
	// Fillet at the foot of the sail; the horizontal planes enter the sail above the fillet.
	tower(
		t,
		[
			[9.68, 2.34, -0.65, 15.25],
			[10.19, 1.76, 0.01, 14.6],
			[10.58, 1.4, 0.69, 14.12],
			[11.24, 1.17, 1.32, 13.78],
			[15.62, 1.02, 2.84, 12.57],
			[15.96, 0.98, 3, 12.41],
			[16.08, 0.84, 3.2, 12.24],
		],
		cladding,
		0.71,
	);
	for (const s of [-1, 1]) {
		foil(
			t,
			cladding,
			13.15,
			s === 1 ? 0 : Math.PI,
			[0.34, 9.12, 3.83],
			[6.87, 8.27, 2.18],
		);
		// Recessed vents and access panels along the sail.
		for (let i = 0; i < 6; i++)
			t.box(dark, [s * 1.065, 14.72, 8.3 + i * 0.32], [0.062, 0.33, 0.21]);
		t.box(iron, [s * 1.08, 13.08, 9.15], [0.09, 0.33, 3.38], 0.038);
	}
	for (let i = 0; i < 4; i++)
		foil(
			deck,
			cladding,
			5.15,
			Math.PI * (0.25 + 0.5 * i),
			[0.3, -31.97, 6.11],
			[6.75, -36.56, 2.13],
		);
	for (const z of [-17, -4, 19, 25]) hatch(deck, 10.3, z, 0.66, iron);
	for (const z of [-11, 23]) {
		deck.box(dark, [0, 10.32, z], [2.1, 0.15, 1.83], 0.068);
		for (let i = -6; i <= 6; i++)
			deck.box(iron, [i * 0.145, 10.41, z], [0.078, 0.056, 1.68]);
	}
	scope(m, 0.05, 16.09, 10.45, 2.45, 0.29, graphite);
	scope(m, 0, 16.09, 8.76, 4.5, 0.39, iron);
	scope(m, -0.33, 16.09, 7.39, 3.73, 0.28, graphite);
	scope(m, 0.28, 16.09, 6.26, 1.91, 0.31, graphite);
	m.pipe(iron, [0, 16, 5], [0, 19.32, 5], 0.52, 16, 0.43);
	m.pipe(steel, [0, 19.28, 5], [0, 19.64, 5], 0.56, 16, 0.28);
	m.box(graphite, [0, 18.31, 10.45], [0.8, 0.47, 0.41], 0.055);
}

/** Scale in the transverse plane as a unit so the shafts stay circular. */
export function submarineScale({ asked: { kind, wide, long } }: SubmarinePlan) {
	return {
		across: wide / designs[kind].wide,
		along: long / designs[kind].long,
	};
}
export function submarinePieces(plan: SubmarinePlan) {
	const { kind } = plan.asked,
		{ across: k, along: l } = submarineScale(plan);
	const hull = paint(),
		deck = paint(),
		bridge = paint(),
		masts = paint(),
		prop = paint();
	if (kind === "u-boat") {
		oldHull(hull, deck);
		oldDeck(deck, bridge, masts);
		screw(prop, 1.16, 3);
	} else {
		modernHull(hull, randomOf(plan.seed));
		modernDeck(deck, bridge, masts);
		screw(prop, 2.25, 7);
	}
	for (const { out } of [hull, deck, bridge, masts, prop]) {
		for (let i = 0; i < out.position.length; i += 3) {
			const p = out.position,
				n = out.normal;
			p[i] = p[i]! * k;
			p[i + 1] = p[i + 1]! * k;
			p[i + 2] = p[i + 2]! * l;
			const a = unit([n[i]! / k, n[i + 1]! / k, n[i + 2]! / l]);
			n[i] = a[0];
			n[i + 1] = a[1];
			n[i + 2] = a[2];
		}
	}
	const origin: V = [0, 0, 0];
	const pieces: Piece[] = [
		{ id: "hull", at: origin, surface: hull.out },
		{ id: "deck", host: "hull", at: origin, surface: deck.out },
		{ id: "bridge", host: "deck", at: origin, surface: bridge.out },
		{ id: "masts", host: "bridge", at: origin, surface: masts.out },
	];
	plan.shafts.forEach((at, i) =>
		pieces.push({
			id: "screw-" + i,
			at,
			axis: [0, 0, i === 1 ? -1 : 1],
			host: "hull",
			surface: prop.out,
		}),
	);
	return pieces;
}

/** The inner ring and torn stringers use the section at the cut, including the narrow tail. */
export function submarineRib(plan: SubmarinePlan, z: number, side: number) {
	const p = paint(),
		{ long, wide, kind } = plan.asked,
		d = designs[kind],
		k = wide / d.wide;
	const at = (z * d.long) / long;
	const { top, low, half } =
		kind === "u-boat"
			? oldSection(at)
			: {
					top: 5.15 * (1 + radius(at)),
					low: 5.15 * (1 - radius(at)),
					half: 4.55 * radius(at),
				};
	const point = (j: number, r: number, offset: number): V => {
		const a = (j * Math.PI) / 12;
		return [
			half * k * r * Math.sin(a),
			mix(low, top, 0.5 + 0.5 * Math.cos(a) * r) * k,
			z + side * offset,
		];
	};
	for (let i = 0; i < 24; i++) {
		p.pipe(iron, point(i, 0.83, 0.1), point(i + 1, 0.83, 0.1), 0.18, 6);
		p.pipe(iron, point(i, 0.96, 0.59), point(i, 0.8, -0.12 * (i % 4)), 0.13, 6);
	}
	return p.out;
}
