import {
	Color,
	DirectionalLight,
	HemisphereLight,
	Mesh,
	OrthographicCamera,
	PCFShadowMap,
	PlaneGeometry,
	PMREMGenerator,
	Scene,
	ShadowMaterial,
	WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import type { robot } from "./index";

/** A fixed light and floor so a change to the model can be seen by itself. */
export function studio(canvas: HTMLCanvasElement) {
	const renderer = new WebGLRenderer({
		canvas,
		antialias: true,
		preserveDrawingBuffer: true,
	});
	const scene = new Scene();
	const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 30);
	const env = new RoomEnvironment();
	const pmrem = new PMREMGenerator(renderer);
	scene.environment = pmrem.fromScene(env, 0.04).texture;
	scene.environmentIntensity = 0.42;
	env.dispose();
	pmrem.dispose();
	scene.background = new Color(0xebe7e1);
	renderer.shadowMap.enabled = true;
	renderer.shadowMap.type = PCFShadowMap;
	const key = new DirectionalLight(0xffedd5, 1.68);
	key.position.set(-2, 8, 4);
	key.castShadow = true;
	key.shadow.mapSize.set(1536, 1536);
	Object.assign(key.shadow.camera, {
		left: -1.6,
		right: 1.6,
		bottom: -1.6,
		top: 2.6,
		near: 0.1,
		far: 15,
	});
	key.shadow.normalBias = 0.002;
	key.shadow.bias = -0.00015;
	key.shadow.radius = 8;
	const rim = new DirectionalLight(0xdcecff, 2.5);
	rim.position.set(3, 3, -4);
	const floor = new Mesh(
		new PlaneGeometry(40, 40),
		new ShadowMaterial({ color: 0x453f40, opacity: 0.1 }),
	);
	floor.rotation.x = -Math.PI / 2;
	floor.receiveShadow = true;
	scene.add(
		key,
		key.target,
		rim,
		new HemisphereLight(0xe9f0ff, 0xffdec6, 0.85),
		floor,
	);

	function resize(width: number, height: number) {
		renderer.setSize(width, height, false);
	}
	function draw(
		one: ReturnType<typeof robot>,
		turn: number,
		up: number = 0.08,
		zoom = 1,
	) {
		const h = one.values.height,
			ratio = canvas.width / canvas.height;
		const half = ((h * 0.6) / zoom) * Math.max(1, 0.79 / ratio);
		camera.top = half;
		camera.bottom = -half;
		camera.right = half * ratio;
		camera.left = -camera.right;
		camera.updateProjectionMatrix();
		const y = h * (0.5 + Math.max(zoom - 1, 0) * 0.24);
		camera.position.set(0, y + 7 * Math.sin(up), 7 * Math.cos(up));
		camera.lookAt(0, y, 0);
		one.object.rotation.y = turn;
		scene.add(one.object);
		renderer.render(scene, camera);
		scene.remove(one.object);
	}
	return { resize, draw };
}
