/** A tree that can be shown part way through growth. The larger stands use the static meshes
 * in mesh.ts. This drawing has just one skeleton, including when its leaves are down. */
import {
	BufferAttribute,
	BufferGeometry,
	Color,
	Mesh,
	DoubleSide,
	Group,
	InstancedMesh,
	Matrix4,
	MeshLambertMaterial,
	Quaternion,
	Vector3,
} from "three";
import { add, clamp, cross, mix, smooth, sub, unit, type V } from "../vector";
import { growth, tipsAt, type Growth } from "./growth";
import { grow } from "./grow";
import { leafed } from "./mesh";
import { createRandom } from "../backdrop-gl";
import { leafySprig, type Leafy, type Sprig } from "./sprigs";
import { sprigForm } from "./sprig-forms";
import type { Species } from "./kinds";

type Shoot = {
	node: number;
	dir: V;
	face: V;
	light: number;
	size: number;
	/** Temporary tips carry leaves only in this summer. */
	summer?: number;
};
export type Boughs = {
	tree: Growth;
	shoots: Shoot[];
	room: { long: number; wide: number };
	blade: Leafy;
	summers: readonly number[];
};
/** Breadth and depth constrain the branch axes. The cross sections and leaf blades keep their shape. */
export function boughs(
	kind: Species,
	blade: Leafy,
	span: V,
	summers: readonly number[] = [],
): Boughs {
	const { habit, seed, foliage } = kind;
	const source = grow(habit, seed);
	const { sprays: cards } = leafed(
		source,
		habit,
		foliage,
		kind.falling,
		createRandom(seed + 77),
	);
	const ids = new Map(source.at.map((p, i) => [p, i]));
	const [x, y, z] = span.map(
		(size, k) =>
			size / Math.max(1e-6, ...source.at.map((p) => Math.abs(p[k]!))),
	) as [number, number, number];
	const at = source.at.map(([a, b, c]): V => [a * x, b * y, c * z]);
	const tree = growth({ ...source, at }, 1.45);
	const shoots: Shoot[] = cards.map(({ at, dir, face, light, size }) => ({
		node: ids.get(at)!,
		dir,
		face,
		light,
		size,
	}));
	const occupied = new Set(shoots.map((s) => s.node));
	for (const summer of summers) {
		for (const node of tipsAt(tree, summer)) {
			if (occupied.has(node)) continue;
			const dir = unit(sub(at[node]!, at[tree.parent[node]!]!));
			shoots.push({
				node,
				dir,
				face: [0, 0, 1],
				size: 1,
				light: 0.95,
				summer,
			});
		}
	}
	return {
		tree,
		shoots,
		summers,
		room: { long: foliage.long, wide: foliage.wide },
		blade,
	};
}

const up = new Vector3(0, 1, 0);
const vector = (p: V) => new Vector3(...p);
function instances(
	name: string,
	shape: BufferGeometry,
	colour: number,
	count: number,
) {
	const mesh = new InstancedMesh(
		shape,
		new MeshLambertMaterial({ color: colour, side: DoubleSide }),
		count,
	);
	mesh.name = name;
	mesh.castShadow = mesh.receiveShadow = true;
	// The first frame can have no instances, so its sphere cannot stand for a whole year.
	mesh.frustumCulled = false;
	return mesh;
}
function form(sprig: Sprig, long: number, blade: Leafy) {
	const data = sprigForm(
		sprig,
		long,
		blade,
		sprig.twigs.length ? "fine" : "plain",
	);
	const geometry = new BufferGeometry();
	geometry.setAttribute("position", new BufferAttribute(data.position, 3));
	const normals = new Float32Array(data.position.length);
	for (let i = 0; i < normals.length; i++)
		normals[i] = data.normal[4 * Math.floor(i / 3) + (i % 3)]! / 127;
	geometry.setAttribute("normal", new BufferAttribute(normals, 3));
	geometry.setIndex(new BufferAttribute(data.index, 1));
	return geometry;
}
export function bladeGeometry(blade: Leafy) {
	const at: V = [0, 0.5, 0];
	return form(
		{
			twigs: [],
			flowers: [],
			tufts: [],
			leaves: [
				{
					from: at,
					at,
					way: [0, 1, 0],
					facing: [0, 0, 1],
					long: 1,
					light: 1,
					due: 0,
				},
			],
		},
		1,
		blade,
	);
}

/** One cross-section per joint along the strongest continuation. A side branch starts
 * inside the fork on its own narrower collar. Only the tips and radii move. */
export function limbs(tree: Growth) {
	const { parent, at, radius } = tree;
	const onward = parent.map(() => -1);
	for (const [n, p] of parent.entries()) {
		if (p >= 0 && (onward[p]! < 0 || radius[n]! > radius[onward[p]!]!))
			onward[p] = n;
	}
	const sides = 10;
	function ring(direction: Vector3, previous?: Vector3[]) {
		const axis = direction.normalize();
		const first = previous?.[0]?.clone() ?? new Vector3(1, 0, 0);
		first.addScaledVector(axis, -axis.dot(first));
		if (first.lengthSq() < 1e-8) first.crossVectors(axis, up);
		first.normalize();
		const other = new Vector3().crossVectors(axis, first);
		return Array.from({ length: sides }, (_, i) => {
			const angle = (2 * Math.PI * i) / sides;
			return first
				.clone()
				.multiplyScalar(Math.cos(angle))
				.addScaledVector(other, Math.sin(angle));
		});
	}
	const rings: Vector3[][] = [];
	const stems = parent
		.flatMap((p, n) => {
			if (p < 0) return [];
			const start = vector(at[p]!);
			const dir = vector(at[n]!).sub(start);
			if (!dir.lengthSq()) return [];
			const joins = onward[p] === n;
			const from = joins && rings[p] ? rings[p] : ring(dir.clone());
			const next = onward[n]!;
			if (next >= 0)
				dir.normalize().add(vector(at[next]!).sub(vector(at[n]!)).normalize());
			const to = ring(dir, from);
			rings[n] = to;
			return [{ n, p, from, to, joins }];
		})
		.sort((a, b) => tree.reached[a.p]! - tree.reached[b.p]!);
	const geometry = new BufferGeometry();
	const position = new BufferAttribute(
		new Float32Array(stems.length * sides * 6),
		3,
	);
	const normal = new BufferAttribute(
		new Float32Array(position.array.length),
		3,
	);
	const colour = new BufferAttribute(
		new Float32Array(position.array.length),
		3,
	);
	const index: number[] = [];
	for (const [i, { from, to }] of stems.entries()) {
		const start = i * 2 * sides;
		for (let k = 0; k < sides; k++) {
			const a = start + k,
				b = start + ((k + 1) % sides);
			index.push(a, b, a + sides, b, b + sides, a + sides);
			const shade = 0.9 + 0.1 * Math.cos(k * 2.4);
			normal.setXYZ(a, ...from[k]!.toArray());
			normal.setXYZ(a + sides, ...to[k]!.toArray());
			colour.setXYZ(a, shade, shade, shade);
			colour.setXYZ(a + sides, shade, shade, shade);
		}
	}
	geometry.setAttribute("position", position);
	geometry.setAttribute("normal", normal);
	geometry.setAttribute("color", colour);
	geometry.setIndex(index);
	const mesh = new Mesh(
		geometry,
		new MeshLambertMaterial({
			color: 0x806047,
			vertexColors: true,
			side: DoubleSide,
		}),
	);
	mesh.name = "wood";
	mesh.frustumCulled = false;
	mesh.castShadow = mesh.receiveShadow = true;
	function put(i: number, centre: V, radial: Vector3[], r: number) {
		for (const [j, d] of radial.entries())
			position.setXYZ(
				i + j,
				centre[0] + d.x * r,
				centre[1] + d.y * r,
				centre[2] + d.z * r,
			);
	}
	return {
		mesh,
		dispose() {
			geometry.dispose();
			mesh.material.dispose();
		},
		set(u: number) {
			let visible = 0;
			for (const { n, p, from, to, joins } of stems) {
				const fraction = tree.fraction(n, u);
				if (fraction <= 0) break;
				const base = tree.thickness(p, u),
					r = tree.thickness(n, u);
				const collar = joins ? base : Math.min(base, r * 1.34);
				const i = visible++ * sides * 2;
				put(i, at[p]!, from, collar);
				put(i + sides, tree.tip(n, u), to, mix(collar, r, fraction));
			}
			position.array.fill(0, visible * sides * 6);
			position.needsUpdate = true;
			geometry.setDrawRange(0, visible * sides * 6);
			geometry.boundingBox = geometry.boundingSphere = null;
		},
	};
}
type LeafYear = {
	progress: number;
	/** Where this year's growth will stop. */
	summer: number;
	/** 0 to 1 through spring. */
	open: number;
	/** 0 to 1 through autumn and the fall to the ground. */
	autumn: number;
};
const fresh = new Color(0xb2c578),
	gold = new Color(0xe4ae4d),
	green = new Color(0x788f4d);
const forward = new Vector3(0, 0, 1);
function frame(dir: V, face: V) {
	const along = vector(dir);
	const right = vector(cross(dir, face));
	if (right.lengthSq() < 1e-8) right.crossVectors(along, up);
	if (right.lengthSq() < 1e-8) right.set(1, 0, 0);
	right.normalize();
	return new Matrix4().makeBasis(
		right,
		along,
		new Vector3().crossVectors(right, along),
	);
}

/** The twig origin is on its branch. A leaf rotates about its own stalk. */
export function growingTree({ tree, shoots, room, blade, summers }: Boughs) {
	const object = new Group();
	const wood = limbs(tree);
	object.add(wood.mesh);
	const leaf = instances(
		"leaves",
		bladeGeometry(blade),
		0xffffff,
		shoots.length * blade.leaves,
	);
	const meshes = [leaf];
	const variants = Array.from({ length: 4 }, (_, i) => {
		const sprig = leafySprig(room, blade, 1201 + i * 211);
		const mesh = instances(
			"twigs",
			form({ ...sprig, leaves: [] }, room.long, blade),
			0x745437,
			Math.ceil(shoots.length / 4),
		);
		meshes.push(mesh);
		const leaves = sprig.leaves.map(
			({ from, way, facing, light, long, due }) => ({
				root: vector(from),
				turn: new Quaternion().setFromRotationMatrix(frame(way, facing)),
				long,
				light,
				due,
			}),
		);
		return { mesh, leaves };
	});
	object.add(...meshes);
	const buds = shoots.map((s, i) => {
		const { mesh, leaves } = variants[i % variants.length]!;
		const base = vector(tree.at[s.node]!);
		// Keep sprays inside the crown in depth, letting their tips hang instead of flattening their leaves.
		const dir = unit([s.dir[0], s.dir[1] - 0.16, s.dir[2] * 0.46]);
		const full = new Quaternion().setFromRotationMatrix(frame(dir, s.face));
		const bud = new Quaternion().setFromRotationMatrix(
			frame(unit(add(dir, [0, 1, 0], 0.52)), s.face),
		);
		const size = s.size * room.long;
		const place = leaves[0]!.root
			.clone()
			.multiplyScalar(s.size)
			.applyQuaternion(full)
			.add(base);
		const first = tree.reached[s.node]!;
		return {
			...s,
			base,
			full,
			bud,
			size,
			mesh,
			leaves,
			place,
			first,
			fullBy: s.summer ?? summers.find((u) => u >= first) ?? 1,
		};
	});
	const anchors = (summer: number) =>
		buds
			.filter(
				(b) =>
					b.first <= summer && (b.summer === undefined || b.summer === summer),
			)
			.map((b) => ({ node: b.node, at: b.place }));
	const centre = new Vector3(),
		width = new Vector3(),
		turn = new Quaternion(),
		world = new Matrix4(),
		leafTurn = new Quaternion(),
		matrix = new Matrix4(),
		tone = new Color();
	let last: LeafYear | undefined;
	function set(year: LeafYear) {
		const { progress: u, summer, open, autumn } = year;
		if (
			last &&
			last.progress === u &&
			last.summer === summer &&
			last.open === open &&
			last.autumn === autumn
		)
			return;
		if (last?.progress !== u) wood.set(u);
		last = { ...year };
		leaf.count = 0;
		for (const { mesh } of variants) mesh.count = 0;
		for (const [i, b] of buds.entries()) {
			if (b.first > u || (b.summer !== undefined && b.summer > summer))
				continue;
			// An old twig keeps its length even when the new buds are shut.
			const size =
				b.fullBy < summer
					? 1
					: smooth(0, 0.065, u - b.first + Math.max(0, open - 0.76) * 0.31);
			if (!size) continue;
			turn.copy(b.bud).slerp(b.full, size);
			world.compose(b.base, turn, width.setScalar(size * b.size));
			// sprigForm is centred half way up the shoot.
			centre.copy(up).multiplyScalar(0.5).applyMatrix4(world);
			matrix.copy(world).setPosition(centre);
			b.mesh.setMatrixAt(b.mesh.count++, matrix);
			if (
				!open ||
				autumn >= 1 ||
				(b.summer !== undefined && b.summer !== summer)
			)
				continue;
			for (const [k, l] of b.leaves.entries()) {
				const due = 0.62 * l.due + 0.38 * clamp(0.5 - b.base.z);
				const opening = smooth(0.05 + 0.35 * due, 0.76 + 0.22 * due, open);
				const drop = 0.12 + 0.36 * due;
				const fall = clamp((autumn - drop) / 0.52);
				if (!opening || fall >= 1 || (fall > 0 && k % 8 !== 0)) continue;
				const length = (l.long * opening * size * b.size) / room.long;
				centre
					.copy(l.root)
					.multiplyScalar(1 / room.long)
					.applyMatrix4(world);
				leafTurn.identity().slerp(l.turn, opening).premultiply(turn);
				if (fall > 0) {
					centre.y = mix(centre.y, 0.018, fall * fall);
					centre.x += 0.12 * Math.sin(7 * fall + i) * fall;
					centre.z += 0.09 * fall;
					leafTurn.multiply(
						turnAround.setFromAxisAngle(forward, fall * (5 + (i % 4))),
					);
				}
				matrix.compose(
					centre,
					leafTurn,
					width.set(length * opening, length, length),
				);
				leaf.setMatrixAt(leaf.count, matrix);
				tone
					.copy(fresh)
					.lerp(green, opening)
					.lerp(gold, smooth(Math.max(0, drop - 0.22), drop, autumn))
					.multiplyScalar((0.65 + 0.65 * l.light) * (0.63 + 0.54 * b.light));
				leaf.setColorAt(leaf.count++, tone);
			}
		}
		for (const m of meshes) {
			m.instanceMatrix.needsUpdate = true;
			if (m.instanceColor) m.instanceColor.needsUpdate = true;
			m.boundingBox = null;
		}
	}
	const turnAround = new Quaternion();
	return {
		object,
		set,
		anchors,
		dispose() {
			wood.dispose();
			for (const m of meshes) {
				m.geometry.dispose();
				m.material.dispose();
				m.dispose();
			}
		},
	};
}
