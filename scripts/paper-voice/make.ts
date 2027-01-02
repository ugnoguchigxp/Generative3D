/** bun scripts/paper-voice/make.ts [phonautograph sheet ...] */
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

const { assets } = await readPart<Assets>("works/paper-voice/assets.json");

const most = 20_000;
const dir = import.meta.dir;
const work = join(dir, "../../verification-reports/film/paper-voice/blender");
const all = Object.keys(assets);
const names = process.argv.length > 2 ? process.argv.slice(2) : all;
for (const name of names) if (!all.includes(name)) throw new Error(name);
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
	// The page computes creased normals from the face angles (works/paper-voice/stage.json).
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
	if (bytes.length > most) faults.push(`${bytes.length} bytes, over ${most}`);
	const kept = keep(name, bytes, faults, {
		assets: join(dir, "../../works/paper-voice"),
		aside: join(work, "faulty"),
	});
	if (kept)
		copyFileSync(join(work, `${name}.blend`), join(dir, `${name}.blend`));
	else process.exitCode = 1;
	console.log(name, bytes.length);
}
