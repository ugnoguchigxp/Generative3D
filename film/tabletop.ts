/** Props in metres, Y up. Load during preparation, never in draw(). */
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

async function load(url: URL) {
	const { scene } = await new GLTFLoader().loadAsync(url.href);
	scene.traverse((o) => {
		if (o instanceof T.Mesh) {
			o.castShadow = o.receiveShadow = true;
			// The theatre usually lights its actors directly, without a reflection probe.
			o.material.metalness *= 0.65;
			o.material.roughness = Math.max(0.38, o.material.roughness);
		}
	});
	return scene;
}

export const memo = () =>
	load(new URL("../models/tabletop/memo.glb", import.meta.url));
export const chopsticks = () =>
	load(new URL("../models/tabletop/chopsticks.glb", import.meta.url));
export const openBook = () =>
	load(new URL("../models/tabletop/open-book.glb", import.meta.url));
export const closedBook = () =>
	load(new URL("../models/tabletop/book.glb", import.meta.url));
export const paperStock = () =>
	load(new URL("../models/tabletop/loose-sheet.glb", import.meta.url));
export const inkBottle = () =>
	load(new URL("../models/tabletop/inkwell.glb", import.meta.url));
export const sealed = () =>
	load(new URL("../models/tabletop/envelope.glb", import.meta.url));
export const spoon = () =>
	load(new URL("../models/tabletop/spoon.glb", import.meta.url));
export const fork = () =>
	load(new URL("../models/tabletop/fork.glb", import.meta.url));
export const knife = () =>
	load(new URL("../models/tabletop/knife.glb", import.meta.url));
export const pencil = () =>
	load(new URL("../models/tabletop/pencil.glb", import.meta.url));
export const quill = () =>
	load(new URL("../models/tabletop/quill.glb", import.meta.url));
export const nib = () =>
	load(new URL("../models/tabletop/fountain-pen.glb", import.meta.url));
export const brush = () =>
	load(new URL("../models/tabletop/brush.glb", import.meta.url));

export function release(root: T.Object3D) {
	root.traverse((o) => {
		if (o instanceof T.Mesh) {
			o.geometry.dispose();
			o.material.map?.dispose();
			o.material.dispose();
			if (o instanceof T.InstancedMesh) o.dispose();
		}
	});
}

export function surface(root: T.Object3D, name: string) {
	let result: T.MeshStandardMaterial | undefined;
	root.traverse((it) => {
		if (it instanceof T.Mesh && it.material.name === name) result = it.material;
	});
	if (!result) throw Error("Missing surface " + name);
	return result;
}

/** A new sheet of artwork. Its origin, like a GLB's, is the top left. */
export function painted(
	w: number,
	h: number,
	paint: (c: CanvasRenderingContext2D, w: number, h: number) => void,
) {
	const canvas = document.createElement("canvas");
	canvas.width = w;
	canvas.height = h;
	paint(canvas.getContext("2d")!, w, h);
	const map = new T.CanvasTexture(canvas);
	map.colorSpace = T.SRGBColorSpace;
	map.flipY = false;
	map.anisotropy = 4;
	return map;
}

export function printOn(root: T.Object3D, name: string, map: T.Texture) {
	const m = surface(root, name);
	m.map?.dispose();
	m.map = map;
	m.needsUpdate = true;
}

export function spread(
	root: T.Group,
	width: number,
	thickness: number,
	depth: number,
	colour: T.ColorRepresentation,
) {
	root.scale.set(width / 0.293, thickness / 0.02222, depth / 0.204);
	surface(root, "binding").color.set(colour);
	return root;
}

/** The nib is at the local origin. The grip is on the -Z axis, as in film/writing. */
export function pointed(root: T.Group, length: number, span: number) {
	const tip = new T.Vector3().fromArray(root.userData.tip);
	const grip = new T.Vector3().fromArray(root.userData.grip);
	const axis = tip.clone().sub(grip).normalize();
	root.quaternion.setFromUnitVectors(axis, new T.Vector3(0, 0, 1));
	root.scale.setScalar(length / span);
	root.position
		.copy(tip)
		.multiplyScalar(-root.scale.x)
		.applyQuaternion(root.quaternion);
	const holder = new T.Group();
	holder.add(root);
	return holder;
}

/** A standing prop in a stage that sets its own matrix and waits on ready. */
export function onDesk(build: () => Promise<T.Object3D>) {
	const object = new T.Group();
	object.matrixAutoUpdate = false;
	let gone = false;
	const ready = build().then((it) => {
		if (gone) release(it);
		else object.add(it);
	});
	return {
		object,
		lies: 0,
		bulks: () => [],
		ready,
		dispose() {
			gone = true;
			release(object);
		},
	};
}

/** The same binding in many sizes, the spine at +Z, sequenced by shelf rather than by volume. */
export type Volume = {
	x: number;
	y: number;
	z: number;
	w: number;
	h: number;
	d: number;
	colour: T.ColorRepresentation;
};
export function shelf(source: T.Group, volumes: Volume[]) {
	const books = new T.Group();
	source.updateMatrixWorld(true);
	source.traverse((o) => {
		if (!(o instanceof T.Mesh)) return;
		const part = o.material.name;
		if (part === "ribbon" || part === "cover") return;
		const mat = o.material.clone();
		if (part === "binding") mat.color.set(0xffffff);
		const copies = new T.InstancedMesh(o.geometry, mat, volumes.length);
		volumes.forEach(({ x, y, z, w, h, d, colour }, i) => {
			const transform = new T.Matrix4().set(
				0,
				w / 0.026,
				0,
				x - w / 2,
				0,
				0,
				-h / 0.204,
				y + h / 2,
				-d / 0.149,
				0,
				0,
				z - (0.0024 * d) / 0.149,
				0,
				0,
				0,
				1,
			);
			copies.setMatrixAt(i, transform.multiply(o.matrixWorld));
			if (part === "binding") copies.setColorAt(i, new T.Color(colour));
		});
		copies.castShadow = copies.receiveShadow = true;
		books.add(copies);
	});
	return books;
}
