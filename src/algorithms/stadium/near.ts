/** Small things of the stands that one sees only from near by: hoops to hold on to, bars to lean on, plates over the ways. */
import type { Mesh } from "../mesh";
import type { V } from "../vector";
import { facing, type Of, put, toned, type Writer } from "../venue/writer";
import { Writer as Pen } from "../venue/writer";
import type { Many } from "./index";
import { chalk, coal, iron } from "./looks";
import { flightsOf, RAIL, STEP } from "./decks";
import type { Ring } from "./ring";
import type { Deck, Region } from "./stands";
import { cutting, type Span, strip, without } from "./strips";
import type { StadiumAsked } from "./values";

/** Nothing of this is drawn further off than that. */
const SEEN = 70;

/** A hoop in the middle of an aisle, along the way up: +z is down, towards the field. */
function hoop(near = true): Mesh {
	const out = new Pen();
	const of: Of = ["metal", [0.74, 0.74, 0.72]];
	if (!near) {
		// (A flat band, seen from either side.)
		const p = (z: number, y: number): V => [0, y, z];
		for (const way of [1, -1])
			for (const four of [
				[p(0.305, 0), p(0.255, 0), p(0.255, 0.9), p(0.305, 0.9)],
				[p(-0.305, 0), p(-0.255, 0), p(-0.255, 0.9), p(-0.305, 0.9)],
				[p(0.305, 0.9), p(0.18, 0.965), p(-0.18, 0.965), p(-0.305, 0.9)],
				[p(0.255, 0.48), p(0.255, 0.52), p(-0.255, 0.52), p(-0.255, 0.48)],
			])
				out.face(four, [way, 0, 0], of);
		return out.mesh();
	}
	const line: V[] = [
		[0, 0, 0.28],
		[0, 0.84, 0.28],
		[0, 0.94, 0.18],
		[0, 0.94, -0.18],
		[0, 0.84, -0.28],
		[0, 0, -0.28],
	];
	for (let i = 1; i < line.length; i++)
		out.rod(line[i - 1]!, line[i]!, 0.024, of, 6, false);
	out.rod([0, 0.5, 0.28], [0, 0.5, -0.28], 0.018, of, 5, false);
	return out.mesh();
}
/** A step of an aisle, a metre each way; its foot at the back of the one before. +z is the way up. */
function step(): Mesh {
	const out = new Pen();
	out.box([-0.5, 0, -1], [0.5, 1, 0], STEP, "df");
	return out.mesh();
}
/** Every step in the aisles. */
function steps(ring: Ring, regions: readonly Region[]): Many[] {
	const [at, size]: [number[], number[]] = [[], []];
	for (const deck of regions.flatMap(({ decks }) => decks))
		for (const { where, sides, rise, many, going } of flightsOf(ring, deck)) {
			const [a, b] = sides;
			for (let j = 1; j < many; j++) {
				const foot = put(where, [(a + b) / 2, (rise * (j - 1)) / many, 0]);
				at.push(...foot, where.turn);
				size.push(b - a, rise / many, (many - j) * going);
			}
		}
	return at.length
		? [
				{
					name: "step",
					layer: "stands",
					shape: step(),
					at: new Float32Array(at),
					size: new Float32Array(size),
					near: SEEN,
				},
			]
		: [];
}
/** A plate over a way out, and a lamp under it; +z is towards the field. */
function plate(): Mesh {
	const out = new Pen();
	out.box([-0.8, 0, 0], [0.8, 0.42, 0.07], coal, "b");
	out.box([-0.7, 0.07, 0.07], [-0.36, 0.35, 0.085], chalk, "b");
	out.box(
		[-0.24, 0.07, 0.07],
		[0.7, 0.35, 0.085],
		["glow", [0.5, 0.66, 0.56]],
		"b",
	);
	out.box([-0.6, -0.08, 0], [0.6, -0.03, 0.12], ["glow", [1, 0.95, 0.84]], "b");
	return out.mesh();
}

const shutAt = (deck: Deck, k: number, u: number, by: number) =>
	deck.holes.some(
		(it) => k >= it.from && k < it.to && Math.abs(it.u - u) < it.half + by,
	);
export function smallThings(ring: Ring, regions: readonly Region[]): Many[] {
	const [hoops, plates]: [number[], number[]] = [[], []];
	for (const deck of regions.flatMap(({ decks }) => decks)) {
		const stand = (list: number[], u: number, off: number, y: number) => {
			const { at, out } = ring.at(u, off);
			list.push(at[0], y, at[1], facing([-out[0], -out[1]]));
		};
		for (const [i, u] of deck.aisles.entries()) {
			if (!i || i === deck.aisles.length - 1) continue;
			for (let k = 2; k < deck.rows.length - 1; k += 2) {
				const row = deck.rows[k]!;
				if (!row.walk && !deck.rows[k + 1]!.walk && !shutAt(deck, k, u, 0.4))
					stand(hoops, u, row.d + row.deep * 0.62, row.y);
			}
		}
		for (const hole of deck.holes) {
			const over = deck.rows[hole.to];
			if (hole.what === "mouth" && over)
				stand(plates, hole.u, over.d - 0.005, over.y + 0.3);
		}
	}
	const own: Many[] = [
		{
			name: "hoop",
			layer: "stands",
			shape: hoop(),
			at: new Float32Array(hoops),
			near: 22,
			far: hoop(false),
			until: SEEN,
		},
		{
			name: "plate",
			layer: "stands",
			shape: plate(),
			at: new Float32Array(plates),
			near: SEEN * 2,
			front: true,
		},
	];
	return [...steps(ring, regions), ...own.filter(({ at }) => at.length)];
}
/** Along the edge of each deck a sheet of glass under a rail, and on the upper ones a dim band of light. */
export function edges(
	out: Writer,
	asked: Pick<StadiumAsked, "finish">,
	ring: Ring,
	regions: readonly Region[],
	openings: (region: Region) => readonly Span[],
) {
	const clear: Of = ["net", [0.62, 0.72, 0.74]];
	const modern = asked.finish === "steel" || asked.finish === "white";
	for (const region of regions)
		for (const deck of region.decks) {
			const first = deck.rows[0]!;
			const all: Span = [deck.from, deck.to];
			const step = cutting(ring, deck);
			const shut = [
				...deck.holes
					.filter((it) => it.what === "dock")
					.map((it): Span => [it.u - it.half, it.u + it.half]),
				...(deck.level ? [] : openings(region)),
			];
			for (const part of without(all, shut)) {
				const [d, y] = [first.d + 0.07, first.y + RAIL];
				if (deck.level) {
					for (const way of ["in", "out"] as const)
						strip(out, ring, part, [d, y], [d, y + 0.28], way, clear, step);
					for (const [way, a, b] of [
						["up", d - 0.035, d + 0.035],
						["down", d - 0.035, d + 0.035],
					] as const)
						strip(
							out,
							ring,
							part,
							[a, y + (way === "up" ? 0.34 : 0.28)],
							[b, y + (way === "up" ? 0.34 : 0.28)],
							way,
							iron,
							step,
						);
					for (const [way, off] of [
						["in", d - 0.035],
						["out", d + 0.035],
					] as const)
						strip(
							out,
							ring,
							part,
							[off, y + 0.28],
							[off, y + 0.34],
							way,
							iron,
							step,
						);
				}
				if (deck.level && modern) {
					// (It tells nothing: whoever wants to puts words on it.)
					strip(
						out,
						ring,
						part,
						[first.d - 0.02, first.y - 0.42],
						[first.d - 0.02, first.y + 0.5],
						"in",
						["glow", [0.13, 0.2, 0.29]],
						step,
					);
					strip(
						out,
						ring,
						part,
						[first.d - 0.03, first.y + 0.02],
						[first.d - 0.03, first.y + 0.08],
						"in",
						toned(["glow", [0.5, 0.6, 0.68]], 1),
						step,
					);
				}
			}
		}
}
/** A seat from an arm's length: a bent back, a shell that folds up, arms on feet, a ring for a cup. */
export function fineSeat(wide: number): Mesh {
	const out = new Pen();
	const of: Of = ["plaster", [1, 1, 1]];
	const dark = toned(of, 0.45);
	const w = wide / 2 - 0.035;
	const back = (y: number) => -0.1 - (y - 0.4) * 0.16;
	// The back bends round whoever sits, and its upper corners are cut off.
	const n = 4;
	const bend = (x: number) => 0.045 * (x / w) ** 2;
	const tall = (x: number) => 0.84 - 0.05 * Math.abs(x / w) ** 4;
	for (let i = 0; i < n; i++) {
		const [a, b] = [-w + (2 * w * i) / n, -w + (2 * w * (i + 1)) / n];
		const p = (x: number, y: number, by: number): V => [
			x,
			y,
			back(y) + bend(x) + by,
		];
		for (const [y0, y1] of [
			[0.44, 0.62],
			[0.62, 1],
		] as const) {
			const [ta, tb] = [Math.min(y1, tall(a)), Math.min(y1, tall(b))];
			out.face(
				[p(a, y0, 0), p(b, y0, 0), p(b, tb, 0), p(a, ta, 0)],
				[0, 0, 1],
				of,
			);
			out.face(
				[
					p(a, y0, -0.035),
					p(b, y0, -0.035),
					p(b, tb, -0.035),
					p(a, ta, -0.035),
				],
				[0, 0, -1],
				toned(of, 0.82),
			);
		}
		out.face(
			[
				p(a, tall(a), 0),
				p(b, tall(b), 0),
				p(b, tall(b), -0.035),
				p(a, tall(a), -0.035),
			],
			[0, 1, 0],
			of,
		);
		// The shell that one sits on, hollow in its middle.
		const low = (x: number) => 0.435 - 0.025 * (1 - (x / w) ** 2);
		const q = (x: number, z: number, by = 0): V => [
			x,
			low(x) + (z > 0.2 ? 0.012 : 0) + by,
			z,
		];
		out.face([q(a, -0.1), q(b, -0.1), q(b, 0.28), q(a, 0.28)], [0, 1, 0], of);
		out.face(
			[q(a, 0.28), q(b, 0.28), q(b, 0.3, -0.06), q(a, 0.3, -0.06)],
			[0, 0.3, 1],
			of,
		);
	}
	for (const s of [-1, 1]) {
		const x = s * (wide / 2 - 0.015);
		out.box([x - 0.012, 0.6, -0.1], [x + 0.012, 0.635, 0.2], dark, "bd");
		out.box([x - 0.012, 0, -0.12], [x + 0.012, 0.6, -0.06], dark, "dt");
		out.box([x - 0.03, 0, -0.16], [x + 0.03, 0.02, 0], dark, "d");
	}
	out.box(
		[-0.07, 0.72, back(0.72) + 0.002],
		[0.07, 0.77, back(0.72) + 0.006],
		toned(of, 0.7),
		"b",
	);
	return out.mesh();
}
