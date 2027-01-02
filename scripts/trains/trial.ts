/**
 * The trial of ../src/algorithms/train as OBJ files Blender reads, one a kind, with a material a part.
 *   bun scripts/trains/trial.ts
 * What it makes goes to verification-reports/trains (not kept by git). The pictures are made by
 * bun scripts/blender.ts --python scripts/trains/render.py
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
	train,
	trainKinds,
	trainNames,
	trainParts,
} from "../../src/algorithms/train";
import { trainMaterials } from "../../src/parts/trains/three";

const out = join(import.meta.dir, "../../verification-reports/trains");
mkdirSync(out, { recursive: true });
writeFileSync(join(out, "names.json"), JSON.stringify(trainNames));
for (const name of trainNames) {
	const mesh = train(trainKinds[name], 7);
	const lines = [`mtllib ${name}.mtl`, `o ${name}`];
	let part = -1;
	for (let i = 0; i < mesh.position.length; i += 3)
		lines.push(
			`v ${mesh.position[i]!.toFixed(4)} ${mesh.position[i + 1]!.toFixed(4)} ${mesh.position[i + 2]!.toFixed(4)}`,
		);
	for (let t = 0; t < mesh.index.length; t += 3) {
		const own = mesh.extra.part!.data[mesh.index[t]!]!;
		if (own !== part) {
			part = own;
			lines.push(`usemtl ${trainParts[part]}`);
		}
		lines.push(
			`f ${mesh.index[t]! + 1} ${mesh.index[t + 1]! + 1} ${mesh.index[t + 2]! + 1}`,
		);
	}
	writeFileSync(join(out, `${name}.obj`), lines.join("\n"));
	const materials = trainMaterials(name);
	writeFileSync(
		join(out, `${name}.mtl`),
		Object.entries(materials)
			.map(
				([m, { color, emissive, opacity }]) =>
					`newmtl ${m}\nKd ${color.toArray().join(" ")}\nKe ${emissive.toArray().join(" ")}\nd ${opacity}\nKs 0.2 0.2 0.2\nNs 24`,
			)
			.join("\n\n"),
	);
	for (const material of Object.values(materials)) material.dispose();
	console.log(`[trains] ${name}: ${mesh.index.length / 3} triangles`);
}
