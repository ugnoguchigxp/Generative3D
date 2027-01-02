/**
 * What the cars share that are drawn once, as large as they were, and stretched to what is asked for: those whose wings,
 * running boards and lamps are pieces of their own. Their wheels stay round, and everything else keeps its place between them.
 */
import { bent, block, post, swept, line, type Solid } from "../solid";
import { understood, type Asked, type Choice, type Range } from "../values";
import { mix, type V } from "../vector";
import { measured, wheelsOn } from "./fittings";
import type { Paint } from "./frame";
import { both, type Add, type Joined, type Part, type StuffName } from "./kit";
import { box } from "./panels";
import type { Section, Spot } from "./shell";
import type { WheelName } from "./wheels";
import type { Car } from "./whole";

const says = {
	long: "how long all of it is",
	wide: "how wide it is, without the mirrors",
	high: "how high its roof is",
	between: "from the front axle to the rear one",
	front: "from the front axle to the foremost place",
	tyre: "how high a wheel is, with its tyre",
};
export type Sizes = Record<keyof typeof says, number>;
type SizeValues = { [K in keyof Sizes]: Range };
/** So large it was, and an eighth more or less may be asked for. */
export const sizesOf = (own: Sizes) =>
	Object.fromEntries(
		Object.entries(own).map(([name, usual]) => [
			name,
			{
				means: says[name as keyof Sizes],
				usual,
				least: Number((usual * 0.875).toFixed(3)),
				most: Number((usual * 1.125).toFixed(3)),
			},
		]),
	) as SizeValues;
export const oneOf = <const T extends readonly string[]>(
	means: string,
	usual: T[number],
	of: T,
) => ({ means, usual, of });

export type Bench = {
	parts: Part[];
	joints: Joined[];
	add: Add;
	/** Twice, for both sides. */
	pair: Add;
};
export function bench(): Bench {
	const parts: Part[] = [];
	const add: Add = (name, stuff, shape, on) => {
		if (shape.index.length)
			parts.push({ name, stuff, shape, ...(on && { on }) });
	};
	return {
		parts,
		joints: [],
		add,
		pair: (name, stuff, shape, on) => add(name, stuff, both(shape), on),
	};
}
type Wheels = {
	kind: WheelName;
	wide: number;
	share: number;
	/** How far out the middles of the front ones and of the rear ones are. */
	out: readonly [number, number];
};
export type Older = {
	values: SizeValues & { paint: Choice } & Readonly<
			Record<string, Range | Choice>
		>;
	made: (asked: Readonly<Record<string, unknown>>, detail: number) => Car;
};
/** `drawn` puts its parts on the bench, all but the wheels, and says how high it is as drawn if not all of that is there. */
export function older<T extends Older["values"]>(
	values: T,
	wheels: Wheels,
	drawn: (
		to: Bench,
		asked: Asked<T>,
		detail: number,
	) => { high?: number } | void,
): { values: T; made: Older["made"] } {
	const own = Object.fromEntries(
		Object.keys(says).map((name) => [name, values[name as keyof Sizes].usual]),
	) as Sizes;
	return {
		values,
		made(given, detail) {
			const v = understood(values, given);
			const asked = { ...(v as Sizes & { paint: Paint }) };
			const said: string[] = [];
			// (Before the front wheels and behind the rear ones there stays some of the car: what is between them gives way.)
			const spare = (part: number) =>
				asked.tyre / 2 + Math.min(0.03, part - own.tyre / 2);
			const behind = own.long - own.front - own.between;
			const front = Math.max(asked.front, spare(own.front));
			const between = Math.min(
				asked.between,
				asked.long - front - Math.max(behind * 0.7, spare(behind)),
			);
			for (const [what, value] of [
				["front", front],
				["between", between],
			] as const)
				if (value !== asked[what]) {
					said.push(`${what}: ${value.toFixed(2)}`);
					asked[what] = value;
				}
			const to = bench();
			const told = drawn(to, v, detail);
			const { low, high } = measured(to.parts);
			const axles = (s: Sizes) =>
				[s.long / 2 - s.front - s.between, s.long / 2 - s.front] as const;
			const [was, now] = [axles(own), axles(asked)];
			const x = by([
				[0, 0],
				[high[0], asked.wide / 2],
			]);
			const y = by([
				[0, 0],
				[own.tyre, asked.tyre],
				[told?.high ?? high[1], asked.high],
			]);
			const z = by([
				[low[2], -asked.long / 2],
				[was[0], now[0]],
				[was[1], now[1]],
				[high[2], asked.long / 2],
			]);
			const moved = ([a, b, c]: V): V => [x(a), y(b), z(c)];
			for (const { shape } of to.parts) bent(shape, moved);
			const joints = to.joints.map((it) => ({ ...it, at: moved(it.at) }));
			for (const [i, name] of (["rear", "front"] as const).entries())
				wheelsOn(to.add, joints, name, {
					kind: wheels.kind,
					round: asked.tyre / 2,
					wide: wheels.wide,
					share: wheels.share,
					out: x(wheels.out[1 - i]!),
					z: now[i]!,
					detail,
				});
			const { faces, size } = measured(to.parts);
			return {
				parts: to.parts,
				joints,
				paint: asked.paint,
				told: said,
				faces,
				size,
			};
		},
	};
}
/** From place to place, and on past the last ones as steeply as before them. */
function by(places: readonly (readonly [from: number, to: number])[]) {
	return (at: number) => {
		let i = 1;
		while (i < places.length - 1 && at > places[i]![0]) i++;
		const [[a, p], [b, q]] = [places[i - 1]!, places[i]!];
		return mix(p, q, (at - a) / (b - a));
	};
}

/**
 * A section of a closed round body by its few places: the sill, the middle of the side, the line under the windows, the
 * edge of the roof, a place on it above the pillars, and how high its middle is.
 */
export type Round = {
	z: number;
	sill: Spot;
	mid: Spot;
	belt: Spot;
	rail: Spot;
	inner: Spot;
	top: number;
};
/** Its levels: what lies between one and the next. */
export const LEVEL = {
	low: 0,
	side: 1,
	window: 2,
	frame: 3,
	pillar: 4,
	roof: 5,
	middle: 6,
} as const;
export const RAIL = 4;
export const roundSection = ({
	z,
	sill,
	mid,
	belt,
	rail,
	inner,
	top,
}: Round): Section => {
	const t = 0.86;
	const under: Spot = [
		mix(belt[0], rail[0], t) + 0.004,
		mix(belt[1], rail[1], t),
		mix(belt[2] ?? 0, rail[2] ?? 0, t),
	];
	return {
		z,
		at: [
			sill,
			mid,
			belt,
			under,
			rail,
			inner,
			[inner[0] / 2, top - (top - inner[1]) * 0.25, (inner[2] ?? 0) / 2],
			[0, top],
		],
	};
};

/** A bar across the car, bowed: from its middle to its ends, and the same on the other side. */
export function across(
	out: Solid,
	half: readonly V[],
	thick: readonly [high: number, deep: number],
	sides = 10,
) {
	const other = half.map(([x, y, z]): V => [-x, y, z]);
	const all = [
		...other.toReversed(),
		...(half[0]![0] === 0 ? half.slice(1) : half),
	];
	swept(out, line(all), thick, { rows: 24, sides, up: [0, 1, 0] });
}
/** What is under it: a floor, two rails and the axles. */
export function under(
	add: Add,
	{
		from,
		to,
		half,
		y,
		axles,
		track,
		stuff = "dark",
	}: {
		from: number;
		to: number;
		half: number;
		y: number;
		axles: readonly { z: number; y: number }[];
		track: number;
		stuff?: StuffName;
	},
) {
	const out = box();
	block(out, [-half, y, from], [half, y + 0.03, to], 0);
	for (const s of [1, -1])
		block(out, [s * 0.3, y - 0.07, from], [s * 0.37, y, to], 0.004);
	for (const axle of axles)
		post(
			out,
			[-track, axle.y, axle.z],
			[track, axle.y, axle.z],
			[0.055, 0.055],
			{ sides: 8, bevel: 0 },
		);
	add("floor", stuff, out);
}

/** What sits on the left door, and its twin on the right one. */
export function eachDoor(
	add: Add,
	name: string,
	stuff: StuffName,
	left: Solid,
	door = "door1",
) {
	const right = both(left);
	const many = left.position.length;
	const first = many / 3;
	add(`${name} L`, stuff, left, `${door}.L`);
	add(
		`${name} R`,
		stuff,
		{
			position: right.position.slice(many),
			normal: right.normal.slice(many),
			index: right.index.slice(left.index.length).map((i) => i - first),
		},
		`${door}.R`,
	);
}
/** The joints of a pair of doors, that turn about an upright line at `at`; `back`: at their rear edge. */
export const doorJoints = (at: V, name = "door1", back = false): Joined[] =>
	[1, -1].map((s) => ({
		name: `${name}.${s > 0 ? "L" : "R"}`,
		at: [s * at[0], at[1], at[2]],
		about: [0, back ? s : -s, 0],
		most: 1.05,
	}));
/** The joint that a panel of a door or a lid turns on. */
export const movesOf = (panel: string) =>
	/^(bonnet|lid)$/.test(panel)
		? panel
		: /^door\d/.test(panel)
			? `${panel.slice(0, 5)}.${panel.at(-1)}`
			: undefined;
export const paintOrGlass = (panel: string): StuffName =>
	/glass|screen/.test(panel) ? "glass" : "paint";
