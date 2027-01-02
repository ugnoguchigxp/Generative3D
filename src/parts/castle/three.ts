/** Castles of Europe for three.js: their stone, the small things on them, and the land they stand in, drawn from the shared parts. */
import {
	Group,
	type IUniform,
	Matrix4,
	Mesh,
	type Object3D,
	type PerspectiveCamera,
	type Scene,
	type Texture,
	Vector2,
	Vector3,
	Vector4,
	type WebGLRenderer,
} from "three";
import type { Castle } from "../../algorithms/castle";
import { castleShape } from "../../algorithms/castle/shape";
import { woodsOf } from "../../algorithms/castle/woods";
import type { Atmosphere } from "../climate/atmosphere";
import { createNoiseMap } from "../climate/noise-map";
import { createMirror } from "../floor-mirror";
import { createMeadowUniforms } from "../grass/uniforms";
import { LAMPS } from "../grounds/lamps";
import { builtGeometry } from "../grounds/shape";
import { createCanopy } from "../woodland/canopy";
import { createFittings, type Fittings } from "./fittings";
import { createLand } from "./land";
import { createStone } from "./stone";
import { createVerdure } from "./verdure";
import { createWater } from "./water";
import { createWoods, type Trees } from "./woods";

export { type Fittings, loadFittings } from "./fittings";
export { nearMap, wideMap } from "./light-glsl";
export { growTrees, type Trees } from "./woods";

/** What the shaders share beyond the light and the sky's map. */
export const castleUniforms = () => ({
	uBase: { value: new Vector2() },
	uShadowMap: { value: null },
	uShadowMatrix: { value: new Matrix4() },
	uShadowStrength: { value: 0 },
	uWideMap: { value: null },
	uWideMatrix: { value: new Matrix4() },
	uWideStrength: { value: 0 },
	uNearBy: { value: 1 },
	uHeights: { value: null as Texture | null },
	uLand: { value: new Vector3(1, 1, -1000) },
	uLampAt: { value: Array.from({ length: LAMPS }, () => new Vector4()) },
	uLampRow: { value: Array.from({ length: LAMPS }, () => new Vector2()) },
	uLampColour: { value: new Vector3() },
	uMoss: { value: 0 },
	uRain: { value: 0 },
});

/** How far a cresset's light reaches, in metres, and its colour. */
const FLAME = { reach: 17, colour: [1.75, 1.02, 0.5] } as const;

/**
 * Draws castles into `scene`, one after another: `show(castle)`. What throws shadows goes into `casters`, near the eye and
 * all of it; `picture`: the sky as it was last drawn, for the water. The materials are made once and serve every castle.
 */
export function createCastles(
	renderer: WebGLRenderer,
	scene: Scene,
	shared: Record<string, IUniform>,
	casters: { near: Scene; wide: Scene },
	picture: Texture,
	stock: { fittings: Fittings; trees: Trees },
) {
	const meadow = createMeadowUniforms({ beds: false });
	const [noise, canopy] = [createNoiseMap(), createCanopy()];
	Object.assign(shared, meadow.uniforms, {
		uNoiseMap: { value: noise },
		uCanopy: { value: canopy },
	});
	const land = createLand(shared);
	// (The rocks that lie about are of the land's stone.)
	shared.uRockTint = land.tint;
	const stone = createStone(shared);
	const mirror = createMirror(renderer, 0.5);
	const water = createWater(renderer, shared, picture, mirror.uniforms);
	const fittings = createFittings(shared, stock.fittings, stone);
	const verdure = createVerdure(shared, stone);
	const woods = createWoods(renderer, scene, shared, casters, stock.trees);
	let own: ReturnType<typeof raise> | undefined;

	function raise(c: Castle) {
		const group = new Group();
		const { parts, mounts } = castleShape(c);
		const { state, age, region } = c.values;
		shared.uMoss!.value = { used: 0.16, old: 0.5, ruin: 0.66 }[state];
		shared.uRain!.value =
			state !== "used"
				? 0.9
				: age === "romantic" || age === "palace"
					? 0.32
					: 0.62;
		const trees = woodsOf(c);
		const ground = land.of(c, trees);
		const built = parts
			.filter((p) => p.index.length)
			.map((shape) => builtGeometry([{ shape, x: 0, y: 0, z: 0, turn: 0 }]));
		const small = fittings.of(mounts, region);
		const low = verdure.of(c, ground.under);
		const pool = water.of(c);
		const shades = { near: new Group(), wide: new Group() };
		for (const geometry of built) {
			group.add(new Mesh(geometry, stone.seen));
			for (const into of [shades.near, shades.wide])
				into.add(new Mesh(geometry, stone.cast));
		}
		shades.near.add(ground.caster, small.casters, low.casters);
		shades.wide.add(ground.caster.clone());
		casters.near.add(shades.near);
		casters.wide.add(shades.wide);
		group.add(...ground.meshes, small.group, low.group);
		if (pool) group.add(pool);
		woods.of(trees);
		scene.add(group);
		return {
			c,
			low,
			pool,
			flames: small.flames,
			faces: parts.reduce((n, p) => n + p.index.length / 3, 0),
			dispose() {
				for (const it of [group, shades.near, shades.wide])
					it.removeFromParent();
				for (const geometry of built) geometry.dispose();
				pool?.geometry.dispose();
				ground.dispose();
				small.dispose();
				low.dispose();
			},
		};
	}
	const at = new Vector3();
	/** The flames nearest to the eye shed light, those far off none. */
	function burn(eye: Vector3, night: number, clock: number) {
		const near = (own?.flames ?? [])
			.map((f) => ({ f, d: at.set(...f).distanceTo(eye) }))
			.sort((a, b) => a.d - b.d);
		for (const [i, lamp] of (shared.uLampAt!.value as Vector4[]).entries()) {
			const flame = near[i];
			const flicker =
				1 + 0.07 * Math.sin(clock * 9 + i * 2.1) * Math.sin(clock * 5.3 + i);
			if (flame) lamp.set(...flame.f, FLAME.reach * flicker);
			else lamp.set(0, 0, 0, 0);
		}
		(shared.uLampColour!.value as Vector3)
			.set(...FLAME.colour)
			.multiplyScalar(near.length ? night : 0);
	}
	return {
		/** Puts this castle where the last one stood. Returns how many triangles it is of. */
		show(c: Castle) {
			own?.dispose();
			own = raise(c);
			return own.faces;
		},
		/** Before each picture, once the light is set. Returns whether more trees have come, and whether all are there. */
		ready(camera: PerspectiveCamera, light: Atmosphere, clock: number) {
			if (!own) return { more: false, all: false };
			const eye = camera.position;
			meadow.set(light);
			const { uGrassDry, uGrassHeight } = meadow.uniforms;
			uGrassDry.value = Math.max(uGrassDry.value, land.dryness(own.c));
			// (Sheep and goats keep it short.)
			uGrassHeight.value *= 0.62;
			burn(eye, light.night, clock);
			own.low.show(eye, camera.matrixWorld, light.season);
			return woods.ready(camera, light.season, clock);
		},
		/** And what the water throws back, once the shadows are drawn. */
		reflect(
			camera: PerspectiveCamera,
			light: Atmosphere,
			clock: number,
			unseen: readonly Object3D[],
		) {
			if (!own?.pool) return;
			water.update(light, camera.position, clock);
			mirror.render(scene, camera, own.c.water, [
				own.pool,
				own.low.hidden,
				...unseen,
			]);
		},
		dispose() {
			own?.dispose();
			for (const it of [
				land,
				water,
				mirror,
				fittings,
				verdure,
				woods,
				meadow,
				noise,
				canopy,
				stone.seen,
				stone.cast,
			])
				it.dispose();
		},
	};
}
