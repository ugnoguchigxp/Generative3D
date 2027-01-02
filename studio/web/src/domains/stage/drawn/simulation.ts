import {
	Color,
	DirectionalLight,
	Fog,
	GridHelper,
	Group,
	HemisphereLight,
	Line,
	MathUtils,
	Mesh,
	MeshStandardMaterial,
	OrthographicCamera,
	PCFShadowMap,
	PerspectiveCamera,
	PlaneGeometry,
	Scene,
	Texture,
	Vector3,
	WebGLRenderer,
} from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { Line2 } from "three/examples/jsm/lines/Line2.js";
import { LineGeometry } from "three/examples/jsm/lines/LineGeometry.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import {
	carTrial,
	forklift,
	frontPath,
	initial,
	pallet,
	physicsClip,
	rack,
	trials,
	truckPose,
	type Options,
	type Vehicle,
} from "@shared/stage/simulation";

function route(points: readonly (readonly [number, number])[], unit: number) {
	const geometry = new LineGeometry().setPositions(
		points.flatMap(([x, z]) => [x, 0.003 * unit, z]),
	);
	return new Line2(
		geometry,
		new LineMaterial({
			color: 0x166d7c,
			linewidth: 2.6,
			dashed: true,
			dashSize: 0.14 * unit,
			gapSize: 0.07 * unit,
		}),
	).computeLineDistances();
}

async function warehouse(scene: Scene) {
	const loader = new GLTFLoader();
	const load = async (file: URL) => (await loader.loadAsync(file.href)).scene;
	const [truck, cargo, shelf] = await Promise.all([
		load(forklift),
		load(pallet),
		load(rack),
	]);
	const forks = truck.getObjectByName("forks")!,
		inner = truck.getObjectByName("inner")!;
	const steer = truck.getObjectByName("steer")!;
	const rest = forks.position.y;
	truck.getObjectByName("load")!.add(cargo);
	// Kakudo's assumed seat and eye heights above the floor. Truck forward is +Z.
	const driver = new PerspectiveCamera(64, 1, 0.01, 100);
	driver.position.set(0, 0.95 + 0.6875, -0.3);
	driver.rotation.set(-0.17, Math.PI, 0, "YXZ");
	truck.add(driver);
	scene.add(truck, route(frontPath, 1));
	// Two bays on the inside of Kakudo's first turn. The last upright closes the row.
	const row = new Group();
	for (let i = 0; i <= 2; i++) {
		const post = shelf.getObjectByName("frame")!.clone();
		post.position.x += i * 1.33;
		row.add(post);
		if (i === 2) break;
		const beam = shelf.getObjectByName("beam")!.clone();
		beam.position.x += i * 1.33;
		row.add(beam);
	}
	row.rotation.y = -Math.PI / 2;
	row.position.set(1.75, 0, -2.285);
	scene.add(row);
	return (o: Options) => {
		const p = truckPose(o.time);
		truck.position.set(p.x, 0, p.z);
		truck.rotation.y = p.heading;
		steer.rotation.y = p.steer;
		cargo.visible = o.loaded;
		// At 65 mm the fork starts supporting the underside of the pallet.
		const lift = o.height + 0.065;
		forks.position.y = rest + lift;
		inner.position.y = lift / 2;
		const forward = new Vector3(Math.sin(p.heading), 0, Math.cos(p.heading));
		const center = new Vector3(p.x, 1 + o.height * 0.32, p.z);
		center.addScaledVector(forward, 0.35);
		return { center, forward, eye: driver };
	};
}

async function driving(scene: Scene, signal: AbortSignal) {
	// Fixed landmarks beyond all six tracks make the camera pan visible.
	const marker = (await new GLTFLoader().loadAsync(pallet.href)).scene;
	for (const [x, z] of [
		[2.6, 0],
		[0.55, -2.2],
		[0.55, 2.2],
	] as const) {
		const stack = marker.clone();
		stack.position.set(x, 0, z);
		scene.add(stack);
	}
	const cars = await Promise.all(
		trials.map(async ({ url, path }) => {
			const clip = await physicsClip(new URL(url, location.origin));
			if (signal.aborted) clip.dispose();
			else signal.addEventListener("abort", clip.dispose, { once: true });
			const group = new Group();
			group.add(clip.object, route(path, 0.25));
			scene.add(group);
			const body = clip.object.getObjectByName("chassis")!;
			const onboard = clip.object.getObjectByName("onboard") as PerspectiveCamera;
			// Virtual driver's eye just ahead of the rotating mount, facing chassis +X.
			const driver = new PerspectiveCamera(64, 1, 0.002, 100);
			driver.position.set(0.038, 0.064, 0);
			driver.rotation.set(-0.22, -Math.PI / 2, 0, "YXZ");
			body.add(driver);
			return { clip, group, body, onboard, driver };
		}),
	);
	return (o: Options) => {
		const i = carTrial(o).index;
		for (const [k, car] of cars.entries()) car.group.visible = k === i;
		const car = cars[i]!;
		car.clip.set(o.time);
		const forward = new Vector3(1, 0, 0).applyQuaternion(car.body.quaternion);
		return {
			center: car.body.position.clone(),
			forward: forward.setY(0).normalize(),
			eye: o.camera === "onboard" ? car.onboard : car.driver,
		};
	};
}

export async function openSimulation(
	host: HTMLElement,
	vehicle: Vehicle,
	signal: AbortSignal,
) {
	const isForklift = vehicle === "forklift";
	const scene = new Scene();
	const pose = isForklift
		? await warehouse(scene)
		: await driving(scene, signal);
	const clear = () => {
		scene.traverse((node) => {
			if (!(node instanceof Mesh || node instanceof Line)) return;
			node.geometry.dispose();
			for (const material of [node.material].flat()) {
				for (const value of Object.values(material))
					if (value instanceof Texture) value.dispose();
				material.dispose();
			}
		});
	};
	if (signal.aborted) {
		clear();
		return;
	}
	signal.addEventListener("abort", clear, { once: true });
	const renderer = new WebGLRenderer({ antialias: true });
	renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
	renderer.shadowMap.enabled = true;
	renderer.shadowMap.type = PCFShadowMap;
	const canvas = renderer.domElement;
	canvas.setAttribute(
		"aria-label",
		isForklift ? "フォークリフトの3D表示" : "4輪ラジコンの3D表示",
	);
	host.append(canvas);
	const orbit = new PerspectiveCamera(36, 1, 0.005, 100);
	const outside = new PerspectiveCamera(32, 1, 0.005, 100);
	const above = new OrthographicCamera(-1, 1, 1, -1, 0.01, 50);
	above.up.set(0, 0, -1);
	const controls = new OrbitControls(orbit, canvas);
	controls.enablePan = false;
	controls.maxPolarAngle = Math.PI * 0.49;
	controls.minDistance = isForklift ? 2 : 0.16;
	controls.maxDistance = isForklift ? 15 : 3;
	const span = isForklift ? 8 : 2.1;
	scene.background = new Color(0xe0ecef);
	scene.fog = new Fog(0xe0ecef, span * 1.5, span * 3.3);
	scene.traverse((node) => {
		if (node instanceof Mesh && !(node instanceof Line2)) {
			node.castShadow = true;
			node.receiveShadow = true;
		}
	});
	const ground = new Mesh(
		new PlaneGeometry(span * 8, span * 8),
		new MeshStandardMaterial({ color: 0xb0c2c7, roughness: 1 }),
	);
	ground.rotation.x = -Math.PI / 2;
	ground.receiveShadow = true;
	const grid = new GridHelper(
		isForklift ? 40 : 10,
		isForklift ? 40 : 100,
		0x78969f,
		0x93acb3,
	);
	grid.position.y = isForklift ? 0.001 : 0.00015;
	const sun = new DirectionalLight(0xfff5e2, 2.25);
	sun.position.set(-span, 2 * span, span * 0.6);
	sun.castShadow = true;
	sun.shadow.mapSize.set(1536, 1536);
	const radius = isForklift ? 6 : 1.65;
	Object.assign(sun.shadow.camera, {
		left: -radius,
		right: radius,
		top: radius,
		bottom: -radius,
		near: 0.01,
		far: span * 4,
	});
	sun.shadow.camera.updateProjectionMatrix();
	sun.shadow.normalBias = isForklift ? 0.004 : 0.00045;
	scene.add(ground, grid, sun, new HemisphereLight(0xffffff, 0xc6cfda, 1.95));
	let state = initial;
	let aspect = 1;
	let active: PerspectiveCamera | OrthographicCamera = orbit;
	const render = () => renderer.render(scene, active);
	const show = (next: Options) => {
		state = next;
		const { center, forward, eye } = pose(state);
		orbit.position.add(center).sub(controls.target);
		controls.target.copy(center);
		controls.enabled = state.camera === "orbit";
		if (state.camera === "above") {
			active = above;
			const focus = isForklift
				? new Vector3(1.05, 0, -0.5)
				: new Vector3(0.68, 0, 0);
			above.position.copy(focus).y = 10;
			above.lookAt(focus);
		} else if (state.camera === "driver" || state.camera === "onboard") {
			active = eye;
			eye.aspect = aspect;
			if (state.camera === "driver") eye.zoom = Math.min(1, aspect);
			eye.updateProjectionMatrix();
		} else if (state.camera === "orbit") {
			active = orbit;
		} else {
			// Frame the near face of the vehicle, including the raised pallet, in metres.
			const side = state.camera === "side";
			const halfHeight = isForklift ? 1.24 + state.height * 0.32 : 0.068;
			const halfLength = isForklift ? 1.82 : 0.141;
			const halfWidth = isForklift ? 0.75 : 0.104;
			const depth = side ? halfWidth : halfLength;
			const width = side ? halfLength : halfWidth;
			const distance = depth + Math.max(halfHeight, width / aspect) /
				Math.tan(MathUtils.degToRad(outside.fov / 2));
			if (side) forward.cross(outside.up);
			if (state.camera === "rear") forward.negate();
			if (!isForklift) center.y += 0.015;
			outside.position.copy(center).addScaledVector(forward, distance);
			outside.lookAt(center);
			active = outside;
		}
		render();
	};
	const reset = () => {
		orbit.position
			.copy(controls.target)
			.add(
				isForklift
					? new Vector3(-5.2, 3.3, 4.6)
					: new Vector3(0.245, 0.25, 0.396),
			);
		controls.update();
	};
	const resize = () => {
		const width = host.clientWidth,
			height = host.clientHeight;
		if (!width || !height) return;
		aspect = width / height;
		orbit.aspect = aspect;
		orbit.zoom = Math.min(1, aspect);
		orbit.updateProjectionMatrix();
		outside.aspect = aspect;
		outside.updateProjectionMatrix();
		const half = (isForklift ? 4.35 : 1.12) / Math.min(1, aspect);
		Object.assign(above, {
			left: -half * aspect,
			right: half * aspect,
			top: half,
			bottom: -half,
		});
		above.updateProjectionMatrix();
		renderer.setSize(width, height);
		show(state);
	};
	const observer = new ResizeObserver(resize);
	signal.addEventListener(
		"abort",
		() => {
			observer.disconnect();
			controls.dispose();
			sun.shadow.dispose();
			renderer.dispose();
			canvas.remove();
		},
		{ once: true },
	);
	reset();
	resize();
	controls.addEventListener("change", render);
	observer.observe(host);
	return { show, reset };
}
