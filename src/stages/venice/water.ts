import {
	Box3,
	BufferGeometry,
	Float32BufferAttribute,
	Frustum,
	Matrix4,
	Vector3,
	type PerspectiveCamera,
} from "three";
import { canalShift, sectionHalf } from "../../algorithms/venice/plan";
import type { Section } from "../../algorithms/venice/sections";
import type { Placement } from "../../places/venice/street";

/** The quays stand above tide. Off-screen canals need no second rendering of the town for a reflection. */
export function waterIn(
	blocks: { t: Section; put: Placement }[],
	level: number,
) {
	const geometry = new BufferGeometry();
	const positions: number[] = [],
		indices: number[] = [],
		water: number[] = [];
	const bounds: Box3[] = [];
	for (const { t, put } of blocks) {
		const c = Math.cos(put.turn),
			s = Math.sin(put.turn);
		function reach(
			left: number,
			right: number,
			from: number,
			to: number,
			across = false,
		) {
			const box = new Box3();
			const k = positions.length / 3;
			for (const side of [left, right])
				for (const z of [from, to]) {
					const x = side + canalShift(t, z);
					const p = new Vector3(
						put.x + c * x + s * z,
						level,
						put.z - s * x + c * z,
					);
					box.expandByPoint(p);
					positions.push(p.x, p.y, p.z);
					water.push(
						2,
						across ? 0.18 * c : -0.28 * s,
						across ? -0.18 * s : -0.28 * c,
						0,
					);
				}
			bounds.push(box);
			indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
		}
		const cuts = [-sectionHalf, -20, 20, sectionHalf];
		for (let i = 1; i < cuts.length; i++)
			reach(-t.r, t.r, cuts[i - 1]!, cuts[i]!);
		for (const b of t.bridges)
			if (!b.across) reach(t.r, t.r + 53, b.z - b.half, b.z + b.half, true);
	}
	geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
	geometry.setAttribute("aWater", new Float32BufferAttribute(water, 4));
	geometry.setIndex(indices);
	const frustum = new Frustum(),
		matrix = new Matrix4();
	return {
		geometry,
		visible(camera: PerspectiveCamera) {
			frustum.setFromProjectionMatrix(
				matrix.multiplyMatrices(
					camera.projectionMatrix,
					camera.matrixWorldInverse,
				),
			);
			return bounds.some((b) => frustum.intersectsBox(b));
		},
	};
}
