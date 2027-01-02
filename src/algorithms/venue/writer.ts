/** Writes the venue's faces down: each with the way it is seen from, its colour and what it is of. */
import type { Mesh } from "../mesh";
import { triangulated } from "../triangles";
import { add, cross, dot, length, sub, unit, type V } from "../vector";
import type { P } from "./outline";

export const stuffs = [
	"plaster",
	"wood",
	"cloth",
	"metal",
	"gilt",
	"stone",
	"glow",
	// What only grounds are of (../stadium): these come last, so that the numbers of the others stay.
	"grass",
	"earth",
	"glass",
	"film",
	"net",
] as const;
export type Stuff = (typeof stuffs)[number];
export type Rgb = readonly [red: number, green: number, blue: number];
/** Its colour as it is to be seen, 0 to 1. */
export type Of = readonly [stuff: Stuff, tint: Rgb];
export const toned = ([stuff, [r, g, b]]: Of, by: number): Of => [
	stuff,
	[Math.min(1, r * by), Math.min(1, g * by), Math.min(1, b * by)],
];

const UP: V = [0, 1, 0];
export class Writer {
	readonly position: number[] = [];
	readonly normal: number[] = [];
	readonly tint: number[] = [];
	readonly stuff: number[] = [];
	readonly index: number[] = [];

	corner(at: V, normal: V, [stuff, tint]: Of) {
		this.position.push(...at);
		this.normal.push(...normal);
		this.tint.push(...tint);
		this.stuff.push(stuffs.indexOf(stuff));
		return this.position.length / 3 - 1;
	}
	/** A flat face, its corners in either order, seen from where `towards` points; `normals` if it is to look round. */
	face(corners: readonly V[], towards: V, of: Of, normals?: readonly V[]) {
		// (Corners that lie in one place are one; what is left of it may be nothing.)
		const kept = corners.flatMap((p, i) =>
			length(sub(p, corners[(i + 1) % corners.length]!)) > 1e-5 ? [i] : [],
		);
		if (kept.length < 3) return;
		let normal: V = [0, 0, 0];
		const first = corners[kept[0]!]!;
		for (let k = 2; k < kept.length; k++)
			normal = add(
				normal,
				cross(
					sub(corners[kept[k - 1]!]!, first),
					sub(corners[kept[k]!]!, first),
				),
			);
		if (length(normal) < 1e-9) return;
		normal = unit(normal);
		if (dot(normal, towards) < 0) {
			kept.reverse();
			normal = [-normal[0], -normal[1], -normal[2]];
		}
		const own = kept.map((i) =>
			this.corner(corners[i]!, normals?.[i] ?? normal, of),
		);
		for (let k = 2; k < own.length; k++)
			this.index.push(own[0]!, own[k - 1]!, own[k]!);
	}
	/** A level floor or ceiling of any outline, with holes in it. */
	level(rings: readonly (readonly P[])[], y: number, up: boolean, of: Of) {
		const first = this.position.length / 3;
		for (const ring of rings)
			for (const [x, z] of ring)
				this.corner([x, y, z], [0, up ? 1 : -1, 0], of);
		const index = triangulated(rings.map((ring) => ring.flat()));
		for (let i = 0; i < index.length; i += 3) {
			const [a, b, c] = [index[i]!, index[i + 1]!, index[i + 2]!];
			this.index.push(first + a, first + (up ? b : c), first + (up ? c : b));
		}
	}
	/** A box between two corners; `but`: the sides that nobody sees, of l r (x), d t (y), b f (z). */
	box(low: V, high: V, of: Of, but = "") {
		this.block({ at: [0, 0, 0], turn: 0 }, low, high, of, but);
	}
	/** The same, stood somewhere and turned about the upright, to the left as seen from above. */
	block(where: Where, low: V, high: V, of: Of, but = "") {
		const p = (i: number, j: number, k: number) =>
			put(where, [
				(i ? high : low)[0],
				(j ? high : low)[1],
				(k ? high : low)[2],
			]);
		const [x, z] = axes(where.turn);
		const minus = (v: V): V => [-v[0], -v[1], -v[2]];
		const sides: readonly [string, V, readonly V[]][] = [
			["l", minus(x), [p(0, 0, 0), p(0, 0, 1), p(0, 1, 1), p(0, 1, 0)]],
			["r", x, [p(1, 0, 0), p(1, 0, 1), p(1, 1, 1), p(1, 1, 0)]],
			["d", [0, -1, 0], [p(0, 0, 0), p(1, 0, 0), p(1, 0, 1), p(0, 0, 1)]],
			["t", UP, [p(0, 1, 0), p(1, 1, 0), p(1, 1, 1), p(0, 1, 1)]],
			["b", minus(z), [p(0, 0, 0), p(1, 0, 0), p(1, 1, 0), p(0, 1, 0)]],
			["f", z, [p(0, 0, 1), p(1, 0, 1), p(1, 1, 1), p(0, 1, 1)]],
		];
		for (const [name, normal, four] of sides)
			if (!but.includes(name)) this.face(four, normal, of);
	}
	/** A bar from one place to another, round if it has more than four sides. */
	rod(
		from: V,
		to: V,
		radius: number | readonly [number, number],
		of: Of,
		sides = 8,
		ends = true,
	) {
		const along = unit(sub(to, from));
		const u = unit(cross(along, Math.abs(along[1]) > 0.9 ? [1, 0, 0] : UP));
		const v = cross(along, u);
		const [r0, r1] = typeof radius === "number" ? [radius, radius] : radius;
		// (What grows narrower looks a little towards its narrow end.)
		const slope = (r0 - r1) / (length(sub(to, from)) || 1);
		const lean = (n: V) => unit(add(n, along, slope));
		const round = Array.from({ length: sides }, (_, i): V => {
			const a = ((i + 0.5) / sides) * Math.PI * 2;
			return add(
				[u[0] * Math.cos(a), u[1] * Math.cos(a), u[2] * Math.cos(a)],
				v,
				Math.sin(a),
			);
		});
		round.forEach((n, i) => {
			const m = round[(i + 1) % sides]!;
			this.face(
				[add(from, n, r0), add(from, m, r0), add(to, m, r1), add(to, n, r1)],
				add(n, m),
				of,
				sides > 4 ? [lean(n), lean(m), lean(m), lean(n)] : undefined,
			);
		});
		if (!ends) return;
		if (r1 > 1e-4)
			this.face(
				round.map((n) => add(to, n, r1)),
				along,
				of,
			);
		if (r0 > 1e-4)
			this.face(
				round.map((n) => add(from, n, r0)),
				[-along[0], -along[1], -along[2]],
				of,
			);
	}
	/** An upright sheet between two places on the ground. */
	sheet(
		a: P,
		b: P,
		[y0, y1]: readonly [number, number],
		towards: P,
		of: Of,
		round?: readonly [P, P],
	) {
		if (y1 - y0 < 1e-4) return;
		const n = round?.map(([x, z]): V => [x, 0, z]);
		this.face(
			[
				[a[0], y0, a[1]],
				[b[0], y0, b[1]],
				[b[0], y1, b[1]],
				[a[0], y1, a[1]],
			],
			[towards[0], 0, towards[1]],
			of,
			n && [n[0]!, n[1]!, n[1]!, n[0]!],
		);
	}
	/** All of it, each corner that several faces share (one place, one normal, one colour, one stuff) given once. */
	mesh(): Mesh {
		const { position, normal, tint, stuff } = this;
		const many = stuff.length;
		// Corners are alike if they are within an eighth of a millimetre, and looked up by a number made of all that they are.
		const key = new Int32Array(many * 10);
		for (let i = 0; i < many; i++) {
			for (let k = 0; k < 3; k++) {
				key[i * 10 + k] = Math.round(position[i * 3 + k]! * 8192);
				key[i * 10 + 3 + k] = Math.round(normal[i * 3 + k]! * 2048);
				key[i * 10 + 6 + k] = Math.round(tint[i * 3 + k]! * 4096);
			}
			key[i * 10 + 9] = stuff[i]!;
		}
		const room = 2 << Math.ceil(Math.log2(many + 1));
		const places = new Int32Array(room).fill(-1);
		const [kept, now] = [new Uint32Array(many), new Uint32Array(many)];
		let n = 0;
		for (let i = 0; i < many; i++) {
			let hash = 17;
			for (let k = 0; k < 10; k++)
				hash = Math.imul(hash ^ key[i * 10 + k]!, 0x9e3779b1) ^ (hash >>> 15);
			let place = (hash ^ (hash >>> 13)) & (room - 1);
			for (; places[place] !== -1; place = (place + 1) & (room - 1)) {
				const own = kept[places[place]!]! * 10;
				let k = 0;
				while (k < 10 && key[own + k] === key[i * 10 + k]) k++;
				if (k === 10) break;
			}
			if (places[place] === -1) {
				kept[n] = i;
				places[place] = n++;
			}
			now[i] = places[place]!;
		}
		const taken = (from: readonly number[], size: number) => {
			const out = new Float32Array(n * size);
			for (let i = 0; i < n; i++)
				for (let k = 0; k < size; k++)
					out[i * size + k] = from[kept[i]! * size + k]!;
			return out;
		};
		return {
			position: taken(position, 3),
			normal: taken(normal, 3),
			index: Uint32Array.from(this.index, (i) => now[i]!),
			extra: {
				tint: { size: 3, data: taken(tint, 3) },
				stuff: { size: 1, data: taken(stuff, 1) },
			},
		};
	}
}
/** Where something stands, and how far it is turned: at 0 it looks along +z. */
export type Where = { at: V; turn: number };
const axes = (turn: number): [V, V] => [
	[Math.cos(turn), 0, -Math.sin(turn)],
	[Math.sin(turn), 0, Math.cos(turn)],
];
export function put({ at, turn }: Where, [x, y, z]: V): V {
	const [c, s] = [Math.cos(turn), Math.sin(turn)];
	return [at[0] + x * c + z * s, at[1] + y, at[2] - x * s + z * c];
}
/** The turn of what looks that way. */
export const facing = ([x, z]: P) => Math.atan2(x, z);
