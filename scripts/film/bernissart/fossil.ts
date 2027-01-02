/** Measure the complete mount, including the highlighted lattice, without the chapel ropes. */
import { Document, Logger, NodeIO, type Mesh } from "@gltf-transform/core";
import {
	ALL_EXTENSIONS,
	EXTTextureWebP,
	KHRTextureTransform,
} from "@gltf-transform/extensions";
import { meshopt } from "@gltf-transform/functions";
import { MeshoptEncoder } from "meshoptimizer";
import sharp from "sharp";
import * as T from "three";
import { skeleton } from "../../../film/iguanodon/skeleton";
import { faultsOfFile } from "../../models/check";

export async function fossilFile() {
	const mount = skeleton(new T.Group());
	mount.pose(0, 0, false, true);
	const doc = new Document().setLogger(new Logger(Logger.Verbosity.WARN));
	const buf = doc.createBuffer();
	const meshes = new Map<T.BufferGeometry, Mesh>();
	const mat = doc
		.createMaterial()
		.setMetallicFactor(0)
		.setRoughnessFactor(0.76);
	let vertices = 0,
		triangles = 0;
	async function visit(o: T.Object3D) {
		const node = doc
			.createNode()
			.setTranslation(o.position.toArray())
			.setRotation(o.quaternion.toArray())
			.setScale(o.scale.toArray());
		if (o instanceof T.Mesh) {
			const geo: T.BufferGeometry = o.geometry;
			let shape = meshes.get(geo);
			if (!shape) {
				if (!mat.getBaseColorTexture()) {
					const { data, width, height } = o.material.map.image as {
						data: Uint8Array;
						width: number;
						height: number;
					};
					const srgb = Uint8Array.from({ length: 256 }, (_, i) =>
						Math.round(
							255 * new T.Color(i / 255, 0, 0).convertLinearToSRGB().r,
						),
					);
					const rgb = data.map((v) => srgb[v]!);
					const webp = await sharp(rgb, { raw: { width, height, channels: 4 } })
						.webp({ lossless: true })
						.toBuffer();
					doc.createExtension(EXTTextureWebP).setRequired(true);
					mat.setBaseColorTexture(
						doc.createTexture().setImage(webp).setMimeType("image/webp"),
					);
					const uv = doc
						.createExtension(KHRTextureTransform)
						.createTransform()
						.setScale([32, 32]);
					mat
						.getBaseColorTextureInfo()!
						.setExtension("KHR_texture_transform", uv);
				}
				const attr = (name: string, type: "VEC3" | "VEC2") => {
					const a = geo.getAttribute(name);
					const array =
						name === "uv"
							? Float32Array.from(a.array, (v) => v / 32 + 0.5)
							: a.array instanceof Uint8Array || a.array instanceof Int16Array
								? a.array.slice()
								: Float32Array.from(a.array);
					return doc
						.createAccessor()
						.setBuffer(buf)
						.setType(type)
						.setNormalized(a.normalized)
						.setArray(array);
				};
				const index = geo.index!;
				const prim = doc
					.createPrimitive()
					.setMaterial(mat)
					.setIndices(
						doc
							.createAccessor()
							.setBuffer(buf)
							.setType("SCALAR")
							.setArray(Uint16Array.from(index.array)),
					)
					.setAttribute("POSITION", attr("position", "VEC3"))
					.setAttribute("NORMAL", attr("normal", "VEC3"))
					.setAttribute("TEXCOORD_0", attr("uv", "VEC2"))
					.setAttribute("COLOR_0", attr("color", "VEC3"));
				vertices += geo.getAttribute("position").count;
				triangles += index.count / 3;
				shape = doc.createMesh().addPrimitive(prim);
				meshes.set(geo, shape);
			}
			node.setMesh(shape);
		}
		for (const child of o.children)
			if (child.visible) node.addChild(await visit(child));
		return node;
	}
	doc.createScene().addChild(await visit(mount.g));
	await MeshoptEncoder.ready;
	await doc.transform(
		meshopt({
			encoder: MeshoptEncoder,
			quantizeTexcoord: 14,
			quantizePosition: 14,
		}),
	);
	const bytes = await new NodeIO()
		.registerExtensions(ALL_EXTENSIONS)
		.registerDependencies({ "meshopt.encoder": MeshoptEncoder })
		.writeBinary(doc);
	const problems = await faultsOfFile(bytes);
	if (problems.length) throw Error(problems.join("\n"));
	return { bytes, vertices, triangles };
}
if (import.meta.main) {
	const { bytes, vertices, triangles } = await fossilFile();
	console.log({ vertices, triangles, bytes: bytes.length });
	await Bun.write(
		"verification-reports/film/bernissart/fossil/iguanodon.glb",
		bytes,
	);
}
