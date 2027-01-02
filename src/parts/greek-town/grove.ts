import {
	BufferAttribute,
	BufferGeometry,
	Color,
	DataTexture,
	DoubleSide,
	Group,
	InstancedMesh,
	LinearFilter,
	LinearMipmapLinearFilter,
	Matrix4,
	RepeatWrapping,
	Vector2,
	MeshStandardMaterial,
} from "three";
import { randomOf } from "../../algorithms/random";
import {
	ascent,
	baths,
	hillside,
	inPrecinct,
	templeGardens,
	type GreekTown,
	plantingFor,
	type Plant,
} from "../../algorithms/greek-town";
import { growTree, layers, pictureOn } from "../trees/orders";
import { olive, cypress, laurel } from "../trees/mediterranean";
import { poplar, willow } from "../trees/riverside";
import { modelOf } from "../trees/species";
import { barkKinds, barkLayerOf, buildBarkData } from "../trees/bark";
import { paintSpray } from "../trees/sprays";
import type { Surface } from "../trees/mesh";
import { topAt, type Rock } from "../rocks/surface";

const nursery = { olive, cypress, laurel, poplar, willow };
type Name = Plant["kind"];

function planting(t: GreekTown, rocks: readonly Rock[]) {
	const polis = t.values.polis;
	const random = randomOf(231, t.seed);
	const trees: Plant[] = [];
	const make = plantingFor(polis, t.seed);
	function plant(...args: Parameters<typeof make>) {
		const tree = make(...args);
		const { x, y, z, high, spread, kind } = tree;
		const radius = high * spread * nursery[kind].habit.crown.wide;
		if (inPrecinct(x, z, radius)) return;
		if (z < ascent.start && (topAt(rocks, x, z)?.y ?? -2) > y + high * 0.24)
			return;
		trees.push(tree);
	}
	const east = t.square.x + 47;
	// Outline the agora, leaving the gathering ground free. Align both sides
	// of the sanctuary to the same sequence of trees.
	for (const x of [-5.53, east + 5.4])
		for (const [i, z] of [1, 4, 17, 30, 33].entries())
			plant("verge", i, x, 0, z, 1.39);
	for (const [i, x] of [
		67, 70, 76, 101, 105, 127, 130, 156, 159, 165,
	].entries())
		plant("sacred", i, x, 0, -25, 1.75);
	for (const [i, x] of [5, 28, 63, 85, 97, 113, 139, 156].entries())
		plant("verge", i, x, 0, -6.05, 1.58);
	for (const [i, x] of [19, 29, 42, 76, 81, 106, 128, 151].entries())
		plant("slope", i, x, 0, -23, 2.51);
	for (const [i, z] of [3, 14, 25, 33].entries())
		plant("court", i, east + 2.65, 0, z, 1.87);
	for (const [i, [x, y, z]] of templeGardens.entries())
		plant("sacred", i % 5, x, y, z, 2.48, 0.91);
	for (const side of [-1, 1]) {
		const count = {
			athens: 18,
			sparta: 23,
			corinth: 13,
			syracuse: 11,
			thebes: 19,
		}[polis];
		for (let i = 0; i < count; i++) {
			const z = -28 - random() * 47;
			const x = ascent.axis + side * (6 + random() * 42);
			plant("slope", i, x, hillside(x, z) - 0.24, z, 3.21);
		}
		for (let i = 0; i < 27; i++) {
			const z = -23 - random() * 53;
			const x = ascent.axis + side * (3.9 + random() ** 2 * 22);
			const size = 0.33 + random() * 0.43;
			plant("understory", i, x, hillside(x, z) - size * 0.89, z, 1.31, size);
		}
	}
	// Frame the open bank and the stage house without planting in the approaches.
	for (const [i, [x, z]] of (
		[
			[112, -23],
			[114, -22],
			[125, -22],
			[133, -22],
			[137, -22],
			[34, -22],
			[39, -22],
			[55, -22],
			[69, -22],
		] as const
	).entries())
		plant("verge", i, x, 0, z, 1.33);
	for (const { x, z, radius } of [t.assembly, { ...t.theatre, radius: 24 }]) {
		for (let i = -6; i <= 6; i++) {
			const a = i * 0.221 + random() * 0.057,
				r = radius + 3.6 + random() * 3.4;
			const u = x + r * Math.sin(a),
				v = z - r * Math.cos(a);
			plant("slope", i + 6, u, hillside(u, v) - 0.41, v, 2.91);
		}
	}
	for (const [i, { x, z }] of t.gardens.entries())
		plant("square", i, x, 0, z, 3.26, 1.14);
	for (const dir of [-1, 1]) {
		plant("verge", 0, baths.x + dir * 6.61, 0, baths.steps + 3.36, 1.35);
		plant("water", 0, baths.x + dir * 9.83, 0, baths.steps + 6.24, 2.84);
		plant("verge", 1, baths.x + dir * 4.62, 0, baths.z + 6.56, 1.66);
	}
	return trees;
}

function limb(s: Surface) {
	const g = new BufferGeometry();
	for (const k of ["position", "normal", "uv"] as const)
		g.setAttribute(k, new BufferAttribute(s[k], k === "uv" ? 2 : 3));
	const colour = new Float32Array(s.position.length);
	for (let i = 0; i < colour.length / 3; i++) {
		const value = 0.46 + 0.54 * s.part[4 * i + 2]!;
		colour.fill(value, i * 3, i * 3 + 3);
	}
	g.setAttribute("color", new BufferAttribute(colour, 3));
	g.setIndex(new BufferAttribute(s.index, 1));
	return g;
}

// Shared bark packs shade and the two horizontal normal components in RGB.
// Split the selected slice into the maps expected by the standard material.
let barkData: ReturnType<typeof buildBarkData> | undefined;
function barkMaps(kind: Name) {
	const { bark } = nursery[kind].look;
	const data = (barkData ??= buildBarkData());
	const stride = data.length / barkKinds.length;
	const side = Math.sqrt(stride / 4);
	const base = stride * barkLayerOf(bark.kind);
	const tint = new Uint8Array(stride),
		normal = new Uint8Array(stride);
	for (let i = 0; i < stride; i += 4) {
		const shade = data[base + i]! / 255;
		for (const j of [0, 1, 2] as const)
			tint[i + j] = Math.round(
				150 * (bark.dark[j] * (1 - shade) + bark.pale[j] * shade),
			);
		tint[i + 3] = 255;
		const u = data[base + i + 1]!,
			v = data[base + i + 2]!;
		normal[i] = u;
		normal[i + 1] = v;
		normal[i + 2] = Math.round(
			127.5 +
				Math.sqrt(
					Math.max(0, 127.5 ** 2 - (u - 127.5) ** 2 - (v - 127.5) ** 2),
				),
		);
		normal[i + 3] = 255;
	}
	const map = new DataTexture(tint, side, side);
	const normalMap = new DataTexture(normal, side, side);
	for (const texture of [map, normalMap]) {
		texture.wrapS = texture.wrapT = RepeatWrapping;
		texture.magFilter = LinearFilter;
		texture.minFilter = LinearMipmapLinearFilter;
		texture.generateMipmaps = true;
		texture.needsUpdate = true;
	}
	return { map, normalMap };
}
function grow(kind: Name) {
	const species = nursery[kind];
	const tree = growTree(species);
	const [tile] = layers[modelOf(species.kind, 0)]!;
	const map = new DataTexture();
	map.minFilter = LinearMipmapLinearFilter;
	map.magFilter = LinearFilter;
	// The shared mask maker needs a canvas only when the renderer first uses this tree.
	function paint() {
		if (map.mipmaps?.length) return;
		const levels = paintSpray(tile, pictureOn(tile));
		for (const { data } of levels)
			for (let i = 0; i < data.length; i += 4) {
				const shade = 60 + data[i]! * 0.77;
				data[i + 3] = Math.max(data[i + 3]!, data[i + 2]!);
				data[i] = data[i + 1] = data[i + 2] = shade;
			}
		map.image = levels[0]!;
		map.mipmaps = levels;
		map.needsUpdate = true;
	}
	const { look } = species;
	// Keep the light and dark leaf colours and the bark specific to the shared species.
	const leaf = new Color(...look.leaf).lerp(new Color(...look.fresh), 0.24);
	leaf.multiply(new Color(0.94, 1.15, 0.83));
	const wood = limb(kind === "olive" ? tree.full.bark : tree.light.bark);
	const leaves = limb(tree.full.foliage);
	const trunk = new MeshStandardMaterial({
		...barkMaps(kind),
		normalScale: new Vector2(0.63, 0.63),
		vertexColors: true,
		roughness: 1,
	});
	const crown = new MeshStandardMaterial({
		color: leaf.clone().multiplyScalar(kind === "cypress" ? 0.6 : 0.88),
		emissive: leaf.multiplyScalar(look.through * 0.32),
		emissiveMap: map,
		map,
		vertexColors: true,
		side: DoubleSide,
		alphaTest: 0.365,
		roughness: 1,
	});
	return { wood, leaves, trunk, crown, map, paint, height: tree.height };
}

/** Share the tree geometry and masks between the old town and all visible districts. */
export function grove(t: GreekTown, rocks: readonly Rock[]) {
	const group = new Group();
	group.name = "grove";
	const stock = new Map<Name, ReturnType<typeof grow>>();
	function along(plants: Plant[], parent: Group) {
		for (const [kind, trees] of Map.groupBy(plants, (p) => p.kind)) {
			let model = stock.get(kind);
			if (!model) {
				model = grow(kind);
				stock.set(kind, model);
			}
			const wood = new InstancedMesh(model.wood, model.trunk, trees.length);
			const leaves = new InstancedMesh(model.leaves, model.crown, trees.length);
			wood.name = kind + "-wood";
			leaves.name = kind + "-leaves";
			leaves.onBeforeShadow = leaves.onBeforeRender = model.paint;
			const matrix = new Matrix4(),
				colour = new Color();
			for (const [i, p] of trees.entries()) {
				const h = p.high / model.height,
					w = h * p.spread;
				const rand = randomOf(
					Math.round(p.x * 100),
					Math.round(p.z * 100),
					Math.round(p.turn * 100),
				);
				matrix
					.makeRotationY(p.turn)
					.multiply(new Matrix4().makeScale(w, h, w))
					.setPosition(p.x, p.y - 0.09, p.z);
				wood.setMatrixAt(i, matrix);
				leaves.setMatrixAt(i, matrix);
				const value = 0.85 + rand() * 0.3;
				leaves.setColorAt(
					i,
					colour.setRGB(
						value,
						value * (0.94 + rand() * 0.12),
						value * (0.89 + rand() * 0.22),
					),
				);
			}
			for (const m of [wood, leaves]) {
				m.receiveShadow = m.castShadow = true;
				parent.add(m);
			}
		}
	}
	function clear() {
		for (const mesh of group.children)
			if (mesh instanceof InstancedMesh) mesh.dispose();
		group.clear();
	}
	function place(next: GreekTown) {
		clear();
		along(planting(next, rocks), group);
	}
	place(t);
	return {
		group,
		place,
		along,
		dispose() {
			group.removeFromParent();
			clear();
			for (const { wood, leaves, crown, trunk, map } of stock.values()) {
				wood.dispose();
				leaves.dispose();
				crown.dispose();
				trunk.map!.dispose();
				trunk.normalMap!.dispose();
				trunk.dispose();
				map.dispose();
			}
			stock.clear();
		},
	};
}
