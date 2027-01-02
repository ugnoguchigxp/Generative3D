import type { Name } from "../../src/algorithms/solar/bodies";
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { drawBody, solarTextures } from "../../src/parts/solar/three";
import { lighting, shot, type Shot } from "./index";

export type Look = Partial<
	Pick<
		Shot,
		| "air"
		| "ringShade"
		| "height"
		| "clouds"
		| "cloudOpacity"
		| "cloudShadow"
		| "wind"
		| "shine"
		| "seaIce"
		| "exposure"
		| "shadow"
		| "fill"
		| "soft"
		| "grid"
		| "lights"
		| "relief"
		| "contrast"
		| "time"
	>
>;

/** 模型室と同じ GLB と材質を作品の照明・カメラに合わせる。赤道半径は1。 */
export async function loadModel(name: Name, url: URL, look: Look = {}) {
	const response = await fetch(url);
	if (!response.ok) throw Error(`Cannot load ${name} (${response.status})`);
	const { scene } = await new GLTFLoader().parseAsync(
		await response.arrayBuffer(),
		"",
	);
	// The GLB supplies its own colour map. Only the cloud noise is needed.
	const textures = solarTextures(new T.Texture());
	const state = { ...shot(name), ...look };
	const globe = drawBody(name, textures, state.seed, 1, scene);
	const { object } = globe;
	const sun = new T.Vector3(-0.65, 0.5, 1);
	const inverse = new T.Matrix4(),
		eye = new T.Vector3(),
		light = new T.Vector3();
	const surface = object.getObjectByName("surface")!;
	surface.onBeforeRender = (_renderer, _scene, camera) => {
		inverse.copy(object.matrixWorld).invert();
		const flat = camera instanceof T.OrthographicCamera;
		if (flat)
			camera.getWorldDirection(eye).negate().transformDirection(inverse);
		else camera.getWorldPosition(eye).applyMatrix4(inverse);
		light.copy(sun).transformDirection(inverse);
		globe.update(lighting(state, eye, flat, light));
	};
	// Initialise the shell's visibility before three.js collects the render list.
	globe.update(lighting(state, eye, false, light));
	return {
		object,
		sun,
		state,
		dispose() {
			globe.dispose();
			textures.dispose();
			scene.traverse((node) => {
				if (node instanceof T.Mesh) {
					node.geometry.dispose();
					node.material.map?.dispose();
					node.material.dispose();
				}
			});
		},
	};
}
export type SolarModel = Awaited<ReturnType<typeof loadModel>>;

// Keep each URL inside its own loader. The standalone player embeds only the models it uses.
export function loadSun(look?: Look) {
	return loadModel(
		"sun",
		new URL("../../models/solar/sun.glb", import.meta.url),
		look,
	);
}
export function loadMercury(look?: Look) {
	return loadModel(
		"mercury",
		new URL("../../models/solar/mercury.glb", import.meta.url),
		look,
	);
}
export function loadVenus(look?: Look) {
	return loadModel(
		"venus",
		new URL("../../models/solar/venus.glb", import.meta.url),
		look,
	);
}
export function loadMoon(look?: Look) {
	return loadModel(
		"moon",
		new URL("../../models/solar/moon.glb", import.meta.url),
		look,
	);
}
export function loadMars(look?: Look) {
	return loadModel(
		"mars",
		new URL("../../models/solar/mars.glb", import.meta.url),
		look,
	);
}
export function loadJupiter(look?: Look) {
	return loadModel(
		"jupiter",
		new URL("../../models/solar/jupiter.glb", import.meta.url),
		look,
	);
}
export function loadSaturn(look?: Look) {
	return loadModel(
		"saturn",
		new URL("../../models/solar/saturn.glb", import.meta.url),
		look,
	);
}
export function loadUranus(look?: Look) {
	return loadModel(
		"uranus",
		new URL("../../models/solar/uranus.glb", import.meta.url),
		look,
	);
}
export function loadNeptune(look?: Look) {
	return loadModel(
		"neptune",
		new URL("../../models/solar/neptune.glb", import.meta.url),
		look,
	);
}
export function loadIo(look?: Look) {
	return loadModel(
		"io",
		new URL("../../models/solar/io.glb", import.meta.url),
		look,
	);
}
export function loadEuropa(look?: Look) {
	return loadModel(
		"europa",
		new URL("../../models/solar/europa.glb", import.meta.url),
		look,
	);
}
export function loadGanymede(look?: Look) {
	return loadModel(
		"ganymede",
		new URL("../../models/solar/ganymede.glb", import.meta.url),
		look,
	);
}
export function loadCallisto(look?: Look) {
	return loadModel(
		"callisto",
		new URL("../../models/solar/callisto.glb", import.meta.url),
		look,
	);
}
