/** Where one can go in the city on foot, and where one is on the two ways in (./harbour.ts) after so many metres. */
import type { V } from "../vector";
import { CORNER, piersBy } from "./hill";
import { roofPiers, springsOf } from "./island";
import type { Lot } from "./lots";
import { bathOf, bayOf, PIER, stallsOf } from "./market";
import {
	angleOf,
	EYES,
	fleet,
	LANDING,
	LANES,
	PAVED,
	type Plan,
	SEATED,
	SPAN,
	WAY,
} from "./plan";
import { needleOf, squareStalls, towersOf } from "./port";

/** So many metres does one go in a second on foot, and in a boat. */
export const PACE = 2.4;
export const ROWED = 3.4;

/** An oblong that nobody walks through: its front's middle, where that looks, how wide it is, and from where to where along that. */
type Closed = {
	x: number;
	z: number;
	turn: number;
	w: number;
	z0: number;
	z1: number;
};
const within = (
	{ x, z, turn, w, z0, z1 }: Closed,
	u: number,
	v: number,
	off: number,
) => {
	const [dx, dz] = [u - x, v - z];
	const [s, c] = [Math.sin(turn), Math.cos(turn)];
	const [across, along] = [dx * c - dz * s, dx * s + dz * c];
	return Math.abs(across) < w / 2 + off && along > z0 - off && along < z1 + off;
};

/** Whether one can stand at a place: on a floor, and not in a wall, a house, a basin or a channel. */
export function openTo(plan: Plan, lots: readonly Lot[]) {
	const { channels, innerRows: I, outerRows: O, lands, temple, court } = plan;
	const OFF = 0.3;
	const bath = bathOf(plan);
	const own: Closed = {
		x: bath.x,
		z: bath.z,
		turn: bath.turn,
		w: bath.w,
		z0: -bath.d,
		z1: 0,
	};
	const closed: Closed[] = [
		...lots.map(({ x, z, turn, w, d }) => ({
			x,
			z,
			turn,
			w,
			z0: -d,
			z1: 0.35,
		})),
		...[...stallsOf(plan), ...squareStalls(plan)].map(({ x, z, turn }) => ({
			x,
			z,
			turn,
			w: 3.3,
			z0: -2.3,
			z1: 0,
		})),
		// By the sea the towers at its ends, and the tall stones on its squares.
		...[
			...towersOf(plan),
			...needleOf(plan).map((it) => ({ ...it, w: 4.1 })),
		].map(({ x, z, a, w }) => ({
			x,
			z,
			turn: a,
			w,
			z0: -w / 2,
			z1: w / 2,
		})),
		// Of the baths the back and both sides; between the piers of its front one goes in, and round the pool.
		{ ...own, z1: -bath.d + 0.6 },
		...[-1, 1].map((s) => ({
			...own,
			x: bath.x + s * (bath.w / 2 - 0.75) * Math.cos(bath.turn),
			z: bath.z - s * (bath.w / 2 - 0.75) * Math.sin(bath.turn),
			w: 1.4,
		})),
		{
			...own,
			w: bath.w * 0.58 + 1.5,
			z0: -bath.d * 0.52 - bath.d * 0.25 - 0.8,
			z1: -bath.d * 0.52 + bath.d * 0.25 + 0.8,
		},
		...[-1, 0, 1].map((k) => ({
			...own,
			x: bath.x + k * bayOf(bath.w) * Math.cos(bath.turn),
			z: bath.z - k * bayOf(bath.w) * Math.sin(bath.turn),
			w: PIER,
			z0: -0.7,
			z1: 0.1,
		})),
		// The piers of the roofs over the springs.
		...springsOf(plan).flatMap((it) =>
			roofPiers(it).map(([u, v]) => ({
				x: it.x + u,
				z: it.z + v,
				turn: 0,
				w: 0.95,
				z0: -0.475,
				z1: 0.475,
			})),
		),
		// The temple, its two basins and the god's own; and the long basin before it.
		{
			x: 0,
			z: temple.z0 - 1.2,
			turn: 0,
			w: temple.half * 2 - 1,
			z0: temple.z1 - temple.z0 + 2,
			z1: 0,
		},
		...[-1, 1].map((s) => ({
			x: s * 4.8,
			z: temple.z0,
			turn: 0,
			w: 2.6,
			z0: -1.6,
			z1: 0,
		})),
		{ x: 0, z: 0, turn: 0, w: 5.1, z0: temple.z0 + 3.9, z1: court - 2.9 },
		// What comes down the hill: each fall with its basin, and the water that runs on, but for the slab over it.
		...plan.cascades.flatMap(({ x, half, steps }) =>
			steps.flatMap(({ back, basin, run, end, over }) => {
				const own = { x, z: 0, turn: 0, w: run + 0.2 };
				return [
					{ ...own, w: half * 2, z0: back, z1: basin },
					...(over
						? [
								{ ...own, z0: basin, z1: over - 0.62 },
								{ ...own, z0: over + 0.62, z1: end },
							]
						: [{ ...own, z0: basin, z1: end }]),
				];
			}),
		),
	];
	const corners = plan.hill.flatMap(piersBy);
	const basins = springsOf(plan).map(({ x, z, r }) => ({ x, z, r: r + 0.7 }));
	/** By squares of 16 m, what lies there. */
	const EACH = 16;
	const near = new Map<string, Closed[]>();
	for (const it of closed) {
		const far =
			Math.hypot(it.w / 2, Math.max(Math.abs(it.z0), Math.abs(it.z1))) + 1;
		for (
			let i = Math.floor((it.x - far) / EACH);
			i <= Math.floor((it.x + far) / EACH);
			i++
		)
			for (
				let k = Math.floor((it.z - far) / EACH);
				k <= Math.floor((it.z + far) / EACH);
				k++
			) {
				const name = `${i} ${k}`;
				near.set(name, [...(near.get(name) ?? []), it]);
			}
	}
	const each = (2 * Math.PI) / LANES;
	const blocked = (x: number, z: number) =>
		near
			.get(`${Math.floor(x / EACH)} ${Math.floor(z / EACH)}`)
			?.some((it) => within(it, x, z, OFF)) ?? false;
	/** In the town by the sea: not on its edges, but on its bridges and its stairs. */
	const byTheSea = (x: number, z: number, r: number) => {
		const { port } = lands;
		const [c0, c1] = plan.portRows.canal;
		const a = angleOf(x, z);
		const beside = (all: readonly number[], half: number) =>
			all.some(
				(it) =>
					Math.abs(Math.atan2(Math.sin(a - it), Math.cos(a - it))) * r < half,
			);
		if (r < port.r0 + 0.7) return beside(plan.landings, LANDING.half - OFF);
		if (r > port.r1 - 1.7 || !plan.arcAt(a, r, 0.7)) return false;
		if (r > c0 - SPAN.before - 0.3 && r < c1 + SPAN.before + 0.3) {
			if (beside(plan.spans, SPAN.half - 0.26 - OFF)) return true;
			if (beside(plan.spans, SPAN.half + 0.4)) return false;
			if (r > c0 - 0.7 && r < c1 + 0.7) return false;
		}
		return !blocked(x, z);
	};
	return (x: number, z: number) => {
		if (plan.floorAt(x, z) === undefined) return false;
		const part = z > court ? plan.stretchAt(z) : undefined;
		if (
			corners.some(
				([u, v]) =>
					Math.max(Math.abs(x - u), Math.abs(z - v)) < CORNER / 2 + OFF,
			)
		)
			return false;
		if (part && Math.abs(x) <= PAVED + 0.6) {
			// On a bridge and on stairs one stays between the waters; and where the way lies lower than the floors beside it.
			const level = part.kind === "floor" && Math.abs(part.y0 - part.top) < 0.1;
			return level ? true : Math.abs(x) <= WAY - OFF;
		}
		const r = Math.hypot(x, z);
		if (r > lands.outer.r1) return byTheSea(x, z, r);
		if (
			[lands.island, lands.inner, lands.outer].some(
				({ r0, r1 }) =>
					(r > r1 - 0.7 && r <= r1) || (r0 && r < r0 + 0.7 && r >= r0),
			)
		)
			return false;
		const a = Math.atan2(x, z);
		// (How far from the middle of the next lane, where slabs lie over the channels.)
		const lane = Math.abs(a - Math.round(a / each) * each) * r;
		for (const [name, { r0, r1 }] of Object.entries(channels))
			if (r > r0 - OFF && r < r1 + OFF && !(name !== "island" && lane < 0.95))
				return false;
		for (const [r0, r1] of [O.wall, I.wall])
			if (r > r0 - 0.5 && r < r1 + 0.5) return false;
		if (r <= lands.island.r1)
			for (const it of plan.hill)
				if (Math.abs(Math.hypot(x, z - it.c) - it.r) < 0.7) return false;
		if (basins.some((it) => Math.hypot(it.x - x, it.z - z) < it.r))
			return false;
		return !blocked(x, z);
	};
}

/** How much higher than the floor one stands on the slabs that cross the channels. */
export function overAt({ channels }: Plan, x: number, z: number): number {
	const r = Math.hypot(x, z);
	const a = Math.atan2(x, z);
	const each = (2 * Math.PI) / LANES;
	const lane = Math.round(a / each);
	if (!lane || Math.abs(a - lane * each) * r > 1.2) return 0;
	for (const { r0, r1 } of [channels.outer, channels.inner]) {
		const in_ = Math.min(r - r0, r1 - r) + 0.75;
		if (in_ > 0) return in_ > 0.34 ? 0.26 : 0.13;
	}
	return 0;
}

/** Deeper than this nobody stands in the water. */
const WADED = 1.1;
/** How high the eyes are over a floor: of one who stands or wades there, or else of one who sits in a boat over it. */
export const eyesOver = (sea: number, floor: number) =>
	sea - floor < WADED ? floor + EYES : sea + SEATED;
/** Whether a small boat has room at a place where no floor is: not against a wall, a bank or a great ship. */
function afloat(plan: Plan) {
	const { arcAt, harbour, lands, offing, portRows, sea, shore } = plan;
	const { island, inner, outer } = lands;
	const rings = [
		[island.r1, inner.r0],
		[inner.r1, outer.r0],
	] as const;
	const ships = fleet(plan).map(({ x, z, turn }) => ({
		x,
		z,
		s: Math.sin(turn),
		c: Math.cos(turn),
	}));
	return (x: number, z: number) => {
		if (
			ships.some((it) => {
				const [dx, dz] = [x - it.x, z - it.z];
				return (
					Math.abs(dx * it.c - dz * it.s) < 6.4 &&
					Math.abs(dx * it.s + dz * it.c) < 19
				);
			})
		)
			return false;
		const r = Math.hypot(x, z);
		const ring = rings.find(([r0, r1]) => r >= r0 && r <= r1);
		if (ring) return Math.min(r - ring[0], ring[1] - r) > 1;
		// (At the landing one gets out of it.)
		if (r < outer.r1 + 1)
			return r > outer.r1 && Math.abs(x) < WAY - 0.3 && z > 0;
		// (The walls beside the stairs stand in the water, until the sea is over them too.)
		if (sea - lands.port.y < WADED && plan.byLanding(x, z, 0.3)) return false;
		if (r < harbour - 1) return true;
		if (r < shore + 2 && arcAt(angleOf(x, z), r, -1)) {
			const [c0, c1] = portRows.canal;
			return r > c0 + 1 && r < c1 - 1;
		}
		return r < offing + 10 && sea - plan.landAt(x, z) > 0.7;
	};
}
/**
 * Where one can go by oneself. `eyes`: how high the eyes are at a place, nothing where one cannot be; `may`: whether one
 * gets from a place to another close by. `from`: how high the eyes are as one comes there, as under a bridge one can be on
 * the water too. On foot nobody goes into the water; who is on it gets out where the land is low.
 */
export function goingIn(plan: Plan, free: (x: number, z: number) => boolean) {
	const open = afloat(plan);
	const { sea } = plan;
	const afloat_ = { eyes: sea + SEATED, floats: true, land: false };
	const at = (x: number, z: number, from?: number) => {
		const floor = plan.floorAt(x, z);
		if (floor === undefined) return open(x, z) ? afloat_ : undefined;
		const up = plan.bridgeUp(x, z);
		if (
			up !== undefined &&
			from !== undefined &&
			from < floor + 0.6 &&
			open(x, z)
		)
			// (Under its arch, where that is high enough.)
			return plan.archAt(Math.hypot(x, z)) - sea > SEATED + 0.35
				? afloat_
				: undefined;
		if (!free(x, z)) return undefined;
		const eyes = eyesOver(sea, floor);
		const floats = sea - floor >= WADED;
		return {
			eyes: floats ? eyes : eyes + overAt(plan, x, z),
			floats,
			land: true,
		};
	};
	return {
		eyes: (x: number, z: number, from?: number) => at(x, z, from)?.eyes,
		may(x: number, z: number, u: number, v: number, high?: number) {
			const [from, to] = [at(x, z, high), at(u, v, high)];
			if (!to) return false;
			if (!from) return true;
			// (Over a floor that is drowned one goes by boat, and so out again.)
			if (from.land && !from.floats && !to.land) return false;
			return (
				Math.abs(to.eyes - from.eyes) < (from.floats || to.floats ? 1.3 : 0.45)
			);
		},
	};
}

/** Where one is on a line after so many metres, and how long all of it is. */
export function along(
	line: readonly V[],
	metres: number,
): { at: V; whole: number } {
	let whole = 0;
	let at = line.at(-1)!;
	let there = false;
	for (let i = 1; i < line.length; i++) {
		const [a, b] = [line[i - 1]!, line[i]!];
		const long = Math.hypot(b[0] - a[0], b[2] - a[2]);
		if (!there && metres <= whole + long) {
			const t = long ? Math.max(0, metres - whole) / long : 0;
			at = [
				a[0] + (b[0] - a[0]) * t,
				a[1] + (b[1] - a[1]) * t,
				a[2] + (b[2] - a[2]) * t,
			];
			there = true;
		}
		whole += long;
	}
	return { at, whole };
}
