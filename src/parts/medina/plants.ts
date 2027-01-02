/** The broad trees of courts, gardens and squares, by the shared tree makers. */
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
	MeshStandardMaterial,
} from "three";
import type { Tree } from "../../algorithms/medina";
import { randomOf } from "../../algorithms/random";
import { ash } from "../trees/atlantic";
import type { Surface } from "../trees/mesh";
import { growTree, layers, pictureOn } from "../trees/orders";
import { species } from "../trees/species";
import { paintSpray } from "../trees/sprays";

function shapeOf(from: Surface) {
	const out = new BufferGeometry();
	for (const name of ["position", "normal", "uv"] as const)
		out.setAttribute(
			name,
			new BufferAttribute(from[name], name === "uv" ? 2 : 3),
		);
	const colour = new Float32Array(from.position.length);
	for (let i = 0; i < colour.length / 3; i++)
		colour.fill(0.46 + 0.54 * from.part[4 * i + 2]!, i * 3, i * 3 + 3);
	out.setAttribute("color", new BufferAttribute(colour, 3));
	out.setIndex(new BufferAttribute(from.index, 1));
	return out;
}
/** One kind of tree, grown once; it is put anywhere, again and again. */
export function createPlants() {
	const model = species.findIndex((it) => it.kind === ash.kind);
	const tree = growTree(species[model]!);
	const [tile] = layers[model]!;
	const map = new DataTexture();
	map.minFilter = LinearMipmapLinearFilter;
	map.magFilter = LinearFilter;
	/** (The picture of its leaves needs a canvas: it is painted when the first is drawn.) */
	const paint = () => {
		if (map.mipmaps?.length) return;
		const levels = paintSpray(tile, pictureOn(tile));
		for (const { data } of levels)
			for (let i = 0; i < data.length; i += 4) {
				data[i + 3] = Math.max(data[i + 3]!, data[i + 2]!);
				data[i] = data[i + 1] = data[i + 2] = 60 + data[i]! * 0.77;
			}
		map.image = levels[0]!;
		map.mipmaps = levels;
		map.needsUpdate = true;
	};
	const bark = shapeOf(tree.light.bark);
	const foliage = shapeOf(tree.light.foliage);
	const wood = new MeshStandardMaterial({
		color: 0x7a6552,
		vertexColors: true,
		roughness: 1,
	});
	const leaf = new MeshStandardMaterial({
		color: 0x7f8a55,
		map,
		vertexColors: true,
		side: DoubleSide,
		alphaTest: 0.365,
		roughness: 1,
	});
	function planted(trees: readonly Tree[]) {
		const group = new Group();
		group.name = "trees";
		if (!trees.length) return group;
		const [stems, crowns] = [
			new InstancedMesh(bark, wood, trees.length),
			new InstancedMesh(foliage, leaf, trees.length),
		];
		crowns.onBeforeRender = crowns.onBeforeShadow = paint;
		const to = new Matrix4();
		const colour = new Color();
		for (const [i, { x, y, z, high, turn }] of trees.entries()) {
			const s = high / tree.height;
			const chance = randomOf(i, Math.round(x * 10), Math.round(z * 10));
			to.makeRotationY(turn)
				.scale({ x: s * 1.15, y: s, z: s * 1.15 } as never)
				.setPosition(x, y - 0.03, z);
			stems.setMatrixAt(i, to);
			crowns.setMatrixAt(i, to);
			crowns.setColorAt(
				i,
				colour.setRGB(
					0.85 + chance() * 0.3,
					0.85 + chance() * 0.25,
					0.8 + chance() * 0.3,
				),
			);
		}
		for (const it of [stems, crowns]) {
			it.castShadow = it.receiveShadow = true;
			group.add(it);
		}
		return group;
	}
	return {
		planted,
		dispose() {
			for (const it of [bark, foliage, wood, leaf, map]) it.dispose();
		},
	};
}
