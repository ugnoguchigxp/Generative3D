/** 海と空と、それに合わせた日の光。three.js の材質で作った船や人を、そのまま浮かべたり立たせたりできる。 */
import * as T from "three";
import { reefWater } from "../../src/parts/waters/kinds";
import { createOpenWater } from "../../src/parts/waters/open";
import { lightAt } from "../../src/stages/hours";
import { createOpenLight } from "../../src/stages/open-light";

export type Time = "day" | "evening" | "night" | "cloudy";
export type SeaLook = {
	/** 水面の高さ。 */
	level?: number;
	/** 水のある範囲（x0, z0, x1, z1）。言わなければ、一面の海。 */
	within?: readonly [number, number, number, number];
	depth?: number;
	/** 昼と夕方の日の向き。+x から +z へ測った度。 */
	sun?: number;
	sunset?: number;
	moon?: number;
};
/** 影の届く広さ。寄りの場面では half を小さくすると、影のふちが細かくなる。 */
export type Focus = {
	at: readonly [number, number, number];
	half: number;
	/** 日の来る方（そこから日へ）、日の強さ、まわりの明るさ。言わなければ、時刻のとおり。牢のような室内で決める。 */
	from?: T.Vector3;
	power?: number;
	soft?: number;
	/** 水面を、もとの高さからどれだけ上げ下げするか。 */
	tide?: number;
};

export function sea(
	renderer: T.WebGLRenderer,
	{
		level = 0,
		within,
		depth = 40,
		sun: day = 40,
		sunset = -66,
		moon = 0.5,
	}: SeaLook = {},
) {
	const scene = new T.Scene();
	const light = createOpenLight(renderer, { clear: 2.4, grass: 0 });
	const { sky, shared, unproject } = light;
	const water = createOpenWater(
		renderer,
		shared,
		sky.picture,
		false,
		reefWater,
	);
	const [x0, z0, x1, z1] = within ?? [-9000, -9000, 9000, 9000];
	const plain = new T.PlaneGeometry(x1 - x0, z1 - z0)
		.rotateX(-Math.PI / 2)
		.translate((x0 + x1) / 2, level, (z0 + z1) / 2);
	for (const [name, v] of [
		["aDepth", depth],
		["aSea", 1],
	] as const)
		plain.setAttribute(name, new T.Float32BufferAttribute([v, v, v, v], 1));
	plain.setAttribute("aReef", new T.BufferAttribute(new Float32Array(8), 2));
	const surface = new T.Mesh(plain, water.materials.sea);
	const key = new T.DirectionalLight();
	key.castShadow = true;
	key.shadow.mapSize.set(4096, 4096);
	key.shadow.normalBias = 0.025;
	const fill = new T.HemisphereLight();
	scene.add(...sky.meshes, surface, key, key.target, fill);
	renderer.shadowMap.enabled = true;
	renderer.shadowMap.type = T.PCFShadowMap;
	const own = { sunset, turned: day, night: { sky: 2.9, moon: 2.4 }, moon };
	const hours = {
		day: lightAt({ time: "day", weather: "clear" }, own, "summer"),
		cloudy: lightAt({ time: "day", weather: "cloudy" }, own, "summer"),
		evening: lightAt({ time: "evening", weather: "clear" }, own, "summer"),
		night: lightAt({ time: "night", weather: "clear" }, own, "summer"),
	};
	/** 材質を照らす光。空の明るさに、目で合わせてある。 */
	const lamps = {
		day: ["#ffe9c9", 3.3, "#cfe1ee", "#9b8a6c", 1.35],
		cloudy: ["#eef0ee", 1.1, "#d5dde2", "#8b8376", 1.75],
		evening: ["#ffbb7c", 2.7, "#b3b9d2", "#8a6d59", 1.05],
		night: ["#9db7dc", 0.62, "#56698a", "#2a2f3a", 0.62],
	} as const;
	const rotation = new T.Matrix4();
	return {
		scene,
		key,
		fill,
		surface,
		level,
		/** 描く。海と空は秒だけで決まる。`clear` を false にすると、前の絵を消さない。 */
		render(
			camera: T.PerspectiveCamera,
			second: number,
			time: Time,
			focus: Focus,
		) {
			const { outside, seen } = hours[time];
			const [sun, power, above, below, soft] = lamps[time];
			key.color.set(sun);
			key.intensity = focus.power ?? power;
			fill.color.set(above);
			fill.groundColor.set(below);
			fill.intensity = focus.soft ?? soft;
			const { half } = focus;
			key.target.position.set(...focus.at);
			key.position
				.set(...focus.at)
				.addScaledVector(focus.from ?? new T.Vector3(...seen.sun), half * 3);
			const eye4 = key.shadow.camera;
			if (eye4.right !== half) {
				Object.assign(eye4, {
					left: -half,
					right: half,
					top: half,
					bottom: -half,
					near: 0.1,
					far: half * 7,
				});
				eye4.updateProjectionMatrix();
			}
			const tide = focus.tide ?? 0;
			surface.position.y = tide;
			camera.updateMatrixWorld();
			rotation.extractRotation(camera.matrixWorld);
			unproject.copy(camera.projectionMatrixInverse).premultiply(rotation);
			light.set(seen, second);
			const eye = camera.position.toArray() as [number, number, number];
			sky.render({
				light: outside,
				ray: unproject,
				eye,
				seed: 399,
				clock: second,
				still: true,
			});
			water.update([0, 0], eye, second, seen, {
				sea: eye[1] - level - tide,
				river: Infinity,
			});
			renderer.render(scene, camera);
		},
		dispose() {
			plain.dispose();
			water.dispose();
			light.dispose();
			key.dispose();
		},
	};
}
