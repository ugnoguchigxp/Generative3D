import { betweenOpenings, opening } from "../grounds/rampart/sections";
/** The walls and towers: stronger, and closer to one another, where the land lets an enemy come up. */
import { clamp, mix } from "../vector";
import type { Barbican, Shaped, Ways } from "./gates";
import {
	gap,
	heightAt,
	onSide,
	type P,
	sidesOf,
	SIZE,
	squareOf,
} from "./ground";
import type { Idea } from "./ideas";
import type { Age } from "./values";
import type { Site, Ward } from "./wards";

export type Tower = {
	at: P;
	/** Which way its flat side looks, if it is square: the angle about the upright. */
	turn: number;
	/** Metres from its middle to its face; how high it stands over `level`, and how far its foot goes below it. */
	r: number;
	level: number;
	high: number;
	deep: number;
	round: boolean;
	pointed: boolean;
	/** A narrow stair turret stands on it. */
	stair: boolean;
	age: Age;
	ward: number;
	role: "corner" | "side" | "keep" | "barbican";
};
export type Wall = {
	a: P;
	b: P;
	out: P;
	level: number;
	high: number;
	deep: number;
	thick: number;
	age: Age;
	ward: number;
	/** What it bounds: a ward, the way between two, or the yard before the bridge. */
	role: "ward" | "passage" | "barbican";
};
export const turnOf = ([x, z]: P) => Math.atan2(x, z);

/** The lowest ground along a line, so many metres off it. */
export const lowestBy = (land: Float32Array, points: readonly P[]) =>
	points.reduce((low, p) => Math.min(low, heightAt(land, p)), Infinity);

export function walled(
	site: Site,
	idea: Idea,
	wards: readonly Ward[],
	{ gates, spans, barbican }: Ways,
	{ land }: Shaped,
	r: () => number,
): { walls: Wall[]; towers: Tower[] } {
	const walls: Wall[] = [];
	const towers: Tower[] = [];
	const known: number[] = [];
	for (let k = 0; k < SIZE; k += 7)
		if (Number.isFinite(site.threat[k]!)) known.push(site.threat[k]!);
	known.sort((a, b) => a - b);
	const part = (t: number) => known[Math.floor((known.length - 1) * t)] ?? 0;
	const [easy, hard] = [part(0.3), part(0.95)];
	/** 1 where one walks up to the wall, 0 where nobody comes. */
	const threatAt = (p: P) => {
		const t = site.threat[squareOf(p)]!;
		return Number.isFinite(t) ? clamp((hard - t) / (hard - easy || 1)) : 0;
	};
	const free = (p: P, radius: number) =>
		towers.every((t) => gap(t.at, p) > t.r + radius + 2.2) &&
		gates.every((g) => gap(g.at, p) > g.half + radius + 0.6);
	for (const [i, ward] of wards.entries()) {
		const timber = ward.age === "timber";
		const late = ward.age === "concentric" && idea.layout !== "ring";
		const low = ward.role === "ring" ? 0.68 : i ? 0.84 : 1;
		const wall = (late ? 11 : idea.wall) * low;
		const thick = late ? 5.2 : idea.thick;
		const own = gates.filter((g) => g.ward === i);
		const put = (
			at: P,
			turn: number,
			by: number,
			high: number,
			role: Tower["role"],
		) => {
			const radius = thick * by * (ward.role === "ring" ? 0.86 : 1);
			if (!free(at, radius)) return;
			const uneven = 1 + (r() - 0.35) * idea.uneven * 2;
			const spots = Array.from({ length: 8 }, (_, k): P => {
				const a = (k / 8) * 2 * Math.PI;
				return [
					at[0] + Math.cos(a) * (radius + 1.4),
					at[1] + Math.sin(a) * (radius + 1.4),
				];
			});
			towers.push({
				at,
				turn,
				r: radius,
				level: ward.level,
				high: Math.max(high * uneven, wall + 1.8),
				deep: Math.max(0, ward.level - lowestBy(land, spots)) + 0.8,
				round: !timber && r() >= idea.square,
				pointed: idea.pointed && !late,
				stair: !idea.pointed && r() < 0.24,
				age: ward.age,
				ward: i,
				role,
			});
		};
		for (const [n, side] of sidesOf(ward.rim).entries()) {
			const threat = threatAt(onSide(side, side.long / 2, 14));
			const high = wall * (timber ? 1 : mix(0.88, 1.12, threat));
			// Between gates, which are walls themselves.
			const holes = own
				.filter(
					(g) =>
						Math.abs(
							(g.at[0] - side.a[0]) * side.out[0] +
								(g.at[1] - side.a[1]) * side.out[1],
						) < 0.3,
				)
				.map(
					(g) =>
						(g.at[0] - side.a[0]) * side.on[0] +
						(g.at[1] - side.a[1]) * side.on[1],
				)
				.filter((t) => t > 0 && t < side.long)
				.map((t) => opening(t, 2 * PASS_BLOCK));
			for (const { from, to } of betweenOpenings(0, side.long, holes)) {
				if (to - from > 0.6) {
					const spots = Array.from({ length: 9 }, (_, k) =>
						onSide(side, mix(from, to, k / 8), 2.2),
					);
					walls.push({
						a: onSide(side, from),
						b: onSide(side, to),
						out: side.out,
						level: ward.level,
						high,
						deep: Math.max(0, ward.level - lowestBy(land, spots)) + 0.8,
						thick: timber ? 0.4 : mix(1.7, 2.8, threat) * (late ? 1.1 : 1),
						age: ward.age,
						ward: i,
						role: "ward",
					});
				}
			}
			const before = sidesOf(ward.rim).at(n - 1)!;
			const bend = turnOf([
				side.out[0] + before.out[0],
				side.out[1] + before.out[1],
			]);
			if (timber) {
				// A look-out of boards at some of the bends, entered from the yard.
				if (
					idea.every &&
					ward.role !== "motte" &&
					(n % 2 === 0 || threat > 0.6)
				)
					put(side.a, bend + Math.PI, 1, wall * 2.05, "corner");
				continue;
			}
			put(side.a, bend, mix(0.92, 1.12, threat), wall * 1.36, "corner");
			const every = late ? 34 : idea.every;
			const many = Math.round(side.long / mix(every * 1.7, every, threat));
			for (let k = 1; k < many; k++)
				put(
					onSide(side, (side.long * k) / many),
					turnOf(side.out),
					0.84,
					wall * 1.26,
					"side",
				);
		}
	}
	for (const { kind, a, b, ya, yb, wide } of spans) {
		if (kind !== "passage") continue;
		const long = gap(a, b);
		const on: P = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
		const { ward } = gates.find((g) => g.at === a)!;
		for (const s of [-1, 1]) {
			const out: P = [-on[1] * s, on[0] * s];
			const at = (t: number): P => [
				a[0] + on[0] * t + (out[0] * wide) / 2,
				a[1] + on[1] * t + (out[1] * wide) / 2,
			];
			const timber = wards[ward]!.age === "timber";
			const [p, q] =
				s < 0 ? [at(0.4), at(long - 0.4)] : [at(long - 0.4), at(0.4)];
			const low = lowestBy(
				land,
				[at(0), at(long / 2), at(long)].map((v): P => [
					v[0] + out[0] * 2,
					v[1] + out[1] * 2,
				]),
			);
			const level = Math.min(ya, yb);
			walls.push({
				a: p,
				b: q,
				out,
				level,
				high: Math.abs(ya - yb) + Math.min(5.5, idea.wall * 0.62),
				deep: Math.max(0, level - low) + 0.8,
				thick: timber ? 0.4 : 1.1,
				age: wards[ward]!.age,
				ward,
				role: "passage",
			});
		}
	}
	if (barbican)
		fenced(
			barbican,
			idea,
			wards.length - 1,
			wards.at(-1)!.age,
			land,
			walls,
			towers,
		);
	return { walls, towers };
}
/** Metres from the middle of a gate to where the wall beside it begins. */
const PASS_BLOCK = 2.2;

function fenced(
	{ rim, level, out }: Barbican,
	idea: Idea,
	ward: number,
	age: Age,
	land: Float32Array,
	walls: Wall[],
	towers: Tower[],
) {
	const high = Math.min(6, idea.wall * 0.62);
	for (const side of sidesOf(rim)) {
		const facing = side.out[0] * out[0] + side.out[1] * out[1];
		// (Its back lies open: who has taken it finds no cover there.)
		if (facing < -0.9) continue;
		const front = facing > 0.9;
		for (const [from, to] of front
			? ([
					[0, side.long / 2 - PASS_BLOCK],
					[side.long / 2 + PASS_BLOCK, side.long],
				] as const)
			: ([[0, side.long]] as const))
			walls.push({
				a: onSide(side, from),
				b: onSide(side, to),
				out: side.out,
				level,
				high,
				deep:
					Math.max(
						0,
						level -
							lowestBy(
								land,
								[0, 0.5, 1].map((t) => onSide(side, mix(from, to, t), 2)),
							),
					) + 0.8,
				thick: 1.3,
				age,
				ward,
				role: "barbican",
			});
		if (front)
			for (const t of [0, side.long])
				towers.push({
					at: onSide(side, t),
					turn: turnOf(out),
					r: 2.5,
					level,
					high: high * 1.35,
					deep: 2.5,
					round: idea.square < 0.5,
					pointed: idea.pointed,
					stair: false,
					age,
					ward,
					role: "barbican",
				});
	}
}
