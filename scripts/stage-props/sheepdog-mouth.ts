/** Fits the dark inside of the mouth to the lips in the seated and barking poses. */
import {
	BufferAttribute,
	BufferGeometry,
	DoubleSide,
	type Matrix4,
	Mesh,
	MeshBasicMaterial,
	Raycaster,
	Vector3,
} from "three";
import type { MadeAnimal } from "../../src/animals/animal";

export function sheepdogMouth(
	dog: MadeAnimal,
	barked: Float32Array,
	nose: Vector3,
	head: Matrix4,
	jaw: Matrix4,
) {
	const closed = new BufferGeometry().setAttribute(
		"position",
		new BufferAttribute(dog.at, 3),
	);
	const faces: number[] = [];
	for (let i = 0; i < dog.skin.length; i += 3) {
		const v = dog.skin[i]!;
		if (dog.anat[5 * v + 3] === 1 && dog.anat[5 * v]! >= 0.83)
			faces.push(v, dog.skin[i + 1]!, dog.skin[i + 2]!);
	}
	closed.setIndex(faces);
	const unturn = head.clone().invert();
	const opened = new BufferGeometry()
		.setAttribute("position", new BufferAttribute(barked.slice(), 3))
		.setIndex(faces)
		.applyMatrix4(unturn);
	const material = new MeshBasicMaterial({ side: DoubleSide });
	const still = new Mesh(closed, material);
	const open = new Mesh(opened, material);
	const ray = new Raycaster(undefined, undefined, 0, 0.22);
	const middle = nose.z - 0.097;
	const projected = (mesh: Mesh, direction: Vector3, y: number) => {
		ray.ray.origin.set(0, y, middle).addScaledVector(direction, ray.far);
		ray.ray.direction.copy(direction).negate();
		const hit = ray.intersectObject(mesh)[0];
		if (!hit) throw new Error("The mouth no longer fits the dog's muzzle");
		return hit.point.addScaledVector(direction, 0.0012);
	};
	const gaps = 24;
	const rows = 4;
	const at: number[] = [];
	const posed: number[] = [];
	const indices: number[] = [];
	for (let i = 0; i <= gaps; i++) {
		const side = (2 * i) / gaps - 1;
		const turn = side * 1.91;
		const away = new Vector3(Math.sin(turn), 0, Math.cos(turn));
		const lip = nose.y - 0.034 + 0.011 * Math.abs(side) ** 3;
		const width = 0.3 + 0.7 * Math.cos((Math.PI / 2) * side);
		const low = lip - 0.0017 * width;
		const chin = projected(still, away, low)
			.applyMatrix4(jaw)
			.applyMatrix4(unturn);
		const gape = (low - chin.y) * Math.cos((Math.PI / 2) * side);
		for (let j = 0; j <= rows; j++) {
			const down = j / rows;
			const y = lip - down * (lip - low);
			at.push(...projected(still, away, y).toArray());
			posed.push(
				...projected(open, away, y - down * gape)
					.applyMatrix4(head)
					.toArray(),
			);
			if (i === gaps || j === rows) continue;
			const v = i * (rows + 1) + j;
			const across = v + rows + 1;
			indices.push(v, v + 1, across, across, v + 1, across + 1);
		}
	}
	closed.dispose();
	opened.dispose();
	material.dispose();
	return {
		at: new Float32Array(at),
		barked: new Float32Array(posed),
		index: new Uint32Array(indices),
	};
}
