import {
	AmbientLight,
	AnimationMixer,
	Box3,
	Color,
	DirectionalLight,
	GridHelper,
	type Object3D,
	OrthographicCamera,
	Scene,
	Vector3,
	WebGLRenderer,
} from "three";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

/** A model's clips, a row each, at `many` moments; and how far apart its first and last moment are, in metres. */
async function clips(url: string, many: number, size: number) {
	const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
	const { scene: model, animations } = await loader.loadAsync(url);
	const scene = new Scene();
	scene.background = new Color("#c4c8cc");
	const sun = new DirectionalLight(0xffffff, 2.6);
	sun.position.set(2, 3, 2.5);
	scene.add(new AmbientLight(0xffffff, 1.3), sun, model);
	const mixer = new AnimationMixer(model);
	const places = () => {
		model.updateMatrixWorld(true);
		const at: Vector3[] = [];
		model.traverse((it: Object3D) =>
			at.push(it.localToWorld(new Vector3(0.1, 0.1, 0.1))),
		);
		return at;
	};
	const box = new Box3().setFromObject(model, true);
	const middle = box.getCenter(new Vector3());
	const reach = box.getSize(new Vector3()).length() / 2;
	const grid = new GridHelper(reach * 4, 16, "#8a9096", "#a8adb2");
	scene.add(grid);
	const renderer = new WebGLRenderer({
		antialias: true,
		preserveDrawingBuffer: true,
	});
	renderer.setSize(size * many, size * animations.length);
	renderer.setScissorTest(true);
	const camera = new OrthographicCamera(
		-reach,
		reach,
		reach,
		-reach,
		0.01,
		reach * 20,
	);
	const long = box.max.z - box.min.z > box.max.x - box.min.x;
	camera.position
		.copy(middle)
		.add(
			new Vector3(long ? 5 : 1.6, 1.4, long ? 1.6 : 5)
				.normalize()
				.multiplyScalar(reach * 8),
		);
	camera.lookAt(middle);
	const said: string[] = [];
	for (const [row, clip] of animations.entries()) {
		mixer.stopAllAction();
		const action = mixer.clipAction(clip).play();
		const seen = (time: number) => {
			action.time = time;
			mixer.update(0);
			return places();
		};
		const first = seen(0);
		const last = seen(clip.duration - 1e-6);
		said.push(
			`${clip.name} ${clip.duration.toFixed(2)} s, ends ${Math.max(...first.map((p, i) => p.distanceTo(last[i]!))).toFixed(4)} m off`,
		);
		for (let k = 0; k < many; k++) {
			seen((clip.duration * k) / many);
			const at = [
				k * size,
				(animations.length - 1 - row) * size,
				size,
				size,
			] as const;
			renderer.setViewport(...at);
			renderer.setScissor(...at);
			renderer.render(scene, camera);
		}
	}
	return { said, picture: renderer.domElement.toDataURL("image/png") };
}
export type Clips = typeof clips;
Object.assign(window, { clips });
