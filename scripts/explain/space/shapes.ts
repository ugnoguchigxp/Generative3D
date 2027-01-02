import * as T from "three";
import type { Mesh } from "../../../src/algorithms/mesh";
import type { Built } from "../../../src/algorithms/house/pieces";
import type { Element3D, Scene } from "../../../src/explain/core/scenario";
import { gently } from "../../../src/algorithms/vector";
export type Shot = {
	inside?: boolean;
	eye: [number, number, number];
	to: [number, number, number];
	fov?: number;
	/** Width and height in world units to keep in frame at the target. */
	frame?: [number, number];
};
export type Subject = {
	body: T.Group;
	background?: number;
	shadows?: boolean;
	tick?: (p: number) => void;
	shot?: (view: string) => Shot;
	span?: number;
};
export type Build = (
	nodes: Element3D[],
	s: Scene,
	signal: AbortSignal,
) => Promise<Subject>;
export function mesh(data: Mesh | Built, color = 0xffffff, solid = false) {
	const g = new T.BufferGeometry();
	for (const key of ["position", "normal"] as const)
		g.setAttribute(key, new T.Float32BufferAttribute(data[key], 3));
	g.setIndex(
		Array.isArray(data.index)
			? data.index
			: new T.BufferAttribute(data.index, 1),
	);
	if ("tint" in data) {
		const tint = new Float32Array(data.tint.length);
		for (let i = 0; i < tint.length; i++) tint[i] = data.tint[i]! ** 2;
		g.setAttribute("color", new T.BufferAttribute(tint, 3));
	}
	return new T.Mesh(
		g,
		solid
			? new T.MeshLambertMaterial({ color })
			: new T.MeshStandardMaterial({
					color,
					vertexColors: "tint" in data,
					roughness: 0.68,
					side: T.DoubleSide,
				}),
	);
}
export function box(
	parent: T.Group,
	xyz: [number, number, number],
	size: [number, number, number],
	color: number,
) {
	const m = new T.Mesh(
		new T.BoxGeometry(...size),
		new T.MeshStandardMaterial({ color }),
	);
	m.position.set(...xyz);
	parent.add(m);
	return m;
}
/** Some groups own skeletons as well as geometry. Detach their children when releasing them. */
const cleanups = new WeakMap<T.Group, () => void>();
export function onFree(group: T.Group, cleanup: () => void) {
	cleanups.set(group, cleanup);
}
export function free(root: T.Object3D) {
	root.traverse((v) => {
		if (v instanceof T.Group) {
			cleanups.get(v)?.();
			cleanups.delete(v);
		}
		if (v instanceof T.DirectionalLight) v.shadow.dispose();
		if (v instanceof T.Mesh) {
			v.geometry.dispose();
			for (const m of Array.isArray(v.material) ? v.material : [v.material])
				m.dispose();
		}
	});
}
export const progress = (n: Element3D, p: number) =>
	gently(n.values.occupied === "yes" ? 0 : n.values.open === "yes" ? p : 1 - p);
