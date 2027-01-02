/** A castle in its land at an hour of the day, as an eye sees it. It knows of no controls and of no way that the eye goes. */
import {
	DataArrayTexture,
	DoubleSide,
	Matrix4,
	type PerspectiveCamera,
	Scene,
	ShaderMaterial,
	Vector3,
	type WebGLRenderer,
} from "three";
import type { Castle } from "../../algorithms/castle";
import { turnOf } from "../../algorithms/castle/walls";
import {
	castleUniforms,
	createCastles,
	type Fittings,
	nearMap,
	type Trees,
	wideMap,
} from "../../parts/castle/three";
import { skyFragment, skyVertex } from "../../parts/climate/glsl";
import { createClimateUniforms } from "../../parts/climate/three";
import { drawAhead } from "../../parts/compile-ahead";
import type { Finish } from "../../parts/post";
import { createHalfSky } from "../../parts/sky/half";
import { createSceneSky } from "../../parts/sky/three";
import { createSunShadows } from "../../parts/sun-shadows";
import { createWeather } from "../../parts/weather/three";
import { type Hour, lightsOver } from "./hours";

export { type Hour, hourNames } from "./hours";

const finish: Finish = {
	knee: 0.7,
	peak: 0.97,
	halvings: 4,
	glow: 1.1,
	veil: 0.02,
	shade: { strength: 0.5, wide: 0.7, reach: 380, even: true },
	steady: true,
};
/** The map of shadows round the eye goes on by such steps, in metres, and lies so far ahead of it. */
const [STRIDE, AHEAD] = [5, 14] as const;
/** From higher than this over the castle's own middle, or further off, only the wide map is drawn. */
const ALOFT = 45;

/** Which way its outer gate looks, as an angle about the upright. */
function frontOf(c: Castle) {
	const gate = c.gates.find((g) => g.role === "world") ?? c.gates[0];
	return gate ? turnOf(gate.out) : 0;
}

export type CastleStock = { fittings: Fittings; trees: Trees };
export function castlePlace(renderer: WebGLRenderer, stock: CastleStock) {
	const scene = new Scene();
	const heaven = createSceneSky(renderer);
	const climate = createClimateUniforms();
	// (No far mountains: the castle's own land goes on up to the sky.)
	const nothing = new DataArrayTexture(new Uint8Array(12), 1, 1, 3);
	nothing.needsUpdate = true;
	const seen = {
		...heaven.map,
		...climate.uniforms,
		uUnproject: { value: new Matrix4() },
		uHaze: { value: 0 },
		uRidgeSea: { value: 1 },
		uRidgeSide: { value: 1 },
		uSkyline: { value: nothing },
		uSkylineShown: { value: 0 },
		uTravel: { value: 0 },
	};
	const sky = createHalfSky(
		renderer,
		heaven,
		new ShaderMaterial({
			uniforms: seen,
			vertexShader: skyVertex,
			fragmentShader: skyFragment,
			side: DoubleSide,
		}),
	);
	scene.add(...sky.meshes);
	const own = castleUniforms();
	const shared = { ...heaven.map, ...climate.uniforms, ...own };
	const near = createSunShadows(renderer, shared, nearMap);
	const wide = createSunShadows(
		renderer,
		{
			uShadowMap: own.uWideMap,
			uShadowMatrix: own.uWideMatrix,
			uShadowStrength: own.uWideStrength,
		},
		wideMap,
	);
	const castles = createCastles(
		renderer,
		scene,
		shared,
		{ near: near.casters, wide: wide.casters },
		sky.picture,
		stock,
	);
	const weather = createWeather(renderer, false, undefined, finish);
	const [turning, nowhere, at, focus] = [
		new Matrix4(),
		new Vector3(),
		new Vector3(),
		new Vector3(),
	];
	let [hour, lights]: [Hour, ReturnType<typeof lightsOver>] = [
		"day",
		lightsOver(0),
	];
	/** Where the two maps were last drawn, and for what light. */
	let drawn = { near: "", wide: "" };
	let seed = 0;
	let before: number | undefined;

	/** Both maps, where what they show has changed. */
	function shade(camera: PerspectiveCamera, middle: Vector3, more: boolean) {
		const light = lights[hour];
		if (more) drawn = { near: "", wide: "" };
		if (drawn.wide !== hour && wide.aim(light, middle, nowhere)) {
			wide.draw();
			drawn.wide = hour;
		}
		const eye = camera.position;
		const close = eye.distanceTo(middle) < 420 && eye.y - middle.y < ALOFT;
		own.uNearBy.value = Number(close);
		if (!close) return;
		camera.getWorldDirection(at).setY(0).normalize();
		focus
			.copy(eye)
			.addScaledVector(at, AHEAD)
			.divideScalar(STRIDE)
			.round()
			.multiplyScalar(STRIDE);
		const key = `${focus.toArray().join()}/${hour}`;
		if (drawn.near === key || !near.aim(light, focus, nowhere)) return;
		near.draw();
		drawn.near = key;
	}
	function render(
		camera: PerspectiveCamera,
		{ middle, clock }: { middle: Vector3; clock: number },
	) {
		camera.updateMatrixWorld();
		const light = lights[hour];
		const ray = seen.uUnproject.value
			.copy(camera.projectionMatrixInverse)
			.premultiply(turning.extractRotation(camera.matrixWorld));
		climate.set(light, clock);
		seen.uHaze.value = light.haze;
		const eye = camera.position.toArray();
		sky.render({ light, ray, eye, seed, clock, still: false });
		const { more, all } = castles.ready(camera, light, clock);
		shade(camera, middle, more);
		castles.reflect(camera, light, clock, sky.meshes);
		weather.render(scene, camera, light, clock, {
			origin: eye,
			velocity: [0, 0, 0],
			speed: 0,
			dt: Math.min(0.1, Math.max(0, clock - (before ?? clock))),
			still: false,
		});
		before = clock;
		/** Whether every kind of tree that stands here has been grown. */
		return all;
	}
	return {
		scene,
		/** Puts a castle there, in place of the last one. Returns how many triangles it is built of. */
		show(c: Castle) {
			seed = c.seed;
			lights = lightsOver(frontOf(c));
			drawn = { near: "", wide: "" };
			return castles.show(c);
		},
		atHour(next: Hour) {
			hour = next;
			drawn = { near: "", wide: "" };
		},
		resize(width: number, height: number, pixels = 1) {
			renderer.setPixelRatio(pixels);
			renderer.setSize(width, height, false);
			weather.resize(width, height, pixels);
		},
		/** `middle`: that of the castle; `clock`: seconds, for water, clouds and flames. */
		render,
		/** Has the card make all it needs for such a picture, while the page goes on. */
		prepare: (...picture: Parameters<typeof render>) =>
			drawAhead(renderer, () => void render(...picture)),
		dispose() {
			castles.dispose();
			near.dispose();
			wide.dispose();
			sky.dispose();
			weather.dispose();
			nothing.dispose();
		},
	};
}
