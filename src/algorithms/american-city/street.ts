/** Sidewalk heights, traffic signals and the strip reserved for street furniture. */
import type { Placed } from "../nyc";
import { point } from "../house/pieces";
import type { shopRow } from "./row";
import type { Corner, Streets } from "./index";
import { randomOf } from "../random";
import { mostAt, type Sight } from "../sights";
import type { V } from "../vector";
import { under, type Shed } from "./sheds";

// Width about the centre, back and front from the mount, and height. Rounded outwards in metres.
const room = {
	planter: [0.874, -0.391, 0.378, 0.987],
	potted: [0.364, -0.401, 0.394, 0.917],
	table: [0.311, -0.311, 0.311, 0.859],
	stool: [0.196, -0.196, 0.196, 0.652],
	cabinet: [0.463, 0, 0.444, 1.721],
	crate: [0.311, -0.362, 0.362, 0.342],
	produce: [0.311, -0.351, 0.351, 0.357],
	lamp: [0.267, -0.211, 1.951, 5.401],
	bin: [0.386, 0, 0.61, 1.051],
	fireplug: [0.297, -0.198, 0.297, 1.01],
	signal: [0.187, 0, 0.435, 1.021],
	walk: [0.281, 0, 0.387, 0.534],
	"crossing-go": [0.281, 0, 0.387, 0.534],
	cooler: [0.563, -0.004, 0.529, 0.951],
} as const;
function placed(name: keyof typeof room, at: V, turn: number) {
	const [half, back, front, height] = room[name];
	const [x, y, z] = at;
	const s = Math.round(Math.sin(turn)),
		c = Math.round(Math.cos(turn));
	const a = x + (s * (back + front)) / 2,
		b = z + (c * (back + front)) / 2;
	const dx = s ? (front - back) / 2 : half,
		dz = s ? half : (front - back) / 2;
	return {
		name,
		at,
		turn,
		occupied: {
			x0: a - dx,
			x1: a + dx,
			z0: b - dz,
			z1: b + dz,
			top: y + height,
		},
	};
}
export type Furniture = ReturnType<typeof placed>;
export const DROP = 0.15;
export const RAMP = 1.15;
export const CROSS = -2;
export const HALF = 1.65;
/** Distances from the crossing of the two centrelines, along the road and across it. */
export function carriageway(roads: Streets, avenue: boolean) {
	const { walkX, walkZ } = roads;
	const half = avenue ? roads.avenue / 2 - walkX : roads.street / 2 - walkZ;
	const across = avenue ? roads.street : roads.avenue;
	const pitch = across + (avenue ? roads.deep : roads.long);
	const lanes = Math.round((half - 2) / 3.45);
	const stripe = ((half - 0.32) * 2) / Math.round(((half - 0.32) * 2) / 1.02);
	return {
		half,
		lanes,
		stripe,
		pitch,
		centre: across / 2 - CROSS,
		stop: across / 2 - CROSS + HALF + 0.88,
	};
}
export function cartPosition({ walkX }: Streets): V {
	return [walkX - 0.94, 0, -7.1];
}
/** The sidewalk cut, treads and the ground sampler all use this flight. */
export function subway({ walkX }: Pick<Streets, "walkX">) {
	const x1 = walkX - RAMP,
		steps = 18,
		run = 0.3,
		rise = 1 / 6,
		z1 = -18.8;
	return { x0: x1 - 1.62, x1, z0: z1 - steps * run, z1, steps, run, rise };
}
const crossing = (u: number) => Math.abs(u - CROSS) <= HALF;
export function heightAt(roads: Streets, x: number, z: number) {
	const { walkX, walkZ, corners, long, deep, outer } = roads;
	const stair = subway(roads);
	if (x > stair.x0 && x < stair.x1 && z > stair.z0 && z < stair.z1)
		return -stair.rise * Math.ceil((stair.z1 - z) / stair.run);
	for (const c of corners) {
		const u = (x - c.x) * c.sx,
			v = (z - c.z) * c.sz;
		if (u > walkX || v > walkZ || u < -long - walkX || v < -deep - walkZ)
			continue;
		if (crossing(u) && v > walkZ - RAMP)
			return -DROP * (1 + (v - walkZ) / RAMP);
		if (crossing(v) && u > walkX - RAMP)
			return -DROP * (1 + (u - walkX) / RAMP);
		return 0;
	}
	for (const b of outer)
		if (Math.abs(x - b.x) <= b.halfX && Math.abs(z - b.z) <= b.halfZ) return 0;
	return -DROP;
}
export function pole({ walkX, walkZ, street, avenue }: Streets, c: Corner) {
	const across = c.sx !== c.sz;
	const turn = across ? (c.sz === 1 ? 0 : Math.PI) : (c.sx * Math.PI) / 2;
	const arm = 0.55 + 0.31 * (across ? avenue - 2 * walkX : street - 2 * walkZ);
	return {
		x: c.x + c.sx * (walkX - 0.5),
		z: c.z + c.sz * (walkZ - 0.5),
		arm,
		turn,
	};
}
export function fittings(
	roads: Streets,
	door: number,
	seed: number,
	roof: number,
	stores: ReturnType<typeof shopRow>,
	shops: Placed[],
	sheds: Shed[],
) {
	const props: Furniture[] = [];
	const lamps: V[] = [
		[door, 2.65, 0.58],
		[-1.75, 2.6, -0.6],
		[-0.62, 2.6, -5],
	];
	const trees: {
		x: number;
		z: number;
		tall: number;
		turn: number;
		seed: number;
	}[] = [];
	const add = (name: Furniture["name"], at: V, turn = 0) =>
		props.push(placed(name, at, turn));
	const { walkX, walkZ } = roads;
	const sights: Sight[] = [door, door + 1].map((x) => ({
		eye: [door, walkZ + 0.5],
		to: [x, 1.24],
		half: 0.6,
		up: 1.56,
		low: 0,
	}));
	const random = randomOf(seed, 42);
	for (const c of roads.corners) {
		const { x, z, turn, arm } = pole(roads, c);
		add(
			"signal",
			[x - Math.cos(turn) * arm, 4.22, z + Math.sin(turn) * arm],
			turn,
		);
		add("walk", [x + 0.08 * c.sx, 2.22, z - 0.22 * c.sz], (c.sx * Math.PI) / 2);
		add(
			"crossing-go",
			[x - 0.22 * c.sx, 2.22, z + 0.08 * c.sz],
			c.sz === 1 ? 0 : Math.PI,
		);
		for (const side of [false, true]) {
			const facing = side ? (c.sx * Math.PI) / 2 : c.sz === 1 ? 0 : Math.PI;
			for (const [i, d] of [11, 17, 26, 35, 46, 56].entries()) {
				if (side && i === 0 && c.x === 0 && c.z === 0) continue;
				const along =
					side && i === 0 && c.x > 0 && c.z === 0
						? 6
						: d + (i >= 2 && i % 2 === 0 ? random() * 2 - 0.75 : 0);
				const px = c.x + (side ? walkX - 0.62 : -along) * c.sx;
				const pz = c.z + (side ? -along : walkZ - 0.62) * c.sz;
				if (mostAt(sights, px, pz, 0.54) < 6) continue;
				if (i % 2 === 1) {
					if (sheds.some((s) => under(s, px, pz, 0.52))) continue;
					add("lamp", [px, 0, pz], facing);
					lamps.push([
						px + 1.1 * Math.sin(facing),
						5.24,
						pz + 1.1 * Math.cos(facing),
					]);
				} else {
					// Omit only trees beneath the work. The rest keep their height and shape.
					const tree = {
						x: px,
						z: pz,
						tall: 5.9 + random() * 3.85,
						turn: random() * 6.28,
						seed: random(),
					};
					if (!sheds.some((s) => under(s, px, pz, 3.4))) trees.push(tree);
				}
			}
		}
		add(
			"fireplug",
			[c.x - 5 * c.sx, 0, c.z + (walkZ - 0.5) * c.sz],
			c.sz === 1 ? 0 : Math.PI,
		);
	}
	// Keep the door open even when it is moved to the other end of the window.
	for (const px of [-10.9, -10.18, -9.46, -2.42, -1.7, -0.98])
		if (Math.abs(px - door) > 1.45) {
			add("crate", [px, 0, 0.41]);
			add("produce", [px, 0.341, 0.41]);
		}
	// Pavement cafes and shop planters are placed from the frontage, clear of the door.
	for (const { f, side, width, index } of stores) {
		if (sheds.some((s) => under(s, f.at[0], f.at[2], 0.05))) continue;
		const turn = (side * Math.PI) / 2;
		const away = index % 2 ? -1 : 1;
		const cafe = [0, 2, 6, 15, 20, 22].includes(index);
		if (cafe && width >= 7) {
			for (const u of [1.1, width / 2 - 1.1]) {
				if (u !== 1.1 && u < 2.95) continue;
				add("table", point(f, [away * u, 0, 1.13]), turn);
				for (const sign of [-1, 1])
					add("stool", point(f, [away * u + sign * 0.57, 0, 1.13]), turn);
			}
		} else if (index === 7 || index === 12 || index === 5) {
			add("planter", point(f, [away * (width / 2 - 1.3), 0, 0.87]), turn);
		} else if (index % 3 === 1)
			add("potted", point(f, [away * (width / 2 - 0.8), 0, 0.72]), turn);
	}
	for (const { x, building } of shops.slice(0, 3)) {
		for (const sign of [-1, 1]) {
			const u = x + sign * (building.width / 2 - 1.03);
			if (u < -24.5 && !sheds.some((s) => under(s, u, 0.54, 0.41)))
				add("potted", [u, 0, 0.54], 0);
		}
	}
	for (const c of roads.corners) {
		if (c.x === 0 && c.z === 0) continue;
		add(
			"bin",
			[c.x - 7.3 * c.sx, 0, c.z + (walkZ - 0.98) * c.sz],
			c.sz === 1 ? 0 : Math.PI,
		);
		add(
			"cabinet",
			[c.x + (walkX - 0.55) * c.sx, 0, c.z - 8.75 * c.sz],
			(-c.sx * Math.PI) / 2,
		);
	}
	const [cartX, , cartZ] = cartPosition(roads);
	const { x0, x1, z1 } = subway(roads);
	lamps.push([cartX, 1.94, cartZ], [(x0 + x1) / 2, 2.42, z1 - 0.04]);
	add("bin", [walkX - 0.9, 0, -14], Math.PI / 2);
	add("cooler", [-2.27, roof, -9], -Math.PI / 2);
	return { props, lamps, trees };
}
