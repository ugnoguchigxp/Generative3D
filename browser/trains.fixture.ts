/**
 * Trains (../src/parts/trains/three.ts) on bare ground in three.js's own light, for the browser test
 * beside this and for a page of one's own. `showTrains` draws a formation and gives back a picture.
 */
import {
	AmbientLight,
	BoxGeometry,
	Color,
	DirectionalLight,
	Fog,
	HemisphereLight,
	PerspectiveCamera,
	PlaneGeometry,
	Mesh,
	MeshStandardMaterial,
	PCFShadowMap,
	Scene,
	Vector3,
	WebGLRenderer,
} from "three";
import { trainKinds, type TrainName } from "../src/algorithms/train";
import { createSceneTrains, disposeTrain } from "../src/parts/trains/three";

export type TrainsAsked = {
	name: TrainName;
	cars: number;
	view: "side" | "front" | "street" | "profile" | "cab";
};
const canvas = document.createElement("canvas");
canvas.width = 960;
canvas.height = 540;
document.body.append(canvas);
const renderer = new WebGLRenderer({
	canvas,
	antialias: true,
	preserveDrawingBuffer: true,
});
renderer.shadowMap.type = PCFShadowMap;

function makeScene(close: boolean) {
	const scene = new Scene();
	scene.background = new Color(0x8a8f92);
	scene.add(
		close
			? new HemisphereLight(0xeaf4ff, 0xf8e2d2, 1.35)
			: new AmbientLight(0xffffff, 0.75),
	);
	const sun = new DirectionalLight(0xffffff, 1.6);
	sun.position.set(18, 30, 12);
	scene.add(sun);
	const ground = new Mesh(
		new PlaneGeometry(220, 220),
		new MeshStandardMaterial({ color: 0x7d807c }),
	);
	ground.rotation.x = -Math.PI / 2;
	ground.position.y = -0.02;
	scene.add(ground);
	if (!close) return scene;
	sun.castShadow = true;
	sun.position.set(7, 9, 6);
	sun.shadow.mapSize.set(2048, 2048);
	Object.assign(sun.shadow.camera, {
		left: -7,
		right: 7,
		bottom: -7,
		top: 7,
		far: 35,
	});
	sun.shadow.camera.updateProjectionMatrix();
	sun.shadow.normalBias = 0.008;
	sun.shadow.bias = -0.00015;
	sun.intensity = 3.4;
	sun.color.setHex(0xffebd2);
	const rim = new DirectionalLight(0xf8edda, 1.85);
	rim.position.set(-5, 4, -4);
	scene.add(rim);
	scene.background = new Color(0xd6dee0);
	scene.fog = new Fog(0xd6dee0, 15, 43);
	ground.material.color.setHex(0x999ea2);
	ground.receiveShadow = true;
	const { gauge, wireHeight } = trainKinds.tram.tram;
	const rail = (
		x: number,
		y: number,
		width: number,
		height: number,
		color: number,
	) => {
		const beam = new Mesh(
			new BoxGeometry(width, height, 150),
			new MeshStandardMaterial({ color }),
		);
		beam.position.set(x, y, 0);
		beam.receiveShadow = true;
		scene.add(beam);
	};
	for (const s of [-1, 1]) {
		rail((s * gauge) / 2, -0.019, 0.13, 0.008, 0x443f38);
		rail(s * (gauge / 2 + 0.031), -0.01, 0.062, 0.02, 0x8a8985);
	}
	rail(0, wireHeight + 0.008, 0.016, 0.016, 0x403f39);
	return scene;
}
const camera = new PerspectiveCamera(42, 960 / 540, 0.1, 500);
const track = makeScene(true);
const bare = makeScene(false);
export function showTrains(asked: TrainsAsked) {
	const trains = createSceneTrains(asked.name);
	const formation = trains.formation(asked.cars, 7);
	const close = asked.view !== "side" && asked.view !== "front";
	const scene = close ? track : bare;
	renderer.setSize(close ? 1920 : 960, close ? 1080 : 540);
	renderer.shadowMap.enabled = close;
	scene.add(formation);
	const long = formation.userData.long as number;
	const [at, to] = (
		{
			side: [new Vector3(long * 0.85, 6, 0), new Vector3(0, 1.7, 0)],
			front: [new Vector3(16, 9, long * 0.72), new Vector3(0, 1.6, 0)],
			street: [new Vector3(6.75, 3.35, 8.75), new Vector3(0, 1.8, 1.02)],
			cab: [new Vector3(-2.95, 1.61, 11.35), new Vector3(0, 1.78, 1.5)],
			profile: [new Vector3(10, 2.5, 0), new Vector3(0, 2.45, 0)],
		} as const
	)[asked.view];
	camera.fov = asked.view === "cab" ? 29 : close ? 35 : 42;
	camera.updateProjectionMatrix();
	camera.position.copy(at);
	camera.lookAt(to);
	renderer.render(scene, camera);
	const url = canvas.toDataURL("image/webp", 0.94);
	const gl = renderer.getContext();
	const pixels = new Uint8Array(canvas.width * canvas.height * 4);
	gl.readPixels(
		0,
		0,
		canvas.width,
		canvas.height,
		gl.RGBA,
		gl.UNSIGNED_BYTE,
		pixels,
	);
	const seen = new Set<number>();
	for (let i = 0; i < pixels.length; i += 4)
		seen.add((pixels[i]! << 16) | (pixels[i + 1]! << 8) | pixels[i + 2]!);
	scene.remove(formation);
	disposeTrain(formation);
	trains.dispose();
	return {
		url,
		error: gl.getError(),
		long,
		children: formation.children.filter((c) => c.type === "Group").length,
		colours: seen.size,
	};
}
(window as unknown as Record<string, unknown>).showTrains = showTrains;
