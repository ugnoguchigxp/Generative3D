import {
	BufferGeometry,
	Float32BufferAttribute,
	Mesh,
	Vector3,
	type Material,
} from "three";
import { original } from "../../algorithms/boat/originals";
import type { Surface } from "../../algorithms/boat/paint";
import {
	equipment,
	type Fitting,
	type Gear,
} from "../../algorithms/boat/equipment";
import type { Piece } from "../../algorithms/boat/shaped";

/** All hulls and fittings use the same vertex layout, with positions in metres. */
function geometryOf({ position, normal, tint, index }: Surface) {
	const geometry = new BufferGeometry();
	geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
	geometry.setAttribute("normal", new Float32BufferAttribute(normal, 3));
	geometry.setAttribute("color", new Float32BufferAttribute(tint, 3));
	geometry.setIndex(index);
	return geometry;
}
function fitting(key: Gear) {
	const { base, turn } = original(key);
	return { base: geometryOf(base), turn: geometryOf(turn) };
}
type Stock = ReturnType<typeof fitting> & { users: number };
const stores = new WeakMap<object, Map<Gear, Stock>>();
/** Share the two buffers across the owner's stages and wreck sections, not their poses. */
function keep(owner: object, key: Gear, make: typeof fitting) {
	const stock = stores.get(owner) ?? new Map<Gear, Stock>();
	stores.set(owner, stock);
	let entry = stock.get(key);
	if (!entry) {
		entry = { ...make(key), users: 0 };
		stock.set(key, entry);
	}
	entry.users++;
	const held = entry;
	return {
		held,
		release() {
			if (--held.users === 0) {
				stock.delete(key);
				held.base.dispose();
				held.turn.dispose();
			}
		},
	};
}
export function mounted(
	owner: object,
	material: Material,
	fittings: readonly Fitting[],
	draught: number,
	make = fitting,
) {
	const meshes: Mesh[] = [];
	const used = new Map<Gear, ReturnType<typeof keep>>();
	const joints = fittings.map((f) => {
		const lease = used.get(f.gear) ?? keep(owner, f.gear, make);
		used.set(f.gear, lease);
		const base = new Mesh(lease.held.base, material),
			turn = new Mesh(lease.held.turn, material);
		const { axis, pivot } = equipment[f.gear];
		base.name = f.id;
		turn.name = f.id + "/turn";
		base.position.set(...f.at);
		base.position.y -= draught;
		base.rotation.y = f.yaw;
		turn.position
			.fromArray(pivot)
			.applyQuaternion(base.quaternion)
			.add(base.position);
		meshes.push(base, turn);
		const local = new Vector3(...axis);
		const set = (angle: number) =>
			turn.quaternion
				.setFromAxisAngle(local, angle)
				.premultiply(base.quaternion);
		set(f.angle);
		return { f, set };
	});
	let gone = false;
	return {
		meshes,
		joints,
		dispose() {
			if (gone) return;
			gone = true;
			for (const lease of used.values()) lease.release();
		},
	};
}
export function made(
	pieces: readonly Piece[],
	material: Material,
	draught: number,
) {
	const seen = new Map<Piece["surface"], BufferGeometry>();
	const meshes = pieces.map(({ id, at, surface }) => {
		let geometry = seen.get(surface);
		if (!geometry) {
			geometry = geometryOf(surface);
			seen.set(surface, geometry);
		}
		const mesh = new Mesh(geometry, material);
		mesh.position.set(...at);
		mesh.position.y -= draught;
		mesh.name = id;
		return mesh;
	});
	const wheels = pieces.flatMap(({ axis }, i) =>
		axis ? [{ mesh: meshes[i]!, axis: new Vector3(...axis) }] : [],
	);
	return {
		meshes,
		rotate(angle: number) {
			for (const { mesh, axis } of wheels)
				mesh.quaternion.setFromAxisAngle(axis, angle);
		},
		dispose() {
			for (const geometry of seen.values()) geometry.dispose();
		},
	};
}
