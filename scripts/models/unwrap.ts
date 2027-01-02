/**
 * Lays a shape's faces out flat on a picture. From the largest face on, those beside it that look nearly
 * the same way are added to it as long as they do not fall over each other there: so nothing on the
 * picture is painted twice, and nothing is drawn out by more than `SPREAD` lets it.
 * A shape that knows how its faces unroll, as a log's bark does, keeps them in one piece instead: fewer of
 * its corners then lie at two places of the picture, and a file has fewer of them to hold.
 */
import {
	cross,
	dot,
	length,
	scale,
	sub,
	unit,
	type V,
} from "../../src/parts/vector";
import { cornerOf, loosened, type Shape } from "./shape";

/** How far a face may lean from the first of its piece. */
const SPREAD = Math.cos((50 * Math.PI) / 180);
/** Picture elements between two pieces: their colours run over into it. */
const GUTTER = 4;

type P = readonly [number, number];
type Piece = {
	faces: number[];
	/** The corners of each, in metres. */
	at: P[][];
	low: [number, number];
	size: [number, number];
	/** Where it lies on the picture. */
	to: [number, number];
};

/** Whether two triangles lie over each other by more than `slack`. */
function over(a: readonly P[], b: readonly P[], slack: number) {
	for (const [one, two] of [
		[a, b],
		[b, a],
	] as const)
		for (let i = 0; i < 3; i++) {
			const [p, q] = [one[i]!, one[(i + 1) % 3]!];
			const [nx, ny] = [q[1] - p[1], p[0] - q[0]];
			const long = Math.hypot(nx, ny);
			if (long < 1e-12) continue;
			const along = (t: readonly P[]) =>
				t.map((r) => ((r[0] - p[0]) * nx + (r[1] - p[1]) * ny) / long);
			const [first, second] = [along(one), along(two)];
			if (
				Math.max(...first) - slack <= Math.min(...second) ||
				Math.max(...second) - slack <= Math.min(...first)
			)
				return false;
		}
	return true;
}

/** Which faces lie beside each: those that share an edge, wherever its corners are kept. */
function besides({ position, index }: Shape) {
	const names = new Map<string, number>();
	const same = Int32Array.from({ length: position.length / 3 }, (_, i) => {
		const key = cornerOf(position, i)
			.map((v) => Math.round(v * 2e4))
			.join();
		const found = names.get(key) ?? i;
		names.set(key, found);
		return found;
	});
	const edgesOf = (t: number) =>
		[0, 1, 2].map((k) => {
			const a = same[index[t * 3 + k]!]!;
			const b = same[index[t * 3 + ((k + 1) % 3)]!]!;
			return Math.min(a, b) * 2 ** 26 + Math.max(a, b);
		});
	const faces = new Map<number, number[]>();
	for (let t = 0; t < index.length / 3; t++)
		for (const edge of edgesOf(t)) {
			const list = faces.get(edge);
			if (list) list.push(t);
			else faces.set(edge, [t]);
		}
	return (t: number) => edgesOf(t).flatMap((edge) => faces.get(edge)!);
}

/** By how much a face may be longer one way than the other where it is unrolled, or than it is itself. */
const TRUE = 1.25;

/**
 * The faces that `unrolled`, two numbers a corner, lays out true to their size, in pieces of those that share corners: each
 * as a list of faces, and of where their corners lie. What it tears or folds (the end of a log) is left out.
 */
function unrolledIn({ position, index }: Shape, unrolled: Float32Array) {
	const to = Int32Array.from({ length: position.length / 3 }, (_, i) => i);
	const root = (i: number) => {
		while (to[i] !== i) i = to[i] = to[to[i]!]!;
		return i;
	};
	const lain: { t: number; at: P[]; turned: boolean }[] = [];
	for (let t = 0; t < index.length / 3; t++) {
		const own = [0, 1, 2].map((k) => index[t * 3 + k]!);
		const [a, b, c] = own.map((i) => cornerOf(position, i)) as [V, V, V];
		const at = own.map((i): P => [unrolled[i * 2]!, unrolled[i * 2 + 1]!]);
		const [p, q, r] = at as [P, P, P];
		const twice = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
		const area = length(cross(sub(b, a), sub(c, a)));
		const near = (one: number, other: number) =>
			one <= other * TRUE + 1e-6 && other <= one * TRUE + 1e-6;
		if (
			area < 1e-10 ||
			!near(Math.abs(twice), area) ||
			![
				[a, b, p, q],
				[b, c, q, r],
				[c, a, r, p],
			].every(([u, v, x, y]) =>
				near(
					length(sub(u as V, v as V)),
					Math.hypot((x as P)[0] - (y as P)[0], (x as P)[1] - (y as P)[1]),
				),
			)
		)
			continue;
		lain.push({ t, at, turned: twice < 0 });
		to[root(own[1]!)] = root(own[0]!);
		to[root(own[2]!)] = root(own[0]!);
	}
	return [
		...Map.groupBy(
			lain,
			({ t, turned }) => root(index[t * 3]!) * 2 + Number(turned),
		).values(),
	];
}

/** The pieces a shape falls into, and by how much the worst drawn face is drawn out. */
function piecesOf(shape: Shape, unrolled?: Float32Array) {
	const { position, index } = shape;
	const many = index.length / 3;
	const beside = besides(shape);
	const corners = (t: number) =>
		[0, 1, 2].map((k) => cornerOf(position, index[t * 3 + k]!)) as [V, V, V];
	const way: V[] = [];
	const area = new Float64Array(many);
	for (let t = 0; t < many; t++) {
		const [a, b, c] = corners(t);
		const face = cross(sub(b, a), sub(c, a));
		area[t] = length(face) / 2;
		way.push(area[t]! > 0 ? unit(face) : [0, 1, 0]);
	}
	const span = [0, 1, 2].map((k) => {
		let [low, high] = [Infinity, -Infinity];
		for (let i = k; i < position.length; i += 3) {
			low = Math.min(low, position[i]!);
			high = Math.max(high, position[i]!);
		}
		return high - low;
	});
	const across = Math.max(...span, 1e-6);
	const taken = new Uint8Array(many);
	const pieces: Piece[] = [];
	let steepest = 1;
	for (const faces of unrolled ? unrolledIn(shape, unrolled) : []) {
		// (Seen from the front it has to be the right way round, or what is raised would look sunk.)
		const at = faces.map(({ at, turned }) =>
			turned ? at.map(([x, y]): P => [-x, y]) : at,
		);
		const [x, y] = [0, 1].map((k) =>
			at.flatMap((f) => f.map((p) => p[k]!)),
		) as [number[], number[]];
		const low: [number, number] = [Math.min(...x), Math.min(...y)];
		pieces.push({
			faces: faces.map(({ t }) => t),
			at,
			low,
			size: [Math.max(...x) - low[0], Math.max(...y) - low[1]],
			to: [0, 0],
		});
		for (const { t } of faces) taken[t] = 1;
		steepest = Math.min(steepest, 1 / TRUE);
	}
	const largest = Array.from(area.keys()).sort((a, b) => area[b]! - area[a]!);
	for (const from of largest) {
		if (taken[from]) continue;
		const n = way[from]!;
		// Up on the picture is up on the thing, where it can be.
		const upward: V = Math.abs(n[1]) > 0.95 ? [0, 0, -1] : [0, 1, 0];
		const up = unit(sub(upward, scale(n, dot(upward, n))));
		const right = cross(up, n);
		const longest = Math.max(
			...corners(from).map((p, k, all) => length(sub(p, all[(k + 1) % 3]!))),
		);
		const step = Math.max(
			Math.sqrt(area[from]!) * 1.5,
			longest / 8,
			across / 256,
		);
		/** Which of the piece's faces lie about each square of a coarse grid. */
		const about = new Map<string, number[]>();
		const squares = (at: readonly P[]) => {
			const [x, y] = [0, 1].map((k) => at.map((p) => p[k]!)) as [
				number[],
				number[],
			];
			const keys: string[] = [];
			const cell = (v: number) => Math.floor(v / step);
			for (let i = cell(Math.min(...x)); i <= cell(Math.max(...x)); i++)
				for (let j = cell(Math.min(...y)); j <= cell(Math.max(...y)); j++)
					keys.push(`${i},${j}`);
			return keys;
		};
		const piece: Piece = {
			faces: [],
			at: [],
			low: [Infinity, Infinity],
			size: [0, 0],
			to: [0, 0],
		};
		const high = [-Infinity, -Infinity];
		const add = (t: number) => {
			const at = corners(t).map((p): P => [dot(p, right), dot(p, up)]);
			// (What has no face lies over nothing.)
			const keys = area[t]! > 1e-12 ? squares(at) : [];
			const slack = 1e-5 + 1e-4 * Math.sqrt(area[t]!);
			for (const key of keys)
				if (about.get(key)?.some((k) => over(at, piece.at[k]!, slack))) return;
			taken[t] = 1;
			for (const key of keys) {
				const list = about.get(key);
				if (list) list.push(piece.faces.length);
				else about.set(key, [piece.faces.length]);
			}
			piece.faces.push(t);
			piece.at.push(at);
			if (area[t]! > 1e-9) steepest = Math.min(steepest, dot(way[t]!, n));
			for (const p of at)
				for (const k of [0, 1] as const) {
					piece.low[k] = Math.min(piece.low[k], p[k]);
					high[k] = Math.max(high[k]!, p[k]);
				}
		};
		add(from);
		// (The list grows while it is gone through.)
		for (const face of piece.faces)
			for (const t of beside(face))
				if (!taken[t] && (dot(way[t]!, n) > SPREAD || area[t]! < 1e-10)) add(t);
		piece.size = [high[0]! - piece.low[0], high[1]! - piece.low[1]];
		pieces.push(piece);
	}
	return { pieces, stretch: 1 / steepest };
}

/** Lays the pieces on shelves, as large as they go into a picture `side` wide. How many picture elements a metre has. */
function shelved(pieces: readonly Piece[], side: number) {
	const tallest = pieces.toSorted((a, b) => b.size[1] - a.size[1]);
	const fits = (density: number) => {
		let [x, y, tall] = [GUTTER, GUTTER, 0];
		for (const piece of tallest) {
			const [w, h] = piece.size.map((v) => Math.ceil(v * density) + 1) as [
				number,
				number,
			];
			if (x + w + GUTTER > side) {
				x = GUTTER;
				y += tall + GUTTER;
				tall = 0;
			}
			if (x + w + GUTTER > side || y + h + GUTTER > side) return false;
			piece.to = [x, y];
			x += w + GUTTER;
			tall = Math.max(tall, h);
		}
		return true;
	};
	let [low, high] = [0, side * 1000];
	for (let i = 0; i < 48; i++) {
		const middle = (low + high) / 2;
		if (fits(middle)) low = middle;
		else high = middle;
	}
	return low > 0 && fits(low) ? low : 0;
}

/**
 * The shape with a place on a picture for every corner, on the smallest of `sides` that gives a metre
 * `wanted` picture elements, or else on the largest. `unrolled`: where each corner lies, in metres, if its faces
 * are rolled out flat; those that it lays out true are then kept together. `under`: the share of that fineness which is
 * enough for what looks down.
 */
export function unwrap(
	shape: Shape,
	sides: readonly number[],
	wanted: number,
	{ unrolled, under = 1 }: { unrolled?: Float32Array; under?: number } = {},
) {
	const { pieces, stretch } = piecesOf(shape, unrolled);
	if (under !== 1)
		for (const piece of pieces) {
			let [down, all] = [0, 0];
			for (const t of piece.faces) {
				const [a, b, c] = [0, 1, 2].map((k) =>
					cornerOf(shape.position, shape.index[t * 3 + k]!),
				) as [V, V, V];
				const face = cross(sub(b, a), sub(c, a));
				down -= face[1];
				all += length(face);
			}
			if (down < all / 2) continue;
			piece.at = piece.at.map((at) =>
				at.map(([x, y]): P => [x * under, y * under]),
			);
			piece.low = [piece.low[0] * under, piece.low[1] * under];
			piece.size = [piece.size[0] * under, piece.size[1] * under];
		}
	let [side, density] = [0, 0];
	for (side of sides) {
		density = shelved(pieces, side);
		if (density >= wanted) break;
	}
	if (!density)
		throw new Error(`${pieces.length} pieces do not fit a picture of ${side}`);
	const uv = new Float32Array(shape.index.length * 2);
	for (const { faces, at, low, to } of pieces)
		for (const [i, t] of faces.entries())
			for (const [k, p] of at[i]!.entries())
				for (const n of [0, 1] as const)
					uv[(t * 3 + k) * 2 + n] =
						(to[n] + 0.5 + (p[n] - low[n]) * density) / side;
	return {
		shape: { ...loosened(shape), uv },
		side,
		density,
		stretch,
		pieces: pieces.length,
	};
}

/**
 * The shape with places on a picture `metres` wide that lies side by side: as fine all over, however large the
 * shape is. Each piece begins at a place of its own, so that no two that lie together are alike.
 */
export function tiled(shape: Shape, metres: number) {
	const { pieces, stretch } = piecesOf(shape);
	const uv = new Float32Array(shape.index.length * 2);
	for (const [n, { faces, at }] of pieces.entries()) {
		const from = [(n * 0.618) % 1, (n * 0.367) % 1] as const;
		for (const [i, t] of faces.entries())
			for (const [k, p] of at[i]!.entries())
				for (const j of [0, 1] as const)
					uv[(t * 3 + k) * 2 + j] = p[j] / metres + from[j];
	}
	return { shape: { ...loosened(shape), uv }, stretch };
}
