/**
 * A jetty: rows of piles driven into the bed, a beam on each row, poles or beams along it, and boards over all. `jetty(values,
 * seed)` works out where each piece goes from the way it runs, its breadth, the bed and the water; it reads nothing but the
 * algorithms' own files, and needs no page and no three.js. The rows and piles follow those dug up at Hedeby (S. Kalmring,
 * Der Hafen von Haithabu, 2010).
 */
import { heightAt, type Field } from "../field";
import { both, counted, listed, seeded, within } from "../limits";
import { repeated } from "../split";
import { hash2 } from "../value-noise";
import { mix, type V } from "../vector";
import { meshOf, works, type Works } from "../works";
import { boarding } from "./deck";
import { footing } from "./footing";
import { moorings } from "./moorings";
import { type JettyStyle, jettyStyles } from "./styles";

export { meshOf };
export { jettyStyles, type JettyStyle } from "./styles";
export type P = readonly [x: number, z: number];
export type Height = (x: number, z: number) => number;

export const mooringKinds = ["none", "cleats", "dolphins", "posts"] as const;
export type Mooring = (typeof mooringKinds)[number];

export type JettyValues = {
	style?: JettyStyle;
	/** From the shore outward, x and z. */
	path: readonly P[];
	/** Metres from row to row and from pile to pile, about: as the style has it, if not given. */
	bay?: number;
	gap?: number;
	/** Metres from side to side; `head`: another breadth for its outer part, `long` metres of it. */
	wide: number;
	head?: { wide: number; long: number };
	/** The bed under it: a number, a field, or a height for each place. */
	ground: number | Field | Height;
	/** How high the water stands, and how high over that the boards lie. */
	water?: number;
	deck?: number;
	/** `cleats` on the boards, `dolphins` standing off in the water too; `posts` along both sides, higher than the boards; or none. */
	mooring?: Mooring;
	/** 0 new to 1 long out of repair. */
	worn?: number;
	/** Metres that the piles go into the bed: deeper the further out, if it is not given. */
	into?: number;
};
/** A row of piles: how far out it stands, its middle, the way across, and the feet and heads of its piles. */
export type Row = {
	along: number;
	middle: P;
	across: P;
	wide: number;
	piles: { x: number; z: number; foot: number; head: number; radius: number }[];
	/** Whether it stands in the water. */
	wet: boolean;
};
export type Jetty = {
	values: Required<Omit<JettyValues, "head" | "into">> &
		Pick<JettyValues, "head" | "into">;
	/** All its pieces; `meshOf` makes one shape of them. */
	built: Works;
	rows: Row[];
	/** How high its boards lie, and how long it came to be. */
	deck: number;
	long: number;
	/** The height one walks at, nothing beside the boards. */
	floor(x: number, z: number): number | undefined;
	/** The rim of the boards, going round it. */
	rim: P[];
	/** Where ships are made fast. */
	moorings: V[];
	/** What was left out or changed. */
	told: string[];
};
/** What the pieces are worked out from. */
export type Plan = {
	style: JettyStyle;
	seed: number;
	deck: number;
	water: number;
	worn: number;
	long: number;
	rows: Row[];
	ground: Height;
	/** The place `along` metres out and `aside` to the right of the middle. */
	at(along: number, aside: number): P;
	wideAt(along: number): number;
	/** 0 to 1, for piece `k` and use `n`. */
	chance(k: number, n: number): number;
};

function groundOf(ground: JettyValues["ground"]): Height {
	if (typeof ground === "number") {
		within("the bed", ground, -1e4, 1e4);
		return () => ground;
	}
	if (typeof ground === "function")
		return (x, z) => {
			const y = ground(x, z);
			if (!Number.isFinite(y))
				throw new RangeError("the bed has no height there");
			return y;
		};
	if (ground?.height?.length !== ground?.cells ** 2)
		throw new RangeError(
			"the bed is a number, a field or a height for each place",
		);
	return (x, z) => heightAt(ground, x, z);
}

/** A way as metres along it. */
function along(path: readonly P[]) {
	const legs: { a: P; way: P; from: number; long: number }[] = [];
	let long = 0;
	for (let i = 1; i < path.length; i++) {
		const [a, b] = [path[i - 1]!, path[i]!];
		const own = Math.hypot(b[0] - a[0], b[1] - a[1]);
		if (own < 0.05) throw new RangeError("two places of the way are the same");
		legs.push({
			a,
			way: [(b[0] - a[0]) / own, (b[1] - a[1]) / own],
			from: long,
			long: own,
		});
		long += own;
	}
	return {
		long,
		at(s: number) {
			const leg = legs.findLast((l) => s >= l.from) ?? legs[0]!;
			const t = s - leg.from;
			return {
				middle: [leg.a[0] + leg.way[0] * t, leg.a[1] + leg.way[1] * t] as P,
				way: leg.way,
			};
		},
	};
}

function check(values: JettyValues, seed: number) {
	seeded(seed);
	const { style = "norse", path, wide, head, water = 0, deck = 0.8 } = values;
	if (!Object.hasOwn(jettyStyles, style))
		throw new RangeError(
			`style is one of ${Object.keys(jettyStyles).join(", ")}, not ${String(style)}`,
		);
	listed("places of the way", path, 2, 200);
	for (const p of path) both("a place of the way", p, -1e6, 1e6);
	within("wide", wide, 0.5, 30);
	if (head) {
		within("the head's width", head.wide, 0.5, 40);
		within("the head's length", head.long, 0.5, 200);
	}
	within("water", water, -1e4, 1e4);
	within("deck", deck, 0.2, 4);
	within("worn", values.worn ?? 0.3, 0, 1);
	if (values.into !== undefined) within("into", values.into, 0.05, 10);
	within("bay", values.bay ?? 1, 0.5, 10);
	within("gap", values.gap ?? 1, 0.4, 20);
	const { mooring = "cleats" } = values;
	if (!mooringKinds.includes(mooring))
		throw new RangeError(
			`mooring is one of ${mooringKinds.join(", ")}, not ${String(mooring)}`,
		);
}

/** The jetty these values and this seed make. */
export function jetty(values: JettyValues, seed: number): Jetty {
	check(values, seed);
	const { style = "norse", path, wide, head, water = 0, worn = 0.3 } = values;
	const { deck: over = 0.8, mooring = "cleats" } = values;
	const { bay = jettyStyles[style].bay, gap = jettyStyles[style].gap } = values;
	const way = along(path);
	within("the way's length", way.long, 1, 1000);
	const ground = groundOf(values.ground);
	const deck = water + over;
	const told: string[] = [];
	const wideAt = (s: number) =>
		head && s > way.long - head.long ? head.wide : wide;
	const at = (s: number, aside: number): P => {
		const { middle, way: d } = way.at(s);
		return [middle[0] - d[1] * aside, middle[1] + d[0] * aside];
	};
	const chance = (k: number, n: number) => hash2(k, n, seed);

	const bays = repeated(way.long - 0.3, bay);
	counted("rows", bays.many + 1, 2, 2000);
	// (Where it grows broader a row stands right there, to bear the longer boards.)
	const broader = head ? way.long - head.long + 0.12 : -1;
	const nearest = Math.round((broader - 0.15) / bays.each);
	const rows: Row[] = Array.from({ length: bays.many + 1 }, (_, i) => {
		const s =
			i > 0 && i < bays.many && i === nearest ? broader : 0.15 + i * bays.each;
		const own = wideAt(s);
		const { middle, way: d } = way.at(s);
		const many = Math.max(1, Math.round((own - 0.2) / gap)) + 1;
		const reach = own / 2 - 0.14;
		const piles = Array.from({ length: many }, (_, j) => {
			const k = i * 50 + j;
			const radius = mix(0.075, 0.11, chance(k, 1));
			const aside =
				mix(-reach, reach, j / (many - 1)) +
				(j > 0 && j < many - 1 ? 0.16 * (chance(k, 2) - 0.5) : 0);
			const [x, z] = at(s + 0.07 * (chance(k, 3) - 0.5), aside);
			const bed = ground(x, z);
			// (Deeper the further out: there it has more to hold.)
			const into = values.into ?? 0.6 + 0.35 * Math.max(0, water - bed);
			return { x, z, foot: bed - into, head: deck - 0.3, radius };
		});
		return {
			along: s,
			middle,
			across: [-d[1], d[0]],
			wide: own,
			piles,
			wet: ground(...middle) < water,
		};
	});
	if (!rows.some((r) => r.wet)) told.push("no row stands in the water");
	if (rows.some((r) => r.piles.some((p) => p.foot > p.head - 0.2)))
		told.push("the ground rises over the beams: there the boards lie on it");
	const plan: Plan = {
		style,
		seed,
		deck,
		water,
		worn,
		long: way.long,
		rows,
		ground,
		at,
		wideAt,
		chance,
	};
	const built = works();
	footing(built, plan);
	boarding(built, plan);
	const held = moorings(built, plan, mooring);

	const steps = rows.map((r) => r.along);
	steps[0] = 0;
	steps[steps.length - 1] = way.long;
	const rim: P[] = [
		...steps.map((s) => at(s, -wideAt(s) / 2)),
		...steps.toReversed().map((s) => at(s, wideAt(s) / 2)),
	];
	return {
		values: {
			style,
			path,
			bay,
			gap,
			wide,
			ground: values.ground,
			water,
			deck: over,
			mooring,
			worn,
			...(head && { head }),
			...(values.into !== undefined && { into: values.into }),
		},
		built,
		rows,
		deck,
		long: way.long,
		floor(x, z) {
			for (let i = 1; i < path.length; i++) {
				const [a, b] = [path[i - 1]!, path[i]!];
				const own = Math.hypot(b[0] - a[0], b[1] - a[1]);
				const d: P = [(b[0] - a[0]) / own, (b[1] - a[1]) / own];
				const t = (x - a[0]) * d[0] + (z - a[1]) * d[1];
				if (t < 0 || t > own) continue;
				const aside = Math.abs(-(x - a[0]) * d[1] + (z - a[1]) * d[0]);
				let from = 0;
				for (let k = 1; k < i; k++)
					from += Math.hypot(
						path[k]![0] - path[k - 1]![0],
						path[k]![1] - path[k - 1]![1],
					);
				if (aside <= wideAt(from + t) / 2) return deck;
			}
			return undefined;
		},
		rim,
		moorings: held,
		told,
	};
}
