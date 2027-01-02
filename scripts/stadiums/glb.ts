/**
 * A ground or a hall as a GLB, a node for each layer. It is packed for the web: the reader needs meshopt and instances, as three.js
 * has them. `plain` is for Blender and any other program, and many times larger.
 */
import { Document, Logger, NodeIO } from "@gltf-transform/core";
import {
	EXTMeshGPUInstancing,
	EXTMeshoptCompression,
	EXTTextureWebP,
	KHRMeshQuantization,
} from "@gltf-transform/extensions";
import { reorder } from "@gltf-transform/functions";
import { MeshoptEncoder } from "meshoptimizer";
import sharp from "sharp";
import { DoubleSide, type MeshLambertMaterial, SRGBColorSpace } from "three";
import { type Mesh, type Stadium, stuffs } from "../../src/algorithms/stadium";
import { albedoOf, stuffOf } from "../../src/parts/household/kinds";
import { groveTree, type TreePart } from "../../src/parts/trees/grove";
import type { MipLevel } from "../../src/parts/trees/mipmaps";
import type { Seated } from "../../src/parts/venues/seated";
import { taking } from "../../src/parts/venues/three";
import { withCanvas } from "./canvas";
import { furniture } from "./furniture";

/** A file cannot tell near from far: of what stands in more places, or has more faces in all, each is the plain one. */
const MOST = { places: 60, faces: 40_000 };
/** What is drawn in the many places of a thing. */
function shapeOf(
	{ shape, at, near, far, until }: Seated<string>["many"][number],
	each: boolean,
) {
	if (each || near === undefined) return shape;
	if (until !== undefined) return undefined;
	const places = at.length / 4;
	const many =
		places > MOST.places || (places * shape.index.length) / 3 > MOST.faces;
	return far && (many ? far : shape);
}

type How = { each?: boolean; plain?: boolean };
export const stadiumGlb = (own: Stadium, how?: How) =>
	seatedGlb("stadium", own, how);
export async function seatedGlb<L extends string>(
	called: string,
	own: Omit<Seated<L>, "lamps">,
	/** Every seat by itself, and all that is otherwise seen only from near by. */
	{ each = false, plain = false }: How = {},
) {
	const doc = new Document().setLogger(new Logger(Logger.Verbosity.WARN));
	const buffer = doc.createBuffer();
	const scene = doc.createScene(called);
	const instances = plain
		? undefined
		: doc.createExtension(EXTMeshGPUInstancing);
	const materials = stuffs.map((stuff) => {
		const [rough, metal] = stuff === "glow" ? [1, 0] : taking[stuff];
		const material = doc
			.createMaterial(stuff)
			.setRoughnessFactor(rough)
			.setMetallicFactor(metal)
			.setEmissiveFactor(stuff === "glow" ? [0.9, 0.85, 0.75] : [0, 0, 0]);
		if (stuff === "net")
			material.setAlphaMode("BLEND").setBaseColorFactor([1, 1, 1, 0.2]);
		return material;
	});
	const list = (
		type: "SCALAR" | "VEC2" | "VEC3" | "VEC4",
		data:
			| Float32Array<ArrayBuffer>
			| Uint32Array<ArrayBuffer>
			| Uint16Array<ArrayBuffer>
			| Int16Array<ArrayBuffer>
			| Int8Array<ArrayBuffer>,
		normalized = false,
	) =>
		doc
			.createAccessor()
			.setType(type)
			.setArray(data)
			.setNormalized(normalized)
			.setBuffer(buffer);
	/** Half a millimetre is as true as anyone will see, and such numbers pack well. */
	const places = (data: Float32Array<ArrayBuffer>) =>
		plain ? data : data.map((v) => Math.round(v * 2048) / 2048);
	const meshOf = (
		name: string,
		{ position, normal, index, extra }: Mesh,
		tint: readonly number[] = [1, 1, 1],
	) => {
		const sorted = stuffs.map((): number[] => []);
		const own2 = extra.stuff!.data;
		for (let i = 0; i < index.length; i += 3)
			sorted[own2[index[i]!]!]!.push(index[i]!, index[i + 1]!, index[i + 2]!);
		const mesh = doc.createMesh(name);
		const many = position.length / 3;
		// (A GLB has its colours as light is reckoned with.)
		const colour = new Uint16Array(many * 4).fill(65535);
		const bent = new Int8Array(many * 4);
		for (let i = 0; i < many; i++)
			for (let k = 0; k < 3; k++) {
				colour[i * 4 + k] = Math.round(
					(extra.tint!.data[i * 3 + k]! * tint[k]!) ** 2.2 * 65535,
				);
				bent[i * 4 + k] = Math.round(normal[i * 3 + k]! * 127);
			}
		const at = list("VEC3", places(position));
		const way = plain
			? list("VEC3", normal)
			: list(
					"VEC3",
					bent.filter((_, i) => i % 4 < 3),
					true,
				);
		const paint = list("VEC4", colour, true);
		const Index = many < 65536 ? Uint16Array : Uint32Array;
		sorted.forEach((corners, i) => {
			if (!corners.length) return;
			mesh.addPrimitive(
				doc
					.createPrimitive()
					.setAttribute("POSITION", at)
					.setAttribute("NORMAL", way)
					.setAttribute("COLOR_0", paint)
					.setIndices(list("SCALAR", Index.from(corners)))
					.setMaterial(materials[i]!),
			);
		});
		return mesh;
	};
	const put = (
		name: string,
		mesh: ReturnType<typeof meshOf>,
		at: Float32Array<ArrayBuffer>,
		size?: Float32Array<ArrayBuffer>,
	) => {
		const many = at.length / 4;
		const turned = (i: number) => [
			0,
			Math.sin(at[i * 4 + 3]! / 2),
			0,
			Math.cos(at[i * 4 + 3]! / 2),
		];
		const rows = doc.createNode(name);
		scene.addChild(rows);
		if (instances) {
			const all = Array.from({ length: many }, (_, i) => i);
			const own2 = instances
				.createInstancedMesh()
				.setAttribute(
					"TRANSLATION",
					list("VEC3", places(at.filter((_, i) => i % 4 < 3))),
				)
				.setAttribute(
					"ROTATION",
					list(
						"VEC4",
						Int16Array.from(
							all.flatMap(turned).map((v) => Math.round(v * 32767)),
						),
						true,
					),
				);
			if (size) own2.setAttribute("SCALE", list("VEC3", places(size)));
			rows.setMesh(mesh).setExtension("EXT_mesh_gpu_instancing", own2);
			return;
		}
		for (let i = 0; i < many; i++) {
			const node = doc
				.createNode(name)
				.setMesh(mesh)
				.setTranslation([at[i * 4]!, at[i * 4 + 1]!, at[i * 4 + 2]!])
				.setRotation(turned(i) as [number, number, number, number]);
			if (size)
				node.setScale([size[i * 3]!, size[i * 3 + 1]!, size[i * 3 + 2]!]);
			rows.addChild(node);
		}
	};
	for (const layer of Object.keys(own.shapes) as L[])
		if (own.shapes[layer].index.length && !(each && layer === "seats"))
			scene.addChild(
				doc.createNode(layer).setMesh(meshOf(layer, own.shapes[layer])),
			);
	for (const one of own.many) {
		const shape = shapeOf(one, each);
		if (shape) put(one.name, meshOf(one.name, shape), one.at, one.size);
	}
	const shapeFrom = (
		name: string,
		of: Record<"position" | "normal", Float32Array<ArrayBuffer>>,
		index: ArrayLike<number>,
		material: ReturnType<typeof doc.createMaterial>,
	) => {
		const Index = of.position.length / 3 < 65536 ? Uint16Array : Uint32Array;
		const primitive = doc
			.createPrimitive()
			.setAttribute("POSITION", list("VEC3", places(of.position)))
			.setAttribute("NORMAL", list("VEC3", of.normal))
			.setIndices(list("SCALAR", Index.from(index)))
			.setMaterial(material);
		return { primitive, mesh: doc.createMesh(name).addPrimitive(primitive) };
	};
	/** A part of a shared tree, its leaves or its pictures as a picture in the file. */
	const treePart = async (name: string, part: TreePart) => {
		const { geometry, paint } = part;
		const own2: MeshLambertMaterial = part.material;
		if (paint) withCanvas(paint);
		const { map, emissiveIntensity, side, color } = own2;
		const tint = part
			.tint(0)
			.multiplyScalar(1 / 0.9)
			.multiply(color);
		const material = doc
			.createMaterial(name)
			.setRoughnessFactor(1)
			.setMetallicFactor(0)
			.setDoubleSided(side === DoubleSide)
			.setBaseColorFactor([tint.r, tint.g, tint.b, 1]);
		const arrayOf = (of: string) =>
			geometry.getAttribute(of)?.array as Float32Array<ArrayBuffer>;
		const { primitive, mesh } = shapeFrom(
			name,
			{ position: arrayOf("position"), normal: arrayOf("normal") },
			geometry.index!.array,
			material,
		);
		if (arrayOf("color"))
			primitive.setAttribute("COLOR_0", list("VEC3", arrayOf("color")));
		if (map) {
			const { data, width, height } = map.image as MipLevel;
			// (What is painted as light is reckoned with has to be as it is seen, in a file.)
			const seen =
				map.colorSpace === SRGBColorSpace
					? data
					: data.map((v, i) =>
							i % 4 < 3 ? Math.round(255 * (v / 255) ** (1 / 2.2)) : v,
						);
			const image = await sharp(seen, {
				raw: { width, height, channels: 4 },
			})
				.webp({ quality: 82, alphaQuality: 90, exact: true })
				.toBuffer();
			doc.createExtension(EXTTextureWebP).setRequired(true);
			const picture = doc
				.createTexture(name)
				.setImage(new Uint8Array(image))
				.setMimeType("image/webp");
			primitive.setAttribute("TEXCOORD_0", list("VEC2", arrayOf("uv")));
			material
				.setAlphaMode("MASK")
				.setAlphaCutoff(own2.alphaTest)
				.setBaseColorTexture(picture)
				.setEmissiveTexture(picture)
				.setEmissiveFactor(
					own2.emissive.clone().multiplyScalar(emissiveIntensity).toArray() as [
						number,
						number,
						number,
					],
				);
		}
		return mesh;
	};
	for (const { what, kind, at, high } of own.shared) {
		if (what === "tree") {
			const tree = groveTree(kind!);
			const size = new Float32Array((at.length / 4) * 3);
			for (let i = 0; i < at.length / 4; i++)
				size.set(tree.size(high![i]!, at[i * 4 + 3]!), i * 3);
			const parts =
				each || at.length / 4 <= MOST.places ? tree.whole : [tree.afar()];
			for (const [k, part] of parts.entries()) {
				const name = `tree-${kind}${["", "-leaves"][k]}`;
				put(name, await treePart(name, part), at, size);
			}
			continue;
		}
		for (const { name, stuff, shape } of furniture[what].parts) {
			const { rough, metal, lit } = stuffOf(stuff);
			const material = doc
				.createMaterial(stuff)
				.setBaseColorFactor([...albedoOf(stuff), 1])
				.setRoughnessFactor(rough)
				.setMetallicFactor(metal ? 0.6 : 0)
				.setEmissiveFactor(lit ? [...albedoOf(stuff)] : [0, 0, 0]);
			const { mesh } = shapeFrom(
				`${what}-${name}`,
				shape,
				shape.index,
				material,
			);
			put(`${what}-${name}`, mesh, at);
		}
	}
	if (each) {
		// All seats of one colour are one thing.
		const made = new Map<string, { tint: readonly number[]; at: number[] }>();
		for (const { tint, from, count } of own.seats.blocks) {
			const key = tint[1].join();
			const own2 = made.get(key) ?? { tint: tint[1], at: [] };
			made.set(key, own2);
			for (let i = from * 4; i < (from + count) * 4; i++)
				own2.at.push(own.seats.at[i]!);
		}
		for (const { tint, at } of made.values())
			if (at.length)
				put(
					"seat",
					meshOf("seat", own.seats.shape, tint),
					new Float32Array(at),
				);
	}
	const io = new NodeIO().registerExtensions([EXTTextureWebP]);
	if (plain) return io.writeBinary(doc);
	await MeshoptEncoder.ready;
	doc.createExtension(KHRMeshQuantization).setRequired(true);
	await doc.transform(reorder({ encoder: MeshoptEncoder, target: "size" }));
	doc
		.createExtension(EXTMeshoptCompression)
		.setRequired(true)
		.setEncoderOptions({
			method: EXTMeshoptCompression.EncoderMethod.QUANTIZE,
		});
	return io
		.registerExtensions([
			EXTMeshGPUInstancing,
			EXTMeshoptCompression,
			EXTTextureWebP,
			KHRMeshQuantization,
		])
		.registerDependencies({ "meshopt.encoder": MeshoptEncoder })
		.writeBinary(doc);
}
