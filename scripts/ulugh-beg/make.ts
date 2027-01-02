/** bun scripts/ulugh-beg/make.ts: the observatory of works/ulugh-beg, in less than 50 KB. */
import { copyFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import {
	type Accessor,
	NodeIO,
	type vec3,
	type vec4,
} from "@gltf-transform/core";
import {
	EXTMeshoptCompression,
	EXTTextureWebP,
	KHRMeshQuantization,
	KHRTextureTransform,
} from "@gltf-transform/extensions";
import {
	prune,
	quantize,
	reorder,
	textureCompress,
	weld,
} from "@gltf-transform/functions";
import { validateBytes } from "gltf-validator";
import { MeshoptEncoder } from "meshoptimizer";
import sharp from "sharp";
import { keep } from "../models/keep";
import { buildProps } from "../workshop";

const name = "observatory";
const most = 50_000;
const dir = import.meta.dir;
const work = join(dir, "../../verification-reports/film/ulugh-beg/blender");
mkdirSync(work, { recursive: true });
console.log((await buildProps(join(dir, "build.py"), work)).join("\n"));
await MeshoptEncoder.ready;
const io = new NodeIO()
	.registerExtensions([
		EXTMeshoptCompression,
		EXTTextureWebP,
		KHRMeshQuantization,
		KHRTextureTransform,
	])
	.registerDependencies({ "meshopt.encoder": MeshoptEncoder });
const doc = await io.read(join(work, name + ".glb"));
const root = doc.getRoot();
/** What is of one stuff keeps its corners in one list, whatever part it is of: it takes 8 KB to tell of 17 lists. */
function together() {
	const all = root.listMeshes().flatMap((mesh) => mesh.listPrimitives());
	for (const material of root.listMaterials()) {
		const own = all.filter((it) => it.getMaterial() === material);
		const made = new Map<string, Accessor>();
		for (const key of own[0]!.listSemantics()) {
			const lists = own.map((it) => it.getAttribute(key)!);
			const [first] = lists as [Accessor];
			const Kind = first.getArray()!.constructor as Uint8ArrayConstructor;
			made.set(
				key,
				doc
					.createAccessor()
					.setType(first.getType())
					.setNormalized(first.getNormalized())
					.setBuffer(root.listBuffers()[0]!)
					.setArray(
						Kind.from(lists.flatMap((it) => Array.from(it.getArray()!))),
					),
			);
		}
		let before = 0;
		for (const it of own) {
			const count = it.getAttribute("POSITION")!.getCount();
			// (Blender lets parts of the same make share theirs.)
			const index = it.getIndices()!.clone();
			index.setArray(Uint16Array.from(index.getArray()!, (v) => v + before));
			it.setIndices(index);
			for (const [key, list] of made) it.setAttribute(key, list);
			before += count;
		}
	}
}
// All faces are flat: without normals a reader makes them so by itself.
for (const mesh of root.listMeshes())
	for (const primitive of mesh.listPrimitives())
		primitive.setAttribute("NORMAL", null);
// One size for the whole, about its middle. (Each of the 96 bays would else have to say its own.)
const reach = 32;
for (const at of new Set(
	root
		.listMeshes()
		.flatMap((mesh) =>
			mesh.listPrimitives().map((it) => it.getAttribute("POSITION")!),
		),
))
	at.setArray(
		Int16Array.from(at.getArray()!, (v) => Math.round((v / reach) * 32767)),
	).setNormalized(true);
// The pictures repeat: their places are kept as parts of so many squares.
const squares = 16;
for (const material of root.listMaterials()) {
	if (!material.getBaseColorTexture()) continue;
	const moved = doc
		.createExtension(KHRTextureTransform)
		.createTransform()
		.setScale([2 * squares, 2 * squares])
		.setOffset([-squares, -squares]);
	material.getBaseColorTextureInfo()!.setExtension(moved.extensionName, moved);
}
for (const at of new Set(
	root
		.listMeshes()
		.flatMap((mesh) =>
			mesh.listPrimitives().map((it) => it.getAttribute("TEXCOORD_0")),
		),
))
	at?.setArray(
		Uint16Array.from(at.getArray()!, (v) =>
			Math.round(((v + squares) / (2 * squares)) * 65535),
		),
	).setNormalized(true);
const scene = root.listScenes()[0]!;
const whole = doc.createNode(name).setScale([reach, reach, reach]);
for (const node of scene.listChildren()) {
	const short = (v: number) => Number(v.toFixed(6));
	node
		.setTranslation(node.getTranslation().map((v) => short(v / reach)) as vec3)
		.setRotation(node.getRotation().map(short) as vec4);
	whole.addChild(node);
}
scene.addChild(whole);
await doc.transform(
	prune({ keepAttributes: false }),
	weld(),
	quantize({ pattern: /^COLOR_0$/, quantizeColor: 8 }),
	reorder({ encoder: MeshoptEncoder, target: "size" }),
	together,
	textureCompress({ encoder: sharp, targetFormat: "webp", quality: 62 }),
	prune({ keepAttributes: true }),
);
doc
	.createExtension(EXTMeshoptCompression)
	.setRequired(true)
	.setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
const bytes = await io.writeBinary(doc);
const { issues } = await validateBytes(bytes);
const faults = issues.messages
	.filter((m) => m.severity === 0)
	.map((m) => [m.code, m.pointer].filter(Boolean).join(" "));
if (bytes.length > most) faults.push(`${bytes.length} bytes, exceeds ${most}`);
for (const it of root.listTextures())
	console.log(it.getName(), it.getImage()!.length);
if (
	keep(name, bytes, faults, {
		assets: join(dir, "../../works/ulugh-beg"),
		aside: join(work, "faulty"),
	})
)
	copyFileSync(join(work, name + ".blend"), join(dir, name + ".blend"));
else process.exitCode = 1;
console.log(name, bytes.length);
