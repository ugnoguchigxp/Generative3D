import { randomOf, hash } from "../random";
import { seeded } from "../limits";
import type { P } from "../house/pieces";
import {
	streetPoint,
	rowsFor,
	valuesFor,
	bridge,
	sectionHalf,
	veniceFloor,
	type Values,
	type DistrictPlan,
	type Span,
} from "./plan";

export const scenery = {
	calle: "路地と通り抜け",
	market: "市場の岸道",
	campo: "教会前の広場",
	branch: "脇運河の橋",
	twin: "二つの橋と対岸",
	court: "中庭の井戸",
};
export type Setting = keyof typeof scenery;
export const kinds = Object.keys(scenery) as Setting[];
export const length = sectionHalf * 2;
export type Section = DistrictPlan & {
	section: true;
	number: number;
	kind: Setting;
	/** Local origin and heading of the theatre, in the very same street. */
	stage: { at: P; turn: number };
};
export type Itinerary = {
	values: Values;
	seed: number;
	fixed?: { number: number; kind: Setting };
};
/** Each round of six contains all six districts. Even and odd positions draw from disjoint sets. */
export function kindAt(seed: number, n: number) {
	const cycle = Math.floor(n / 6),
		i = n - cycle * 6,
		parity = (i ^ (hash(seed, 123) & 1)) & 1;
	const rng = randomOf(seed, cycle, parity, 111);
	const a = [0, 2, 4];
	for (let j = 2; j > 0; j--) {
		const k = Math.floor(rng() * (j + 1));
		[a[j], a[k]] = [a[k]!, a[j]!];
	}
	return kinds[parity + a[i >> 1]!]!;
}
export function sectionOf(route: Itinerary, n: number): Section {
	const fixed = route.fixed;
	return districtAt(
		route.values,
		route.seed,
		n,
		fixed?.number === n ? fixed.kind : undefined,
	);
}
export function districtAt(
	options: Partial<Values>,
	seed: number,
	n: number,
	kind = kindAt(seed, n),
): Section {
	seeded(seed);
	seeded(n);
	if (!Object.hasOwn(scenery, kind))
		throw new RangeError("ベニスにない構成です");
	const values = valuesFor(options),
		r = values.canal / 2;
	const border = (i: number) =>
		randomOf(seed, i, Math.floor(i / 4294967296), 375)() * 5.4 - 2.7;
	const bend = {
		section: true as const,
		slope: border(n) / 24,
		spur: -border(n + 1) / 24,
	};
	const salt = hash(seed, n, Math.floor(n / 4294967296), 81);
	const random = randomOf(salt, 14);
	const { put, row, lots, east, west } = rowsFor(values, salt);
	const rect = (x0: number, x1: number, z0: number, z1: number) => ({
		x0,
		x1,
		z0,
		z1,
	});
	const far = r + 53;
	const islands = [rect(-far, -r, -44, 44)];
	const bridges: Span[] = [];
	const street = r + 3.87;
	const facade = r + 6.65 + values.quay * 0.4;
	const sideWay = facade + 10 + values.lane;
	const first = 13 + random() * 3.3,
		second = -13 - random() * 3.3;
	const other = kind === "twin" ? -r - 7 : -r;
	for (const [j, [a, b]] of (
		[
			[-43.75, -20],
			[-20, 20],
			[20, 43.75],
		] as const
	).entries()) {
		row(
			70 + j,
			east,
			other,
			11,
			a,
			b,
			kind !== "twin",
			true,
			j === 1 && values.district === "grand" ? "arcade" : undefined,
		);
		row(80 + j, east, other - 11 - values.lane, 12, a, b, false, false);
		row(90 + j, east, other - 27 - values.lane, 12, a, b, false, false);
	}
	const branch = -10.7 - random() * 1.65;
	const banks =
		kind === "branch"
			? ([
					[-44, branch - 4],
					[branch + 4, 44],
				] as const)
			: ([[-44, 44]] as const);
	for (const [a, b] of banks) islands.push(rect(r, far, a, b));
	let id = 100;
	function line(
		x: number,
		depth: number,
		a: number,
		b: number,
		near = true,
		wet = false,
	) {
		if (b - a >= 4.49) row(id++, west, x, depth, a, b, wet, near);
	}
	for (const [a, b] of banks) {
		if (kind !== "campo" && kind !== "court")
			line(r + 39, 11, a + 0.3, b - 0.3, false);
		if (kind !== "campo" && kind !== "court")
			line(
				sideWay,
				11,
				a + 0.4,
				b - 0.4,
				kind === "calle" || kind === "market",
			);
	}
	const walk: P[] = [
		[street, 44],
		[street, 20],
	];
	let at: P = [street, 0],
		turn = -Math.PI / 2;
	let well: P | undefined;
	switch (kind) {
		case "calle": {
			const mouth = 3.56;
			// Two turns at right angles and a passage from the quay to the rear lane.
			line(facade, 10, 20, 43.75);
			line(facade, 10, mouth, 20);
			put(rect(facade, facade + 10, -mouth, mouth), west, "passage", 10);
			line(r, facade + 10 - r, second + 1.9, -mouth, true, true);
			line(facade, 10, -43.75, -20);
			const back = facade + 10 + values.lane / 2;
			walk.push(
				[street, 0],
				[back, 0],
				[back, second - 0.54],
				[street, second - 0.54],
			);
			break;
		}
		case "market": {
			line(facade, 10, 20, 43.75);
			line(facade, 10, 7, 16.8);
			const reverse = random() < 0.5;
			for (const j of [0, 1])
				put(
					rect(facade, facade + 10, -7 + j * 7, j * 7),
					west,
					(j === 1) === reverse ? "fruit" : "glass",
					17 + j,
				);
			line(facade, 10, -17, -7);
			line(facade, 10, -43.75, -21);
			walk.push([street, 18.3], [street, 1.1], [street, -19]);
			break;
		}
		case "campo": {
			line(facade, 10, 16.4, 43.75);
			line(facade, 10, -43.75, -17);
			const x = r + 23.6;
			put(rect(x, x + 22, -7, 7), west, "church", 22);
			put(rect(x + 0.4, x + 4.6, -13, -8.8), west, "bell", 23);
			line(x, 11, 9, 43.75);
			line(x, 11, -43.75, -16.4);
			well = [r + 12, -4.8];
			walk.push(
				[street, 13],
				[r + 13, 9],
				[r + 18, 2],
				[r + 17.4, -7],
				[r + 10, -12.5],
				[street, -15],
			);
			at = [r + 7, 0];
			break;
		}
		case "branch": {
			const x = r + 3.87 + random() * 0.48;
			bridges.push(bridge(x, branch, false, 4, 3.18));
			line(facade + 1, 9, branch + 4, 20);
			line(facade + 1, 9, 20, 43.75);
			line(facade + 1, 9, -43.75, branch - 4);
			walk.push([street, 9], [x, branch + 8.1], [x, branch], [x, branch - 8.1]);
			at = [x, 0];
			turn = 0;
			break;
		}
		case "twin": {
			line(facade, 10, -43.75, -20);
			line(facade, 10, -20, 20);
			line(facade, 10, 20, 43.75);
			for (const z of [first, second])
				bridges.push(bridge(0, z, true, r, 3.26));
			walk.push(
				[street, first],
				[-street, first],
				[-street, second],
				[street, second],
			);
			at = [-street, 0];
			turn = 0;
			break;
		}
		case "court": {
			const gate = 2.52;
			line(facade, 7, gate, 20);
			line(facade, 7, -20, -gate);
			line(facade, 7, -43.75, -20);
			line(facade, 7, 20, 43.75);
			put(rect(facade, facade + 7, -gate, gate), west, "passage", 27);
			const back = facade + 7;
			line(back, 15, 8, 43.75);
			line(back, 15, -43.75, -8);
			line(back + 15, 9, -43.75, 43.75);
			well = [back + 9.2, 1.67];
			at = [back + 4.34, 0];
			walk.push(
				[street, 0],
				[back + 4.34, 0],
				[back + 6.7, -4],
				[back + 3, -4],
				[back + 2, 0],
				[street, 0],
			);
			break;
		}
	}
	walk.push([street, -20], [street, -44]);
	const moorings = [
		{ x: -r + 1.94, z: 30, turn: Math.PI, striped: random() < 0.46 },
		{ x: r - 1.94, z: -30, turn: 0, striped: random() < 0.69 },
	];
	if (kind !== "twin")
		moorings.push({ x: -r + 1.94, z: -0.7, turn: Math.PI, striped: true });
	return {
		...bend,
		values,
		r,
		seed: salt,
		number: n,
		kind,
		islands,
		lots,
		bridges,
		moorings,
		well,
		stage: { at, turn },
		walk: walk.map(([x, z]) => streetPoint(bend, x, z)),
	};
}
export function alongSection(t: Section, distance: number) {
	const path = t.walk;
	for (let i = 1; i < path.length; i++) {
		const [x, z] = path[i - 1]!,
			[u, v] = path[i]!;
		const size = Math.hypot(u - x, v - z);
		if (distance < size)
			return {
				at: [
					x + ((u - x) * distance) / size,
					z + ((v - z) * distance) / size,
				] as P,
				left: 0,
			};
		distance -= size;
	}
	return { at: path.at(-1)!, left: distance };
}
export function sectionLength(t: Section) {
	return t.walk
		.slice(1)
		.reduce(
			(sum, [x, z], i) =>
				sum + Math.hypot(x - t.walk[i]![0], z - t.walk[i]![1]),
			0,
		);
}
export function floorIn(t: Section, x: number, z: number) {
	return Math.abs(z) <= sectionHalf ? veniceFloor(t, x, z) : undefined;
}

/** Position relative to the block under the eye. Increasing numbers run north, along -z. */
export function shifted(block: number, z: number) {
	const delta = Math.floor((sectionHalf - z) / length);
	return { number: block + delta, z: z + delta * length };
}
/** The two neighbours are always visible. Prepare the fourth block ahead of the next crossing. */
export function around(block: number, z: number) {
	return [
		block,
		block - 1,
		block + 1,
		...(Math.abs(z) > 3 ? [block - 2 * Math.sign(z)] : []),
	];
}
export function advance(
	t: Section,
	distance: number,
	at: (n: number) => Section,
) {
	let size = sectionLength(t);
	while (distance >= size) {
		distance -= size;
		t = at(t.number + 1);
		size = sectionLength(t);
	}
	while (distance < 0) {
		t = at(t.number - 1);
		distance += sectionLength(t);
	}
	return { t, distance, at: alongSection(t, distance).at };
}
/** Nearest place on the walk, for resuming it after a detour on foot. */
export function nearest(t: Section, x: number, z: number) {
	let best = Infinity,
		result = 0,
		passed = 0;
	for (let i = 1; i < t.walk.length; i++) {
		const [a, b] = t.walk[i - 1]!,
			[u, v] = t.walk[i]!;
		const dx = u - a,
			dz = v - b,
			h = Math.hypot(dx, dz);
		const along = Math.max(0, Math.min(h, ((x - a) * dx + (z - b) * dz) / h));
		const gap = Math.hypot(x - a - (along * dx) / h, z - b - (along * dz) / h);
		if (gap < best) {
			best = gap;
			result = passed + along;
		}
		passed += h;
	}
	return result;
}

/** Numeric options plus the one layout chosen by the walk. The broad Grand Canal only exists in the original town. */
export function stageValues(t: Section) {
	const { district, canal, lane, quay, mansions, tide } = t.values;
	return {
		layout: t.kind,
		block: t.number,
		district,
		canal,
		lane,
		quay,
		mansions,
		tide,
	};
}
