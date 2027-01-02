/** A futsal park: small courts in nets, lights between them, a house to change in, benches, a way along. */
import type { V } from "../vector";
import { toned, type Writer } from "../venue/writer";
import type { Lamp } from "../venue/rig";
import { BETWEEN, parkOf } from "./field";
import {
	chalk,
	coal,
	concrete,
	grass,
	lamp,
	mesh,
	pale,
	pane,
	paving,
} from "./looks";
import { away, type P } from "./ring";
import { netting } from "./fittings";
import { goal, marks, Painter } from "./turf";
import type { StadiumAsked } from "./values";

export function park(
	out: Writer,
	asked: StadiumAsked,
	ring: readonly P[],
	goals: boolean,
): { lamps: Lamp[]; size: { x: number; z: number }; courts: P[] } {
	const { middles, x, z } = parkOf(asked);
	const { courtLong, courtWide, net } = asked;
	const paint = new Painter(out);
	paint.area(ring, 0, paving);
	const posts: P[] = [];
	for (const [i, at] of middles.entries()) {
		const [w, l] = [courtWide / 2 + 2, courtLong / 2 + 2.5];
		const four: P[] = [
			[at[0] + w, at[1] + l],
			[at[0] + w, at[1] - l],
			[at[0] - w, at[1] - l],
			[at[0] - w, at[1] + l],
		];
		paint.area(four, 1, toned(grass, i % 2 ? 1.02 : 1.08));
		marks(paint, at, courtWide, courtLong, true, 3);
		// The net all round, with a way in at the corner next to the path.
		const gate: P = [four[3]![0] + 1.6, four[3]![1]];
		netting(out, [gate, four[0]!, four[1]!, four[2]!, four[3]!], 0, net, 5);
		for (const way of [1, -1])
			out.face(
				[
					[four[3]![0], 2.3, gate[1]],
					[gate[0], 2.3, gate[1]],
					[gate[0], net, gate[1]],
					[four[3]![0], net, gate[1]],
				],
				[0, 0, way],
				mesh,
			);
		if (goals)
			for (const s of [1, -1])
				goal(out, [at[0], at[1] + (s * courtLong) / 2], s, true, mesh);
		for (const sx of [1, -1])
			for (const sz of [1, -1]) {
				const p: P = [
					at[0] + sx * (w + BETWEEN / 2 - 0.2),
					at[1] + sz * (l * 0.55),
				];
				if (!posts.some((q) => away(p, q) < 3)) posts.push(p);
			}
		out.box(
			[at[0] + w - 1.2, 0.4, at[1] - 3],
			[at[0] + w - 0.8, 0.46, at[1] + 3],
			["wood", [0.5, 0.42, 0.34]],
		);
		for (const s of [-2.6, 0, 2.6])
			out.box(
				[at[0] + w - 1.1, 0, at[1] + s - 0.05],
				[at[0] + w - 0.9, 0.4, at[1] + s + 0.05],
				coal,
				"dt",
			);
	}
	const lamps: Lamp[] = [];
	const high = asked.towerHigh;
	if (asked.towers)
		for (const [px, pz] of posts) {
			out.rod([px, 0, pz], [px, high, pz], [0.12, 0.08], pale, 8, false);
			for (const s of [1, -1]) {
				out.box(
					[px - 0.5 + s * 0.5, high - 0.16, pz - 0.35],
					[px + 0.5 + s * 0.5, high, pz + 0.35],
					coal,
					"d",
				);
				out.face(
					[
						[px - 0.45 + s * 0.5, high - 0.17, pz - 0.3],
						[px + 0.45 + s * 0.5, high - 0.17, pz - 0.3],
						[px + 0.45 + s * 0.5, high - 0.17, pz + 0.3],
						[px - 0.45 + s * 0.5, high - 0.17, pz + 0.3],
					],
					[0, -1, 0],
					lamp,
				);
			}
			lamps.push({
				of: "room",
				at: [px, high - 0.3, pz],
				to: [px * 0.7, 0, pz * 0.7],
				colour: [1, 0.97, 0.9],
				strength: 9000,
				spread: 1.2,
			});
		}
	// The house: a low box with glass to the courts, a porch, a sign without a name.
	const front = z / 2 + 3 + 5;
	const wide = Math.min(20, Math.max(10, x * 0.5));
	const wall = pale;
	out.box([-wide / 2, 0, front], [wide / 2, 3.2, front + 7], wall, "d");
	out.box(
		[-wide / 2 - 0.4, 3.2, front - 2.2],
		[wide / 2 + 0.4, 3.5, front + 7.3],
		toned(concrete, 0.75),
	);
	out.box(
		[-wide / 2 + 0.6, 0.3, front - 0.03],
		[wide * 0.1, 2.5, front],
		pane,
		"f",
	);
	out.box(
		[wide * 0.16, 0, front - 0.04],
		[wide * 0.16 + 1.9, 2.3, front],
		coal,
		"f",
	);
	out.box(
		[wide * 0.3, 2.45, front - 0.1],
		[wide * 0.46, 2.95, front],
		chalk,
		"f",
	);
	for (const s of [-1, 1])
		out.rod(
			[s * wide * 0.48, 0, front - 2],
			[s * wide * 0.48, 3.2, front - 2],
			0.08,
			coal,
			8,
			false,
		);
	for (const s of [-0.3, 0.05]) {
		out.box(
			[s * wide - 0.8, 0.7, front - 1.7],
			[s * wide + 0.8, 0.75, front - 1],
			["wood", [0.55, 0.45, 0.35]],
		);
		out.box(
			[s * wide - 0.06, 0, front - 1.4],
			[s * wide + 0.06, 0.7, front - 1.3],
			coal,
			"dt",
		);
	}
	return { lamps: lamps.slice(0, 12), size: { x, z }, courts: middles };
}
export const overCourts = ({ x, z }: { x: number; z: number }): V => [
	0,
	Math.max(x, z) * 0.9,
	z * 0.9,
];
