/**
 * A grown tree as pictures of itself, for where many stand far off and three.js, or the reader of a file, lights them: seen
 * from three sides and from above, drawn from its own branches and leaves without a graphics card. Sixteen triangles stand
 * for some five thousand. (The walks have pictures with lights and seasons of their own: ./impostor.ts.)
 */
import type { Rgb } from "./kinds";
import type { Surface, TreeModel } from "./mesh";
import type { MipLevel } from "./mipmaps";

/** Each picture is so many dots wide and high, and four of them lie side by side on the sheet. */
const CELL = 256;
const SIDES = 3;
export const SHEET = [CELL * (SIDES + 1), CELL] as const;
/** So much finer each is drawn at first, each way: what is half covered is half there then. */
const FINER = 2;
/** Left empty round each picture, in dots, so that none shows at the edge of another. */
const ROOM = 4;
/** How high up, as a share of the tree's height, the picture from above lies. */
const LIES = 0.62;

const seen = (v: number) =>
	v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055;

type Drawn = {
	surface: Surface;
	/** As light is reckoned with, at most 1. */
	tint: Rgb;
	/** Of its leaves. */
	picture?: MipLevel;
};

/** One view of it: where a place of the tree comes to lie (0 to 1 across and up), and how near it is. */
function draw(
	parts: readonly Drawn[],
	view: (x: number, y: number, z: number) => readonly [number, number, number],
) {
	const side = CELL * FINER;
	const edge = ROOM * FINER;
	const inner = side - 2 * edge;
	const depth = new Float32Array(side * side).fill(-Infinity);
	const colour = new Float32Array(side * side * 3);
	for (const { surface, tint, picture } of parts) {
		const { position, normal, uv, part, index } = surface;
		const many = position.length / 3;
		const at = new Float32Array(many * 3);
		const light = new Float32Array(many);
		for (let i = 0; i < many; i++) {
			const [u, v, near] = view(
				position[i * 3]!,
				position[i * 3 + 1]!,
				position[i * 3 + 2]!,
			);
			at[i * 3] = edge + u * inner;
			at[i * 3 + 1] = edge + v * inner;
			at[i * 3 + 2] = near;
			// (What looks up gets more of the day: the sheets themselves all look the same way.)
			light[i] =
				(0.37 + 0.63 * part[i * 4 + 2]!) * (0.8 + 0.2 * normal[i * 3 + 1]!);
		}
		for (let k = 0; k < index.length; k += 3) {
			const [a, b, c] = [index[k]!, index[k + 1]!, index[k + 2]!];
			const [ax, ay] = [at[a * 3]!, at[a * 3 + 1]!];
			const [bx, by] = [at[b * 3]!, at[b * 3 + 1]!];
			const [cx, cy] = [at[c * 3]!, at[c * 3 + 1]!];
			const all = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
			if (Math.abs(all) < 1e-6) continue;
			const x1 = Math.min(side - edge - 1, Math.ceil(Math.max(ax, bx, cx)));
			const y1 = Math.min(side - edge - 1, Math.ceil(Math.max(ay, by, cy)));
			const x0 = Math.max(edge, Math.floor(Math.min(ax, bx, cx)));
			const [za, zb, zc] = [at[a * 3 + 2]!, at[b * 3 + 2]!, at[c * 3 + 2]!];
			for (
				let y = Math.max(edge, Math.floor(Math.min(ay, by, cy)));
				y <= y1;
				y++
			)
				for (let x = x0; x <= x1; x++) {
					const px = x + 0.5 - ax;
					const py = y + 0.5 - ay;
					const q = (px * (cy - ay) - (cx - ax) * py) / all;
					const r = ((bx - ax) * py - px * (by - ay)) / all;
					const p = 1 - q - r;
					if (p < 0 || q < 0 || r < 0) continue;
					const own = y * side + x;
					const near = p * za + q * zb + r * zc;
					if (near <= depth[own]!) continue;
					let tone = p * light[a]! + q * light[b]! + r * light[c]!;
					if (picture) {
						const { data, width, height } = picture;
						const u = p * uv[a * 2]! + q * uv[b * 2]! + r * uv[c * 2]!;
						const v =
							p * uv[a * 2 + 1]! + q * uv[b * 2 + 1]! + r * uv[c * 2 + 1]!;
						const dot =
							(Math.min(height - 1, Math.max(0, Math.floor(v * height))) *
								width +
								Math.min(width - 1, Math.max(0, Math.floor(u * width)))) *
							4;
						if (data[dot + 3]! < 92) continue;
						tone *= data[dot]! / 255;
					}
					depth[own] = near;
					for (let i = 0; i < 3; i++) colour[own * 3 + i] = tint[i]! * tone;
				}
		}
	}
	return { depth, colour, side };
}

/** What lies just outside the leaves has their colour too, or a dark line would show round them. */
function bled(data: Uint8Array, wide: number, high: number) {
	let edge: number[] = [];
	const filled = new Uint8Array(wide * high);
	for (let i = 0; i < filled.length; i++)
		if (data[i * 4 + 3]) {
			filled[i] = 1;
			edge.push(i);
		}
	while (edge.length) {
		const next: number[] = [];
		for (const i of edge) {
			const [x, y] = [i % wide, Math.floor(i / wide)];
			for (const [a, b] of [
				[x - 1, y],
				[x + 1, y],
				[x, y - 1],
				[x, y + 1],
			] as const) {
				const to = b * wide + a;
				if (a < 0 || b < 0 || a >= wide || b >= high || filled[to]) continue;
				filled[to] = 1;
				data.copyWithin(to * 4, i * 4, i * 4 + 3);
				next.push(to);
			}
		}
		edge = next;
	}
}

/**
 * The sheet with its four pictures, its first row the lowest, in colours as they are seen (sRGB). `leaf` and `bark` are as
 * light is reckoned with; `spray` is what its leaves are drawn with: how light a dot is in red, if it is there in alpha.
 */
export function picturesOf(
	{ light, half, height }: TreeModel,
	{ leaf, bark }: Readonly<Record<"leaf" | "bark", Rgb>>,
	spray: MipLevel | undefined,
): MipLevel {
	const [width, high] = SHEET;
	const data = new Uint8Array(width * high * 4);
	const parts: Drawn[] = [{ surface: light.bark, tint: bark }];
	if (spray) parts.push({ surface: light.foliage, tint: leaf, picture: spray });
	for (let k = 0; k <= SIDES; k++) {
		const turn = (k / SIDES) * Math.PI;
		const [c, s] = [Math.cos(turn), Math.sin(turn)];
		const { depth, colour, side } = draw(
			parts,
			k < SIDES
				? (x, y, z) => [
						0.5 + (x * c - z * s) / (2 * half),
						y / height,
						x * s + z * c,
					]
				: (x, y, z) => [0.5 + x / (2 * half), 0.5 - z / (2 * half), y],
		);
		for (let y = 0; y < CELL; y++)
			for (let x = 0; x < CELL; x++) {
				const sum = [0, 0, 0];
				let there = 0;
				for (let j = 0; j < FINER; j++)
					for (let i = 0; i < FINER; i++) {
						const own = (y * FINER + j) * side + x * FINER + i;
						if (depth[own] === -Infinity) continue;
						there++;
						for (let n = 0; n < 3; n++) sum[n]! += colour[own * 3 + n]!;
					}
				if (!there) continue;
				const to = (y * width + k * CELL + x) * 4;
				for (let n = 0; n < 3; n++)
					data[to + n] = Math.round(255 * Math.min(1, seen(sum[n]! / there)));
				data[to + 3] = Math.round((255 * there) / FINER ** 2);
			}
	}
	bled(data, width, high);
	return { data, width, height: high };
}

/** What the sheet lies on: three sheets through the trunk and one in the crown, as large as the grown tree is. */
export function sheetsOf({ half, height }: Pick<TreeModel, "half" | "height">) {
	const position: number[] = [];
	const normal: number[] = [];
	const uv: number[] = [];
	const index: number[] = [];
	const edge = ROOM / CELL;
	const put = (
		k: number,
		at: (u: number, v: number) => number[],
		n: number[],
	) => {
		const first = position.length / 3;
		for (const [u, v] of [
			[0, 0],
			[1, 0],
			[1, 1],
			[0, 1],
		] as const) {
			position.push(...at(u, v));
			normal.push(...n);
			uv.push(
				(k + edge + u * (1 - 2 * edge)) / (SIDES + 1),
				edge + v * (1 - 2 * edge),
			);
		}
		return first;
	};
	for (let k = 0; k < SIDES; k++) {
		const turn = (k / SIDES) * Math.PI;
		const [c, s] = [Math.cos(turn), Math.sin(turn)];
		// (Each has two faces, for the light falls on both from above.)
		for (const to of [1, -1]) {
			const i = put(
				k,
				(u, v) => [
					(u - 0.5) * 2 * half * c,
					v * height,
					-(u - 0.5) * 2 * half * s,
				],
				[to * s * 0.5, Math.sqrt(0.75), to * c * 0.5],
			);
			index.push(
				...(to > 0
					? [i, i + 1, i + 2, i, i + 2, i + 3]
					: [i, i + 2, i + 1, i, i + 3, i + 2]),
			);
		}
	}
	for (const to of [1, -1]) {
		const i = put(
			SIDES,
			(u, v) => [(u - 0.5) * 2 * half, LIES * height, (0.5 - v) * 2 * half],
			[0, 1, 0],
		);
		index.push(
			...(to > 0
				? [i, i + 1, i + 2, i, i + 2, i + 3]
				: [i, i + 2, i + 1, i, i + 3, i + 2]),
		);
	}
	return {
		position: Float32Array.from(position),
		normal: Float32Array.from(normal),
		uv: Float32Array.from(uv),
		index: Uint16Array.from(index),
	};
}
