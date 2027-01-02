import {
	Document,
	NodeIO,
	getBounds,
	type Mesh,
	type Material,
	type Node,
} from "@gltf-transform/core";
import { faultsOfFile, faultsOfShape } from "../models/check";
import type { Rocket, Surface, Unit } from "../../src/algorithms/rocket";
import { taken } from "../../src/algorithms/solid/pieces";
import { add, cross, length, sub } from "../../src/algorithms/vector";

const rotation = (u: Unit): [number, number, number, number] => [
	0,
	Math.sin(u.yaw / 2),
	0,
	Math.cos(u.yaw / 2),
];
function extra(u: Unit) {
	return JSON.parse(
		JSON.stringify({ mounts: u.mounts, motion: u.motion, outlet: u.outlet }),
	) as Record<string, unknown>;
}
export async function glb(model: Rocket) {
	const doc = new Document(),
		buffer = doc.createBuffer(),
		scene = doc.createScene("Assembly_" + model.name);
	doc.getRoot().setDefaultScene(scene);
	const parts = new Map<string, Node>(),
		shapes = new Map<Surface[], Mesh>(),
		materials = new Map<string, Material>();
	function mesh(surfaces: Surface[]) {
		const saved = shapes.get(surfaces);
		if (saved) return saved;
		const result = doc.createMesh("shape-" + shapes.size);
		for (const { paint, finish, shape } of surfaces) {
			const [r, g, b, metal, rough] = finish,
				key = JSON.stringify([paint, finish]);
			const material =
				materials.get(key) ??
				doc
					.createMaterial(paint)
					.setBaseColorFactor([r, g, b, 1])
					.setMetallicFactor(metal)
					.setRoughnessFactor(rough);
			materials.set(key, material);
			const attr = (data: Float32Array<ArrayBuffer>) =>
				doc.createAccessor().setBuffer(buffer).setType("VEC3").setArray(data);
			const index =
				shape.position.length / 3 > 65535
					? shape.index
					: Uint16Array.from(shape.index);
			result.addPrimitive(
				doc
					.createPrimitive()
					.setAttribute("POSITION", attr(shape.position))
					.setAttribute("NORMAL", attr(shape.normal))
					.setIndices(
						doc
							.createAccessor()
							.setBuffer(buffer)
							.setType("SCALAR")
							.setArray(index),
					)
					.setMaterial(material),
			);
		}
		shapes.set(surfaces, result);
		return result;
	}
	const root = doc.createNode("rocket");
	scene.addChild(root);
	for (const u of model.units) {
		const node = doc
			.createNode(u.name)
			.setTranslation([...u.point])
			.setRotation(rotation(u))
			.setExtras(extra(u));
		if (u.surfaces.length) node.setMesh(mesh(u.surfaces));
		const parent = u.parent ? parts.get(u.parent)! : root;
		parent.addChild(node);
		parts.set(u.name, node);
	}
	return new NodeIO().writeBinary(doc);
}

function equal(
	a: ArrayLike<number> | null | undefined,
	b: ArrayLike<number>,
	tolerance = 0,
) {
	if (!a || a.length !== b.length) return false;
	for (let i = 0; i < b.length; i++)
		if (!(Math.abs(a[i]! - b[i]!) <= tolerance)) return false;
	return true;
}
/**
 * The same faces. Only where the last digit decides may they be otherwise, for another machine rounds it otherwise: one
 * of four corners that is as long one way across as the other may be cut in two either way, and at a tip, where the
 * corners of a round lie in one place, a face may have the next of them.
 */
function sameFaces(
	saved: ArrayLike<number> | null | undefined,
	{ position, normal, index }: Surface["shape"],
	off: number,
) {
	if (!saved || saved.length !== index.length) return false;
	const [places, looks] = [Array.from(position), Array.from(normal)];
	const apart = (of: number[], i: number, j: number) =>
		length(sub(taken(of, i), taken(of, j)));
	const same = (i: number, j: number) =>
		i === j || (apart(places, i, j) <= off && apart(looks, i, j) < 0.5);
	/** The two triangles from the `i`th number on: their corners, the way across that they share, and how they lie. */
	const cut = (of: ArrayLike<number>, i: number) => {
		const [one, two] = [i, i + 3].map((j) => [of[j]!, of[j + 1]!, of[j + 2]!]);
		const lies = ([p, q, r]: number[]) => {
			const from = taken(places, p!);
			return cross(sub(taken(places, q!), from), sub(taken(places, r!), from));
		};
		const across = one!.filter((it) => two!.includes(it));
		return {
			corners: [...new Set([...one!, ...two!])].toSorted((x, y) => x - y),
			across: across.length === 2 ? apart(places, across[0]!, across[1]!) : NaN,
			lies: add(lies(one!), lies(two!)),
		};
	};
	for (let i = 0; i < index.length; i += 3) {
		if ([i, i + 1, i + 2].every((j) => same(saved[j]!, index[j]!))) continue;
		if (i + 6 > index.length) return false;
		const [mine, own] = [cut(saved, i), cut(index, i)];
		if (
			own.corners.length !== 4 ||
			!equal(mine.corners, own.corners) ||
			!(Math.abs(mine.across - own.across) <= off) ||
			!equal(mine.lies, own.lies, off * Math.max(1, own.across))
		)
			return false;
		i += 3;
	}
	return true;
}
/** Two notes that say the same, but for the last digit of a number. */
function alike(a: unknown, b: unknown): boolean {
	if (typeof a === "number" && typeof b === "number")
		return Math.abs(a - b) <= 1e-6;
	if (!a || !b || typeof a !== "object" || typeof b !== "object")
		return a === b;
	const [mine, own] = [Object.entries(a), Object.entries(b)];
	return (
		mine.length === own.length &&
		mine.every(
			([key, value], i) => key === own[i]![0] && alike(value, own[i]![1]),
		)
	);
}
// Check every vertex in local coordinates along with its node, so displaced parts
// cannot be hidden by the overall bounding box of the stack.
export async function issues(model: Rocket, bytes: Uint8Array) {
	const faults = await faultsOfFile(bytes);
	if (faults.length) return faults;
	const doc = await new NodeIO().readBinary(bytes),
		root = doc.getRoot(),
		scene = root.getDefaultScene();
	if (!scene) return ["no default scene"];
	const tolerance = Math.min(0.001, model.bounds.max[1] * 0.001);
	// (Another machine rounds the last digit of a sine otherwise.)
	const rounding = Math.max(1, model.bounds.max[1]) * 1e-6;
	const bound = getBounds(scene);
	for (const key of ["min", "max"] as const)
		if (!equal(bound[key], model.bounds[key], tolerance))
			faults.push("bounds " + key);
	const nodes = new Map(root.listNodes().map((n) => [n.getName(), n]));
	if (
		nodes.size !== model.units.length + 1 ||
		nodes.size !== root.listNodes().length ||
		scene.listChildren()[0]?.getName() !== "rocket"
	)
		faults.push("node list");
	const seen = new Map<Surface[], Mesh>();
	for (const u of model.units) {
		const node = nodes.get(u.name);
		if (
			!node ||
			node.getParentNode()?.getName() !== (u.parent ?? "rocket") ||
			!equal(node.getTranslation(), u.point, tolerance) ||
			!equal(node.getRotation(), rotation(u), 1e-7) ||
			!equal(node.getScale(), [1, 1, 1]) ||
			!alike(node.getExtras(), extra(u))
		)
			faults.push(u.name + " transform or mounts");
		const mesh = node?.getMesh();
		if (!mesh && !u.surfaces.length) continue;
		if (!mesh || mesh.listPrimitives().length !== u.surfaces.length) {
			faults.push(u.name + " mesh");
			continue;
		}
		if (seen.has(u.surfaces)) {
			if (seen.get(u.surfaces) !== mesh)
				faults.push(u.name + " mesh is not shared");
			continue;
		}
		seen.set(u.surfaces, mesh);
		for (const [i, primitive] of mesh.listPrimitives().entries()) {
			const { paint, finish, shape } = u.surfaces[i]!,
				where = u.name + " " + paint;
			for (const fault of faultsOfShape(shape))
				faults.push(where + " " + fault);
			if (
				!sameFaces(primitive.getIndices()?.getArray(), shape, rounding) ||
				!equal(
					primitive.getAttribute("POSITION")?.getArray(),
					shape.position,
					rounding,
				) ||
				!equal(primitive.getAttribute("NORMAL")?.getArray(), shape.normal, 1e-6)
			)
				faults.push(where + " geometry");
			const mat = primitive.getMaterial();
			if (
				!mat ||
				mat.getName() !== paint ||
				!equal(
					[
						...mat.getBaseColorFactor().slice(0, 3),
						mat.getMetallicFactor(),
						mat.getRoughnessFactor(),
					],
					finish,
					1e-6,
				)
			)
				faults.push(where + " material");
		}
	}
	if (root.listMeshes().length !== seen.size) faults.push("mesh count");
	return faults;
}
