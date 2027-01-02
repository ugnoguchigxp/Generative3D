/**
 * A thing as it looks from afar: made of the thing itself, so that nobody has to model it twice. A piece that is as good as
 * a box or a rod becomes just that, as long and as thick as it was; of any other piece, the corners that are near to one
 * another become one. Nothing that one could still see may vanish: a chair keeps its legs, and a goal its posts.
 */
import type { Mesh } from "../../algorithms/mesh";
import {
	add,
	cross,
	dot,
	length,
	scale,
	sub,
	type V,
} from "../../algorithms/vector";

const cornerOf = (list: ArrayLike<number>, i: number): V => [
	list[i * 3]!,
	list[i * 3 + 1]!,
	list[i * 3 + 2]!,
];
/** How far it goes, each way at the most. */
function sizeOf(position: ArrayLike<number>) {
	const low = [Infinity, Infinity, Infinity];
	const high = [-Infinity, -Infinity, -Infinity];
	for (let i = 0; i < position.length; i++) {
		low[i % 3] = Math.min(low[i % 3]!, position[i]!);
		high[i % 3] = Math.max(high[i % 3]!, position[i]!);
	}
	return Math.max(...high.map((v, k) => v - low[k]!));
}
/** Flat triangles that look as a corner of the thing does. */
class Builder {
	private readonly at: number[] = [];
	private readonly look: number[] = [];
	private readonly paint: number[] = [];
	private readonly kind: number[] = [];
	constructor(private readonly shape: Mesh) {}
	put(three: readonly V[], corner: number) {
		const [a, b, c] = three as [V, V, V];
		const across = cross(sub(b, a), sub(c, a));
		const far = length(across);
		if (far < 1e-7) return;
		const { tint, stuff } = this.shape.extra;
		for (const at of three) {
			this.at.push(...at);
			this.look.push(...scale(across, 1 / far));
			this.paint.push(...cornerOf(tint!.data, corner));
			this.kind.push(stuff!.data[corner]!);
		}
	}
	/** All of it, and another's after it. */
	with(more?: Builder): Mesh {
		const all = (name: "at" | "look" | "paint" | "kind") =>
			new Float32Array([...this[name], ...(more?.[name] ?? [])]);
		const stuff = all("kind");
		return {
			position: all("at"),
			normal: all("look"),
			index: Uint32Array.from(stuff, (_, i) => i),
			extra: {
				tint: { size: 3, data: all("paint") },
				stuff: { size: 1, data: stuff },
			},
		};
	}
}
/** A bar with three sides from one place to another, about as thick as a round one of that thickness looks. */
function bar([a, b]: readonly [V, V], thick: number) {
	const way = sub(b, a);
	const along = scale(way, 1 / length(way));
	const aside: V = Math.abs(along[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
	const u = cross(along, aside);
	const [x, y] = [scale(u, 1 / length(u)), cross(along, u)];
	const out = scale(y, 1 / length(y));
	const edge = (k: number, from: V): V => {
		const turn = (k * 2 * Math.PI) / 3;
		const [c, d] = [Math.cos(turn), Math.sin(turn)] as const;
		return add(add(from, x, c * thick * 0.6), out, d * thick * 0.6);
	};
	return [0, 1, 2].flatMap((k): [V, V, V][] => [
		[edge(k, a), edge(k, b), edge(k + 1, b)],
		[edge(k, a), edge(k + 1, b), edge(k + 1, a)],
	]);
}
/** A corner of a round piece, on the nearest of eight sides; they are a little further out, so that it stays as wide. */
function sided(at: V, middle: V, cell: number) {
	const [x, y, z] = sub(at, middle);
	const out = Math.hypot(x, z);
	const side =
		out < cell / 2 ? 0 : Math.round((Math.atan2(z, x) * 4) / Math.PI);
	const turn = (side * Math.PI) / 4;
	const way: V = [Math.cos(turn), 0, Math.sin(turn)];
	return {
		at: add([middle[0], at[1], middle[2]], way, out * 1.03),
		key: [
			...middle,
			(side + 8) % 8,
			Math.round(y / cell),
			Math.round(out / cell),
		],
	};
}
/** The middle of a piece that is round about an upright line, as a bell or a drum is. */
function middleOf(shape: Mesh, piece: readonly number[]): V | undefined {
	const all = piece.map((c) => cornerOf(shape.position, c));
	const [x, y, z] = [0, 1, 2].map((k) => {
		const own = all.map((at) => at[k]!);
		return [Math.min(...own), Math.max(...own)] as const;
	}) as [
		readonly [number, number],
		readonly [number, number],
		readonly [number, number],
	];
	const wide = x[1] - x[0];
	if (Math.abs(wide - (z[1] - z[0])) > wide * 0.02) return;
	const middle: V = [(x[0] + x[1]) / 2, y[0], (z[0] + z[1]) / 2];
	// (Every ring of it has many corners, all as far out.)
	const places = new Set(all.map((at) => at.map((v) => v.toFixed(4)).join()));
	const rings = new Set(
		all.map((at) => {
			const out = Math.hypot(at[0] - middle[0], at[2] - middle[2]);
			return `${at[1].toFixed(3)} ${(out / wide).toFixed(2)}`;
		}),
	);
	return places.size >= rings.size * 10 ? middle : undefined;
}
/** How far out of its middle each face of a sheet lies, in metres. */
const SHEET = 0.006;
/**
 * All corners of one colour that are in one small box are one, and what comes to nothing is left out. But what comes to a
 * line was a leg, a pole or a rope, and there a plain bar stands for it that is as thick.
 */
function coarser(
	shape: Mesh,
	index: readonly number[],
	/** Where the middle of a round piece is, for its corners: they go to one of eight sides instead. */
	round: ReadonlyMap<number, V>,
	cell: number,
) {
	const { position, extra } = shape;
	const tint = extra.tint!.data;
	const boxes = new Map<string, number>();
	const sums: number[][] = [];
	const own = new Map<number, number>();
	for (const i of new Set(index)) {
		const middle = round.get(i);
		const from = cornerOf(position, i);
		const side = middle && sided(from, middle, cell);
		const at = side ? side.at : from;
		const key = [
			...(side ? side.key : at.map((v) => Math.round(v / cell))),
			...cornerOf(tint, i),
		].join();
		const box = boxes.get(key) ?? sums.push([0, 0, 0, 0]) - 1;
		boxes.set(key, box);
		const sum = sums[box]!;
		for (let k = 0; k < 3; k++) sum[k]! += at[k]!;
		sum[3]!++;
		own.set(i, box);
	}
	const places = sums.map(([x, y, z, n]): V => [x! / n!, y! / n!, z! / n!]);
	const made = new Builder(shape);
	const faces = new Map<string, { three: number[]; corner: number }>();
	const sides = new Set<string>();
	const lines = new Map<string, { area: number; corner: number }>();
	const side = (a: number, b: number) => (a < b ? `${a},${b}` : `${b},${a}`);
	for (let i = 0; i < index.length; i += 3) {
		const corners = [index[i]!, index[i + 1]!, index[i + 2]!];
		const three = corners.map((c) => own.get(c)!) as [number, number, number];
		const many = new Set(three);
		if (many.size === 3) {
			// (A sheet has two faces: each of them is there once.)
			const first = three.indexOf(Math.min(...three));
			const turned = [0, 1, 2].map((k) => three[(first + k) % 3]!);
			faces.set(turned.join(), { three: turned, corner: corners[0]! });
			for (let k = 0; k < 3; k++)
				sides.add(side(three[k]!, three[(k + 1) % 3]!));
		} else if (many.size === 2) {
			const key = side(...([...many] as [number, number]));
			const line = lines.get(key) ?? { area: 0, corner: corners[0]! };
			const [a, b, c] = corners.map((k) => cornerOf(position, k)) as [V, V, V];
			line.area += length(cross(sub(b, a), sub(c, a))) / 2;
			lines.set(key, line);
		}
	}
	for (const { three, corner } of faces.values()) {
		const at = three.map((k) => places[k]!) as [V, V, V];
		const [a, b, c] = three;
		if (!faces.has([a, c, b].join())) made.put(at, corner);
		else {
			// (Two faces in one place would lie in each other's shadow: a sheet stays a little thick.)
			const across = cross(sub(at[1], at[0]), sub(at[2], at[0]));
			const off = scale(across, SHEET / (length(across) || 1));
			made.put(
				at.map((place) => add(place, off)),
				corner,
			);
		}
	}
	for (const [key, { area, corner }] of lines) {
		if (sides.has(key)) continue;
		const ends = key.split(",").map((k) => places[Number(k)]!) as [V, V];
		const thick = area / (Math.PI * length(sub(ends[1], ends[0])));
		for (const three of bar(ends, Math.min(thick, cell)))
			made.put(three, corner);
	}
	return made;
}
/** Its pieces, each with the corners of its own triangles: what touches is one piece. */
function piecesOf({ position, index }: Mesh): number[][] {
	const places = new Map<string, number>();
	const up: number[] = [];
	const top = (i: number): number => {
		let at = i;
		while (up[at] !== at) at = up[at] = up[up[at]!]!;
		return at;
	};
	const place = Array.from({ length: position.length / 3 }, (_, i) => {
		const key = cornerOf(position, i)
			.map((v) => Math.round(v * 1e4))
			.join();
		const own = places.get(key) ?? up.push(up.length) - 1;
		places.set(key, own);
		return own;
	});
	for (let i = 0; i < index.length; i += 3)
		for (const k of [1, 2])
			up[top(place[index[i + k]!]!)] = top(place[index[i]!]!);
	const pieces = new Map<number, number[]>();
	for (let i = 0; i < index.length; i += 3) {
		const own = top(place[index[i]!]!);
		const corners = pieces.get(own) ?? [];
		corners.push(index[i]!, index[i + 1]!, index[i + 2]!);
		pieces.set(own, corners);
	}
	return [...pieces.values()];
}
/** So much of its box a piece has to fill to be drawn as one. */
const FULL = 0.62;
/** The box that a piece fills, turned as the piece is, and no thicker than makes it as much as the piece. */
function boxOf(shape: Mesh, piece: readonly number[]): V[][] | undefined {
	const { position, extra } = shape;
	const looks = ["tint", "stuff"].flatMap((name) => {
		const { size, data } = extra[name]!;
		return piece.map((c) => data.slice(c * size, c * size + size).join());
	});
	if (new Set(looks).size > 2) return;
	// Its widest side says how it is turned, and the widest of those that stand on that one.
	const sides = new Map<string, { way: V; area: number }>();
	let volume = 0;
	for (let i = 0; i < piece.length; i += 3) {
		const [a, b, c] = [0, 1, 2].map((k) =>
			cornerOf(position, piece[i + k]!),
		) as [V, V, V];
		const across = cross(sub(b, a), sub(c, a));
		const twice = length(across);
		volume += dot(a, cross(b, c)) / 6;
		if (twice < 1e-10) continue;
		const first = across.find((v) => Math.abs(v) > twice * 1e-3)!;
		const way = scale(across, Math.sign(first) / twice);
		const key = way.map((v) => Math.round(v * 50)).join();
		const side = sides.get(key) ?? { way, area: 0 };
		side.area += twice;
		sides.set(key, side);
	}
	const widest = [...sides.values()].sort((a, b) => b.area - a.area);
	const u = widest[0]?.way;
	const v = u && widest.find(({ way }) => Math.abs(dot(way, u)) < 0.02)?.way;
	if (!u || !v) return;
	const ways = [u, v, cross(u, v)];
	const spans = ways.map((way) => {
		const all = piece.map((c) => dot(cornerOf(position, c), way));
		return [Math.min(...all), Math.max(...all)] as const;
	});
	const wide = spans.map(([from, to]) => to - from);
	const full = Math.abs(volume) / (wide[0]! * wide[1]! * wide[2]!);
	if (!(full > FULL)) return;
	const long = Math.max(...wide);
	const less = Math.sqrt(Math.min(1, full));
	const ends = spans.map(([from, to], k) => {
		const half = ((to - from) / 2) * (wide[k]! > long * 0.3 ? 1 : less);
		return [(from + to) / 2 - half, (from + to) / 2 + half] as const;
	});
	const corner = (...which: number[]) =>
		ways.reduce<V>(
			(sum, way, k) => add(sum, way, ends[k]![which[k] as 0 | 1]),
			[0, 0, 0],
		);
	return [0, 1, 2].flatMap((k) =>
		[0, 1].flatMap((end) => {
			const at = (a: number, b: number) => {
				const which = [0, 0, 0];
				which[k] = end;
				which[(k + 1) % 3] = end ? a : b;
				which[(k + 2) % 3] = end ? b : a;
				return corner(...which);
			};
			const [a, b, c, d] = [at(0, 0), at(1, 0), at(1, 1), at(0, 1)];
			return [
				[a, b, c],
				[a, c, d],
			];
		}),
	);
}
/** Made of about `most` triangles, and how many metres off it looks like the thing itself. */
export function afar(shape: Mesh, most: number): { far: Mesh; near: number } {
	const made = new Builder(shape);
	const rest: number[] = [];
	// (The longest pieces come first, and some are left for all the others.)
	let left = most * 0.7;
	const round = new Map<number, V>();
	const size = sizeOf(shape.position);
	const pieces = piecesOf(shape).map((piece) => ({
		piece,
		long: sizeOf(piece.flatMap((c) => cornerOf(shape.position, c))),
	}));
	for (const { piece, long } of pieces.sort((a, b) => b.long - a.long)) {
		const box =
			long > size / 16 && left >= 12 ? boxOf(shape, piece) : undefined;
		if (box) {
			left -= 12;
			for (const three of box) made.put(three, piece[0]!);
			continue;
		}
		rest.push(...piece);
		const middle = piece.length > 300 && middleOf(shape, piece);
		if (middle) for (const corner of piece) round.set(corner, middle);
	}
	let cell = size / 40;
	let far = made.with(coarser(shape, rest, round, cell));
	while (far.index.length / 3 > most && cell < size / 14) {
		cell *= 1.1;
		far = made.with(coarser(shape, rest, round, cell));
	}
	return { far, near: Math.min(40, Math.max(7, cell * 80)) };
}
