import {
	Box3,
	DirectionalLight,
	HemisphereLight,
	LoadingManager,
	Mesh,
	PerspectiveCamera,
	PMREMGenerator,
	Scene,
	Texture,
	Vector3,
	WebGLRenderer,
} from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

/** One model at a time. Render only when the camera or viewport changes. */
export async function showProp(
	host: HTMLElement,
	bytes: ArrayBuffer,
	signal: AbortSignal,
) {
	const manager = new LoadingManager().setURLModifier((url) => {
		if (/^(data:|blob:)/.test(url)) return url;
		throw Error("External resource");
	});
	const loader = new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder);
	const { scene: model } = await loader.parseAsync(bytes, "");
	const dispose = () =>
		model.traverse((node) => {
			if (!(node instanceof Mesh)) return;
			node.geometry.dispose();
			for (const m of [node.material].flat()) {
				for (const value of Object.values(m))
					if (value instanceof Texture) value.dispose();
				m.dispose();
			}
		});
	if (signal.aborted) return dispose();
	signal.addEventListener("abort", dispose, { once: true });
	const renderer = new WebGLRenderer({ alpha: true, antialias: true });
	const canvas = renderer.domElement;
	renderer.setPixelRatio(Math.min(2, devicePixelRatio));
	const camera = new PerspectiveCamera(34, 1, 0.01, 100);
	const scene = new Scene();
	const box = new Box3().setFromObject(model, true);
	model.position.sub(box.getCenter(new Vector3()));
	const diameter = box.getSize(new Vector3()).length();
	scene.add(model);
	scene.scale.setScalar(1 / diameter);
	const light = new DirectionalLight(0xfff3dd, 2);
	light.position.set(4, 6, 4);
	scene.add(light, new HemisphereLight(0xfff9ee, 0xcccfe3, 1));
	const env = new RoomEnvironment();
	const pmrem = new PMREMGenerator(renderer);
	const room = pmrem.fromScene(env, 0.04);
	env.dispose();
	pmrem.dispose();
	scene.environment = room.texture;
	scene.environmentIntensity = 0.8;
	camera.position.set(0.86, 0.75, 1.55).setLength(1.85);
	const controls = new OrbitControls(camera, canvas);
	controls.enablePan = false;
	controls.minDistance = 0.35;
	controls.maxDistance = 5;
	const draw = () => renderer.render(scene, camera);
	const resize = () => {
		camera.aspect = host.clientWidth / host.clientHeight;
		camera.zoom = Math.min(1, camera.aspect);
		camera.updateProjectionMatrix();
		renderer.setSize(host.clientWidth, host.clientHeight);
		draw();
	};
	const observer = new ResizeObserver(resize);
	signal.addEventListener(
		"abort",
		() => {
			observer.disconnect();
			controls.dispose();
			room.dispose();
			renderer.dispose();
			canvas.remove();
		},
		{ once: true },
	);
	host.append(canvas);
	controls.addEventListener("change", draw);
	observer.observe(host);
	resize();
}
