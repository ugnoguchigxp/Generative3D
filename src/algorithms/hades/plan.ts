/**
 * Where everything lies, in metres. The edge of the temple's terrace is z = 0, the town goes down along +z to the river, and
 * +x is the east: whoever looks out from the terrace has Tartarus on the left hand, as Virgil has it.
 */
import type { P } from "../house/pieces";
import { fbm2, noise2, ridge2 } from "../value-noise";
import { mix, smooth } from "../vector";

/** The town: so many streets one over the other, each so much higher and so far behind the one before it. */
export const town = {
	rows: 6,
	rise: 5.04,
	deep: 22.5,
	foot: 150,
	street: 4.5,
	half: 96,
	stair: 4.5,
} as const;
/** A step of any stair here, and how many there are between two landings. */
export const step = {
	rise: 0.14,
	tread: 0.34,
	flight: 18,
	landing: 1.44,
} as const;
export const upper = town.rows * town.rise;
export const terrace = { y: upper + 13.44, half: 46, back: -100 } as const;
/** Behind the last row of houses, before the wall under the terrace. */
export const yard = { from: 15, wall: 10.4 } as const;
export const river = { from: 168, to: 222, y: -2, bed: -7 } as const;
export const quay = { half: 98 } as const;
/** The landing place, before the gate. */
export const pier = { x: 80, wide: 3.6, to: 181, y: -0.9 } as const;
/** The hall: where its front columns stand, how wide it is between its walls, how far back it goes. */
export const hall = {
	front: -14,
	wall: -25,
	back: -66,
	half: 11,
	high: 12,
	floor: terrace.y + 0.96,
} as const;
/** The low steps before it, from the one farthest out. */
export const porch = {
	from: hall.front + 4.4,
	steps: 7,
	rise: 0.96 / 7,
	tread: 0.36,
} as const;
/** An island of rock with walls round it, in a ring of fire. */
export const tartarus = {
	x: 112,
	z: 292,
	island: 30,
	bank: 47,
	rim: 60,
	foot: 88,
	top: 11,
	fire: 5,
} as const;
/** Where the river of fire goes on to the river of woe. */
export const outlet = { x: 66, z: 222, half: 5.5 } as const;
export const meeting = { x: outlet.x - 15, z: river.to - 5 } as const;
/** Where the Styx falls, and how it goes on, beside the town: x, z and how high its water stands. */
export const styx = {
	fall: { x: -124, z: 37, top: 93, foot: 22.5 },
	way: [
		[-124, 41, 22.5],
		[-118, 62, 19.5],
		[-126, 82, 16.5],
		[-116, 106, 13],
		[-122, 132, 10.4],
		[-120, 160, 8],
	],
} as const;
/** From the wall in the east fire comes down into the ring. */
export const spout = { x: 176, z: 300, top: 44, speed: 9 } as const;
export const cave = { x: 0, z: 120, wide: 235, deep: 275, high: 150 } as const;

/** The front edge of a street, 1 the lowest, `rows` the highest. */
export const edgeOf = (row: number) => town.foot - (row - 1) * town.deep;
/** On which street a place is, or 0 on the shore. */
export const rowAt = (z: number) =>
	Math.min(
		town.rows,
		Math.max(0, Math.ceil((town.foot - z) / town.deep - 1e-9)),
	);
/** One flight, a landing and one more. */
const run = step.flight * step.tread;
export const climb = 2 * run + step.landing;
/** How high a stair of two flights is, so far from its foot. */
export function stairAt(off: number) {
	const treads =
		off <= run
			? Math.floor(off / step.tread + 1 + 1e-6)
			: off < run + step.landing
				? step.flight
				: step.flight +
					Math.floor((off - run - step.landing) / step.tread + 1 + 1e-6);
	return Math.min(2 * step.flight, Math.max(0, treads)) * step.rise;
}

/**
 * The stair to the terrace, on either side alike: out along the wall and back again, 24 steps, a landing, 24 steps each way.
 * `out`: where it begins and ends in x; `lanes`: the way out and the way back, each from z to z.
 */
export const ramp = {
	from: 2.6,
	flight: 24,
	lanes: [
		[5.2, 8.2],
		[0.4, 4.6],
	] as readonly P[],
	middle: 2.6,
} as const;
const side = ramp.flight * step.tread;
export const rampLong = 2 * side + step.landing;
export function rampAt(off: number) {
	const n =
		off < side
			? Math.floor(off / step.tread + 1 + 1e-6)
			: off < side + step.landing
				? ramp.flight
				: ramp.flight +
					Math.floor((off - side - step.landing) / step.tread + 1 + 1e-6);
	return Math.min(2 * ramp.flight, Math.max(0, n)) * step.rise;
}

/** The floor that one walks on in the town and on the terrace; none outside of them. */
export function floorAt(x: number, z: number): number | undefined {
	const off = Math.abs(x);
	if (z < 0.001) {
		if (z < terrace.back || off > terrace.half) return undefined;
		if (z > porch.from || off > 21.6 || z < hall.back - 2) return terrace.y;
		return (
			terrace.y +
			Math.min(porch.steps, Math.floor((porch.from - z) / porch.tread) + 1) *
				porch.rise
		);
	}
	if (z < yard.from && off < 30) {
		if (z <= ramp.lanes[1]![1] && off <= ramp.middle) return terrace.y;
		const along = off - ramp.from;
		const [out, back] = ramp.lanes as readonly [P, P];
		if (z >= out[0] - 0.3 && z <= out[1] && along >= 0) {
			if (along < rampLong) return upper + rampAt(along);
			if (along < rampLong + 3) return upper + 6.72;
		}
		if (z <= back[1] + 0.3 && along >= 0) {
			if (along < rampLong) return upper + 6.72 + rampAt(rampLong - along);
			if (along < rampLong + 3) return upper + 6.72;
		}
	}
	// (Six steps down from the quay, and the landing place.)
	if (z > river.from && z <= pier.to && Math.abs(x - pier.x) < pier.wide / 2)
		return Math.max(
			pier.y,
			-0.15 * Math.floor((z - river.from - 0.12) / 0.34 + 1e-6),
		);
	if (z > river.from || off > town.half)
		return z > town.foot && z <= river.from && off <= quay.half ? 0 : undefined;
	const row = rowAt(z);
	const base = row * town.rise;
	if (off < town.stair && row < town.rows) {
		const from = edgeOf(row + 1) + climb;
		if (z < from) return base + stairAt(from - z);
	}
	return base;
}

/** Metres from a line of places, and how far along it that is, 0 to 1 from one to the next. */
export function nearest(
	way: readonly (readonly number[])[],
	x: number,
	z: number,
) {
	let best = { far: 1e9, at: 0 };
	for (let i = 1; i < way.length; i++) {
		const [a, b] = [way[i - 1]!, way[i]!];
		const [dx, dz] = [b[0]! - a[0]!, b[1]! - a[1]!];
		const t = Math.min(
			1,
			Math.max(0, ((x - a[0]!) * dx + (z - a[1]!) * dz) / (dx * dx + dz * dz)),
		);
		const far = Math.hypot(x - a[0]! - dx * t, z - a[1]! - dz * t);
		if (far < best.far) best = { far, at: i - 1 + t };
	}
	return best;
}
/** How high the water of the Styx stands so far along its way. */
export const styxAt = (at: number) => {
	const i = Math.min(styx.way.length - 2, Math.floor(at));
	return mix(styx.way[i]![2], styx.way[i + 1]![2], at - i);
};
/** How far out in the cave a place lies: 1 is its wall. */
export const rimAt = (x: number, z: number) =>
	Math.hypot((x - cave.x) / cave.wide, (z - cave.z) / cave.deep);

/** The bare ground of the cave: rock beside the town, the bed of the river, the meadow, and the ring that the fire runs in. */
export function landAt(x: number, z: number) {
	const off = Math.abs(x);
	const rough =
		5 * (fbm2(x / 34, z / 34, 8) - 0.5) +
		2.2 * (noise2(x / 9, z / 9, 5) - 0.5) +
		1.6 * ridge2(x / 15, z / 15, 9);
	// Beside the town the rock goes up as its streets do, and higher.
	const slope =
		z < 0
			? terrace.y
			: z < yard.from
				? mix(terrace.y, upper, z / yard.from)
				: Math.max(0, ((town.foot - z) / (town.foot - yard.from)) * upper);
	const beside = smooth(town.half + 1, town.half + 26, off);
	const bluff =
		11 * smooth(quay.half + 2, quay.half + 14, off) * smooth(0, 40, z);
	let y =
		slope -
		0.7 * (1 - beside) +
		beside * (rough + 2) +
		Math.max(0, bluff - slope * 0.5);
	const north = river.from - (off > quay.half ? 6 * noise2(x / 14, 3, 6) : 0);
	const south = river.to - 4 + 9 * (noise2(x / 23, 8, 14) - 0.5);
	const inTown = off < town.half + 0.5 && z > 0 && z < river.from;
	if (inTown) y = slope - 1;
	if (z > north - 1) y = mix(y, river.bed, smooth(north - 1, north + 5, z));
	if (z > south - 6) {
		const field =
			1.1 +
			2.6 * (fbm2(x / 41, z / 41, 18) - 0.4) +
			0.5 * (noise2(x / 7, z / 7, 15) - 0.5);
		y = mix(y, field, smooth(south - 6, south + 7, z));
	}
	if (z > river.to - 14) {
		const r =
			Math.hypot(x - tartarus.x, z - tartarus.z) +
			5 * (noise2(x / 11, z / 11, 6) - 0.5);
		const { island, bank, rim, foot, top, fire } = tartarus;
		// (Its bank is low towards the river: from the terrace one looks into it.)
		y +=
			(12 + 4 * ridge2(x / 13, z / 13, 4)) *
			mix(0.38, 1, smooth(-34, 30, z - tartarus.z)) *
			smooth(foot, rim, r) *
			smooth(river.to - 6, river.to + 14, z);
		y = mix(y, fire - 6, smooth(bank + 3, bank - 1, r));
		y = mix(y, top, smooth(island + 1.6, island - 1.6, r));
		// The way out for the fire.
		const [dx, dz] = [outlet.x - tartarus.x, outlet.z - tartarus.z];
		const long = Math.hypot(dx, dz);
		const along = ((x - tartarus.x) * dx + (z - tartarus.z) * dz) / long;
		const aside =
			Math.abs((x - tartarus.x) * dz - (z - tartarus.z) * dx) / long +
			1.8 * (noise2(x / 6, z / 6, 7) - 0.5);
		if (along > island + 4 && along < long + 6)
			y = Math.min(
				y,
				mix(fireAt(x, z) - 3.4, y, smooth(outlet.half, outlet.half + 6, aside)),
			);
	}
	// The rock where the two loud rivers meet (Odyssey 10.515).
	const rock = Math.hypot(x - meeting.x, z - meeting.z);
	if (rock < 14)
		y = Math.max(y, 6.4 - 1.15 * rock + 5.5 * (ridge2(x / 7, z / 7, 9) - 0.4));
	const { far, at } = nearest(styx.way, x, z);
	if (far < 22) {
		const water = styxAt(at);
		y = mix(
			Math.min(y, water - 1.6 + 0.9 * noise2(x / 3, z / 3, 41)),
			Math.max(y, water + 2.5),
			smooth(3.6, 11 + 5 * noise2(x / 13, z / 13, 42), far) *
				(z > 163 ? 1 - smooth(163, 168, z) : 1),
		);
		if (z > 160) y = mix(y, river.bed, smooth(162, 167, z));
	}
	const d = rimAt(x, z) + 0.07 * (fbm2(x / 46, z / 46, 3) - 0.5);
	if (d <= 0.82) return y;
	// It rises to the walls; but not where the river goes out, nor round the fire.
	const ring = smooth(
		tartarus.rim - 4,
		tartarus.foot,
		Math.hypot(x - tartarus.x, z - tartarus.z),
	);
	const shut = ring * smooth(26, 34, Math.abs(z - (river.from + river.to) / 2));
	return (
		y +
		46 * shut * smooth(0.82, 1.04, d) * (0.5 + 0.8 * ridge2(x / 22, z / 22, 4))
	);
}
/** How high the fire stands: level in its ring, and down its way out to the river. */
export function fireAt(x: number, z: number) {
	const long = Math.hypot(outlet.x - tartarus.x, outlet.z - tartarus.z);
	const r = Math.hypot(x - tartarus.x, z - tartarus.z);
	return mix(tartarus.fire, river.y - 0.4, smooth(tartarus.bank, long + 2, r));
}
/** What one stands on, wherever that is. */
export const groundAt = (x: number, z: number) => floorAt(x, z) ?? landAt(x, z);
