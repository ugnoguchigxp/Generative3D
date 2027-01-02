import type { IUniform, Scene } from "three";
import { type Crag, whole } from "../../algorithms/crag";
import { waterAt, type Water } from "../../algorithms/waterfall";
import {
	createFallPictures,
	createSceneWaterfall,
} from "../../parts/waterfalls/three";
import { type Fall, formOf } from "./falls";
import { lighting } from "./shaders";

/** What else one sees through is drawn before them: brooks, and the sea (../../parts/streams). */
const AFTER = 20;
/** Water in the shade of the woods, deep and thin; and how high those stand round it, as the sine of that angle. */
const [DEEP, THIN, SHUT] = [
	[0.055, 0.115, 0.1],
	[0.33, 0.42, 0.38],
	0.55,
] as const;
/** (The light under trees is told as eyes see it that have got used to that: ./scene.ts.) */
const USED = [0.62, 0.6] as const;

/**
 * The waterfalls of the walk (../../parts/waterfalls), each with the rock that it comes down. Nothing in their shaders
 * goes by how large one is: what the graphics card has made for one is there for the next.
 */
export function createFalls(uniforms: Record<string, IUniform>) {
	let pictures: ReturnType<typeof createFallPictures> | undefined;
	let model: ReturnType<typeof build> | undefined;
	function build(
		water: Water,
		face: Pick<Crag, "position" | "normal" | "rock" | "index">,
		{ form, level }: Pick<Fall, "form" | "level">,
	) {
		return createSceneWaterfall(water, {
			uniforms,
			light: lighting,
			rock: {
				kind: "granite",
				weathering: {
					moss: 0.6,
					turf: 0.35,
					tide: 0,
					pale: 0.2,
					lichen: 0.3,
					tint: [0.78, 0.77, 0.76],
					runs: 0.8,
				},
				parted: { blocks: 2.6, finer: 2.2 },
			},
			up: level,
			high: form.high,
			ends: form.pool,
			deep: DEEP,
			thin: THIN,
			shut: SHUT,
			used: USED,
			face,
			pictures: (pictures ??= createFallPictures()),
			after: AFTER,
		});
	}
	return {
		/** For one who will come upon them: has all made that they have in common, and keeps it, by a small one that is not seen. */
		ready(scene: Scene) {
			if (model) return;
			const form = formOf(1, { high: 6, flow: 1, pool: 4, fine: 0.5 });
			const face = {
				position: [0, 0, 0, 1, 0, 0, 0, 1, 0],
				normal: [0, 0, 1, 0, 0, 1, 0, 0, 1],
				rock: [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1],
				index: [0, 1, 2],
			};
			const water = whole(waterAt(form, 1, { x: 0, z: 0, turn: 0 }));
			model = build(water, face, { form, level: 0 });
			for (const mesh of model.meshes) mesh.visible = false;
			scene.add(...model.meshes);
		},
		/** Done bit by bit. `x`, `z`: where its meshes are counted from, as the places of its rock are already. */
		*place(
			fall: Fall & { rock: Crag },
			seed: number,
			x: number,
			z: number,
		): Generator<void, ReturnType<typeof build>> {
			const at = { x: fall.x - x, z: fall.z - z, turn: fall.turn };
			const water = yield* waterAt(fall.form, seed + 1, at);
			yield;
			return build(water, fall.rock, fall);
		},
		dispose() {
			model?.dispose();
			pictures?.dispose();
		},
	};
}
