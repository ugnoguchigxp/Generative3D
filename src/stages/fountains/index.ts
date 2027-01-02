import {
	Mesh,
	ShaderMaterial,
	DoubleSide,
	Vector3,
	type WebGLRenderer,
} from "three";
import { court, shore } from "../../algorithms/fountain/court";
import type { Fountain } from "../../algorithms/fountain";
import { room } from "../../algorithms/fountain/water";
import { builtGeometry } from "../../parts/grounds/shape";
import { builtVertex } from "../../parts/grounds/built";
import { stone } from "../../parts/fountains/glsl";
import { calm } from "../../parts/post";
import { openStage } from "../open";
import { lighting } from "../open-light";
import { createFountain } from "../open-fountain";

/** Swap studies on the same ground. The water jets in the lake sit lower down the quay. */
export function fountainStage(
	renderer: WebGLRenderer,
	plans: readonly Fountain[],
) {
	if (!plans.length) throw new RangeError("A fountain plan is required");
	const seed = plans[0]!.seed;
	// The studies share a lake beyond the court. A plan specifies only its required clear water.
	const lake = {
		rx: 440,
		rz: Math.max(
			294,
			...plans.map((p) => (p.pools[0]!.lake ? p.pools[0]!.rz : 0)),
		),
		shape: "square" as const,
	};
	const middle = new Vector3();
	const sorts = [1, 17];
	const fountains: ReturnType<typeof createFountain>[] = [];
	let current = 0;
	function choose(index: number) {
		if (!plans[index]) throw new RangeError("Unknown fountain");
		current = index;
		fountains.forEach((it, i) => it.show(i === index));
		middle.set(0, 0, plans[index]!.pools[0]!.lake ? shore : 0);
	}
	const stage = openStage(
		renderer,
		{ seed },
		{ cast: true, lines: true, shaded: true },
		{
			own: {
				sunset: 118,
				turned: 323,
				day: 1.03,
				night: { sky: 2.1, moon: 1.87 },
				falls: { day: 39, evening: 14 },
			},
			middle,
			sorts,
			clear: 1.4,
			far: 1760,
			grass: 0,
			finish: calm,
			surroundings: {
				name: "fountains",
				beyond: 2,
				floor: [0.48, 0.451, 0.407],
			},
			shots: [{ means: "噴水", eye: [2, 1.65, 8], to: [0, 2.14, 0], fov: 43 }],
			land({ scene, shared }) {
				const radius = Math.max(
					24,
					...plans.map((p) =>
						p.pools[0]!.lake ? 0 : p.values.width * 0.5 + 7,
					),
				);
				const { out, trees } = court(
					seed,
					radius,
					plans.find((p) => p.values.style === "geneva")?.pools[0]?.rz,
				);
				const floor = new Mesh(
					builtGeometry([{ shape: out, x: 0, y: 0, z: 0, turn: 0 }]),
					new ShaderMaterial({
						uniforms: { ...shared, uLevel: { value: -2 } },
						vertexShader: builtVertex,
						fragmentShader: lighting + "\n" + stone,
						side: DoubleSide,
					}),
				);
				scene.add(floor);
				for (const p of plans) {
					const water = p.pools[0]!;
					const set = water.lake ? { ...p, pools: [{ ...water, ...lake }] } : p;
					fountains.push(
						createFountain(
							scene,
							shared,
							set,
							water.lake ? [0, 0.11, shore] : [0, 0, 0],
						),
					);
				}
				choose(0);
				return {
					groundAt: () => 0,
					waterAt(x, z) {
						const p = plans[current]!.pools[0]!;
						return !p.floor &&
							room(p.lake ? { ...p, ...lake } : p, [x, 0, z - middle.z]) >= 0
							? p.at[1] + (p.lake ? 0.11 : 0)
							: -Infinity;
					},
					casts: [floor.geometry],
					moving: fountains.map((f) => f.body),
					trees: () => ({ list: trees, sorts, sheds: false }),
					async ready() {
						await Promise.all(fountains.map((f) => f.ready()));
					},
					water({ camera }) {
						fountains[current]!.reflect(renderer, camera);
					},
					dispose() {
						for (const f of fountains) f.dispose();
						floor.removeFromParent();
						floor.material.dispose();
						floor.geometry.dispose();
					},
				};
			},
		},
	);
	return Object.assign(stage, {
		choose,
		stopAt(second: number) {
			fountains[current]!.stopAt(second);
		},
	});
}
