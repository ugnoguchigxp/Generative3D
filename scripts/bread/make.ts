/** bun scripts/bread/make.ts [toast wheat ...] */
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
import type { Assets, ExtraFood, Food, Spare } from "./parts";

const { assets } = await readPart<Assets>("works/bread/assets.json");
const { extraFood } = await readPart<ExtraFood>("works/bread/extra-food.json");
const { tableFood } = await readPart<Food>("works/bread/food.json");
const { spare } = await readPart<Spare>("works/bread/spare.json");

const food = new Set([...Object.keys(tableFood), ...Object.keys(extraFood)]);
const dir = import.meta.dir;
const work = join(dir, "../../verification-reports/film/bread/blender");
const all = Object.keys({ ...assets, ...extraFood, ...spare });
const names = process.argv.length > 2 ? process.argv.slice(2) : all;
for (const name of names) if (!all.includes(name)) throw new Error(name);
mkdirSync(work, { recursive: true });
await buildProps(join(dir, "build.py"), work, ...names);
await MeshoptEncoder.ready;
const io = new NodeIO()
	.registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
	.registerDependencies({ "meshopt.encoder": MeshoptEncoder });
async function pack(file: string, withNormals: boolean) {
	const doc = await io.read(file);
	doc.setLogger({
		debug() {},
		info() {},
		warn: console.warn,
		error: console.error,
	});
	if (!withNormals)
		for (const mesh of doc.getRoot().listMeshes())
			for (const primitive of mesh.listPrimitives())
				primitive.setAttribute("NORMAL", null);
	await doc.transform(
		weld(),
		prune({ keepAttributes: true }),
		meshopt({ encoder: MeshoptEncoder, level: "high", quantizePosition: 13 }),
	);
	return io.writeBinary(doc);
}
for (const name of names) {
	const file = join(work, `${name}.glb`);
	const isFood = food.has(name);
	const most = isFood ? 40_000 : 20_000;
	let bytes = await pack(file, isFood);
	// The stage can recover normals. Keep the authored shapes and colours within the food budget.
	if (isFood && bytes.length > most) bytes = await pack(file, false);
	const { issues } = await validateBytes(bytes);
	const faults = issues.messages
		.filter((m) => m.severity === 0)
		.map((m) => [m.code, m.pointer].filter(Boolean).join(" "));
	if (bytes.length > most) faults.push(`${bytes.length} bytes, over ${most}`);
	const kept = keep(name, bytes, faults, {
		assets: join(dir, "../../works/bread"),
		aside: join(work, "faulty"),
	});
	if (kept)
		copyFileSync(join(work, `${name}.blend`), join(dir, `${name}.blend`));
	else process.exitCode = 1;
	console.log(name, bytes.length);
}
