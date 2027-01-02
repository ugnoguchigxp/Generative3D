/** 大昔の土地の草木。どれも根もとが y=0。 */
import * as T from "three";
import {
	bar,
	joined,
	rolls,
	rough,
	skinned,
	tinted,
	type V3,
	woven,
} from "./kit";
import { mix } from "../ease";

const leafy = (bump = 0.05) =>
	skinned({
		vertexColors: true,
		color: "#ffffff",
		bump,
		side: T.DoubleSide,
		paint: `float g=f3(p*2.6);c*=.66+.66*g;b=g;`,
	});
/** 上から垂れる枝の輪を重ねた、針葉樹。 */
export function conifer(seed: number, high = 14) {
	const rnd = rolls(seed);
	const parts = [
		tinted(
			bar([0, -0.4, 0], [0.2 * rnd(), high, 0], high * 0.022, 0.03),
			"#6a5a4b",
		),
	];
	const rings = 11;
	for (let k = 0; k < rings; k++) {
		const u = k / (rings - 1);
		const y = mix(high * 0.24, high * 0.99, u);
		const reach = high * 0.19 * (1 - u) ** 0.8 + 0.25;
		const arms = 8;
		const off = rnd() * 6;
		parts.push(
			tinted(
				woven(40, 4, (a, r) => {
					const angle = a * Math.PI * 2;
					const wave = 0.5 + 0.5 * Math.cos(angle * arms + off);
					const wide =
						r *
						reach *
						(0.34 + 0.66 * wave ** 1.3) *
						(0.86 + 0.28 * rough(a * 9 + seed, k));
					return [
						Math.cos(angle) * wide,
						y - 0.62 * wide * (0.65 + 0.35 * r) + 0.1 * Math.sin(angle * 5 + k),
						Math.sin(angle) * wide,
					];
				}),
				["#53654a", "#5c6d4e", "#4c5e47"][k % 3]!,
			),
		);
	}
	return joined(parts);
}
/** 丸い葉のかたまりの木。 */
export function broad(seed: number, high = 9) {
	const rnd = rolls(seed);
	const parts = [
		tinted(
			bar(
				[0, -0.3, 0],
				[0.3 * (rnd() - 0.5), high * 0.55, 0],
				high * 0.03,
				high * 0.016,
			),
			"#6d5b48",
		),
	];
	for (let k = 0; k < 12; k++) {
		const lump = new T.IcosahedronGeometry(1, 3);
		const p = lump.getAttribute("position");
		for (let i = 0; i < p.count; i++) {
			const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
			const f = 0.68 + 0.56 * rough(x * 3 + k * 3, y * 3 + z * 2.7 + seed);
			p.setXYZ(i, x * f, y * f, z * f);
		}
		lump.computeVertexNormals();
		const a = k * 2.4;
		const out = k ? high * 0.17 * (0.6 + 0.6 * rnd()) : 0;
		const s = high * (0.17 + 0.09 * rnd());
		parts.push(
			tinted(
				lump
					.scale(s, s * 0.78, s)
					.translate(
						Math.cos(a) * out,
						high * (0.42 + 0.46 * rnd()),
						Math.sin(a) * out,
					),
				["#66754c", "#73804f", "#5b6b47"][k % 3]!,
			),
		);
	}
	return joined(parts);
}
/** しだ。小さな葉が、軸の両がわに並ぶ。 */
export function fern(seed: number, blades = 11, tone = "#6d8052") {
	const rnd = rolls(seed);
	const at: number[] = [];
	const rgb: number[] = [];
	const base = new T.Color(tone);
	const dark = new T.Color("#40502f");
	const one = new T.Color();
	for (let b = 0; b < blades; b++) {
		const a = (b / blades) * Math.PI * 2 + rnd();
		const long = 0.75 + 0.45 * rnd();
		const [dx, dz] = [Math.cos(a), Math.sin(a)];
		const point = (u: number): V3 => [
			dx * long * u,
			0.8 * long * Math.sin(u * 2.35) * 0.95,
			dz * long * u,
		];
		for (let k = 1; k < 22; k++) {
			const u = k / 22;
			const p = point(u);
			const q = point(u + 0.045);
			const wide =
				0.24 * long * Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.12)) ** 0.8;
			for (const s of [-1, 1]) {
				const tip: V3 = [
					p[0] - dz * s * wide + dx * 0.05,
					p[1] - wide * 0.36,
					p[2] + dx * s * wide + dz * 0.05,
				];
				at.push(...p, ...tip, ...q);
				one.copy(dark).lerp(base, 0.35 + 0.65 * u);
				rgb.push(
					one.r * 0.8,
					one.g * 0.8,
					one.b * 0.8,
					one.r * 1.15,
					one.g * 1.15,
					one.b * 1.1,
					one.r,
					one.g,
					one.b,
				);
			}
		}
	}
	const it = new T.BufferGeometry();
	it.setAttribute("position", new T.Float32BufferAttribute(at, 3));
	it.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
	it.computeVertexNormals();
	return it;
}
/** 水べの、細長い葉。 */
export function reeds(seed: number, many = 26, high = 1.7, tone = "#8a8d5b") {
	const rnd = rolls(seed);
	const at: number[] = [];
	const rgb: number[] = [];
	const base = new T.Color(tone);
	for (let b = 0; b < many; b++) {
		const a = rnd() * 6.3;
		const from: V3 = [(rnd() - 0.5) * 0.8, -0.2, (rnd() - 0.5) * 0.8];
		const tall = high * (0.55 + 0.6 * rnd());
		const lean = 0.18 + 0.42 * rnd();
		const w = 0.012 + 0.012 * rnd();
		const [dx, dz] = [Math.cos(a), Math.sin(a)];
		const point = (u: number, s: number): V3 => [
			from[0] + dx * lean * tall * u * u - dz * w * s * (1 - u * 0.9),
			from[1] + tall * u * (1 - 0.18 * u),
			from[2] + dz * lean * tall * u * u + dx * w * s * (1 - u * 0.9),
		];
		for (let k = 0; k < 5; k++) {
			const [u, v] = [k / 5, (k + 1) / 5];
			for (const p of [
				point(u, -1),
				point(u, 1),
				point(v, -1),
				point(v, -1),
				point(u, 1),
				point(v, 1),
			]) {
				at.push(...p);
				const f = 0.5 + 0.6 * ((p[1] + 0.2) / high);
				rgb.push(base.r * f, base.g * f, base.b * f);
			}
		}
	}
	const it = new T.BufferGeometry();
	it.setAttribute("position", new T.Float32BufferAttribute(at, 3));
	it.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
	it.computeVertexNormals();
	return it;
}
export type Spot = { at: V3; size: number };
/** 同じ形を、いくつも置く。`sway` で、風になびく。 */
export function planted(shape: T.BufferGeometry, spots: readonly Spot[]) {
	const it = new T.InstancedMesh(shape, leafy(), Math.max(1, spots.length));
	it.count = spots.length;
	it.castShadow = it.receiveShadow = true;
	it.frustumCulled = false;
	const m = new T.Matrix4();
	const sway = (second: number, much: number) => {
		for (const [i, { at, size }] of spots.entries()) {
			const lean =
				much *
				(Math.sin(second * 1.5 - at[0] * 0.24 + i) +
					0.5 * Math.sin(second * 2.7 + i * 2.1));
			m.makeRotationFromEuler(new T.Euler(0, i * 2.4, lean, "ZYX"))
				.scale(new T.Vector3(size, size, size))
				.setPosition(...at);
			it.setMatrixAt(i, m);
		}
		it.instanceMatrix.needsUpdate = true;
	};
	sway(0, 0);
	return { root: it, sway };
}
export const stand = (all: readonly ReturnType<typeof planted>[]) => {
	const root = new T.Group();
	root.add(...all.map((it) => it.root));
	return root;
};
