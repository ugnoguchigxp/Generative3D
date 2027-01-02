import { Document, NodeIO } from "@gltf-transform/core";
import {
	EXTMeshoptCompression,
	KHRMeshQuantization,
} from "@gltf-transform/extensions";
import { MeshoptEncoder, MeshoptDecoder } from "meshoptimizer";
import type { Surface } from "../../src/algorithms/boat/paint";

export const folder = "verification-reports/parametric-ships-2026-12-27";
export const io = new NodeIO()
	.registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
	.registerDependencies({
		"meshopt.decoder": MeshoptDecoder,
		"meshopt.encoder": MeshoptEncoder,
	});
export function model() {
	const doc = new Document(),
		buffer = doc.createBuffer(),
		scene = doc.createScene();
	doc.getRoot().setDefaultScene(scene);
	const material = doc
		.createMaterial("paint")
		.setRoughnessFactor(0.63)
		.setMetallicFactor(0.14);
	function mesh(name: string, surface: Surface) {
		const attr = (values: number[]) =>
			doc
				.createAccessor()
				.setBuffer(buffer)
				.setType("VEC3")
				.setArray(Float32Array.from(values));
		const { index, position, tint, normal } = surface;
		const indices =
			position.length / 3 > 65535
				? Uint32Array.from(index)
				: Uint16Array.from(index);
		const primitive = doc
			.createPrimitive()
			.setAttribute("POSITION", attr(position))
			.setAttribute("NORMAL", attr(normal))
			.setAttribute("COLOR_0", attr(tint))
			.setIndices(
				doc
					.createAccessor()
					.setBuffer(buffer)
					.setType("SCALAR")
					.setArray(indices),
			)
			.setMaterial(material);
		return doc.createMesh(name).addPrimitive(primitive);
	}
	return { doc, mesh, scene };
}
