/**
 * A great dish on the ground, for talking with what flies among the planets: 34 m wide as built, on a round house, its
 * bowl held by ribs, and four legs to the small mirror in front. Shared by all films. Metres, y up.
 */
import * as T from "three";

export function dishAntenna({ wide = 34 }: { wide?: number } = {}) {
	const object = new T.Group();
	const k = wide / 34;
	const white = new T.MeshStandardMaterial({
		color: "#c9cbc8",
		roughness: 0.72,
		side: T.DoubleSide,
	});
	const steel = new T.MeshStandardMaterial({
		color: "#8b9296",
		roughness: 0.6,
	});
	const house = new T.MeshStandardMaterial({
		color: "#a9a69e",
		roughness: 0.9,
	});
	const put = (
		to: T.Object3D,
		shape: T.BufferGeometry,
		material: T.Material,
		at: readonly [number, number, number] = [0, 0, 0],
	) => {
		const it = new T.Mesh(shape, material);
		it.position.set(...at);
		it.castShadow = it.receiveShadow = true;
		to.add(it);
		return it;
	};
	const rod = (
		to: T.Object3D,
		a: readonly [number, number, number],
		b: readonly [number, number, number],
		r: number,
	) => {
		const [from, way] = [new T.Vector3(...a), new T.Vector3(...b)];
		way.sub(from);
		const it = put(to, new T.CylinderGeometry(r, r, way.length(), 8), steel);
		it.position.copy(from).addScaledVector(way, 0.5);
		it.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), way.normalize());
	};
	put(object, new T.CylinderGeometry(6.4, 7, 7, 40), house, [0, 3.5, 0]);
	const turning = new T.Group();
	turning.position.y = 7;
	object.add(turning);
	put(turning, new T.CylinderGeometry(6, 6, 1.2, 40), steel, [0, 0.6, 0]);
	for (const s of [-1, 1]) {
		rod(turning, [s * 5, 1, 3.4], [s * 4.4, 13, 0], 0.42);
		rod(turning, [s * 5, 1, -3.4], [s * 4.4, 13, 0], 0.42);
		rod(turning, [s * 5, 1, 3.4], [s * 5, 1, -3.4], 0.32);
	}
	const bowl = new T.Group();
	bowl.position.y = 13;
	turning.add(bowl);
	put(
		bowl,
		new T.CylinderGeometry(0.7, 0.7, 9.4, 16).rotateZ(Math.PI / 2),
		steel,
	);
	// It looks along +z. The focus is 0.38 of its width in front of its bottom.
	const [round, focus] = [17, 34 * 0.38];
	const deep = (r: number) => (r * r) / (4 * focus);
	const curve = Array.from(
		{ length: 25 },
		(_, i) => new T.Vector2((i / 24) * round, deep((i / 24) * round)),
	);
	put(
		bowl,
		new T.LatheGeometry(curve, 72).rotateX(Math.PI / 2),
		white,
		[0, 0, 3],
	);
	put(bowl, new T.TorusGeometry(round, 0.16, 8, 72), steel, [
		0,
		0,
		3 + deep(round),
	]);
	for (let i = 0; i < 16; i++) {
		const a = (i / 16) * 2 * Math.PI;
		const on = (r: number, z: number) =>
			[r * Math.cos(a), r * Math.sin(a), z] as const;
		rod(bowl, on(1.4, 0.4), on(round * 0.96, 2.6 + deep(round * 0.96)), 0.14);
		rod(bowl, on(1.4, -1.2), on(round * 0.6, 2.7 + deep(round * 0.6)), 0.12);
	}
	for (let i = 0; i < 4; i++) {
		const a = Math.PI / 4 + (i * Math.PI) / 2;
		rod(
			bowl,
			[10.6 * Math.cos(a), 10.6 * Math.sin(a), 3 + deep(10.6)],
			[1.4 * Math.cos(a), 1.4 * Math.sin(a), 3 + focus * 0.9],
			0.16,
		);
	}
	put(
		bowl,
		new T.CylinderGeometry(1.9, 1.5, 0.7, 24).rotateX(Math.PI / 2),
		white,
		[0, 0, 3 + focus * 0.92],
	);
	put(
		bowl,
		new T.CylinderGeometry(0.9, 1.7, 4, 24).rotateX(Math.PI / 2),
		white,
		[0, 0, 5],
	);
	object.scale.setScalar(k);
	return {
		object,
		/** The compass way it looks, 0 along +z and by more to +x, and how high, in radians. */
		aim(way: number, up: number) {
			turning.rotation.y = way;
			bowl.rotation.x = -up;
		},
		dispose() {
			object.traverse((it) => {
				if (it instanceof T.Mesh) it.geometry.dispose();
			});
			for (const it of [white, steel, house]) it.dispose();
			object.removeFromParent();
		},
	};
}
