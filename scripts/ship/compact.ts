import { Logger, Verbosity, type Mesh } from "@gltf-transform/core";
import { meshopt, prune, weld } from "@gltf-transform/functions";
import { MeshoptEncoder, MeshoptDecoder } from "meshoptimizer";
import { clipped, shaped } from "../../src/algorithms/boat/shaped";
import { paint } from "../../src/algorithms/boat/paint";
import type { SubmarinePlan } from "../../src/algorithms/boat/submarine";
import { faultsOfFile } from "../models/check";
import { model, io } from "./glb";

/** Web copy only. Reflect the fixed shell across the centreline. Keep the asymmetric
 * masts whole, and the turning screws on their original shafts. No triangle reduction. */
export async function compactSubmarine(plan: SubmarinePlan) {
	await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
	const { doc, scene, mesh } = model();
	doc.setLogger(new Logger(Verbosity.WARN));
	doc.getRoot().listMaterials()[0]!.setDoubleSided(true);
	const root = doc
		.createNode("ship")
		.setTranslation([0, -plan.asked.draught, 0]);
	scene.addChild(root);
	const half = paint().out;
	let screw: Mesh | undefined;
	for (const part of shaped(plan)) {
		if (part.axis) {
			screw ??= mesh("screw", part.surface);
			const pivot = doc
				.createNode(part.id)
				.setTranslation([...part.at])
				.setExtras({ axis: part.axis });
			pivot.addChild(doc.createNode().setMesh(screw));
			root.addChild(pivot);
		} else if (part.id === "masts") {
			root.addChild(
				doc.createNode(part.id).setMesh(mesh(part.id, part.surface)),
			);
		} else {
			const right = clipped(part.surface, 0, 1, 0);
			const base = half.position.length / 3;
			for (const i of right.index) half.index.push(base + i);
			for (const key of ["position", "normal", "tint"] as const)
				half[key].push(...right[key]);
		}
	}
	const shell = mesh("shell", half);
	root.addChild(doc.createNode("starboard").setMesh(shell));
	root.addChild(doc.createNode("port").setMesh(shell).setScale([-1, 1, 1]));
	await doc.transform(
		weld(),
		prune({ keepAttributes: true }),
		meshopt({
			encoder: MeshoptEncoder,
			level: "high",
			quantizePosition: 14,
			quantizeNormal: 8,
		}),
	);
	const bytes = await io.writeBinary(doc);
	const faults = await faultsOfFile(bytes);
	if (faults.length) throw Error(faults.join(", "));
	return bytes;
}
