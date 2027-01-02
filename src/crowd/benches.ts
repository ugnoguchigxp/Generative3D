import {
	BoxGeometry,
	InstancedMesh,
	Matrix4,
	MeshLambertMaterial,
	Vector3,
} from "three";

export const benchHeight = 0.44;
export const centre = 2.9;
export const arc = (42 * Math.PI) / 180;
export const radius = (row: number) => 3.1 + 0.62 * row;
export const level = (row: number) => 0.32 + 0.36 * row;

export function tierBenches(middle = 0) {
	const geo = new BoxGeometry(1, benchHeight, 0.295);
	const paint = new MeshLambertMaterial({ color: 0x594434 });
	const benches = new InstancedMesh(geo, paint, 32);
	const step = arc / 4;
	benches.name = "tier-benches";
	for (let row = 0; row < 4; row++) {
		const r = radius(row) + 0.465;
		for (let j = 0; j < 8; j++) {
			const a = (j - 3.5) * step;
			const d = r * Math.cos(step / 2);
			benches.setMatrixAt(
				row * 8 + j,
				new Matrix4()
					.makeRotationY(-a)
					.scale(new Vector3(2 * r * Math.sin(step / 2), 1, 1))
					.setPosition(
						d * Math.sin(a),
						level(row) + benchHeight / 2 - middle,
						centre - d * Math.cos(a),
					),
			);
		}
	}
	return benches;
}
