/** Asphodels: a tuft of long leaves, a tall stem and pale stars all the way up it. Set in beds, each drawn finely or plainly; whoever draws them brings the light. */
import {
	Float32BufferAttribute,
	InstancedBufferAttribute,
	InstancedBufferGeometry,
	Sphere,
	Vector3,
} from "three";
import type { V } from "../../algorithms/vector";

/** Its place, how high it is, how far it is turned, and a chance of its own, 0 to 1. */
export type Flower = readonly [
	x: number,
	y: number,
	z: number,
	high: number,
	turn: number,
	own: number,
];

/** `part`: 0 leaf, 1 stem, 2 flower. `uClock`: seconds. */
export const asphodelVertex = /* glsl */ `
attribute float part;
attribute vec4 aAt;
attribute vec2 aOwn;
uniform float uClock;
varying vec3 vWorld;
varying vec3 vNormal;
varying float vPart;
varying float vUp;
varying float vOwn;
void main() {
	float c = cos(aOwn.x);
	float s = sin(aOwn.x);
	vec3 p = position * aAt.w;
	p = vec3(p.x * c + p.z * s, p.y, p.z * c - p.x * s);
	float bend = position.y * position.y * aAt.w;
	p.xz += bend * vec2(0.05 * sin(uClock * 0.9 + aAt.x * 0.31) + 0.03, 0.045 * sin(uClock * 0.7 + aAt.z * 0.37));
	vWorld = aAt.xyz + p;
	vNormal = vec3(normal.x * c + normal.z * s, normal.y, normal.z * c - normal.x * s);
	vPart = part;
	vUp = position.y;
	vOwn = aOwn.y;
	gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
}
`;
/** For the fragment: \`asphodelColour()\`, before any light falls on it. */
export const asphodelGlsl = /* glsl */ `
varying vec3 vWorld;
varying vec3 vNormal;
varying float vPart;
varying float vUp;
varying float vOwn;
vec3 asphodelColour() {
	vec3 leaf = mix(vec3(0.2, 0.245, 0.215), vec3(0.3, 0.335, 0.29), vOwn) * (0.55 + 0.6 * min(vUp * 2.0, 1.0));
	vec3 petal = mix(vec3(0.74, 0.74, 0.745), vec3(0.72, 0.68, 0.69), vOwn);
	return vPart > 1.5 ? petal : vPart > 0.5 ? mix(leaf, vec3(0.34, 0.3, 0.29), 0.5) : leaf;
}
`;

/** One asphodel, a metre high: `part` tells leaf, stem and flower from each other. */
function asphodel(near: boolean) {
	const [position, normal, part, index]: [
		number[],
		number[],
		number[],
		number[],
	] = [[], [], [], []];
	const add = (
		corners: readonly V[],
		n: V,
		own: number,
		faces: readonly number[],
	) => {
		const first = position.length / 3;
		for (const p of corners) position.push(...p);
		for (let i = 0; i < corners.length; i++) {
			normal.push(...n);
			part.push(own);
		}
		index.push(...faces.map((i) => first + i));
	};
	const leaves = near ? 9 : 4;
	for (let k = 0; k < leaves; k++) {
		const a = k * 2.4 + 0.3;
		const [c, s] = [Math.cos(a), Math.sin(a)];
		const [far, up, w] = [
			0.2 + 0.11 * ((k * 0.618) % 1),
			0.24 + 0.16 * ((k * 0.382) % 1),
			near ? 0.013 : 0.026,
		];
		const at = (r: number, y: number, side: number): V => [
			c * r - s * side,
			y,
			s * r + c * side,
		];
		add(
			[
				at(0.01, 0, w),
				at(0.01, 0, -w),
				at(far * 0.55, up, w),
				at(far * 0.55, up, -w),
				at(far, up * 0.72, 0),
			],
			[-c * 0.3, 0.9, -s * 0.3],
			0,
			[0, 1, 2, 2, 1, 3, 2, 3, 4],
		);
	}
	for (const [x, z] of [
		[1, 0],
		[0, 1],
	] as const) {
		const w = near ? 0.006 : 0.009;
		add(
			[
				[-x * w, 0.05, -z * w],
				[x * w, 0.05, z * w],
				[x * w * 0.5, 1, z * w * 0.5],
				[-x * w * 0.5, 1, -z * w * 0.5],
			],
			[z, 0.2, x],
			1,
			[0, 1, 2, 0, 2, 3],
		);
	}
	const stars = near ? 15 : 5;
	for (let k = 0; k < stars; k++) {
		const t = k / (stars - 1);
		const a = k * 2.4;
		const [c, s] = [Math.cos(a), Math.sin(a)];
		const size = (near ? 0.036 : 0.07) * (1 - 0.55 * t);
		const y = 0.6 + 0.4 * t;
		const out = 0.03 * (1 - 0.6 * t);
		const n: V = [c * 0.9, 0.43, s * 0.9];
		const [u, v]: [V, V] = [
			[-s, 0, c],
			[-c * 0.43, 0.9, -s * 0.43],
		];
		const petals = near ? 5 : 3;
		const corners: V[] = [[c * out, y, s * out]];
		for (let i = 0; i < petals * 2; i++) {
			const b = (i / (petals * 2)) * 2 * Math.PI;
			const r = size * (i % 2 ? 0.34 : 1);
			corners.push(
				[0, 1, 2].map(
					(j) =>
						corners[0]![j]! +
						(u[j]! * Math.sin(b) + v[j]! * Math.cos(b)) * r +
						n[j]! * r * 0.35,
				) as unknown as V,
			);
		}
		add(
			corners,
			n,
			2,
			Array.from({ length: petals * 2 }, (_, i) => [
				0,
				i + 1,
				((i + 1) % (petals * 2)) + 1,
			]).flat(),
		);
	}
	return { position, normal, part, index };
}
/** Metres to the side of a bed: each is drawn finely, plainly or not at all. */
const BED = 18;
export function flowerBeds(flowers: readonly Flower[]) {
	const shapes = [asphodel(true), asphodel(false)].map(
		({ position, normal, part, index }) => ({
			position: new Float32BufferAttribute(position, 3),
			normal: new Float32BufferAttribute(normal, 3),
			part: new Float32BufferAttribute(part, 1),
			index,
		}),
	);
	const beds = Map.groupBy(
		flowers,
		([x, , z]) => `${Math.floor(x / BED)} ${Math.floor(z / BED)}`,
	);
	return [...beds.values()].map((own) => {
		const at = new InstancedBufferAttribute(
			new Float32Array(own.flatMap(([x, y, z, high]) => [x, y, z, high])),
			4,
		);
		const more = new InstancedBufferAttribute(
			new Float32Array(own.flatMap(([, , , , turn, chance]) => [turn, chance])),
			2,
		);
		const middle = new Vector3(
			...([0, 1, 2] as const).map(
				(k) => own.reduce((sum, it) => sum + it[k], 0) / own.length,
			),
		);
		const [fine, plain] = shapes.map(({ position, normal, part, index }) => {
			const shape = new InstancedBufferGeometry();
			shape.setAttribute("position", position);
			shape.setAttribute("normal", normal);
			shape.setAttribute("part", part);
			shape.setIndex(index);
			shape.setAttribute("aAt", at);
			shape.setAttribute("aOwn", more);
			shape.instanceCount = own.length;
			shape.boundingSphere = new Sphere(middle, BED);
			return shape;
		}) as [InstancedBufferGeometry, InstancedBufferGeometry];
		return { x: middle.x, z: middle.z, fine, plain };
	});
}
