import {
	Color,
	IcosahedronGeometry,
	InstancedMesh,
	Matrix4,
	MeshStandardMaterial,
	Quaternion,
	Vector3,
} from "three";
import { randomOf } from "../../src/algorithms/random";
import { mix, smooth } from "../../src/algorithms/vector";
import { frameOf, type motion } from "./motion";
import type { mist } from "./gas";

export type Frost = {
	part: string;
	radius: number;
	band: readonly [number, number];
	arc?: readonly [number, number];
	start: number;
	end: number;
	patches?: number;
};
export function frost(
	path: ReturnType<typeof motion>,
	zone: Frost,
	seed: number,
) {
	const random = randomOf(seed, 18),
		part = path.find(zone.part);
	const {
		radius,
		band: [bottom, top],
		arc: [left, right] = [-Math.PI, Math.PI],
		start,
		end,
		patches = 72,
	} = zone;
	if (!(
		top > bottom &&
		radius > 0 &&
		right > left &&
		end > start &&
		Number.isInteger(patches) &&
		patches > 0
	))
		throw new RangeError("invalid frost");
	const mesh = new InstancedMesh(
		new IcosahedronGeometry(1),
		new MeshStandardMaterial({ color: 0xe2f6ff, roughness: 0.32 }),
		patches * 16,
	);
	mesh.name = "ice";
	mesh.frustumCulled = false;
	path.root.add(mesh);
	const size = Math.min(
		radius * 0.054,
		(top - bottom) * 0.075,
		(right - left) * radius * 0.1,
	);
	const groups = Array.from({ length: patches }, () => {
		const t = mix(start, end, random()),
			y = mix(bottom + size, top - size, random()),
			a = mix(left, right, random());
		const at = path.at(zone.part, t),
			before = path.at(zone.part, t - 0.001);
		const orientation = new Quaternion().setFromRotationMatrix(at);
		const chips = Array.from({ length: 16 }, () => {
			const phi = Math.max(
				left + size / radius,
				Math.min(right - size / radius, a + (random() - 0.5) * 0.37),
			);
			const angle = new Quaternion().setFromAxisAngle(
				new Vector3(0, 1, 0),
				phi,
			);
			const normal = new Vector3(Math.sin(phi), 0, Math.cos(phi));
			const point = normal.clone().multiplyScalar(radius + size * 0.09);
			point.y = Math.min(
				top - size,
				Math.max(bottom + size, y + size * 6 * (random() - 0.5)),
			);
			const release = point.clone().applyMatrix4(at);
			const velocity = release
				.clone()
				.sub(point.clone().applyMatrix4(before))
				.multiplyScalar(1000);
			velocity.addScaledVector(
				normal.applyQuaternion(orientation),
				0.8 + 3 * random(),
			);
			velocity.y += random() - 0.5;
			const s = size * (0.11 + random() ** 2);
			const scale = new Vector3(s, s * (0.35 + 0.6 * random()), s * 0.094);
			const spin = new Vector3(
				random() - 0.5,
				random() - 0.5,
				random() - 0.5,
			).normalize();
			return {
				point,
				angle,
				release,
				velocity,
				scale,
				spin,
				speed: 4 + random() * 11,
				rotation: orientation.clone().multiply(angle),
			};
		});
		return { t, chips };
	});
	for (let i = 0; i < patches * 16; i++)
		mesh.setColorAt(i, new Color().setScalar(0.74 + 0.26 * random()));
	const p = new Vector3(),
		q = new Quaternion(),
		m = new Matrix4(),
		s = new Vector3();
	return {
		draw(t: number, cloud: ReturnType<typeof mist>) {
			const now = frameOf(part, path.root);
			let index = 0;
			for (const group of groups) {
				const dt = t - group.t;
				if (dt >= 3) continue;
				const drift = -Math.expm1(-0.54 * dt) / 0.54;
				for (const chip of group.chips) {
					if (dt <= 0)
						m.compose(chip.point, chip.angle, chip.scale).premultiply(now);
					else {
						p.copy(chip.release).addScaledVector(chip.velocity, drift);
						p.y -= (9.81 * (dt - drift)) / 0.54;
						q.setFromAxisAngle(chip.spin, chip.speed * dt).multiply(
							chip.rotation,
						);
						m.compose(
							p,
							q,
							s.copy(chip.scale).multiplyScalar(1 - smooth(2, 3, dt)),
						);
						if (chip === group.chips[0])
							cloud.puff(
								p,
								size * (1 + 3 * dt),
								0xe5f3ff,
								0.39 * smooth(0, 0.13, dt) * (1 - smooth(0.18, 0.9, dt)),
								group.t,
							);
					}
					mesh.setMatrixAt(index++, m);
				}
			}
			mesh.count = index;
			mesh.visible = index > 0;
			mesh.instanceMatrix.needsUpdate = true;
		},
		dispose() {
			mesh.removeFromParent();
			mesh.geometry.dispose();
			mesh.material.dispose();
			mesh.dispose();
		},
	};
}
