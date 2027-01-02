/**
 * The aeroplanes, as GLB files of at most 50 KB: one for each livery.
 *   bun scripts/planes/make.ts [hurricane camel ...]
 * Blender builds them (./build.py) from the tables in ./<name>.py and paints them; the originals go beside those, the
 * files to models/planes. What falls short is told of and goes to verification-reports/planes (not kept by git).
 * How they are used, and how one adds a livery: ../../docs/planes.md. LIVERIES=desert,night: only these.
 */
import { copyFileSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { NodeIO } from "@gltf-transform/core";
import {
	EXTMeshoptCompression,
	EXTTextureWebP,
	KHRMeshQuantization,
} from "@gltf-transform/extensions";
import { meshopt, prune, weld } from "@gltf-transform/functions";
import { validateBytes } from "gltf-validator";
import { MeshoptEncoder } from "meshoptimizer";
import sharp from "sharp";
import { keep } from "../models/keep";
import { buildProps } from "../workshop";

export const planes = [
	"flyer",
	"camel",
	"hurricane",
	"zero",
	"schwalbe",
	"tomcat",
	"lightning",
] as const;
export const MOST = 50_000;

if (import.meta.main) {
	const root = join(import.meta.dir, "../..");
	const work = join(root, "verification-reports/planes/work");
	const names = process.argv.length > 2 ? process.argv.slice(2) : planes;
	for (const name of names)
		if (!(planes as readonly string[]).includes(name))
			throw new Error(`there are ${planes.join(", ")}`);
	mkdirSync(work, { recursive: true });
	await MeshoptEncoder.ready;
	// (Two at a time: no more Blenders run on this machine. ../workshop.ts)
	const waiting = [...names];
	const trying = process.env.LIVERIES !== undefined;
	await Promise.all(
		[0, 1].map(async () => {
			for (let name = waiting.shift(); name; name = waiting.shift())
				await make(name);
		}),
	);

	async function make(name: string) {
		const own = new RegExp(`^${name}(-.+)?\\.png$`);
		const pictures = () => readdirSync(work).filter((it) => own.test(it));
		// (A picture of the last time is laid out for the shape of the last time.)
		for (const file of pictures()) rmSync(join(work, file));
		const said = await buildProps(
			join(import.meta.dir, "build.py"),
			work,
			name,
		);
		console.log(said.join("\n"));
		let good = true;
		const liveries = pictures().map((it) => it.slice(0, -4));
		for (const livery of liveries) {
			const io = new NodeIO()
				.registerExtensions([
					EXTMeshoptCompression,
					EXTTextureWebP,
					KHRMeshQuantization,
				])
				.registerDependencies({ "meshopt.encoder": MeshoptEncoder });
			const doc = await io.read(join(work, `${name}.glb`));
			doc.setLogger({
				debug() {},
				info() {},
				warn: console.warn,
				error: console.error,
			});
			doc.createExtension(EXTTextureWebP).setRequired(true);
			for (const material of doc.getRoot().listMaterials())
				material.setDoubleSided(true);
			// (What turns keeps its axis: a mesh in whole steps takes the place of its node for itself.)
			for (const node of doc.getRoot().listNodes())
				if (/^(prop|wing-)/.test(node.getName())) {
					node.addChild(doc.createNode().setMesh(node.getMesh()));
					node.setMesh(null);
				}
			await doc.transform(
				weld(),
				prune({ keepAttributes: true }),
				meshopt({
					encoder: MeshoptEncoder,
					level: "high",
					quantizePosition: 12,
					quantizeNormal: 8,
					quantizeTexcoord: 11,
				}),
			);
			const [texture] = doc.getRoot().listTextures();
			// As finely as it still goes in.
			let bytes = new Uint8Array();
			let quality = 92;
			for (; quality >= 40; quality -= 4) {
				const picture = await sharp(join(work, `${livery}.png`))
					.removeAlpha()
					.webp({ quality, smartSubsample: true, effort: 6 })
					.toBuffer();
				texture!.setImage(new Uint8Array(picture)).setMimeType("image/webp");
				bytes = await io.writeBinary(doc);
				if (bytes.length <= MOST) break;
			}
			const { issues } = await validateBytes(bytes);
			const faults = issues.messages
				.filter((it) => it.severity === 0)
				.map((it) => [it.code, it.pointer].filter(Boolean).join(" "));
			if (bytes.length > MOST)
				faults.push(`${bytes.length} bytes, more than ${MOST}`);
			const kept = keep(livery, bytes, faults, {
				assets: join(root, "models/planes"),
				aside: join(work, "faulty"),
			});
			good &&= kept;
			console.log(
				`${livery}: ${bytes.length} bytes, its picture ${texture!.getImage()!.length} (quality ${quality})`,
			);
		}
		if (!good) process.exitCode = 1;
		if (!good || trying) return;
		copyFileSync(
			join(work, `${name}.blend`),
			join(import.meta.dir, `${name}.blend`),
		);
		// What it was painted with before, and is not any more.
		const old = new RegExp(`^(${name}(?:-.+)?)\\.glb$`);
		for (const file of readdirSync(join(root, "models/planes"))) {
			const livery = old.exec(file)?.[1];
			if (livery && !liveries.includes(livery))
				rmSync(join(root, "models/planes", file));
		}
	}
}
