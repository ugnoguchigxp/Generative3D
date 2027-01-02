/** Draws castles, churches and temples on a plain ground, for ./look.ts. */
import * as THREE from "three";
import type { LandmarkName } from "../../src/algorithms/landmark";
import {
	landmarkMaterial,
	sceneLandmark,
} from "../../src/parts/landmarks/three";

export type View = {
	/** Degrees round it from its front, and over the ground. */
	yaw?: number;
	up?: number;
	/** How far away, as a share of what shows all of it. */
	far?: number;
	/** Where one looks, in shares of its size: 0 0.4 0 is its middle, a little low. */
	aim?: [number, number, number];
	size?: [number, number];
	seed?: number;
	detail?: 0 | 1 | 2;
	/** Whether it is night. */
	night?: boolean;
	/** Shows in one loud colour whatever is seen from its wrong side. */
	backs?: boolean;
};
export type Seen = { picture: string; said: string };

const renderer = new THREE.WebGLRenderer({
	antialias: true,
	preserveDrawingBuffer: true,
});
document.body.append(renderer.domElement);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
const scene = new THREE.Scene();
const sky = new THREE.HemisphereLight(0xc4d3e2, 0x8e8676, 1.6);
const sun = new THREE.DirectionalLight(0xfff0da, 3.4);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
const ground = new THREE.Mesh(
	new THREE.CircleGeometry(1, 64).rotateX(-Math.PI / 2),
	new THREE.MeshStandardMaterial({ color: 0x9a9680, roughness: 1 }),
);
ground.receiveShadow = true;
scene.add(sky, sun, sun.target, ground);
const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 4000);
const material = landmarkMaterial();
const loud = new THREE.MeshBasicMaterial({
	color: 0xff00d0,
	side: THREE.BackSide,
	fog: false,
});

const landmarks = {
	look(
		name: LandmarkName,
		changes: Record<string, string | number>,
		view: View,
	): Seen {
		const {
			yaw = 32,
			up = 14,
			far = 1,
			aim = [0, 0.42, 0],
			size = [640, 440],
			seed = 1,
			detail = 2,
			night = false,
			backs = false,
		} = view;
		const began = performance.now();
		const own = sceneLandmark(name, material, changes, seed, detail);
		const took = performance.now() - began;
		const [w, h, l] = own.made.size;
		const reach = Math.hypot(w, h, l);
		material.night(night ? 1 : 0);
		sky.intensity = night ? 0.12 : 1.6;
		sun.intensity = night ? 0.25 : 3.4;
		scene.background = new THREE.Color(night ? 0x141b27 : 0xbccad4);
		scene.fog = new THREE.Fog(
			scene.background as THREE.Color,
			reach * 3,
			reach * 9,
		);
		sun.position.set(reach * 0.55, reach * 0.8, reach * 0.75);
		Object.assign(sun.shadow.camera, {
			left: -reach * 0.62,
			right: reach * 0.62,
			top: reach * 0.62,
			bottom: -reach * 0.62,
			near: 0.1,
			far: reach * 2.5,
		});
		sun.shadow.camera.updateProjectionMatrix();
		sun.shadow.normalBias = reach * 0.0006;
		ground.scale.setScalar(reach * 12);
		scene.add(own.mesh);
		if (backs) {
			const wrong = new THREE.Mesh(own.mesh.geometry, loud);
			own.mesh.add(wrong);
		}
		renderer.setSize(size[0] * 2, size[1] * 2);
		camera.aspect = size[0] / size[1];
		const [a, b] = [(yaw * Math.PI) / 180, (up * Math.PI) / 180];
		const at = new THREE.Vector3(aim[0] * w, aim[1] * h, aim[2] * l);
		const away = reach * 1.75 * far;
		camera.position.set(
			at.x + away * Math.sin(a) * Math.cos(b),
			Math.max(1.6, at.y + away * Math.sin(b)),
			at.z + away * Math.cos(a) * Math.cos(b),
		);
		camera.near = away * 0.01;
		camera.far = away * 20;
		camera.lookAt(at);
		camera.updateProjectionMatrix();
		renderer.render(scene, camera);
		const picture = renderer.domElement.toDataURL("image/webp", 0.95);
		scene.remove(own.mesh);
		own.dispose();
		return {
			picture,
			said: `${own.made.faces} triangles, ${took.toFixed(0)} ms, ${w.toFixed(1)} x ${h.toFixed(1)} x ${l.toFixed(1)}${own.made.told.length ? `; gave way: ${own.made.told.join("; ")}` : ""}`,
		};
	},
};
declare global {
	interface Window {
		landmarks: typeof landmarks;
	}
}
window.landmarks = landmarks;
