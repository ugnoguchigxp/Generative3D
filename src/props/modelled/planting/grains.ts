import {
	Color,
	InstancedMesh,
	Matrix4,
	MeshBasicMaterial,
	OctahedronGeometry,
	Vector3,
} from "three";
import { clamp, smooth, type V } from "../../../algorithms/vector";
import type { Growth } from "../../../parts/trees/growth";
import { spring, summers } from "./years";

const sky: V[] = [
	[-1.7, 2.1, 0.3],
	[1.7, 2.6, 0.2],
	[-1.3, 3.4, 0.2],
	[1.8, 1.5, 0.3],
	[0.4, 3.9, 0.2],
	[-1.8, 1.2, 0.3],
	[1.4, 3.3, 0.3],
	[-1, 0.9, 0.6],
];
type Anchor = { at: Vector3; node: number };

/** Take the nearest unclaimed leaf facing the camera, then follow its parent chain. */
export function paths(tree: Growth, leaves: Anchor[], summer: number) {
	if (!leaves.length) return [];
	const available = new Set(leaves);
	return sky.map(([x, y, z]) => {
		const far = new Vector3(x, y, z).multiplyScalar(0.45 + 0.55 * summer);
		const score = (p: Anchor) => p.at.distanceToSquared(far) - p.at.z;
		if (!available.size) for (const leaf of leaves) available.add(leaf);
		const leaf = Array.from(available).reduce((a, b) =>
			score(a) < score(b) ? a : b,
		);
		available.delete(leaf);
		const way = [leaf.at];
		for (let n = leaf.node; n >= 0; n = tree.parent[n]!) {
			const point = new Vector3(...tree.at[n]!);
			point.z += tree.thickness(n, summer);
			way.push(point);
		}
		return { far, way };
	});
}
const water = new Color(0x68afd7),
	air = new Color(0xe6a047);
export function grains(tree: Growth, anchors?: (summer: number) => Anchor[]) {
	const rounds = anchors ? summers.map((u) => paths(tree, anchors(u), u)) : [];
	const last = rounds.at(-1);
	const starts = rounds.map((_, i) => spring(i));
	if (last)
		for (let i = 1; i <= 4; i++)
			starts.push(spring(summers.length - 1) + i * 1.6);
	const fixed: Vector3[] = [];
	if (last)
		for (const { way } of last)
			for (const p of way.slice(1)) {
				if (
					p.y > 0.16 &&
					p.y < 1.9 &&
					fixed.every((q) => p.distanceTo(q) > 0.088)
				)
					fixed.push(p);
			}
	const dots = new InstancedMesh(
		new OctahedronGeometry(1, 1),
		new MeshBasicMaterial(),
		fixed.length + 24,
	);
	dots.name = "grains";
	dots.frustumCulled = false;
	const matrix = new Matrix4(),
		point = new Vector3();
	function dot(p: Vector3, colour: Color, size: number, tall = 1) {
		if (size <= 0) return;
		dots.setMatrixAt(
			dots.count,
			matrix.makeScale(size, size * tall, size).setPosition(p),
		);
		dots.setColorAt(dots.count++, colour);
	}
	function along(way: Vector3[], u: number) {
		const k = clamp(u) * (way.length - 1);
		const i = Math.min(way.length - 2, Math.floor(k));
		return point.lerpVectors(way[i]!, way[i + 1]!, k - i);
	}
	function set(seconds: number) {
		dots.count = 0;
		for (const year of summers.keys()) {
			const t = seconds - spring(year);
			for (let i = 0; i < 2; i++) {
				const u = (t - 0.05 - 0.3 * i) / 0.45;
				if (u >= 0 && u < 1)
					dot(
						point.set(i ? 0.14 : -0.14, 0.96 - 0.96 * u * u, 0.116),
						water,
						0.037,
						1.65,
					);
			}
		}
		for (const [k, at] of starts.entries()) {
			const t = seconds - at;
			if (t < 0 || t > 1.76) continue;
			const routes = rounds[k] ?? last;
			if (!routes?.length) continue;
			for (const [i, { far, way }] of routes.entries()) {
				const dt = t - 0.03 * i;
				if (dt >= 0 && dt < 1.5) {
					if (dt < 0.95)
						dot(
							point.lerpVectors(far, way[0]!, (dt / 0.95) ** 1.6),
							air,
							0.066 - 0.022 * dt,
						);
					else
						dot(
							along(way, (dt - 0.95) / 0.55),
							air,
							0.045 * (1 - smooth(1.32, 1.5, dt)),
						);
				}
			}
			if (t >= 0.2 && t < 1.15)
				dot(along(routes[0]!.way, 1 - (t - 0.2) / 0.95), water, 0.04);
		}
		fixed.forEach((p, i) => {
			const blue = i % 2 === 1;
			const t = seconds - (blue ? 10.5 : 9.7);
			if (t > 0) dot(p, blue ? water : air, 0.034 * smooth(0, 0.18, t));
		});
		dots.instanceMatrix.needsUpdate = true;
		if (dots.instanceColor) dots.instanceColor.needsUpdate = true;
		dots.boundingBox = null;
	}
	return {
		dots,
		set,
		dispose() {
			dots.geometry.dispose();
			dots.material.dispose();
			dots.dispose();
		},
	};
}
