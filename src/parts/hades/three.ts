/** The shapes of the town of Hades for three.js: rock, rivers, fires, flowers and lights; how each looks is in ./glsl.ts. */
import {
	BufferAttribute,
	BufferGeometry,
	ClampToEdgeWrapping,
	CylinderGeometry,
	DataTexture,
	DataUtils,
	Float32BufferAttribute,
	HalfFloatType,
	InstancedBufferAttribute,
	InstancedBufferGeometry,
	LinearFilter,
	Matrix4,
	Quaternion,
	RGBAFormat,
	Vector3,
} from "three";
import { well } from "../../algorithms/hades/cave";
import type { lampPicture } from "../../algorithms/hades/lamps";
import {
	fireAt,
	outlet,
	river,
	spout,
	styx,
	styxAt,
	tartarus,
} from "../../algorithms/hades/plan";
import type { Mesh } from "../../algorithms/mesh";
import type { V } from "../../algorithms/vector";

/** Rock, with how open each place lies and what grows there; `green` is for all of it, where the shape does not say. */
export function rockGeometry(
	{ position, normal, index, extra }: Mesh,
	green = 0,
) {
	const shape = new BufferGeometry();
	const many = position.length / 3;
	shape.setAttribute("position", new BufferAttribute(position, 3));
	shape.setAttribute("normal", new BufferAttribute(normal, 3));
	shape.setAttribute(
		"aOpen",
		new BufferAttribute(extra.open?.data ?? new Float32Array(many).fill(1), 1),
	);
	shape.setAttribute(
		"aGreen",
		new BufferAttribute(
			extra.green?.data ?? new Float32Array(many).fill(green),
			1,
		),
	);
	shape.setIndex(new BufferAttribute(index, 1));
	return shape;
}
export function lampTexture({
	wide,
	deep,
	data,
}: ReturnType<typeof lampPicture>) {
	const texture = new DataTexture(
		Uint16Array.from(data, DataUtils.toHalfFloat),
		wide,
		deep,
		RGBAFormat,
		HalfFloatType,
	);
	texture.minFilter = texture.magFilter = LinearFilter;
	texture.wrapS = texture.wrapT = ClampToEdgeWrapping;
	texture.needsUpdate = true;
	return texture;
}

/** A skin of so many rows and places in a row; `at` answers the place, its normal and its `uv`. */
function skin(
	rows: number,
	across: number,
	at: (i: number, k: number) => { p: V; n: V; uv: readonly [number, number] },
) {
	const [position, normal, uv, index]: [
		number[],
		number[],
		number[],
		number[],
	] = [[], [], [], []];
	for (let i = 0; i <= rows; i++)
		for (let k = 0; k <= across; k++) {
			const own = at(i, k);
			position.push(...own.p);
			normal.push(...own.n);
			uv.push(...own.uv);
			if (!i || !k) continue;
			const c = i * (across + 1) + k;
			index.push(
				c - across - 2,
				c - across - 1,
				c - 1,
				c - 1,
				c - across - 1,
				c,
			);
		}
	const shape = new BufferGeometry();
	shape.setAttribute("position", new Float32BufferAttribute(position, 3));
	shape.setAttribute("normal", new Float32BufferAttribute(normal, 3));
	shape.setAttribute("uv", new Float32BufferAttribute(uv, 2));
	shape.setIndex(index);
	return shape;
}
const UP: V = [0, 1, 0];
export const riverGeometry = () =>
	skin(1, 1, (i, k) => ({
		p: [
			-344 + 690 * k,
			river.y,
			river.from - 14 + (river.to - river.from + 24) * i,
		],
		n: UP,
		uv: [k, i],
	}));

/** The Styx from the foot of its fall to where it goes over the last ledge into the river. */
export function streamGeometry() {
	const each = 10;
	const rows = (styx.way.length - 1) * each;
	const place = (t: number): V => {
		const i = Math.min(styx.way.length - 2, Math.floor(t));
		const u = t - i;
		const way = (n: number) =>
			styx.way[Math.min(styx.way.length - 1, Math.max(0, n))]!;
		// (A line through all its places that has no corners.)
		const curve = (k: 0 | 1) => {
			const [a, b, c, d] = [
				way(i - 1)[k],
				way(i)[k],
				way(i + 1)[k],
				way(i + 2)[k],
			];
			return (
				b +
				0.5 *
					u *
					(c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)))
			);
		};
		return [curve(0), styxAt(t), curve(1)];
	};
	let long = 0;
	return skin(rows, 6, (i, k) => {
		const t = i / each;
		const [a, b] = [
			place(Math.max(0, t - 0.02)),
			place(Math.min(styx.way.length - 1, t + 0.02)),
		];
		const l = Math.hypot(b[0] - a[0], b[2] - a[2]);
		if (k === 0 && i)
			long += Math.hypot(
				...([0, 1, 2] as const).map(
					(n) => place(t)[n] - place(t - 1 / each)[n],
				),
			);
		const side = (k / 6) * 2 - 1;
		const wide = 5.4 + 1.3 * Math.sin(t * 5);
		const p = place(t);
		return {
			p: [
				p[0] - ((b[2] - a[2]) / l) * side * wide,
				p[1] - 0.12 * side * side,
				p[2] + ((b[0] - a[0]) / l) * side * wide,
			],
			n: [0, 0.97, 0.2],
			uv: [long, side],
		};
	});
}

/** The fire: its ring, the way out of it to the river, and what comes down from the wall. */
export function fireGeometry() {
	const middle = (tartarus.island + tartarus.bank) / 2;
	const wide = (tartarus.bank - tartarus.island) / 2 + 3.4;
	// (Where the ring's two ends meet, the way out begins.)
	const from = Math.atan2(outlet.x - tartarus.x, outlet.z - tartarus.z);
	const ring = skin(120, 6, (i, k) => {
		const a = from + (i / 120) * 2 * Math.PI;
		const side = ((k / 6) * 2 - 1) * wide;
		return {
			p: [
				tartarus.x + Math.sin(a) * (middle + side),
				tartarus.fire,
				tartarus.z + Math.cos(a) * (middle + side),
			],
			n: UP,
			uv: [(i / 120) * 2 * Math.PI * middle, side],
		};
	});
	const [dx, dz] = [Math.sin(from), Math.cos(from)];
	const end = Math.hypot(outlet.x - tartarus.x, outlet.z - tartarus.z) + 3;
	const way = skin(24, 6, (i, k) => {
		const r = middle + 6 + (i / 24) * (end - middle - 6);
		const side = ((k / 6) * 2 - 1) * (outlet.half + 4);
		const [x, z] = [tartarus.x + dx * r, tartarus.z + dz * r];
		return {
			p: [x + dz * side, fireAt(x, z) + 0.04, z - dx * side],
			n: UP,
			uv: [r, side * 0.8],
		};
	});
	const G = 9.8;
	const fall = skin(30, 8, (i, k) => {
		const side = (k / 8) * 2 - 1;
		// First out of its mouth, then free, ever faster.
		const t = (i / 30) * Math.sqrt((2 * (spout.top - tartarus.fire)) / G);
		const down = (G * t * t) / 2;
		return {
			p: [
				spout.x + 3 - spout.speed * t - (i ? 0 : -5),
				spout.top - down,
				spout.z + side * (3.4 + 0.45 * t),
			],
			n: [-1, 0.1, 0],
			uv: [t * 11, side * 4.2],
		};
	});
	return { ring, way, fall };
}

/** Points of light: where, how wide in metres, which of the three, and a chance of its own. */
export const glows = { lamp: 0, soul: 1, steam: 2 } as const;
export function glowGeometry(
	all: readonly { at: V; wide: number; kind: keyof typeof glows }[],
) {
	const shape = new BufferGeometry();
	shape.setAttribute(
		"position",
		new Float32BufferAttribute(
			all.flatMap(({ at }) => [...at]),
			3,
		),
	);
	shape.setAttribute(
		"aGlow",
		new Float32BufferAttribute(
			all.flatMap(({ wide, kind }, i) => [
				wide,
				glows[kind],
				(i * 0.618034) % 1,
			]),
			3,
		),
	);
	return shape;
}
export function flameGeometry(fires: readonly { at: V; high: number }[]) {
	const shape = new InstancedBufferGeometry();
	shape.setAttribute(
		"position",
		new Float32BufferAttribute(
			[-0.7, -0.05, 0, 0.7, -0.05, 0, 0.7, 1.05, 0, -0.7, 1.05, 0],
			3,
		),
	);
	shape.setIndex([0, 1, 2, 0, 2, 3]);
	shape.setAttribute(
		"aAt",
		new InstancedBufferAttribute(
			new Float32Array(fires.flatMap(({ at, high }) => [...at, high])),
			4,
		),
	);
	shape.instanceCount = fires.length;
	return shape;
}
/** The pale light from the hole in the roof down to the terrace. */
export function shaftGeometry() {
	const long = 132;
	const shape = new CylinderGeometry(
		well.wide * 0.9,
		well.wide * 1.5,
		long,
		40,
		1,
		true,
	).translate(0, long / 2, 0);
	const turn = new Quaternion().setFromUnitVectors(
		new Vector3(0, 1, 0),
		new Vector3(...well.way).normalize(),
	);
	return shape.applyMatrix4(
		new Matrix4().compose(
			new Vector3(...well.foot),
			turn,
			new Vector3(1, 1, 1),
		),
	);
}
