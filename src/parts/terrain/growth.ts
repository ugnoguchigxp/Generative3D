/** Tufts of grass and low bushes, as shapes that are laid out many times over. A shape stands on y = 0 and is 1 high. */
import {
	BufferAttribute,
	BufferGeometry,
	Color,
	DoubleSide,
	InstancedMesh,
	type IUniform,
	MeshLambertMaterial,
	Object3D,
} from "three";
import { randomOf } from "../../algorithms/random";
import type { Plant } from "../../algorithms/terrain";

type Draft = {
	position: number[];
	normal: number[];
	colour: number[];
	index: number[];
};
const draft = (): Draft => ({
	position: [],
	normal: [],
	colour: [],
	index: [],
});
function shaped({ position, normal, colour, index }: Draft) {
	const it = new BufferGeometry();
	it.setAttribute(
		"position",
		new BufferAttribute(new Float32Array(position), 3),
	);
	it.setAttribute("normal", new BufferAttribute(new Float32Array(normal), 3));
	it.setAttribute("color", new BufferAttribute(new Float32Array(colour), 3));
	it.setIndex(index);
	return it;
}
/** Blades that spring from one root and bend outward in so many `steps`; `stiff` ones stand up more. */
function tuft(
	blades: number,
	spread: number,
	broad: number,
	stiff: number,
	seed: number,
	steps: number,
) {
	const out = draft();
	const r = randomOf(seed);
	for (let k = 0; k < blades; k++) {
		const turn = (k / blades) * 6.283 + 1.1 * r();
		const [c, s] = [Math.cos(turn), Math.sin(turn)];
		const high = 0.5 + 0.5 * r();
		const out0 = 0.1 * spread * r();
		const reach = spread * (0.35 + 0.65 * r()) * (1 - 0.5 * stiff);
		// (One that does not bend is a mere wedge: it is broader, to cover as much.)
		const wide = broad * (0.7 + 0.6 * r()) * (steps > 1 ? 1 : 1.22);
		const first = out.position.length / 3;
		for (let i = 0; i <= steps; i++) {
			const t = i / steps;
			const d = out0 + reach * t * t;
			const y = high * (t - 0.16 * t * t * (1 - stiff)) - (i ? 0 : 0.05);
			const w = i === steps ? 0 : (wide * (1 - 0.55 * t)) / 2;
			// (It lies as light as the ground it grows on, more to its own side towards the tip.)
			const side = 0.45 * t;
			const l = Math.hypot(side, 1);
			const tone = 0.5 + 0.62 * t;
			for (const e of i === steps ? [0] : [-1, 1]) {
				out.position.push(c * d - s * w * e, y, s * d + c * w * e);
				out.normal.push((c * side) / l, 1 / l, (s * side) / l);
				out.colour.push(tone, tone, tone * (0.86 + 0.1 * (1 - t)));
			}
		}
		for (let i = 0; i < steps - 1; i++) {
			const a = first + 2 * i;
			out.index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
		}
		const a = first + 2 * (steps - 1);
		out.index.push(a, a + 1, a + 2);
	}
	return shaped(out);
}
/** Twigs from the ground up with small leaves all round them. */
function bush(seed: number) {
	const out = draft();
	const r = randomOf(seed);
	const quad = (
		p: readonly number[],
		a: readonly number[],
		b: readonly number[],
		n: readonly number[],
		tint: readonly number[],
	) => {
		const first = out.position.length / 3;
		for (const [i, j] of [
			[-1, 0],
			[0, -1],
			[1, 0],
			[0, 1],
		] as const) {
			out.position.push(...p.map((v, k) => v + a[k]! * i + b[k]! * j));
			out.normal.push(...n);
			out.colour.push(...tint);
		}
		out.index.push(first, first + 1, first + 2, first, first + 2, first + 3);
	};
	for (let k = 0; k < 15; k++) {
		const turn = k * 2.4 + r();
		const lean = 0.25 + 0.75 * r();
		const high = (0.62 + 0.38 * r()) * (1 - 0.35 * lean);
		const [c, s] = [Math.cos(turn), Math.sin(turn)];
		const at = (t: number) => [
			c * lean * (0.2 * t + 0.62 * t * t),
			high * (1.25 * t - 0.25 * t * t),
			s * lean * (0.2 * t + 0.62 * t * t),
		];
		const steps = 4;
		for (let i = 0; i < steps; i++) {
			const [p, q] = [at(i / steps), at((i + 1) / steps)];
			quad(
				p.map((v, j) => (v + q[j]!) / 2),
				p.map((v, j) => (q[j]! - v) / 2),
				[-s * 0.011, 0, c * 0.011],
				[c * 0.6, 0.8, s * 0.6],
				[0.55, 0.44, 0.36],
			);
		}
		for (let i = 0; i < 19; i++) {
			const t = 0.28 + 0.75 * ((i + r()) / 19);
			const p = at(t);
			const off = 0.13 * (0.5 + r());
			const a = r() * 6.283;
			const up = 0.9 * (r() - 0.25);
			const place = [
				p[0]! + Math.cos(a) * off,
				p[1]! + up * off,
				p[2]! + Math.sin(a) * off,
			];
			const long = 0.045 + 0.035 * r();
			const n = [
				Math.cos(a) * 0.5 + c * 0.25,
				0.8,
				Math.sin(a) * 0.5 + s * 0.25,
			];
			const l = Math.hypot(...n);
			const tone = (0.55 + 0.55 * t) * (0.8 + 0.35 * r());
			quad(
				place,
				[Math.cos(a) * long, 0.3 * long, Math.sin(a) * long],
				[
					-Math.sin(a) * long * 0.62,
					0.35 * long * (r() - 0.5),
					Math.cos(a) * long * 0.62,
				],
				n.map((v) => v / l),
				[tone, tone, 0.9 * tone],
			);
		}
	}
	return shaped(out);
}

const shapes = {
	grass: (steps) => tuft(10, 0.95, 0.04, 0.1, 5, steps),
	sedge: (steps) => tuft(12, 0.6, 0.026, 0.7, 9, steps),
	bush: () => bush(3),
} satisfies Record<Plant["sort"], (steps: number) => BufferGeometry>;
/** From fresh to withered, as they look on a screen. */
const tints = {
	grass: ["#5d6a30", "#9a9055"],
	sedge: ["#6f7440", "#ab9a66"],
	bush: ["#66703f", "#8d7a4a"],
} as const;

/** What grows on a piece of ground. `second`: the time the wind is drawn by; `zero`: the height that is y = 0 here. */
export function growthOf(
	plants: readonly Plant[],
	second: IUniform<number>,
	zero = 0,
) {
	const out: InstancedMesh[] = [];
	for (const sort of Object.keys(shapes) as (keyof typeof shapes)[]) {
		const all = plants.filter((p) => p.sort === sort);
		if (!all.length) continue;
		const material = new MeshLambertMaterial({
			vertexColors: true,
			side: DoubleSide,
		});
		material.customProgramCacheKey = () => `growth-${sort === "bush"}`;
		material.onBeforeCompile = (shader) => {
			shader.uniforms.growthSecond = second;
			shader.vertexShader = shader.vertexShader
				.replace(
					"#include <common>",
					"#include <common>\nuniform float growthSecond;",
				)
				.replace(
					"#include <project_vertex>",
					`{
	vec3 foot = instanceMatrix[3].xyz;
	float gust = sin(growthSecond * 1.7 + foot.x * 0.55 + foot.z * 0.4) + 0.5 * sin(growthSecond * 4.1 + foot.x * 2.3 - foot.z * 1.9);
	transformed.xz += vec2(0.8, 0.35) * gust * transformed.y * transformed.y * ${sort === "bush" ? "0.02" : "0.075"};
}
#include <project_vertex>`,
				);
			// (Seen from behind a blade is as light as from before: it does not turn its normal.)
			shader.fragmentShader = shader.fragmentShader.replace(
				"#include <normal_fragment_begin>",
				"vec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;",
			);
		};
		const stand = new Object3D();
		const [fresh, withered] = tints[sort].map((c) => new Color(c)) as [
			Color,
			Color,
		];
		const tint = new Color();
		for (const steps of [2, 1]) {
			const own = all.filter((p) => (p.far ? 1 : 2) === steps);
			if (!own.length) continue;
			const mesh = new InstancedMesh(shapes[sort](steps), material, own.length);
			for (const [i, p] of own.entries()) {
				stand.position.set(p.at[0], p.at[1] - zero, p.at[2]);
				stand.rotation.set(0, p.turn, 0);
				stand.scale.set(p.tall * p.broad, p.tall, p.tall * p.broad);
				stand.updateMatrix();
				mesh.setMatrixAt(i, stand.matrix);
				mesh.setColorAt(i, tint.lerpColors(fresh, withered, p.dry));
			}
			mesh.computeBoundingSphere();
			mesh.receiveShadow = true;
			out.push(mesh);
		}
	}
	return out;
}
