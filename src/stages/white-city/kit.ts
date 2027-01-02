/** What the White City is put together from: a few small shapes, each drawn many times at once. */
import {
	BoxGeometry,
	BufferAttribute,
	BufferGeometry,
	Color,
	CylinderGeometry,
	ExtrudeGeometry,
	InstancedBufferAttribute,
	InstancedMesh,
	LatheGeometry,
	type Material,
	Matrix4,
	Path,
	PlaneGeometry,
	Quaternion,
	Shape,
	SphereGeometry,
	Vector2,
	Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Rect, Spot } from "./plan";

export type V3 = readonly [number, number, number];
/** What a face is of, as ./look.ts paints it; `own`: what whoever puts it there says. */
export const Stuff = {
	own: -1,
	plaster: 0,
	glass: 1,
	gold: 2,
	roof: 3,
	slate: 4,
	grass: 5,
	leaf: 6,
	ground: 7,
	rail: 8,
	cloth: 9,
	plain: 10,
	windows: 11,
	stone: 12,
	spray: 13,
	pool: 14,
} as const;

/** A place with its own right (x), up (y) and out (z). */
export type Frame = { x: number; y: number; z: number; yaw: number };
export const frame = (x: number, z: number, yaw = 0, y = 0): Frame => ({
	x,
	y,
	z,
	yaw,
});
export function within(f: Frame, [x, y, z]: V3, yaw = 0): Frame {
	const [c, s] = [Math.cos(f.yaw), Math.sin(f.yaw)];
	return {
		x: f.x + x * c + z * s,
		y: f.y + y,
		z: f.z - x * s + z * c,
		yaw: f.yaw + yaw,
	};
}
/** The four fronts of a hall, each about the middle of its foot, and how long they are. */
export function frontsOf([x0, z0, x1, z1]: Rect) {
	const [x, z] = [(x0 + x1) / 2, (z0 + z1) / 2];
	return {
		south: { f: frame(x0, z, -Math.PI / 2), long: z1 - z0 },
		north: { f: frame(x1, z, Math.PI / 2), long: z1 - z0 },
		east: { f: frame(x, z1), long: x1 - x0 },
		west: { f: frame(x, z0, Math.PI), long: x1 - x0 },
	};
}

/** A shape of one stuff; `lit`: how much light gets to it, 0 to 1. */
export function part(
	from: BufferGeometry,
	stuff: number = Stuff.own,
	{ lit = 1, at = [0, 0, 0] as V3, size = [1, 1, 1] as V3, turn = 0 } = {},
) {
	const flat = from.index ? from.toNonIndexed() : from.clone();
	from.dispose();
	for (const name of Object.keys(flat.attributes))
		if (!/^(position|normal|aAt)$/.test(name)) flat.deleteAttribute(name);
	flat.applyMatrix4(
		new Matrix4().compose(
			new Vector3(...at),
			new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), turn),
			new Vector3(...size),
		),
	);
	const many = flat.getAttribute("position").count;
	if (!flat.hasAttribute("aAt"))
		flat.setAttribute("aAt", flat.getAttribute("position").clone());
	flat.setAttribute(
		"aPart",
		new BufferAttribute(
			Float32Array.from({ length: many * 2 }, (_, i) => (i % 2 ? lit : stuff)),
			2,
		),
	);
	return flat;
}
export function joined(parts: BufferGeometry[]) {
	const one = mergeGeometries(parts)!;
	for (const it of parts) it.dispose();
	return one;
}
const box = () => new BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
const rod = (low: number, top: number, sides: number, open = true) =>
	new CylinderGeometry(top, low, 1, sides, 1, open).translate(0, 0.5, 0);
export const lathe = (line: readonly Spot[], sides: number) =>
	new LatheGeometry(
		line.map((p) => new Vector2(...p)),
		sides,
	);

/** An opening in a wall: its middle, its width, where it begins, and where it ends or its arch springs. */
export type Hole = {
	x?: number;
	w: number;
	from: number;
	to: number;
	arch?: true;
	/** One sees through it; or there is nothing but dark behind it. */
	open?: true;
	dark?: true;
};
/** A piece of a wall, its foot at 0 and its face at z = 0, with windows and doors as deep in it as it is thick. */
export function bay(w: number, h: number, holes: readonly Hole[], deep = 0.9) {
	const wall = new Shape();
	wall.moveTo(-w / 2, 0);
	wall.lineTo(w / 2, 0);
	wall.lineTo(w / 2, h);
	wall.lineTo(-w / 2, h);
	const behind: BufferGeometry[] = [];
	for (const { x = 0, w: wide, from, to, arch, open, dark } of holes) {
		const [a, r] = [Math.max(0.02, from), wide / 2];
		const path = new Path();
		path.moveTo(x - r, a);
		path.lineTo(x - r, to);
		if (arch) path.absarc(x, to, r, Math.PI, 0, true);
		else path.lineTo(x + r, to);
		path.lineTo(x + r, a);
		path.closePath();
		wall.holes.push(path);
		const top = arch ? to + r : to;
		if (!open)
			behind.push(
				part(
					new PlaneGeometry(wide, top - a),
					dark ? Stuff.plain : Stuff.glass,
					{
						at: [x, (a + top) / 2, 0.06 - deep],
						lit: dark ? 0.2 : 1,
					},
				),
			);
		if (arch && wide > 1.5) {
			// (The moulding round its arch.)
			const [more, ring] = [0.09 * wide, new Shape()];
			ring.absarc(0, 0, r + more, 0, Math.PI, false);
			ring.absarc(0, 0, r, Math.PI, 0, true);
			behind.push(
				part(
					new ExtrudeGeometry(ring, {
						depth: 0.22,
						bevelEnabled: false,
						curveSegments: 7,
					}),
					Stuff.plaster,
					{ at: [x, to, 0], lit: 1.04 },
				),
			);
		}
	}
	const plate = new ExtrudeGeometry(wall, {
		depth: deep,
		bevelEnabled: false,
		curveSegments: 7,
	});
	return joined([part(plate.translate(0, 0, -deep), Stuff.plaster), ...behind]);
}
/**
 * A roof, or anything else, that goes round four sides alike: how far in from the edge and how high, from the outside in.
 * On it `aAt` is metres along the side and metres up the slope.
 */
export function hipped(
	[x0, z0, x1, z1]: Rect,
	line: readonly Spot[],
	stuff: number,
) {
	const [position, at]: [number[], number[]] = [[], []];
	const ring = ([off, y]: Spot): V3[] => [
		[x0 + off, y, z0 + off],
		[x0 + off, y, z1 - off],
		[x1 - off, y, z1 - off],
		[x1 - off, y, z0 + off],
	];
	let up = 0;
	for (let i = 1; i < line.length; i++) {
		const [a, b] = [line[i - 1]!, line[i]!];
		const [low, high] = [ring(a), ring(b)];
		const next = up + Math.hypot(b[0] - a[0], b[1] - a[1]);
		for (let k = 0; k < 4; k++) {
			const n = (k + 1) % 4;
			const quad = [low[k]!, low[n]!, high[n]!, high[k]!];
			const axis = k % 2 ? 0 : 2;
			for (const j of [0, 1, 2, 0, 2, 3]) {
				position.push(...quad[j]!);
				at.push(quad[j]![axis], j < 2 ? up : next, 0);
			}
		}
		up = next;
	}
	const [a, b, c, d] = ring(line.at(-1)!);
	for (const p of [a!, b!, c!, a!, c!, d!]) {
		position.push(...p);
		at.push(p[2], up, 0);
	}
	const shape = new BufferGeometry();
	shape.setAttribute(
		"position",
		new BufferAttribute(Float32Array.from(position), 3),
	);
	shape.setAttribute("aAt", new BufferAttribute(Float32Array.from(at), 3));
	shape.computeVertexNormals();
	return part(shape, stuff);
}

/** A robed figure of plaster, one high. */
const figure = () =>
	joined([
		part(
			lathe(
				[
					[0.17, 0],
					[0.18, 0.06],
					[0.13, 0.34],
					[0.11, 0.52],
					[0.15, 0.7],
					[0.15, 0.79],
					[0.05, 0.85],
				],
				8,
			),
		),
		part(new SphereGeometry(0.07, 7, 5), Stuff.own, { at: [0, 0.92, 0] }),
		part(rod(0.042, 0.03, 6), Stuff.own, {
			at: [0.12, 0.77, 0],
			size: [1, 0.2, 1],
			turn: -1,
		}),
		part(rod(0.032, 0.026, 6), Stuff.own, {
			at: [0.28, 0.87, 0],
			size: [1, 0.24, 1],
			turn: -0.12,
		}),
		part(rod(0.045, 0.035, 6), Stuff.own, {
			at: [-0.13, 0.78, 0],
			size: [1, -0.36, 1],
			turn: -0.16,
		}),
	]);
/** Four-footed, from its breast at +z to its tail, one long. */
const beast = () =>
	joined([
		part(new SphereGeometry(0.5, 9, 6), Stuff.own, {
			at: [0, 0.62, 0],
			size: [0.32, 0.36, 0.86],
		}),
		part(rod(0.13, 0.08, 6), Stuff.own, {
			at: [0, 0.66, 0.34],
			size: [1, 0.4, 1.2],
		}),
		part(new SphereGeometry(0.12, 7, 5), Stuff.own, {
			at: [0, 1.08, 0.46],
			size: [0.7, 0.8, 1.5],
		}),
		...[-0.28, 0.3].flatMap((z) =>
			[-0.09, 0.09].map((x) =>
				part(rod(0.035, 0.06, 5), Stuff.own, {
					at: [x, 0, z],
					size: [1, 0.55, 1],
				}),
			),
		),
	]);
/** Whoever walks there, seen from afar: a skirt or a coat, a head, and a hat. */
const visitor = () =>
	joined([
		part(rod(0.16, 0.1, 6), Stuff.own, { size: [1, 0.56, 0.8], lit: 0.8 }),
		part(rod(0.1, 0.13, 6, false), Stuff.own, {
			at: [0, 0.54, 0],
			size: [1.1, 0.3, 0.75],
		}),
		part(new SphereGeometry(0.066, 6, 5), Stuff.plain, {
			at: [0, 0.915, 0],
			lit: 2,
		}),
		part(rod(0.13, 0.07, 7, false), Stuff.own, {
			at: [0, 0.945, 0],
			size: [1, 0.055, 1],
			lit: 0.6,
		}),
	]);
const shapes: Record<string, () => BufferGeometry> = {
	box: () => part(box()),
	drum: () => part(rod(1, 1, 24, false)),
	eight: () =>
		part(
			new CylinderGeometry(1, 1, 1, 8)
				.rotateY(Math.PI / 8)
				.translate(0, 0.5, 0),
		),
	spire: () => part(rod(1, 0.08, 8)),
	/** Its base, a shaft that grows thinner, and a capital that spreads. */
	column: () =>
		joined([
			part(box(), Stuff.plaster, { size: [2.7, 0.035, 2.7] }),
			part(rod(1, 0.84, 12), Stuff.plaster, {
				at: [0, 0.035, 0],
				size: [1, 0.85, 1],
			}),
			part(rod(0.86, 1.3, 12), Stuff.plaster, {
				at: [0, 0.885, 0],
				size: [1, 0.085, 1],
				lit: 0.92,
			}),
			part(box(), Stuff.plaster, { at: [0, 0.97, 0], size: [2.8, 0.03, 2.8] }),
		]),
	/** Half a ball, with ribs. */
	dome: () =>
		part(new SphereGeometry(1, 24, 7, 0, 2 * Math.PI, 0, Math.PI / 2)),
	gable: () => {
		const three = new Shape();
		three.moveTo(-0.5, 0);
		three.lineTo(0.5, 0);
		three.lineTo(0, 1);
		return part(
			new ExtrudeGeometry(three, { depth: 1, bevelEnabled: false }).translate(
				0,
				0,
				-0.5,
			),
		);
	},
	/** Half a barrel that lies along z. */
	vault: () =>
		part(
			new CylinderGeometry(
				1,
				1,
				1,
				20,
				1,
				false,
				-Math.PI / 2,
				Math.PI,
			).rotateX(-Math.PI / 2),
		),
	figure,
	beast,
	visitor,
	/** Four metres of a balustrade, one high, for near by. */
	balusters: () =>
		joined([
			part(box(), Stuff.plaster, { size: [4, 0.16, 0.34] }),
			part(box(), Stuff.plaster, { at: [0, 0.84, 0], size: [4, 0.16, 0.4] }),
			part(box(), Stuff.plaster, {
				at: [-1.78, 0, 0],
				size: [0.44, 1.06, 0.46],
			}),
			...Array.from({ length: 11 }, (_, i) =>
				part(
					lathe(
						[
							[0.07, 0.16],
							[0.055, 0.26],
							[0.1, 0.42],
							[0.045, 0.7],
							[0.07, 0.84],
						],
						7,
					),
					Stuff.plaster,
					{ at: [-1.36 + i * 0.31, 0, 0], lit: 0.94 },
				),
			),
		]),
	lamppost: () =>
		joined([
			part(rod(0.05, 0.02, 8), Stuff.own, { size: [1.4, 0.12, 1.4] }),
			part(rod(0.016, 0.01, 7), Stuff.own, {
				at: [0, 0.1, 0],
				size: [1, 0.72, 1],
			}),
			part(rod(0.02, 0.045, 6), Stuff.plain, {
				at: [0, 0.82, 0],
				size: [1, 0.12, 1],
				lit: 1.9,
			}),
			part(rod(0.055, 0.004, 6), Stuff.own, {
				at: [0, 0.94, 0],
				size: [1, 0.06, 1],
			}),
		]),
	pole: () => part(rod(0.012, 0.005, 5)),
	cloth: () =>
		part(new PlaneGeometry(1, 1, 7, 1).translate(0.5, 0, 0), Stuff.cloth),
	tree: () =>
		joined(
			(
				[
					[0, 0.6, 0, 0.4],
					[0.24, 0.45, 0.1, 0.29],
					[-0.22, 0.42, 0.14, 0.27],
				] as const
			).map(([x, y, z, r]) =>
				part(new SphereGeometry(r, 6, 4), Stuff.leaf, { at: [x, y, z] }),
			),
		),
	/** A gondola, one long, its bow and its stern up. */
	hull: () =>
		part(
			new SphereGeometry(0.5, 12, 6, 0, 2 * Math.PI, Math.PI / 2, Math.PI / 2)
				.scale(0.16, 0.12, 1)
				.translate(0, 0.055, 0),
		),
};

export type More = {
	yaw?: number;
	/** Radians that its top leans to its left, and back. */
	leans?: number;
	tips?: number;
	stuff?: number;
	/** What the stuff has to know: how wide a bay is. */
	each?: number;
	tint?: string;
	/** It goes to and fro along its own +z: so many metres, at so many metres a second, from where on its way. */
	goes?: readonly [far: number, pace: number, from: number];
};
const WHITE = "#e2dccf";
type Kind = {
	shape: BufferGeometry;
	matrix: number[];
	tint: number[];
	own: number[];
	goes: number[];
	/** It stands where it was made. */
	whole?: true;
};
export function createKit() {
	const kinds = new Map<string, Kind>();
	const lamps: number[] = [];
	const [move, turn, grow] = [new Vector3(), new Quaternion(), new Vector3()];
	const [matrix, hue, up] = [new Matrix4(), new Color(), new Vector3(0, 1, 0)];
	const side = new Quaternion();
	/** A shape by its name; one that is not of those above is made once, as it is said. */
	function put(
		name: string,
		f: Frame,
		at: V3,
		size: V3 | number = 1,
		more: More = {},
		make = shapes[name],
	) {
		let kind = kinds.get(name);
		if (!kind) {
			if (!make) throw new Error(`形がありません ${name}`);
			kind = { shape: make(), matrix: [], tint: [], own: [], goes: [] };
			kinds.set(name, kind);
		}
		const { yaw = 0, leans = 0, tips = 0, tint = WHITE, goes } = more;
		const { x, y, z, yaw: turned } = within(f, at, yaw);
		turn.setFromAxisAngle(up, turned);
		if (leans)
			turn.multiply(side.setFromAxisAngle(new Vector3(0, 0, 1), leans));
		if (tips) turn.multiply(side.setFromAxisAngle(new Vector3(1, 0, 0), -tips));
		if (typeof size === "number") grow.setScalar(size);
		else grow.set(...size);
		matrix.compose(move.set(x, y, z), turn, grow);
		kind.matrix.push(...matrix.elements);
		// (As a page writes colours, and as the land is painted.)
		hue.set(tint).convertLinearToSRGB();
		kind.tint.push(hue.r, hue.g, hue.b);
		kind.own.push(more.stuff ?? Stuff.plaster, more.each ?? 0);
		kind.goes.push(...(goes ?? [0, 0, 0]), turned);
	}
	return {
		put,
		/** What is made but once, where it is already. */
		once(name: string, make: () => BufferGeometry, more?: More) {
			if (kinds.has(name)) throw new Error(`同じ名前の形があります ${name}`);
			put(name, frame(0, 0), [0, 0, 0], 1, more, make);
			kinds.get(name)!.whole = true;
		},
		/** Lamps on a line, so many metres apart; `from`: how far on the light has to be for the first and the last of them to burn. */
		string(f: Frame, line: readonly V3[], apart = 0.9, large = 1) {
			for (let i = 1; i < line.length; i++) {
				const [a, b] = [line[i - 1]!, line[i]!];
				const long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
				const many = Math.max(1, Math.round(long / apart));
				for (let k = 0; k < many; k++) {
					const t = (k + 0.5) / many;
					const { x, y, z } = within(f, [
						a[0] + (b[0] - a[0]) * t,
						a[1] + (b[1] - a[1]) * t,
						a[2] + (b[2] - a[2]) * t,
					]);
					lamps.push(x, y, z, large);
				}
			}
		},
		lamps,
		/** All of it for the graphics card. */
		meshes(material: Material) {
			return [...kinds.values()].map(
				({ shape, matrix: all, tint, own, goes }) => {
					const many = own.length / 2;
					const mesh = new InstancedMesh(shape, material, many);
					mesh.instanceMatrix.array.set(all);
					mesh.castShadow = !goes.some((v, i) => i % 4 === 0 && v);
					for (const [name, data, size] of [
						["aTint", tint, 3],
						["aOwn", own, 2],
						["aGoes", goes, 4],
					] as const)
						shape.setAttribute(
							name,
							new InstancedBufferAttribute(Float32Array.from(data), size),
						);
					mesh.frustumCulled = false;
					return mesh;
				},
			);
		},
		/** Whatever stands within so many metres of a place, as one plain shape: what throws a fine shadow there. */
		near(at: Spot, far: number) {
			const parts: BufferGeometry[] = [];
			for (const { shape, matrix: all, goes, whole } of kinds.values())
				for (let i = 0; i < all.length; i += 16) {
					if (whole || goes[i / 4]) continue;
					if (Math.hypot(all[i + 12]! - at[0], all[i + 14]! - at[1]) > far)
						continue;
					const one = new BufferGeometry();
					one.setAttribute("position", shape.getAttribute("position").clone());
					one.applyMatrix4(matrix.fromArray(all, i));
					parts.push(one);
				}
			return joined(parts);
		},
	};
}
export type Kit = ReturnType<typeof createKit>;
