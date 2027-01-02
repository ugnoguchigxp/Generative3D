/** A venue as a GLB that anything can read: a node for each layer, and one for each seat, all of these with one shape. */
import { Document, NodeIO } from "@gltf-transform/core";
import {
	layers,
	type Mesh,
	type Stuff,
	stuffs,
	type Venue,
} from "../../src/algorithms/venue";

const taking: Record<Stuff, readonly [rough: number, metal: number]> = {
	plaster: [0.88, 0],
	wood: [0.6, 0],
	cloth: [0.97, 0],
	metal: [0.45, 0.6],
	gilt: [0.38, 0.7],
	stone: [0.92, 0],
	glow: [1, 0],
	grass: [0.95, 0],
	earth: [0.97, 0],
	glass: [0.18, 0.1],
	film: [0.7, 0],
	net: [0.8, 0],
};
export function venueGlb(own: Venue) {
	const doc = new Document();
	const buffer = doc.createBuffer();
	const scene = doc.createScene("venue");
	const materials = stuffs.map((stuff) =>
		doc
			.createMaterial(stuff)
			.setRoughnessFactor(taking[stuff][0])
			.setMetallicFactor(taking[stuff][1])
			.setEmissiveFactor(stuff === "glow" ? [0.9, 0.8, 0.65] : [0, 0, 0]),
	);
	const list = (
		type: "SCALAR" | "VEC3",
		data: Float32Array<ArrayBuffer> | Uint32Array<ArrayBuffer>,
	) => doc.createAccessor().setType(type).setArray(data).setBuffer(buffer);
	const meshOf = (name: string, { position, normal, index, extra }: Mesh) => {
		const sorted = stuffs.map((): number[] => []);
		for (let i = 0; i < index.length; i += 3)
			sorted[extra.stuff!.data[index[i]!]!]!.push(
				index[i]!,
				index[i + 1]!,
				index[i + 2]!,
			);
		const mesh = doc.createMesh(name);
		const [at, way, tint] = [
			list("VEC3", position),
			list("VEC3", normal),
			// (A GLB has its colours as light is reckoned with.)
			list(
				"VEC3",
				extra.tint!.data.map((v) => v ** 2.2),
			),
		];
		sorted.forEach((corners, i) => {
			if (!corners.length) return;
			mesh.addPrimitive(
				doc
					.createPrimitive()
					.setAttribute("POSITION", at)
					.setAttribute("NORMAL", way)
					.setAttribute("COLOR_0", tint)
					.setIndices(list("SCALAR", Uint32Array.from(corners)))
					.setMaterial(materials[i]!),
			);
		});
		return mesh;
	};
	for (const layer of layers)
		if (own.shapes[layer].index.length)
			scene.addChild(
				doc.createNode(layer).setMesh(meshOf(layer, own.shapes[layer])),
			);
	for (const { kind, shape, at } of own.chairs) {
		const mesh = meshOf(kind, shape);
		const rows = doc.createNode(`seats-${kind}`);
		scene.addChild(rows);
		for (const seat of at)
			rows.addChild(
				doc
					.createNode(kind)
					.setMesh(mesh)
					.setTranslation([...seat.at])
					.setRotation([
						0,
						Math.sin(seat.turn / 2),
						0,
						Math.cos(seat.turn / 2),
					]),
			);
	}
	return new NodeIO().writeBinary(doc);
}
