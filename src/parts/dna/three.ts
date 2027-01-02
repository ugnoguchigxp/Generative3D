/** Shared DNA geometry for films and the theater's screens. */
import {
	Color,
	CylinderGeometry,
	Group,
	InstancedMesh,
	type Material,
	MeshStandardMaterial,
	Object3D,
	SphereGeometry,
	Vector3,
} from "three";
import { dna, type DnaPose, type DnaSize } from "../../algorithms/dna";

export const baseColors = {
	A: "#efb961",
	T: "#7acdc6",
	G: "#e78e83",
	C: "#a9a9e1",
};
const rails = ["#e0bf82", "#74bdba"];
type Point = readonly [number, number, number];
type Drawing = {
	ball(point: Point, radius: number, color: string): void;
	rod(from: Point, to: Point, radius: number, color: string): void;
};

/** Draw into an existing pool of rods and spheres or into the two batches below. */
export function drawDna(
	model: ReturnType<typeof dna>,
	pose: DnaPose,
	draw: Drawing,
) {
	const { radius: r } = model;
	for (const [side, strand] of model.at(pose).entries()) {
		const metal = rails[side]!;
		let previous: Point | undefined;
		for (const { base, rail, bead, tip } of strand) {
			if (previous) draw.rod(previous, rail, r * 0.07, metal);
			draw.ball(rail, r * 0.095, metal);
			draw.rod(rail, tip, r * 0.052, baseColors[base]);
			draw.ball(bead, r * 0.103, baseColors[base]);
			previous = rail;
		}
	}
}

/** The axis is +x. Pose is absolute so that a cut may be entered at any frame. */
export function dnaModel(
	values: DnaSize = {},
	seed = 0,
	material: Material = new MeshStandardMaterial({ roughness: 0.43 }),
) {
	const model = dna(values, seed);
	const object = new Group();
	const count = model.bases.length * 4;
	const balls = new InstancedMesh(
		new SphereGeometry(1, 16, 10),
		material,
		count,
	);
	const rods = new InstancedMesh(
		new CylinderGeometry(1, 1, 1, 14),
		material,
		count - 2,
	);
	object.add(balls, rods);
	const piece = new Object3D(),
		up = new Vector3(0, 1, 0),
		way = new Vector3();
	const ink = new Color();
	let ball = 0,
		rod = 0,
		painted = false;
	const draw: Drawing = {
		ball(point, r, color) {
			piece.position.set(...point);
			piece.scale.setScalar(r);
			piece.quaternion.identity();
			piece.updateMatrix();
			if (!painted) balls.setColorAt(ball, ink.set(color));
			balls.setMatrixAt(ball++, piece.matrix);
		},
		rod(a, b, r, color) {
			piece.position.set(...a);
			way.set(...b).sub(piece.position);
			piece.position.addScaledVector(way, 0.5);
			piece.scale.set(r, way.length(), r);
			piece.quaternion.setFromUnitVectors(up, way.normalize());
			piece.updateMatrix();
			if (!painted) rods.setColorAt(rod, ink.set(color));
			rods.setMatrixAt(rod++, piece.matrix);
		},
	};
	function pose(values: DnaPose = {}) {
		ball = rod = 0;
		drawDna(model, values, draw);
		for (const batch of [balls, rods]) {
			batch.instanceMatrix.needsUpdate = true;
			batch.boundingSphere = null;
			batch.boundingBox = null;
		}
	}
	pose();
	painted = true;
	return {
		object,
		bases: model.bases,
		pose,
		dispose() {
			for (const batch of [balls, rods]) {
				batch.geometry.dispose();
				batch.dispose();
			}
			material.dispose();
		},
	};
}
