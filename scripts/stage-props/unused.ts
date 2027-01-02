/** References to the stage props in the parts browser. Never execute a work or remove an asset. */
import { NodeIO } from "@gltf-transform/core";
import { readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import {
	filesFor,
	models,
	type Model,
	type ModelName,
} from "../../src/props/modelled/plans";
import { files as inChat } from "../explain/files";
import { thingsIn } from "../play/build";
import { dataOf } from "../play/library";
import { stockFor } from "../play/stock";

const folder = "src/props/modelled/assets";
const registered = (Object.keys(models) as ModelName[]).sort();
function variants(name: ModelName) {
	const { of }: Model = models[name];
	return of
		? [
				...new Set(
					of.of.flatMap((value) => filesFor(name, { [of.name]: value })),
				),
			]
		: filesFor(name);
}

const io = new NodeIO();
/** Count triangles in the stored meshes once, regardless of the number of instances. */
async function geometry(root: string, path: string) {
	const { json } = await io.binaryToJSON(
		await Bun.file(join(root, path)).bytes(),
	);
	let triangles = 0;
	for (const mesh of json.meshes ?? []) {
		for (const { mode = 4, indices, attributes } of mesh.primitives) {
			const count = json.accessors![indices ?? attributes.POSITION!]!.count;
			if (mode === 4) triangles += Math.floor(count / 3);
			if (mode === 5 || mode === 6) triangles += Math.max(0, count - 2);
		}
	}
	return { path, triangles };
}

type Source = { source: string; work: unknown };
export async function auditProps(root: string, saved?: readonly Source[]) {
	const scan = (pattern: string) =>
		[...new Bun.Glob(pattern).scanSync({ cwd: root, onlyFiles: true })].sort();
	const read = (path: string): unknown =>
		JSON.parse(readFileSync(join(root, path), "utf8"));
	const props = new Map<string, Set<string>>();
	const files = new Map<string, Set<string>>();
	const stock = new Map<string, string>();
	function mark(uses: Map<string, Set<string>>, key: string, source: string) {
		if (!uses.has(key)) uses.set(key, new Set());
		uses.get(key)!.add(source);
	}
	function play(work: unknown, source: string) {
		for (const { prop, values } of thingsIn(work)) {
			if (typeof prop !== "string" || !Object.hasOwn(models, prop)) continue;
			mark(props, prop, source);
			const other = stockFor(prop, Object(values));
			if (other) stock.set(prop, `models/tabletop/${other}.glb`);
			else
				for (const file of filesFor(prop as ModelName, Object(values)))
					mark(files, file, source);
		}
	}

	for (const path of scan("scripts/play/**/*.json")) play(read(path), path);
	const places = "scripts/write/places.json";
	for (const path of scan(places)) play({ stages: read(path) }, path);
	for (const { source, work } of saved ?? []) play(work, source);
	// Some publications bundle the entire catalogue. Only a script is evidence of use.
	let published = 0;
	for (const path of scan("verification-reports/theater/{sample,sound}/*.js")) {
		const data = await dataOf(join(root, path));
		if (data && typeof data === "object" && "work" in data) {
			play(data.work, path);
			published++;
		}
	}
	for (const file of inChat) mark(files, file, "scripts/explain/files.ts");

	// Film files may name a GLB directly, list the files to pack, or call a maker.
	const declared = new Set<string>();
	const dynamic = new Set<string>();
	function film(value: unknown, path: string) {
		if (typeof value === "string") {
			for (const [, call, name] of value.matchAll(
				/\b(drawnModel|fetched)\(\s*(?:["']([\w-]+)["'])?/g,
			)) {
				if (!name) dynamic.add(path);
				else if (call === "fetched") mark(files, name, path);
				else if (Object.hasOwn(models, name)) {
					for (const file of variants(name as ModelName))
						mark(files, file, path);
				}
			}
			return;
		}
		if (!value || typeof value !== "object") return;
		for (const [key, part] of Object.entries(value)) {
			if (key === "note") continue;
			if (key === "$asset" && typeof part === "string") {
				const asset = join(dirname(path), part);
				if (dirname(asset) === folder && asset.endsWith(".glb"))
					mark(files, basename(asset, ".glb"), path);
			}
			if (
				key === "props" &&
				basename(path) === "episode.json" &&
				Array.isArray(part)
			) {
				for (const file of part)
					if (typeof file === "string") mark(files, file, path);
				if (part.length) declared.add(dirname(path));
			}
			film(part, path);
		}
	}
	for (const path of [
		...scan("works/**/*.json"),
		...scan("examples/film/**/*.json"),
	])
		film(read(path), path);

	const alternatives = Map.groupBy(scan("models/**/*.glb"), (path) =>
		basename(path, ".glb"),
	);
	const rows = [];
	for (const name of registered) {
		const sources = new Set(props.get(name));
		const assets = [];
		const others = new Set<string>();
		for (const file of variants(name)) {
			const usedBy = [...(files.get(file) ?? [])].sort();
			for (const source of usedBy) sources.add(source);
			assets.push({
				...(await geometry(root, `${folder}/${file}.glb`)),
				usedBy,
			});
			for (const path of alternatives.get(file) ?? []) others.add(path);
		}
		rows.push({
			name,
			label: models[name].label,
			usedBy: [...sources].sort(),
			assets,
			stock: stock.get(name),
			sameName: await Promise.all(
				[...others].map((path) => geometry(root, path)),
			),
		});
	}
	const unused = rows.filter((row) => !row.usedBy.length);
	const partial = rows.filter(
		(row) =>
			row.usedBy.length && row.assets.some((file) => !file.usedBy.length),
	);
	return {
		saved: saved?.length ?? null,
		published,
		unresolved: [...dynamic].filter((path) => !declared.has(dirname(path))),
		total: rows.length,
		unused,
		partial,
		used: rows.filter((row) => row.assets.every((file) => file.usedBy.length)),
	};
}
