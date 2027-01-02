/** bun scripts/eye-lens/make.ts [eye chart ...] */
import { copyFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { NodeIO } from "@gltf-transform/core";
import {
	EXTMeshoptCompression,
	KHRMeshQuantization,
} from "@gltf-transform/extensions";
import { meshopt, prune, weld } from "@gltf-transform/functions";
import { validateBytes } from "gltf-validator";
import { MeshoptEncoder } from "meshoptimizer";
import { keep } from "../models/keep";
import { buildProps } from "../workshop";
import { readPart } from "../film/json/source";
import type { Assets } from "./parts";

const { assets } = await readPart<Assets>("works/eye-lens/assets.json");

const dir = import.meta.dir;
const work = join(dir, "../../verification-reports/film/eye-lens/blender");
const names =
	process.argv.length > 2 ? process.argv.slice(2) : Object.keys(assets);
for (const name of names)
	if (!Object.hasOwn(assets, name)) throw new Error(`unknown model: ${name}`);
mkdirSync(work, { recursive: true });
await buildProps(join(dir, "build.py"), work, ...names);
await MeshoptEncoder.ready;
const io = new NodeIO()
	.registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
	.registerDependencies({ "meshopt.encoder": MeshoptEncoder });
for (const name of names) {
	const doc = await io.read(join(work, `${name}.glb`));
	doc.setLogger({
		debug() {},
		info() {},
		warn: console.warn,
		error: console.error,
	});
	// Flat-shaded tabletop miniatures: drop normals so shared corners carry only position + vertex colour.
	for (const mesh of doc.getRoot().listMeshes())
		for (const primitive of mesh.listPrimitives())
			primitive.setAttribute("NORMAL", null);
	await doc.transform(
		weld(),
		prune({ keepAttributes: true }),
		meshopt({ encoder: MeshoptEncoder, level: "high", quantizePosition: 13 }),
	);
	const bytes = await io.writeBinary(doc);
	const { issues } = await validateBytes(bytes);
	const faults = issues.messages
		.filter((m) => m.severity === 0)
		.map((m) => [m.code, m.pointer].filter(Boolean).join(" "));
	if (bytes.length > 20_000)
		faults.push(`${bytes.length} bytes, exceeds 20,000`);
	const triangles = doc
		.getRoot()
		.listMeshes()
		.flatMap((m) => m.listPrimitives())
		.reduce((sum, p) => sum + (p.getIndices()?.getCount() ?? 0) / 3, 0);
	if (
		!keep(name, bytes, faults, {
			assets: join(dir, "../../works/eye-lens"),
			aside: join(work, "faulty"),
		})
	) {
		process.exitCode = 1;
		continue;
	}
	copyFileSync(join(work, `${name}.blend`), join(dir, `${name}.blend`));
	console.log(`${name}: ${bytes.length} bytes, ${triangles} triangles`);
}
