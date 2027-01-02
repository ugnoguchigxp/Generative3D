/**
 * Models that any work may use, as GLB files of at most 40 KB: beasts, instruments of music, simple machines and mills.
 *   bun scripts/commons/make.ts [cow windmill ...]
 * Blender builds them (./build.py); the originals go beside this, the files to models/commons. What falls short is told of
 * and goes to verification-reports/models/commons (not kept by git). What turns has a clip that does so (../../docs/commons.md).
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { type Document, NodeIO } from "@gltf-transform/core";
import {
	EXTMeshoptCompression,
	EXTTextureWebP,
	KHRMeshQuantization,
} from "@gltf-transform/extensions";
import { dedup, meshopt, prune, weld } from "@gltf-transform/functions";
import { validateBytes } from "gltf-validator";
import { MeshoptEncoder } from "meshoptimizer";
import sharp from "sharp";
import { keep } from "../models/keep";
import { buildProps } from "../workshop";

/** Each with the script that builds it. */
export const commons: Readonly<Record<string, string>> = {
	cow: "beasts",
	pig: "beasts",
	snake: "beasts",
	piano: "music",
	violin: "music",
	guitar: "music",
	flute: "music",
	trumpet: "music",
	drum: "music",
	taiko: "music",
	pulley: "machines",
	crank: "machines",
	windmill: "mills",
	waterwheel: "mills",
};
/** Bytes that a file may have at the most: what the owner asked for. */
export const MOST = 40_000;

type Clip = {
	name: string;
	seconds: number;
	tracks: {
		node: string;
		path: "rotation" | "translation" | "scale";
		values: number[][];
	}[];
};

/** What ./common.py says of how the pieces go, as animations of the file. */
function animate(doc: Document, clips: readonly Clip[]) {
	const root = doc.getRoot();
	const buffer = root.listBuffers()[0]!;
	for (const { name, seconds, tracks } of clips) {
		const clip = doc.createAnimation(name);
		for (const { node, path, values } of tracks) {
			const target = root.listNodes().find((it) => it.getName() === node);
			if (!target) throw new Error(`${name}: there is no ${node}`);
			const times = values.map((_, i) => (seconds * i) / (values.length - 1));
			const sampler = doc
				.createAnimationSampler()
				.setInput(
					doc
						.createAccessor()
						.setType("SCALAR")
						.setArray(new Float32Array(times))
						.setBuffer(buffer),
				)
				.setOutput(
					doc
						.createAccessor()
						.setType(path === "rotation" ? "VEC4" : "VEC3")
						.setArray(new Float32Array(values.flat()))
						.setBuffer(buffer),
				);
			clip
				.addSampler(sampler)
				.addChannel(
					doc
						.createAnimationChannel()
						.setTargetNode(target)
						.setTargetPath(path)
						.setSampler(sampler),
				);
		}
	}
}

/** The same file without what goes without saying, and with numbers no longer than they have to be. */
function thin(bytes: Uint8Array): Uint8Array {
	const view = new DataView(bytes.buffer, bytes.byteOffset);
	const long = view.getUint32(12, true);
	const told = JSON.parse(
		new TextDecoder().decode(bytes.subarray(20, 20 + long)),
	);
	const unsaid: Readonly<Record<string, unknown>> = {
		normalized: false,
		byteOffset: 0,
		interpolation: "LINEAR",
	};
	/** The shortest number that a float of four bytes holds as the same. */
	const short = (n: number) => {
		for (let digits = 1; digits < 9; digits++) {
			const less = Number(n.toPrecision(digits));
			if (Math.fround(less) === Math.fround(n)) return less;
		}
		return n;
	};
	for (const node of told.nodes)
		for (const key of ["translation", "rotation", "scale"])
			if (node[key]) node[key] = node[key].map(short);
	const text = JSON.stringify(told, (key, value) =>
		unsaid[key] === value ? undefined : value,
	);
	const json = new TextEncoder().encode(
		text.padEnd(Math.ceil(text.length / 4) * 4),
	);
	const rest = bytes.subarray(20 + long);
	const out = new Uint8Array(20 + json.length + rest.length);
	out.set(bytes.subarray(0, 20));
	out.set(json, 20);
	out.set(rest, 20 + json.length);
	const head = new DataView(out.buffer);
	head.setUint32(8, out.length, true);
	head.setUint32(12, json.length, true);
	return out;
}

if (import.meta.main) {
	const dir = import.meta.dir;
	const root = join(dir, "../..");
	const work = join(root, "verification-reports/models/commons");
	const names =
		process.argv.length > 2 ? process.argv.slice(2) : Object.keys(commons);
	for (const name of names)
		if (!Object.hasOwn(commons, name))
			throw new Error(`there are ${Object.keys(commons).join(", ")}`);
	mkdirSync(work, { recursive: true });
	const said = await buildProps(
		join(dir, "build.py"),
		work,
		...names.map((name) => `${commons[name]}/${name}`),
	);
	console.log(said.join("\n"));
	await MeshoptEncoder.ready;
	const io = new NodeIO()
		.registerExtensions([
			EXTMeshoptCompression,
			EXTTextureWebP,
			KHRMeshQuantization,
		])
		.registerDependencies({ "meshopt.encoder": MeshoptEncoder });
	for (const name of names) {
		const doc = await io.read(join(work, `${name}.glb`));
		doc.setLogger({
			debug() {},
			info() {},
			warn: console.warn,
			error: console.error,
		});
		const moves = join(work, `${name}.json`);
		if (existsSync(moves) && commons[name] !== "beasts")
			animate(doc, JSON.parse(readFileSync(moves, "utf8")) as Clip[]);
		for (const material of doc.getRoot().listMaterials())
			if (material.getName() === "water") {
				const [r, g, b] = material.getBaseColorFactor();
				material
					.setAlphaMode("BLEND")
					.setBaseColorFactor([r, g, b, 0.72])
					.setRoughnessFactor(0.15);
			}
		// (What moves keeps its bearing: a mesh in whole steps takes the place of its node for itself.)
		for (const node of doc.getRoot().listNodes())
			if (node.getMesh() && !node.getSkin() && node.getName() !== name) {
				node.addChild(doc.createNode().setMesh(node.getMesh()));
				node.setMesh(null);
			}
		const picture = join(work, `${name}.png`);
		const [texture] = doc.getRoot().listTextures();
		if (texture) {
			doc.createExtension(EXTTextureWebP).setRequired(true);
			texture
				.setImage(
					new Uint8Array(
						await sharp(picture)
							.removeAlpha()
							.webp({ quality: 82, smartSubsample: true, effort: 6 })
							.toBuffer(),
					),
				)
				.setMimeType("image/webp");
		}
		await doc.transform(
			weld(),
			dedup(),
			prune({ keepAttributes: false, keepLeaves: true }),
			meshopt({
				encoder: MeshoptEncoder,
				level: "high",
				quantizePosition: 13,
				quantizeNormal: 8,
				quantizeColor: 8,
				quantizeTexcoord: 11,
				quantizeWeight: 8,
			}),
		);
		const bytes = thin(await io.writeBinary(doc));
		const { issues } = await validateBytes(bytes);
		const faults = issues.messages
			.filter((it) => it.severity === 0)
			.map((it) => [it.code, it.pointer].filter(Boolean).join(" "));
		if (bytes.length > MOST)
			faults.push(`${bytes.length} bytes, more than ${MOST}`);
		const triangles = doc
			.getRoot()
			.listNodes()
			.flatMap((it) => it.getMesh()?.listPrimitives() ?? [])
			.reduce((sum, it) => sum + it.getIndices()!.getCount() / 3, 0);
		const clips = doc
			.getRoot()
			.listAnimations()
			.map((it) => it.getName());
		console.log(
			`${name}: ${bytes.length} bytes, ${triangles} triangles, ${clips.join(" ") || "still"}`,
		);
		if (
			!keep(name, bytes, faults, {
				assets: join(root, "models/commons"),
				aside: join(work, "faulty"),
			})
		) {
			process.exitCode = 1;
			continue;
		}
		copyFileSync(join(work, `${name}.blend`), join(dir, `${name}.blend`));
	}
}
