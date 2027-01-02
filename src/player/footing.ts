/**
 * The shade under a thing goes by what is seen of it now: its bulks are said of it as it was measured, but parts of it
 * may stand off to one side, fall over, go out of sight, or lie flat on a table.
 */
import {
	Box3,
	type BufferGeometry,
	InstancedMesh,
	Matrix4,
	Mesh,
	type Object3D,
	SkinnedMesh,
	Vector3,
} from "three";
import type { Bulk } from "./drawn";

/** Of a geometry: what it takes up, how much surface it has, and where the middle of that is. */
type Shape = {
	version: number;
	from: number;
	to: number;
	box: Box3;
	area: number;
	middle: Vector3;
};
const shapes = new WeakMap<BufferGeometry, Shape>();

function shapeOf(geometry: BufferGeometry): Shape | undefined {
	const position = geometry.getAttribute("position");
	if (!position) return undefined;
	const version =
		"version" in position ? position.version : position.data.version;
	const { index, drawRange } = geometry;
	// (What is drawn anew for each picture has room for more than it draws of it.)
	const from = drawRange.start;
	const to = Math.min(index?.count ?? position.count, from + drawRange.count);
	const known = shapes.get(geometry);
	if (known?.version === version && known.from === from && known.to === to)
		return known;
	const box = new Box3();
	const corners = [new Vector3(), new Vector3(), new Vector3()] as const;
	const [a, b, c] = corners;
	const [side, other] = [new Vector3(), new Vector3()];
	const middle = new Vector3();
	let area = 0;
	for (let i = from; i + 2 < to; i += 3) {
		corners.forEach((corner, k) => {
			box.expandByPoint(
				corner.fromBufferAttribute(position, index?.getX(i + k) ?? i + k),
			);
		});
		const own =
			side.subVectors(b, a).cross(other.subVectors(c, a)).length() / 2;
		area += own;
		middle.addScaledVector(a, own / 3).addScaledVector(b, own / 3);
		middle.addScaledVector(c, own / 3);
	}
	if (area > 0) middle.divideScalar(area);
	const shape = { version, from, to, box, area, middle };
	shapes.set(geometry, shape);
	return shape;
}

/**
 * What is seen of a thing, in its own places: nothing of it is an empty box. It stands on `foot`, that of the piece
 * with the most surface (a quill that lies over an edge hangs lower), and `high` over that is the middle of all its
 * surface. Nothing is said of what bends or is drawn many times over.
 */
function seenOf(object: Object3D) {
	const box = new Box3();
	const own = new Box3();
	const at = new Vector3();
	let [area, height, most, foot, unsure] = [0, 0, 0, 0, false];
	const walk = (node: Object3D, into: Matrix4) => {
		if (node instanceof SkinnedMesh || node instanceof InstancedMesh)
			unsure = true;
		else if (
			node instanceof Mesh &&
			[node.material]
				.flat()
				.some(
					(it) =>
						it.visible &&
						it.colorWrite &&
						!(it.transparent && it.opacity === 0),
				)
		) {
			if (node.geometry.morphAttributes.position) unsure = true;
			const shape = shapeOf(node.geometry);
			if (shape && !shape.box.isEmpty()) {
				box.union(own.copy(shape.box).applyMatrix4(into));
				const much = shape.area * Math.abs(into.determinant()) ** (2 / 3);
				area += much;
				height += much * at.copy(shape.middle).applyMatrix4(into).y;
				if (much > most) [most, foot] = [much, own.min.y];
			}
		}
		for (const child of node.children) {
			if (!child.visible) continue;
			if (child.matrixAutoUpdate) child.updateMatrix();
			walk(child, new Matrix4().multiplyMatrices(into, child.matrix));
		}
	};
	walk(object, new Matrix4());
	if (unsure) return undefined;
	const high = area > 0 ? height / area - foot : Number.POSITIVE_INFINITY;
	return { box, foot, high };
}

/** So much further toward the middle of what is seen as a bulk goes, for each metre that it is beside all of it. */
const DRAWN_IN = 3;
/** Metres along one way that bring a bulk whose middle is at `at` under what is seen from `from` to `to`. */
function over(at: number, from: number, to: number) {
	const beside = Math.max(from - at, at - to, 0);
	const toward = (from + to) / 2 - at;
	return (
		Math.sign(toward) *
		Math.min(Math.abs(toward), DRAWN_IN * Math.max(0, beside))
	);
}

/** Metres over a bulk's underside from which on all that is seen counts as lifted off. */
const OFF = 0.1;
/** What has the middle of its surface no higher than this over its foot lies flat; from the second on it does not. */
const FLAT = [0.04, 0.08] as const;

/** The bulks of a thing, in its own places, moved to where what is seen of it now is; its foot is `lies` under its middle. */
export function footed(
	object: Object3D,
	bulks: readonly Bulk[],
	lies: number,
): readonly Bulk[] {
	if (!bulks.length) return bulks;
	const seen = seenOf(object);
	if (!seen) return bulks;
	const { box, foot, high } = seen;
	if (box.isEmpty()) return [];
	// (Of what is tipped over in a hand or otherwise, its own ways are not those of the ground.)
	const [x, y, z] = object.matrix.elements.slice(4, 7) as [
		number,
		number,
		number,
	];
	if (y < 0.9 * Math.hypot(x, y, z)) return bulks;
	const wide = Math.max(box.max.x - box.min.x, box.max.z - box.min.z) / 2;
	const flat = Math.min(1, Math.max(0, (FLAT[1] - high) / (FLAT[1] - FLAT[0])));
	return bulks.map(({ from, to, round, ...rest }) => {
		const dx = over((from[0] + to[0]) / 2, box.min.x, box.max.x);
		const dz = over((from[2] + to[2]) / 2, box.min.z, box.max.z);
		let thick = Math.min(round, Math.max(wide, 0.01));
		const low = Math.min(from[1], to[1]);
		// (The bulk of what is low and wide goes down into the ground.)
		let up = Math.max(0, box.min.y - Math.max(low - round, -lies) - OFF);
		// (A flat thing keeps light from hardly anything: its bulk sinks to it, and stays on the table that it is on.)
		const sunk = flat * Math.max(0, low + up - foot - Math.max(high, 0.005));
		up -= sunk;
		if (sunk > 0)
			thick = Math.min(thick, 1.9 * Math.max(low + up - foot, 0.005));
		return {
			...rest,
			from: [from[0] + dx, from[1] + up, from[2] + dz] as const,
			to: [to[0] + dx, to[1] + up, to[2] + dz] as const,
			round: thick,
		};
	});
}
