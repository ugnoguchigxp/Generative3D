import {
	Box3,
	Ray,
	BufferGeometry,
	BufferAttribute,
	Color,
	Group,
	Mesh,
	MeshStandardMaterial,
	Quaternion,
	Vector3,
	type Object3D,
} from "three";
import type { Rocket, Unit, Surface, Body } from "../../algorithms/rocket";

export function drawRocket(model: Rocket) {
	const root = new Group();
	root.name = "rocket";
	const frames = new Map<string, Group>(),
		surfaces = new Map<Surface, BufferGeometry>(),
		materials = new Map<string, MeshStandardMaterial>();
	for (const u of model.units) {
		const frame = new Group();
		frame.name = u.name;
		frame.position.fromArray(u.point);
		frame.rotation.y = u.yaw;
		frame.userData = { motion: u.motion, mounts: u.mounts, outlet: u.outlet };
		for (const surface of u.surfaces) {
			const { paint, shape, finish } = surface;
			let buffer = surfaces.get(surface);
			if (!buffer) {
				buffer = new BufferGeometry();
				buffer.setAttribute("position", new BufferAttribute(shape.position, 3));
				buffer.setAttribute("normal", new BufferAttribute(shape.normal, 3));
				buffer.setIndex(new BufferAttribute(shape.index, 1));
				surfaces.set(surface, buffer);
			}
			const key = JSON.stringify([paint, finish]);
			let material = materials.get(key);
			if (!material) {
				const [r, g, b, metalness, roughness] = finish;
				material = new MeshStandardMaterial({
					color: new Color(r, g, b),
					metalness,
					roughness,
				});
				material.name = paint;
				materials.set(key, material);
			}
			frame.add(new Mesh(buffer, material));
		}
		frames.set(u.name, frame);
		const parent = u.parent ? frames.get(u.parent)! : root;
		parent.add(frame);
	}
	return root;
}
export function disposeRocket(root: Object3D) {
	const buffers = new Set<BufferGeometry>(),
		paints = new Set<MeshStandardMaterial>();
	root.traverse((part) => {
		if (part instanceof Mesh) {
			buffers.add(part.geometry);
			for (const m of [part.material].flat()) paints.add(m);
		}
	});
	for (const item of [...buffers, ...paints]) item.dispose();
}
type Setting =
	| number
	| {
			open?: number;
			scale?: readonly [number, number, number];
			offset?: readonly [number, number, number];
			rotation?: readonly [number, number, number, number];
			detached?: boolean;
	  };
// Capture the assembled pose once. Works on either drawRocket or a freshly loaded GLB.
export function controlRocket(root: Object3D) {
	const frames = new Map<
		string,
		{
			part: Object3D;
			home: Vector3;
			size: Vector3;
			start: Quaternion;
			motion: Unit["motion"];
			absolute: Vector3;
			orientation: Quaternion;
		}
	>();
	root.updateWorldMatrix(true, true);
	const inverse = root.matrixWorld.clone().invert();
	root.traverse((part) => {
		if (part === root || !part.name || !("mounts" in part.userData)) return;
		const absolute = new Vector3(),
			orientation = new Quaternion();
		inverse
			.clone()
			.multiply(part.matrixWorld)
			.decompose(absolute, orientation, new Vector3());
		frames.set(part.name, {
			part,
			home: part.position.clone(),
			size: part.scale.clone(),
			start: part.quaternion.clone(),
			motion: part.userData.motion,
			absolute,
			orientation,
		});
	});
	function pose(settings: Record<string, Setting> = {}) {
		const openings = new Map<Object3D, number>();
		for (const name of Object.keys(settings))
			if (!frames.has(name))
				throw new RangeError("missing rocket node " + name);
		for (const [
			name,
			{ part, home, size, start, motion, absolute, orientation },
		] of frames) {
			const value =
				settings[name] ??
				(motion?.follow ? openings.get(part.parent!) : 0) ??
				0;
			const {
				open = 0,
				scale,
				offset,
				rotation,
				detached,
			} = typeof value === "number" ? { open: value } : value;
			if (!(open >= 0 && open <= 1))
				throw new RangeError(name + " opening must be 0 to 1");
			openings.set(part, open);
			// Blend two reference frames analytically, so seeking needs no release history.
			const free =
				detached === undefined
					? motion?.independent
						? open * open * (3 - 2 * open)
						: 0
					: Number(detached);
			part.position.copy(home);
			part.scale.copy(size);
			if (scale) part.scale.multiply(new Vector3(...scale));
			part.quaternion.copy(start);
			const rotationToParent = new Quaternion();
			if (free) {
				const parent = part.parent!;
				parent.updateWorldMatrix(true, false);
				const relative = parent.matrixWorld
					.clone()
					.invert()
					.multiply(root.matrixWorld);
				part.position.lerp(absolute.clone().applyMatrix4(relative), free);
				const q = new Quaternion().setFromRotationMatrix(
					relative.extractRotation(relative),
				);
				rotationToParent.slerp(q, free);
				part.quaternion.slerp(q.multiply(orientation), free);
			}
			if (motion?.slide)
				part.position.addScaledVector(
					inFrame(new Vector3(...motion.slide)),
					open,
				);
			if (offset) part.position.add(inFrame(new Vector3(...offset)));
			function inFrame(v: Vector3) {
				return v.applyQuaternion(rotationToParent);
			}
			if (motion?.hinge)
				part.quaternion.multiply(
					new Quaternion().setFromAxisAngle(
						new Vector3(...motion.hinge),
						open * motion.turn!,
					),
				);
			if (motion?.brace && open !== 0) {
				const pivot = frames.get(part.parent!.name)!;
				const base = home
					.clone()
					.applyQuaternion(pivot.start)
					.applyQuaternion(pivot.part.quaternion.clone().invert());
				const reach = new Vector3(...motion.brace.end).sub(base);
				const length = new Vector3(...motion.brace.end).distanceTo(home);
				const travel = (reach.length() - length) * motion.brace.fraction;
				reach.normalize();
				part.position.copy(base).addScaledVector(reach, travel);
				part.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), reach);
			}
			if (rotation)
				part.quaternion.multiply(new Quaternion(...rotation).normalize());
		}
		root.updateWorldMatrix(true, true);
	}
	return {
		pose,
		names: [...frames.keys()],
		joints: [...frames]
			.filter(([, u]) => u.motion && !u.motion.follow)
			.map(([name]) => name),
	};
}

/** An untextured rigid GLB part, metres, already upright. Keep the hinges, sockets and pivots. */
export function rocketPart(root: Object3D): Body {
	const children: Unit[] = [],
		seen = new Set<string>(),
		shared = new Map<BufferGeometry, Map<MeshStandardMaterial, Surface[]>>();
	function read(part: Object3D, parent: string | null) {
		// GLTFLoader repeats the names of primitive meshes inside instances.
		const name =
			part instanceof Mesh && !("mounts" in part.userData)
				? "primitive-" + children.length
				: part.name || "piece-" + children.length;
		if (seen.has(name)) throw new RangeError("duplicate GLB part " + name);
		seen.add(name);
		const q = part.quaternion;
		if (
			Math.abs(q.x) + Math.abs(q.z) > 1e-6 ||
			!part.scale.equals(new Vector3(1, 1, 1))
		)
			throw new RangeError(name + " must have unit scale and only yaw");
		let surfaces: Surface[] = [];
		if (part instanceof Mesh) {
			const g = part.geometry as BufferGeometry,
				m = part.material;
			if (
				!(m instanceof MeshStandardMaterial) ||
				m.map ||
				m.normalMap ||
				m.transparent ||
				m.vertexColors ||
				part.morphTargetInfluences ||
				"isSkinnedMesh" in part
			)
				throw new RangeError(name + " requires rigid untextured PBR");
			const cache = shared.get(g) ?? new Map<MeshStandardMaterial, Surface[]>();
			const attr = (key: string) => {
				const a = g.getAttribute(key);
				if (!a || a.itemSize !== 3)
					throw new RangeError(name + " missing " + key);
				return Float32Array.from({ length: a.count * 3 }, (_, i) =>
					a.getComponent(Math.floor(i / 3), i % 3),
				);
			};
			const { r, g: green, b } = m.color;
			surfaces = cache.get(m) ?? [
				{
					paint: m.name || "base",
					finish: [r, green, b, m.metalness, m.roughness],
					shape: {
						position: attr("position"),
						normal: attr("normal"),
						index: g.index
							? Uint32Array.from(g.index.array)
							: Uint32Array.from(
									{ length: g.getAttribute("position").count },
									(_, i) => i,
								),
						extra: {},
					},
				},
			];
			cache.set(m, surfaces);
			shared.set(g, cache);
		}
		children.push({
			name,
			parent,
			point: part.position.toArray(),
			yaw: 2 * Math.atan2(q.y, q.w),
			surfaces,
			mounts: part.userData.mounts ?? {},
			motion: part.userData.motion,
			outlet: part.userData.outlet,
		});
		for (const child of part.children) read(child, name);
	}
	read(root, null);
	if (!shared.size) throw new RangeError("empty GLB part");
	return { surfaces: [], children, mounts: root.userData.mounts ?? {} };
}

type Face = { a: Vector3; b: Vector3; c: Vector3; bounds: Box3 };
type Piece = { bounds: Box3; faces?: Face[]; mesh: Mesh };
function pieces(root: Object3D, id: string) {
	const node = root.getObjectByName(id);
	if (!node) throw new RangeError("missing rocket node " + id);
	const result: Piece[] = [];
	node.traverse((child) => {
		if (!(child instanceof Mesh)) return;
		if (!child.geometry.boundingBox) child.geometry.computeBoundingBox();
		result.push({
			mesh: child,
			bounds: child.geometry
				.boundingBox!.clone()
				.applyMatrix4(child.matrixWorld),
		});
	});
	return result;
}
function faces(piece: Piece) {
	if (piece.faces) return piece.faces;
	const g = piece.mesh.geometry,
		p = g.getAttribute("position");
	const points = Array.from({ length: p.count }, (_, i) =>
		new Vector3()
			.fromBufferAttribute(p, i)
			.applyMatrix4(piece.mesh.matrixWorld),
	);
	const get = (i: number) => points[g.index ? g.index.getX(i) : i]!;
	const result: Face[] = [];
	for (let i = 0; i < (g.index?.count ?? p.count); i += 3) {
		const a = get(i),
			b = get(i + 1),
			c = get(i + 2);
		result.push({ a, b, c, bounds: new Box3().setFromPoints([a, b, c]) });
	}
	piece.faces = result;
	return result;
}
// A segment must cross the other face, not merely end on it. Coplanar joints are allowed.
function crossing(x: Piece, y: Piece) {
	if (!x.bounds.intersectsBox(y.bounds)) return false;
	const region = x.bounds.clone().intersect(y.bounds);
	const ray = new Ray(),
		hit = new Vector3();
	function edge(p: Vector3, q: Vector3, t: Face) {
		ray.origin.copy(p);
		const d = ray.direction.subVectors(q, p).length();
		if (!d) return false;
		ray.direction.multiplyScalar(1 / d);
		if (!ray.intersectTriangle(t.a, t.b, t.c, false, hit)) return false;
		const fraction = hit.distanceTo(p) / d;
		return fraction > 1e-6 && fraction < 1 - 1e-6;
	}
	const cuts = (u: Face, v: Face) =>
		edge(u.a, u.b, v) || edge(u.b, u.c, v) || edge(u.c, u.a, v);
	const sorted = (p: Piece) =>
		faces(p)
			.filter((f) => f.bounds.intersectsBox(region))
			.sort((a, b) => a.bounds.min.y - b.bounds.min.y);
	const right = sorted(y);
	let start = 0;
	for (const f of sorted(x)) {
		while (start < right.length && right[start]!.bounds.max.y < f.bounds.min.y)
			start++;
		for (let j = start; j < right.length; j++) {
			const g = right[j]!;
			if (g.bounds.min.y > f.bounds.max.y) break;
			if (f.bounds.intersectsBox(g.bounds) && (cuts(f, g) || cuts(g, f)))
				return true;
		}
	}
	return false;
}
/** On-demand inspection of named pairs at the current pose, including their subassemblies. */
export function rocketContacts(
	root: Object3D,
	pairs: readonly (readonly [string, string])[],
) {
	root.updateWorldMatrix(true, true);
	const cache = new Map<string, Piece[]>();
	function read(id: string) {
		if (!cache.has(id)) cache.set(id, pieces(root, id));
		return cache.get(id)!;
	}
	return pairs.filter(([a, b]) => {
		const left = read(a),
			right = read(b);
		return left.some((x) =>
			right.some((y) => x.mesh !== y.mesh && crossing(x, y)),
		);
	});
}
