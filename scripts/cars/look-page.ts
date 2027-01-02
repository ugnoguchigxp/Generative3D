/** Draws cars in a plain studio, for ./look.ts. */
import * as THREE from "three";
import type { CarName } from "../../src/algorithms/car";
import {
	carMaterials,
	disposeCarMaterials,
	sceneCar,
} from "../../src/parts/cars/three";

export type View = {
	/** Degrees round it from its front, and over the ground. */
	yaw?: number;
	up?: number;
	/** How far away, as a share of what shows all of it. */
	far?: number;
	aim?: [number, number, number];
	/** Which joints are open, and how far. */
	open?: Record<string, number>;
	size?: [number, number];
	seed?: number;
	detail?: number;
	/** What is drawn in one plain colour instead of its own, by what its name is like. */
	mark?: Record<string, number>;
};
export type Seen = { picture: string; said: string };

const renderer = new THREE.WebGLRenderer({
	antialias: true,
	preserveDrawingBuffer: true,
});
document.body.append(renderer.domElement);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;

/** What is round it, for the lacquer to show: a sky, and large lamps. */
function surroundings() {
	const room = new THREE.Scene();
	room.add(
		new THREE.Mesh(
			new THREE.SphereGeometry(20, 32, 24),
			new THREE.ShaderMaterial({
				side: THREE.BackSide,
				vertexShader:
					"varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
				fragmentShader:
					"varying vec3 p; void main(){ float y=normalize(p).y; vec3 c=mix(vec3(.24,.245,.25),vec3(.62,.66,.7),smoothstep(-.02,.5,y)); c=mix(c,vec3(.13),smoothstep(0.0,-.3,y)); gl_FragColor=vec4(c,1.);} ",
			}),
		),
	);
	for (const [wide, high, at, power] of [
		[9, 3.4, [0, 12, 0], 7],
		[4, 9, [12, 6, 4], 3.2],
		[4, 9, [-12, 5, -3], 2.4],
		[9, 2.5, [2, 5, 14], 2.6],
		[9, 2, [0, 4, -14], 2],
	] as [number, number, [number, number, number], number][]) {
		const lamp = new THREE.Mesh(
			new THREE.PlaneGeometry(wide, high),
			new THREE.MeshBasicMaterial({
				color: new THREE.Color(power, power, power),
				side: THREE.DoubleSide,
			}),
		);
		lamp.position.set(...at);
		lamp.lookAt(0, 0, 0);
		room.add(lamp);
	}
	return new THREE.PMREMGenerator(renderer).fromScene(room, 0.012, 0.1, 100)
		.texture;
}
const scene = new THREE.Scene();
scene.environment = surroundings();
scene.environmentIntensity = 0.82;
scene.background = new THREE.Color(0xc3c7ca);
const sun = new THREE.DirectionalLight(0xffffff, 1.7);
sun.position.set(5, 13, 6.5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, {
	left: -8,
	right: 8,
	top: 8,
	bottom: -8,
	near: 1,
	far: 34,
});
sun.shadow.normalBias = 0.02;
const ground = new THREE.Mesh(
	new THREE.CircleGeometry(90, 64),
	new THREE.MeshStandardMaterial({ color: 0xb4b8bb, roughness: 0.95 }),
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(sun, sun.target, ground);
const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 200);

const cars = {
	look(
		name: CarName,
		changes: Parameters<typeof sceneCar>[2],
		view: View,
	): Seen {
		const {
			yaw = 38,
			up = 12,
			far = 1,
			aim,
			open = {},
			size = [640, 420],
			seed = 1,
			detail = 2,
			mark = {},
		} = view;
		const began = performance.now();
		const probe = sceneCar(name, carMaterials("silver"), changes, seed, detail);
		const took = performance.now() - began;
		probe.dispose();
		const materials = carMaterials(probe.made.paint);
		const own = sceneCar(name, materials, changes, seed, detail);
		for (const [joint, share] of Object.entries(open))
			if (joint === "all") {
				for (const { name: each, roll } of own.made.joints)
					if (!roll) own.open(each, share);
			} else own.open(joint, share);
		own.group.traverse((it) => {
			for (const [what, colour] of Object.entries(mark))
				if (it instanceof THREE.Mesh && new RegExp(what).test(it.name))
					it.material = new THREE.MeshBasicMaterial({
						color: colour,
						side: THREE.DoubleSide,
					});
		});
		scene.add(own.group);
		renderer.setSize(size[0] * 2, size[1] * 2);
		camera.aspect = size[0] / size[1];
		const [w, h, l] = own.made.size;
		const reach = Math.max(l, h * 2.1) * 2.05 * far;
		const [a, b] = [(yaw * Math.PI) / 180, (up * Math.PI) / 180];
		const at = new THREE.Vector3(...(aim ?? [0, h * 0.44, 0]));
		camera.position.set(
			at.x + reach * Math.sin(a) * Math.cos(b),
			at.y + reach * Math.sin(b),
			at.z + reach * Math.cos(a) * Math.cos(b),
		);
		camera.lookAt(at);
		camera.updateProjectionMatrix();
		renderer.render(scene, camera);
		const picture = renderer.domElement.toDataURL("image/webp", 0.95);
		scene.remove(own.group);
		own.dispose();
		disposeCarMaterials(materials);
		return {
			picture,
			said: `${own.made.faces} triangles, ${took.toFixed(0)} ms, ${w.toFixed(2)} x ${h.toFixed(2)} x ${l.toFixed(2)}${own.made.told.length ? `; gave way: ${own.made.told.join("; ")}` : ""}`,
		};
	},
};
declare global {
	interface Window {
		cars: typeof cars;
	}
}
window.cars = cars;
