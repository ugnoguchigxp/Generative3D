import { both, placed, positive, seeded, within } from "../limits";
import { hash2 } from "../value-noise";
import { fieldZ, type FieldOutline } from "./field-contour";
import type { Planting } from "./plants";

export type Point = readonly [x: number, z: number];
export type Edge = "front" | "right" | "back" | "left";
export const edges = ["front", "right", "back", "left"] as const;
export type Bank = {
	/** Crown width, height above the bed, and horizontal run per metre of rise. */
	wide: number;
	high: number;
	slope: number;
	edges?: readonly Edge[];
};
export type WaterGate = {
	edge: Edge;
	/** Offset from the midpoint along the rim, clockwise when viewed from above. */
	offset?: number;
	wide: number;
	/** Height of the sill above the field bed and maximum lift of the board. */
	sill: number;
	lift: number;
};
export type FieldAsked = {
	wide: number;
	deep: number;
	at?: Point;
	turn?: number;
	bed?: number;
	bank?: Bank;
	gate?: WaterGate;
};
export type BankRun = {
	edge: Edge;
	/** The points of the inside toe and the crown and outside toe, at each end. */
	from: readonly Point[];
	to: readonly Point[];
};
export type Opening = {
	/** Centre of the gate and its outward axis in scene coordinates. */
	at: Point;
	turn: number;
	wide: number;
	sillY: number;
	lift: number;
	/** How far the opening extends to either side of the board. */
	deep: number;
};
const rim = {
	front: { turn: 0, outward: [0, 1], along: [1, 0] },
	right: { turn: Math.PI / 2, outward: [1, 0], along: [0, -1] },
	back: { turn: Math.PI, outward: [0, -1], along: [-1, 0] },
	left: { turn: -Math.PI / 2, outward: [-1, 0], along: [0, 1] },
} as const;
const standardBank: Bank = { wide: 0.14, high: 0.22, slope: 0.65 };

export function fieldPlan({
	wide,
	deep,
	at = [0, 0],
	turn = 0,
	bed = 0,
	bank = standardBank,
	gate,
}: FieldAsked) {
	positive("field width", wide);
	positive("field length", deep);
	both("field centre", at, -1e9, 1e9);
	placed("field angle", turn);
	placed("field bed", bed);
	positive("bank crown width", bank.wide);
	positive("bank height", bank.high);
	within("bank slope", bank.slope, 0, 10);
	const enclosed = new Set(bank.edges ?? edges);
	for (const edge of enclosed)
		if (!edges.includes(edge))
			throw new RangeError(`unknown bank edge ${edge}`);
	const run = bank.high * bank.slope;
	const cross = [0, run, run + bank.wide, 2 * run + bank.wide];
	const banks: BankRun[] = [];
	let opening: Opening | undefined;
	if (gate && !enclosed.has(gate.edge))
		throw new RangeError("the gate needs a bank on its edge");
	for (const [i, edge] of edges.entries()) {
		if (!enclosed.has(edge)) continue;
		const { outward, along } = rim[edge];
		const across = (outward[0] ? wide : deep) / 2;
		const half = (outward[0] ? deep : wide) / 2;
		const point = (u: number, v: number): Point => [
			along[0] * u + outward[0] * (across + v),
			along[1] * u + outward[1] * (across + v),
		];
		const section = (u: number, corner: number) =>
			cross.map((v) => point(u + v * corner, v));
		const first = enclosed.has(edges[(i + 3) % 4]!) ? -1 : 0;
		const last = enclosed.has(edges[(i + 1) % 4]!) ? 1 : 0;
		if (gate?.edge !== edge) {
			banks.push({
				edge,
				from: section(-half, first),
				to: section(half, last),
			});
			continue;
		}
		const offset = gate.offset ?? 0;
		positive("gate opening width", gate.wide);
		positive("gate travel", gate.lift);
		within("gate sill", gate.sill, 0, bank.high);
		within("gate position", Math.abs(offset) + gate.wide / 2, 0, half - 0.001);
		banks.push(
			{
				edge,
				from: section(-half, first),
				to: section(offset - gate.wide / 2, 0),
			},
			{
				edge,
				from: section(offset + gate.wide / 2, 0),
				to: section(half, last),
			},
		);
		const [x, z] = point(offset, cross[3]! / 2);
		opening = {
			at: [
				at[0] + Math.cos(turn) * x + Math.sin(turn) * z,
				at[1] - Math.sin(turn) * x + Math.cos(turn) * z,
			],
			turn: turn + rim[edge].turn,
			wide: gate.wide,
			sillY: bed + gate.sill,
			lift: gate.lift,
			deep: cross[3]!,
		};
	}
	return {
		wide,
		deep,
		at,
		turn,
		bed,
		bank,
		banks,
		enclosed,
		opening,
		bow: 0,
		outline: undefined as FieldOutline | undefined,
	};
}
export type FieldPlan = ReturnType<typeof fieldPlan>;

export function fieldWater(plan: FieldPlan, depth: number) {
	within("field water depth", depth, 0, plan.bank.high);
	if (depth === 0) return undefined;
	const rise = Math.min(depth, plan.bank.high) * plan.bank.slope;
	const beyond = (edge: Edge) => (plan.enclosed.has(edge) ? rise : 0);
	const [left, right, back, front] = [
		beyond("left"),
		beyond("right"),
		beyond("back"),
		beyond("front"),
	];
	return {
		y: depth,
		x: (right - left) / 2,
		z: (front - back) / 2,
		wide: plan.wide + left + right,
		deep: plan.deep + back + front,
	};
}

export type CropName = "rice" | "cane" | "sweet-potato" | "fallow";
export type Crop = {
	kind: CropName;
	row: number;
	spacing: number;
	/** Fraction of possible plants, from zero to one. */
	density?: number;
	growth?: number;
	/** Proportional size of an individual crop, independent of planting density. */
	scale?: number;
	ridge?: { wide: number; high: number };
};
const defaults = {
	rice: { row: 0.3, spacing: 0.3 },
	cane: { row: 0.56, spacing: 0.58, ridge: { wide: 0.37, high: 0.09 } },
	"sweet-potato": {
		row: 0.56,
		spacing: 0.44,
		ridge: { wide: 0.43, high: 0.14 },
	},
	fallow: { row: 0.55, spacing: 0.48, ridge: { wide: 0.42, high: 0.14 } },
} satisfies Record<CropName, Omit<Crop, "kind">>;
export type Sowing = Partial<Omit<Crop, "kind">> &
	(Planting | { kind: "fallow"; form?: never });

export function planted(plan: FieldPlan, sowing: Sowing, seed: number) {
	const { kind } = sowing;
	if (!Object.hasOwn(defaults, kind))
		throw new RangeError(`unknown crop ${kind}`);
	const {
		row,
		spacing,
		ridge,
		density = 1,
		growth = 1,
		scale = 1,
	}: Crop = {
		...defaults[kind],
		...sowing,
	};
	within("crop density", density, 0, 1);
	within("crop growth", growth, 0, 1);
	within("crop scale", scale, 0.15, 2);
	if (ridge) {
		within("furrow ridge width", ridge.wide, 0.01, Math.min(row, plan.wide));
		positive("furrow ridge height", ridge.high);
	}
	return {
		kind,
		growth,
		scale,
		ridge,
		...sownRows(
			plan,
			{
				row,
				spacing,
				density: kind === "fallow" ? 0 : density,
				high: ridge?.high,
			},
			seed,
		),
	};
}

/** Position roots on a field, including crops supplied as separate models. */
export function sownRows(
	plan: FieldPlan,
	{
		row,
		spacing,
		density = 1,
		high = 0,
	}: Pick<Crop, "row" | "spacing" | "density"> & { high?: number },
	seed: number,
) {
	seeded(seed);
	positive("distance between rows", row);
	positive("distance between plants", spacing);
	within("crop density", density, 0, 1);
	placed("crop root height", high);
	const rows = Math.max(1, Math.floor(plan.wide / row));
	const plants = Math.max(1, Math.floor(plan.deep / spacing));
	within("planting sites in a field", rows * plants, 1, 60_000);
	const centres = Array.from(
		{ length: rows },
		(_, i) => (i - (rows - 1) / 2) * row,
	);
	const sites: {
		x: number;
		z: number;
		y: number;
		turn: number;
		size: number;
	}[] = [];
	if (density > 0)
		for (const [i, x] of centres.entries())
			for (let j = 0; j < plants; j++) {
				if (density < 1 && hash2(i, j, seed) >= density) continue;
				const rootX =
					x + (hash2(i, j, seed + 1) - 0.5) * Math.min(row, plan.wide) * 0.17;
				sites.push({
					x: rootX,
					z: fieldZ(
						plan,
						rootX,
						(j - (plants - 1) / 2) * spacing +
							(hash2(i, j, seed + 2) - 0.5) *
								Math.min(spacing, plan.deep) *
								0.23,
					),
					y: high,
					turn: hash2(i, j, seed + 3) * 2 * Math.PI,
					size: 0.78 + hash2(i, j, seed + 4) * 0.44,
				});
			}
	return { centres, sites };
}
