/** Land as shapes for a file: a round piece of it in layers, and the water it stands in. */
import { heightAt, type Field } from "../../src/algorithms/field";
import type { Extra, Mesh } from "../../src/algorithms/mesh";
import { fbm2 } from "../../src/algorithms/value-noise";
import {
	clamp,
	cross,
	length,
	mix,
	smooth,
	sub,
	unit,
	type V,
} from "../../src/algorithms/vector";
import { fewer, only } from "./fewer";
import { cornerOf } from "./shape";

/** Metres that the turf lies over the sand. */
const THICK = 0.01;
/** So much of it at a corner leaves no hole: even its lowest blades (`there` in ./skins/ground.ts) are then over a half. */
const WHOLE = 0.96;
/** A picture laid on from above is drawn out on a slope: by how much is said for all but this share of the land. */
const STEEPEST = 0.02;

/** A colour as one sees it, as a file has it. */
const linear = (colour: V): V =>
	colour.map((v) => clamp(v) ** 2.2) as unknown as V;
const blend = (a: V, b: V, t: number): V => [
	mix(a[0], b[0], t),
	mix(a[1], b[1], t),
	mix(a[2], b[2], t),
];

/** A round grid, `across` squares wide: a square one, drawn in at its corners. Its corners' x and z, and its triangles. */
function disc(across: number, reach: number) {
	const wide = across + 1;
	const at = Array.from({ length: wide * wide }, (_, i): [number, number] => {
		const u = ((i % wide) / across) * 2 - 1;
		const v = (Math.floor(i / wide) / across) * 2 - 1;
		return [
			u * Math.sqrt(1 - (v * v) / 2) * reach,
			v * Math.sqrt(1 - (u * u) / 2) * reach,
		];
	});
	const index = new Uint32Array(across * across * 6);
	for (let j = 0, k = 0; j < across; j++)
		for (let i = 0; i < across; i++, k += 6) {
			const a = j * wide + i;
			// (The shorter way over each square, so that none is folded flat at the rim's four corners.)
			index.set(
				i < across / 2 === j < across / 2
					? [a, a + wide, a + wide + 1, a, a + wide + 1, a + 1]
					: [a, a + wide, a + 1, a + 1, a + wide, a + wide + 1],
				k,
			);
		}
	return { at, index };
}

type Corner = { at: V; normal: V; tint: readonly [...V, number] };
/** Metres that land and water may lie from where they were worked out: under turf and waves no more is seen. */
const SLACK = { land: 0.06, water: 0.03 } as const;
/** What their colours count for, and how much there is of them: where turf ends, and how deep the water is, is seen from afar. */
const TINT = [0.05, 0.05, 0.05, 0.2] as const;
/** So many corners of the rim stay where they are: there the land, the water and its side meet. */
const RIM = 64;

/** `uv`: metres to the right and up on a picture, by how many it is wide. */
function shapeOfCorners(
	corners: readonly Corner[],
	index: Uint32Array<ArrayBuffer>,
	metres: number,
): Mesh {
	return only(
		{
			position: Float32Array.from(corners.flatMap(({ at }) => at)),
			normal: Float32Array.from(corners.flatMap(({ normal }) => normal)),
			uv: Float32Array.from(
				corners.flatMap(({ at: [x, , z] }) => [x / metres, -z / metres]),
			),
			index,
			extra: {
				tint: {
					size: 4,
					data: Float32Array.from(corners.flatMap(({ tint }) => tint)),
				},
			},
		},
		index,
	);
}

/** The places on the rim of a grid `across` squares wide that stay. */
function stays(across: number) {
	const own = new Set(
		Array.from({ length: RIM }, (_, i) =>
			rimAt(across, (i * across * 4) / RIM),
		),
	);
	return (i: number) => own.has(i);
}

/** Fewer triangles: where the land is even and its colours do not change. */
const thinned = (
	corners: readonly Corner[],
	index: Uint32Array<ArrayBuffer>,
	slack: number,
	across: number,
) =>
	fewer(
		{
			position: Float32Array.from(corners.flatMap(({ at }) => at)),
			normal: Float32Array.from(corners.flatMap(({ normal }) => normal)),
			index,
			extra: {
				tint: {
					size: 4,
					data: Float32Array.from(corners.flatMap(({ tint }) => tint)),
				},
			},
		},
		slack,
		{ tint: TINT },
		stays(across),
	);

/** By how much a picture laid on from above is drawn out, but for the steepest `STEEPEST` of the land. */
function drawnOut({ position, index }: Mesh) {
	const faces: [stretch: number, area: number][] = [];
	let whole = 0;
	for (let t = 0; t < index.length; t += 3) {
		const [a, b, c] = [0, 1, 2].map((k) =>
			cornerOf(position, index[t + k]!),
		) as [V, V, V];
		const face = cross(sub(b, a), sub(c, a));
		const area = length(face);
		whole += area;
		faces.push([area / Math.max(face[1], 1e-12), area]);
	}
	faces.sort(([a], [b]) => b - a);
	let left = whole * STEEPEST;
	return faces.find(([, area]) => (left -= area) <= 0)?.[0] ?? 1;
}

/**
 * The land of `field` as a round piece, bare and in turf: sand by the water, which is `sea` high, wet along it,
 * earth further up, and over that turf, where it is not too steep, its edge going out by degrees (the fourth
 * number of `tint`). `across`: how many squares wide it is worked out; `wide`: how many metres each picture is.
 */
export async function landShapes(
	field: Field,
	sea: number,
	across: number,
	wide: { sand: number; turf: number },
) {
	const cell = field.metres / field.cells;
	const { at, index } = disc(across, field.metres / 2);
	const covers: number[] = [];
	const corners = at.map(([x, z]): Corner => {
		const y = heightAt(field, x, z);
		const [gx, gz] = [
			(heightAt(field, x + cell, z) - heightAt(field, x - cell, z)) /
				(2 * cell),
			(heightAt(field, x, z + cell) - heightAt(field, x, z - cell)) /
				(2 * cell),
		];
		const up = y - sea;
		const patchy = fbm2(x / 2.6, z / 2.6, 3) - 0.5;
		const broad = fbm2(x / 8, z / 8, 5);
		const cover =
			smooth(0.2, 0.75, up + patchy * 1.1) *
			(1 - smooth(0.7, 1, Math.hypot(gx, gz) + patchy * 0.8));
		covers.push(cover);
		const dry = blend([0.98, 0.96, 0.92], [0.78, 0.7, 0.6], smooth(0.2, 1, up));
		const wet = blend([0.68, 0.68, 0.64], dry, smooth(0.02, 0.2, up));
		const seen = wet.map((v) => v * mix(0.9, 1, broad)) as unknown as V;
		return {
			at: [x, y, z],
			normal: unit([-gx, 1, -gz]),
			tint: [...linear(seen), cover],
		};
	});
	const few = await thinned(corners, index, SLACK.land, across);
	/** Of each layer there is only what shows. */
	const where = (shows: (covers: readonly number[]) => boolean) =>
		few.filter((_, i) => {
			const t = i - (i % 3);
			return shows([0, 1, 2].map((k) => covers[few[t + k]!]!));
		});
	const sand = shapeOfCorners(
		corners.map((corner) => ({
			...corner,
			tint: [corner.tint[0], corner.tint[1], corner.tint[2], 1] as const,
		})),
		where((covers) => covers.some((cover) => cover < WHOLE)),
		wide.sand,
	);
	const grown = where((covers) => covers.some((cover) => cover > 0.5));
	const blades = corners.map(({ at, normal }, i): Corner => {
		const [x, y, z] = at;
		const cover = covers[i]!;
		// (Straw-coloured along its edge, and here and there.)
		const parched = clamp(
			0.75 * (1 - cover) + 1.3 * (fbm2(x / 6, z / 6, 9) - 0.45),
		);
		const seen = blend([0.94, 1, 0.94], [1, 0.86, 0.72], parched);
		return {
			at: [x + normal[0] * THICK, y + normal[1] * THICK, z + normal[2] * THICK],
			normal,
			tint: [...linear(seen), cover],
		};
	});
	const turf = shapeOfCorners(blades, grown, wide.turf);
	return { sand, turf, stretch: Math.max(drawnOut(sand), drawnOut(turf)) };
}

/**
 * The water that `field` stands in, `sea` high, with its side down to the ground all round: the deeper, the less
 * one sees through it (the fourth number of `tint`).
 */
export async function waterShape(
	field: Field,
	sea: number,
	across: number,
	wide: number,
): Promise<Mesh> {
	const { at, index } = disc(across, field.metres / 2);
	const deep = at.map(([x, z]) => sea - heightAt(field, x, z));
	const tintOf = (deep: number): Corner["tint"] => {
		const dim = 1 - Math.exp(-Math.max(0, deep) * 5);
		return [
			...linear(blend([0.7, 0.78, 0.72], [0.3, 0.44, 0.46], dim)),
			mix(0.16, 0.92, dim),
		];
	};
	const corners = at.map(([x, z], i): Corner => ({
		at: [x, sea, z],
		normal: [0, 1, 0],
		tint: tintOf(deep[i]!),
	}));
	const wet = index.filter((_, i) => {
		const t = i - (i % 3);
		return [0, 1, 2].some((k) => deep[index[t + k]!]! > -0.05);
	});
	const face = shapeOfCorners(
		corners,
		await thinned(corners, wet, SLACK.water, across),
		wide,
	);
	const round = RIM;
	const side: Corner[] = [];
	const down = new Uint32Array(round * 6);
	for (let i = 0; i < round; i++) {
		const [x, z] = at[rimAt(across, (i * across * 4) / RIM)]!;
		const out = unit([x, 0, z]);
		const tint = tintOf(sea);
		side.push(
			{ at: [x, sea, z], normal: out, tint },
			{ at: [x, Math.min(sea, heightAt(field, x, z)), z], normal: out, tint },
		);
		const [a, b] = [i * 2, ((i + 1) % round) * 2];
		down.set([a, b, a + 1, b, b + 1, a + 1], i * 6);
	}
	return joinedShapes([face, shapeOfCorners(side, down, wide)]);
}
/** Which corner of a round grid `n` squares wide is the `i`th of its rim, going round so that what stands on it looks out. */
function rimAt(n: number, i: number) {
	const wide = n + 1;
	const [side, k] = [Math.floor(i / n), i % n];
	const [x, z] = [
		[k, 0],
		[n, k],
		[n - k, n],
		[0, n - k],
	][side]! as [number, number];
	return z * wide + x;
}

/** Several shapes that know the same, as one. */
function joinedShapes(shapes: readonly Mesh[]): Mesh {
	const lists = (of: (shape: Mesh) => Float32Array) => {
		const all = shapes.map(of);
		const out = new Float32Array(all.reduce((sum, a) => sum + a.length, 0));
		let from = 0;
		for (const list of all) {
			out.set(list, from);
			from += list.length;
		}
		return out;
	};
	const index: number[] = [];
	let from = 0;
	for (const shape of shapes) {
		for (const i of shape.index) index.push(i + from);
		from += shape.position.length / 3;
	}
	const [first] = shapes as [Mesh];
	return {
		position: lists((shape) => shape.position),
		normal: lists((shape) => shape.normal),
		...(first.uv ? { uv: lists((shape) => shape.uv!) } : {}),
		index: Uint32Array.from(index),
		extra: Object.fromEntries(
			Object.entries(first.extra).map(([name, { size }]): [string, Extra] => [
				name,
				{ size, data: lists((shape) => shape.extra[name]!.data) },
			]),
		),
	};
}
