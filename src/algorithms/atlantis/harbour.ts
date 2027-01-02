/** The harbour's sheds under the quay, where the boats lie; and the two ways in: by boat, and on foot from the landing to the temple. */
import { quad, within } from "../house/pieces";
import type { V } from "../vector";
import { hanging } from "./goods";
import {
	type Built,
	cut,
	dark,
	frame,
	metal,
	type P,
	rim,
	type Rgb,
	slabs,
	type Look,
} from "./kit";
import { partsOf } from "./lots";
import { around, fleet, type Plan, SEATED } from "./plan";

/** A hall cut into the ring's own rock, its floor a slope out of the water. */
export function shed(
	out: Built,
	plan: Plan,
	{ angle, half, high, deep }: Plan["sheds"][number],
	[low, pale, band]: readonly [Rgb, Rgb, Rgb],
	look: Look,
) {
	const f = frame([0, 0, 0], angle);
	const { r1 } = plan.lands.outer;
	const [z0, z1] = [r1 - deep, r1 + 0.3];
	const floor = (z: number) => 0.75 - (1.35 * (z - z0)) / deep;
	const parts = 4;
	const top = high * 0.72;
	for (let k = 0; k < parts; k++) {
		const [a, b] = [
			z0 + ((z1 - z0) * k) / parts,
			z0 + ((z1 - z0) * (k + 1)) / parts,
		];
		const dim = (z: number) => 0.3 + 0.7 * ((z - z0) / deep) ** 1.5;
		const open = [dim(b), dim(a), dim(a), dim(b)];
		const line: P[] = [
			[-half, -1.4],
			[-half, top],
			[-half * 0.72, high],
			[half * 0.72, high],
			[half, top],
			[half, -1.4],
		];
		for (let i = 1; i < line.length; i++) {
			const [p, q] = [line[i - 1]!, line[i]!];
			quad(
				out,
				f,
				[
					[...p, b],
					[...p, a],
					[...q, a],
					[...q, b],
				],
				cut(i === 3 ? pale : low, i === 3 ? 1 : 2, 21),
				{
					from: [-b, i === 1 || i === 5 ? p[1] : 0],
					open: open.map((v) => Math.min(1, v)),
				},
			);
		}
		quad(
			out,
			f,
			[
				[-half, floor(b), b],
				[half, floor(b), b],
				[half, floor(a), a],
				[-half, floor(a), a],
			],
			slabs(undefined, true),
			{ open },
		);
	}
	quad(
		out,
		f,
		[
			[-half, -0.2, z0],
			[half, -0.2, z0],
			[half, high, z0],
			[-half, high, z0],
		],
		cut(low, 2, 23),
		{ open: [0.3, 0.3, 0.3, 0.3] },
	);
	// The slope goes on under the water.
	quad(
		out,
		f,
		[
			[-half, -2.1, r1 + 5],
			[half, -2.1, r1 + 5],
			[half, floor(z1), z1],
			[-half, floor(z1), z1],
		],
		slabs(undefined, true),
	);
	for (const s of [-1, 1]) {
		const at = (z: number, y: number): V => [s * half, y, z];
		quad(
			out,
			f,
			s > 0
				? [at(r1 + 5, -3), at(z1, -3), at(z1, floor(z1)), at(r1 + 5, -2.1)]
				: [at(z1, -3), at(r1 + 5, -3), at(r1 + 5, -2.1), at(z1, floor(z1))],
			dark,
		);
		hanging(
			out,
			f,
			[s * half * 0.66, high - 0.05, r1 - deep * 0.45],
			0.14,
			0.15,
		);
	}
	const mouth = within(f, [0, 0, r1 + 0.3]);
	const hole: P[] = [
		[-half, -1],
		[half, -1],
		[half, top],
		[half * 0.72, high],
		[-half * 0.72, high],
		[-half, top],
	];
	rim(out, mouth, hole, 0.42, 0.24, cut(pale, 3), true);
	if (look.band) rim(out, mouth, hole, 0.07, 0.28, metal(band), true, 0.24);
}

/** A boat that lies there: which one (../boat), where its middle is on the water, how it is turned, and how far its middle lies over the water if it is on land. */
export type Berth = {
	kind: "rowing" | "sail";
	x: number;
	z: number;
	turn: number;
	up: number;
	tip: number;
	paint: "white" | "blue" | "red" | "bare";
};
export function berthsOf(plan: Plan, chance: () => number): Berth[] {
	const { lands, passages, sheds } = plan;
	const all: Berth[] = [];
	const paints = ["white", "blue", "red", "bare", "blue"] as const;
	const put = (
		kind: Berth["kind"],
		r: number,
		a: number,
		turn: number,
		up = 0,
		tip = 0,
	) => {
		const [x, z] = around(r, a);
		all.push({
			kind,
			x,
			z,
			turn,
			up,
			tip,
			paint: paints[all.length % paints.length]!,
		});
	};
	const clear = (a: number, r: number) =>
		passages.every(
			(it) =>
				Math.abs(Math.atan2(Math.sin(a - it.angle), Math.cos(a - it.angle))) *
					r >
				it.half + 4,
		);
	// Along the quays of the harbour and of the water between the rings; and in the sheds.
	for (const s of [-1, 1]) {
		for (const x of [9.5, 16, 34, 63, 70, 78])
			if (clear((s * x) / lands.outer.r1, lands.outer.r1))
				put(
					chance() < 0.4 ? "sail" : "rowing",
					lands.outer.r1 + 1.75,
					(s * x) / lands.outer.r1,
					(s * x) / lands.outer.r1 + Math.PI / 2 + (chance() - 0.5) * 0.12,
				);
		for (const x of [10.5, 16.5, 25, 44, 52])
			if (clear((s * x) / lands.outer.r0, lands.outer.r0))
				put(
					"rowing",
					lands.outer.r0 - 1.6,
					(s * x) / lands.outer.r0,
					(s * x) / lands.outer.r0 + Math.PI / 2 + (chance() - 0.5) * 0.12,
				);
	}
	for (const [k, it] of sheds.entries())
		// (Where the sea stands high in them no boat has room there.)
		if (k % 4 !== 2 && it.high - plan.sea > 1.4)
			put("rowing", lands.outer.r1 - 4.6, it.angle, it.angle, 0.32, 0.1);
	// In the town by the sea: along the harbour's quay between the stairs and the cranes, and on one side of the canal or the other.
	const { canal } = plan.portRows;
	const ships = fleet(plan);
	/** Whether a boat would lie there among a great ship's oars. */
	const byShip = (r: number, a: number) => {
		const [x, z] = around(r, a);
		return ships.some((it) => Math.hypot(it.x - x, it.z - z) < 22);
	};
	for (const arc of plan.arcs)
		for (const { n, a0, a1, square } of partsOf(arc, plan.k)) {
			const at = (t: number) => a0 + (a1 - a0) * t;
			const moor = (r: number, t: number, kind: Berth["kind"] = "rowing") =>
				put(
					kind,
					r,
					at(t),
					at(t) + (Math.PI / 2) * (n % 2 ? 1 : -1) + (chance() - 0.5) * 0.12,
				);
			const [t, kind] = [
				0.2 + 0.1 * chance(),
				chance() < 0.5 ? "sail" : "rowing",
			] as const;
			if (square !== "in" && !byShip(lands.port.r0 - 1.75, at(t)))
				moor(lands.port.r0 - 1.75, t, kind);
			// (Never two abreast: between them others have to get through.)
			if (!arc.back || n % 2 === 0)
				moor(n % 2 ? canal[0] + 1.35 : canal[1] - 1.35, 0.3 + 0.1 * chance());
			if (!arc.back)
				moor(n % 2 ? canal[1] - 1.35 : canal[0] + 1.35, 0.66 + 0.1 * chance());
		}
	return all;
}

/** Points no further than so many metres from each other along a line. */
function followed(line: readonly V[], step: number): V[] {
	const all: V[] = [line[0]!];
	for (let k = 1; k < line.length; k++) {
		const [a, b] = [line[k - 1]!, line[k]!];
		const n = Math.max(
			1,
			Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / step),
		);
		for (let i = 1; i <= n; i++)
			all.push([
				a[0] + ((b[0] - a[0]) * i) / n,
				a[1] + ((b[1] - a[1]) * i) / n,
				a[2] + ((b[2] - a[2]) * i) / n,
			]);
	}
	return all;
}
/** So much is over the water at least where a boat goes under stone, and under it where it goes over a floor. */
export const HEADROOM = SEATED + 0.35;
export const DRAUGHT = 0.7;
/**
 * The way by boat from the sea to the water round the island: in between the two towers, over the harbour, through both passages, and under the
 * bridge of the broad way. Where the sea has risen into the passages it goes straight on: to the landing, or in over the
 * drowned broad way as far as that is under water.
 */
export function byBoat(plan: Plan): V[] {
	const { lands, harbour, offing, passages, sea } = plan;
	const [outer, inner] = [
		passages.find(({ name }) => name === "outer")!,
		passages.find(({ name }) => name === "inner")!,
	];
	const line: V[] = [];
	const to = (r: number, a: number) => {
		const [x, z] = around(r, a);
		line.push([x, sea, z]);
	};
	const swing = (r0: number, r1: number, a0: number, a1: number) => {
		for (let k = 1; k < 12; k++) {
			const t = k / 12;
			to(r0 + (r1 - r0) * t, a0 + (a1 - a0) * t);
		}
	};
	const way = plan.ways.find(({ kind }) => kind === "bridge")!;
	if (Math.min(outer.high, inner.high, way.y0 - 0.62) - sea < HEADROOM) {
		const dry = plan.ways.find(({ y1 }) => sea - y1 < DRAUGHT)!;
		return followed(
			[
				[0, sea, offing],
				[0, sea, dry.z0 + 3.2],
			],
			1,
		);
	}
	const middle = (lands.outer.r1 + harbour) / 2;
	line.push([0, sea, offing], [0, sea, harbour + 6]);
	swing(harbour, middle, 0.02, outer.angle);
	to(middle - 8, outer.angle);
	to(lands.outer.r1 + 3, outer.angle);
	to(lands.outer.r0 - 6, outer.angle);
	// (Under the bridge an arch is passed in its middle, not where a pier stands.)
	const arches = Math.round((way.z0 - way.z1) / 10);
	const arch = way.z0 - (way.z0 - way.z1) * (1.5 / arches);
	swing(lands.outer.r0 - 8, arch, outer.angle, 0.1);
	line.push([9, sea, arch], [-9, sea, arch]);
	swing(arch, lands.inner.r1 + 8, -0.1, inner.angle);
	to(lands.inner.r1 + 3, inner.angle);
	to(lands.inner.r0 - 3, inner.angle);
	const last = (lands.island.r1 + lands.inner.r0) / 2;
	to(last + 2, inner.angle);
	swing(last + 2, last, inner.angle, -0.24);
	// (A boat turns slowly.)
	let all = followed(line, 1);
	for (const wide of [7, 5, 3])
		all = all.map((p, k) => {
			const off = Math.min(wide, k, all.length - 1 - k);
			const near = all.slice(k - off, k + off + 1);
			return [
				near.reduce((n, q) => n + q[0], 0) / near.length,
				p[1],
				near.reduce((n, q) => n + q[2], 0) / near.length,
			];
		});
	return all;
}
/** The way on foot: from the landing on the harbour, or where the broad way comes out of a sea that has risen, up it and the hill, and round the long basin to the steps of the temple. */
export function onFoot(plan: Plan): V[] {
	const { lands, court, temple } = plan;
	const y = (x: number, z: number) => plan.floorAt(x, z)!;
	const line: [number, number][] = [
		[0, lands.outer.r1 - 0.3],
		[0, court - 1],
		[3.1, court - 2.6],
		[3.1, temple.z0 + 2.2],
		[0, temple.z0 + 1.9],
	];
	const all: V[] = [];
	for (let k = 1; k < line.length; k++) {
		const [a, b] = [line[k - 1]!, line[k]!];
		const n = Math.max(
			1,
			Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.17),
		);
		for (let i = k > 1 ? 1 : 0; i <= n; i++) {
			const [x, z] = [
				a[0] + ((b[0] - a[0]) * i) / n,
				a[1] + ((b[1] - a[1]) * i) / n,
			];
			all.push([x, y(x, z), z]);
		}
	}
	return all.slice(all.findIndex((at) => at[1] > plan.sea + 0.1));
}
