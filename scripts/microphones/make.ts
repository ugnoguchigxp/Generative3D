/** Rebuilds the two tabletop microphones with Blender. Run with bun scripts/microphones/make.ts. */
import { copyFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { NodeIO } from "@gltf-transform/core";
import {
	EXTMeshoptCompression,
	KHRMeshQuantization,
} from "@gltf-transform/extensions";
import {
	join as joinMeshes,
	meshopt,
	prune,
	weld,
} from "@gltf-transform/functions";
import { MeshoptEncoder } from "meshoptimizer";
import { faultsOfFile } from "../models/check";
import { keep } from "../models/keep";
import { buildProps } from "../workshop";

const dir = import.meta.dir;
const work = join(
	dir,
	"../../verification-reports/film/helen-on-stage/blender",
);
const models = [
	{
		name: "carbon-microphone",
		assets: join(dir, "../../works/helen-on-stage"),
		compress: true,
	},
	{
		name: "silver-microphone",
		assets: join(dir, "../../models/microphones"),
		compress: false,
	},
];

mkdirSync(work, { recursive: true });
await buildProps(join(dir, "build.py"), work);
await MeshoptEncoder.ready;
const io = new NodeIO()
	.registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
	.registerDependencies({ "meshopt.encoder": MeshoptEncoder });
for (const { name, assets, compress } of models) {
	const doc = await io.read(join(work, `${name}.glb`));
	if (compress) {
		await doc.transform(
			joinMeshes({
				filter: (node) => !node.getName().startsWith("Tension spring"),
			}),
		);
	}
	// The episode rebuilds smooth normals from the welded positions when it loads the GLB.
	for (const mesh of doc.getRoot().listMeshes())
		for (const primitive of mesh.listPrimitives())
			if (compress || primitive.getMaterial()?.getName() === "Acoustic cloth")
				primitive.setAttribute("NORMAL", null);
	await doc.transform(weld(), prune({ keepAttributes: true }));
	if (compress)
		await doc.transform(
			meshopt({
				encoder: MeshoptEncoder,
				level: "medium",
				quantizePosition: 11,
			}),
		);
	const bytes = await io.writeBinary(doc);
	const faults = await faultsOfFile(bytes);
	if (bytes.length > 20_000)
		faults.push(`${bytes.length} bytes, exceeds 20,000`);
	if (keep(name, bytes, faults, { assets, aside: join(work, "faulty") })) {
		copyFileSync(join(work, `${name}.blend`), join(dir, `${name}.blend`));
		console.log(`${name}: ${bytes.length} bytes`);
	} else process.exitCode = 1;
}
