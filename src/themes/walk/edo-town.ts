import {
	DirectionalLight,
	FogExp2,
	Group,
	HemisphereLight,
	Vector3,
	type WebGLRenderer,
} from "three";
import type { Look } from "../../parts/vision/kinds";
import { createCityScene } from "../../places/town/scene";
import type { EdoRoad } from "./edo-way";

type Town = {
	group: Group;
	view(eye: Vector3, whole: boolean): void;
	dispose(): void;
};

async function streets(road: EdoRoad): Promise<Town> {
	const [{ edoBlocks }, { edoModels }, { span, half, current }] =
		await Promise.all([
			import("../../places/edo/districts"),
			import("../../places/edo/scene"),
			import("../../algorithms/japan-streets"),
		]);
	const files = {
		"edo-paper": new URL(
			"../../parts/edo/assets/edo-paper.glb?no-inline",
			import.meta.url,
		),
		"edo-silk": new URL(
			"../../parts/edo/assets/edo-silk.glb?no-inline",
			import.meta.url,
		),
		"edo-pail": new URL(
			"../../parts/edo/assets/edo-pail.glb?no-inline",
			import.meta.url,
		),
		"edo-bucket": new URL(
			"../../parts/edo/assets/edo-bucket.glb?no-inline",
			import.meta.url,
		),
		"edo-lantern": new URL(
			"../../parts/edo/assets/edo-lantern.glb?no-inline",
			import.meta.url,
		),
	};
	const stock = {} as Parameters<typeof edoModels>[0];
	await Promise.all(
		(Object.keys(files) as (keyof typeof files)[]).map(async (name) => {
			const response = await fetch(files[name]);
			if (!response.ok) throw new Error(name + ": " + response.status);
			stock[name] = await response.arrayBuffer();
		}),
	);
	const blocks = edoBlocks(await edoModels(stock), { value: null });
	const local = new Vector3();
	return {
		group: blocks.group,
		view(eye, whole) {
			const index = Math.floor((eye.x + half) / span);
			blocks.group.position.x = index * span;
			blocks.update(
				road.seed,
				BigInt(index),
				local.copy(eye).sub(blocks.group.position),
				whole,
				current,
			);
		},
		dispose: blocks.dispose,
	};
}

/** Attach the town to the same camera, sky, weather and finishing pass as the other walks. */
export function edoTown(
	renderer: WebGLRenderer,
	road: EdoRoad,
	look: Readonly<Look>,
) {
	return createCityScene(
		renderer,
		road,
		{
			fov: (aspect) => (aspect < 1 ? 64 : 56),
			finish: {
				knee: 0.63,
				peak: 1.23,
				halvings: 4,
				glow: 0.53,
				veil: 0.035,
				shade: { strength: 0.68, wide: 0.72, reach: 58 },
				steady: true,
			},
			create() {
				const group = new Group(),
					buildings = new Group();
				const sun = new DirectionalLight(),
					fill = new HemisphereLight();
				const eye = new Vector3();
				const fog = new FogExp2(0xffffff);
				const shadows = renderer.shadowMap.enabled;
				renderer.shadowMap.enabled = true;
				sun.castShadow = true;
				Object.assign(sun.shadow.camera, {
					left: -25,
					right: 25,
					top: 25,
					bottom: -25,
					near: 1,
					far: 150,
				});
				sun.shadow.camera.updateProjectionMatrix();
				sun.shadow.mapSize.set(1536, 1536);
				sun.shadow.normalBias = 0.026;
				sun.shadow.bias = -0.00018;
				group.add(buildings, sun, sun.target, fill);
				let town: Town | undefined,
					closed = false;
				const loaded = streets(road).then((place) => {
					if (closed) return place.dispose();
					town = place;
					buildings.add(place.group);
				});
				return {
					group,
					fog,
					loaded,
					keep(_s, [x, z], whole) {
						town?.view(eye.set(x, 1.6, z), whole);
					},
					rebase(x, z) {
						buildings.position.set(-x, 0, -z);
					},
					light(light, _clock, position, forward) {
						sun.target.position.copy(position).addScaledVector(forward, 12);
						sun.position
							.set(...light.sun)
							.multiplyScalar(75)
							.add(sun.target.position);
						sun.color.setRGB(...light.sunColour);
						sun.intensity = light.sunStrength * 3.4;
						fill.color.setRGB(...light.skyAmbient);
						fill.groundColor.setRGB(...light.groundAmbient);
						fill.intensity = 5.4;
						fog.color.setRGB(...light.horizon);
						fog.density = 0.032 + light.haze * 0.02;
					},
					lightAt: () => [0, 0, 0] as const,
					coveredAt: () => 0,
					dispose() {
						closed = true;
						town?.dispose();
						sun.shadow.dispose();
						renderer.shadowMap.enabled = shadows;
					},
				};
			},
		},
		look,
	);
}
