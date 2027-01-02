import { Document, NodeIO } from "@gltf-transform/core";
import type { Plain } from "../megacity/glb";
import { faultsOfFile } from "../models/check";

// One full-resolution sculpture per file, with vertex colours and no runtime decoder.
export async function exportBronze(name: string, shape: Plain) {
	const doc = new Document();
	doc.getRoot().getAsset().copyright =
		"Figure adapted from Google GNM, Apache-2.0. See GNM-LICENSE.txt";
	const buffer = doc.createBuffer();
	const vertex = (
		a: Uint8Array<ArrayBuffer> | Float32Array<ArrayBuffer>,
		type: "VEC3" | "VEC4",
	) => doc.createAccessor().setBuffer(buffer).setType(type).setArray(a);
	const prim = doc
		.createPrimitive()
		.setAttribute("POSITION", vertex(Float32Array.from(shape.position), "VEC3"))
		.setAttribute("NORMAL", vertex(Float32Array.from(shape.normal), "VEC3"))
		.setAttribute(
			"COLOR_0",
			vertex(Uint8Array.from(shape.color), "VEC4").setNormalized(true),
		)
		.setIndices(
			doc
				.createAccessor()
				.setBuffer(buffer)
				.setType("SCALAR")
				.setArray(Uint32Array.from(shape.index)),
		)
		.setMaterial(
			doc
				.createMaterial("Bronze")
				.setMetallicFactor(0.52)
				.setRoughnessFactor(0.395),
		);
	doc
		.createScene()
		.addChild(
			doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(prim)),
		);
	const bytes = await new NodeIO().writeBinary(doc);
	const faults = await faultsOfFile(bytes);
	if (faults.length)
		throw new Error(name + " " + faults.slice(0, 4).join(", "));
	const dir = new URL(
		"../../verification-reports/greek-town-2026-12-29/civic/glb/",
		import.meta.url,
	);
	await Bun.write(new URL(name + ".glb", dir), bytes);
	await Bun.write(
		new URL("GNM-LICENSE.txt", dir),
		Bun.file(
			new URL("../../src/people/assets/GNM-LICENSE.txt", import.meta.url),
		),
	);
}
