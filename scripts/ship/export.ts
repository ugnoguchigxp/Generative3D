import type { Mesh, Node } from "@gltf-transform/core";
import {
	equipment,
	type Gear,
	type Fitting,
} from "../../src/algorithms/boat/equipment";
import { original } from "../../src/algorithms/boat/originals";
import { beagle, planned, shipKinds } from "../../src/algorithms/boat/ship";
import {
	submarine,
	submarineKinds,
	type VesselPlan,
} from "../../src/algorithms/boat/submarine";
import { centreBreak, type Damage } from "../../src/algorithms/boat/wreck";
import { wrecked, shaped, type Piece } from "../../src/algorithms/boat/shaped";
import { faultsOfFile } from "../models/check";
import { compactSubmarine } from "./compact";
import { folder, model, io } from "./glb";

export async function assembled(
	plan: VesselPlan,
	damage?: number | Damage,
	lost: readonly string[] = [],
) {
	return encoded(
		plan,
		damage === undefined
			? undefined
			: wrecked(
					plan,
					typeof damage === "number"
						? { pose: "broken", cut: damage, lost }
						: damage,
				),
	);
}
async function encoded(plan: VesselPlan, sunken?: ReturnType<typeof wrecked>) {
	const { doc, scene, mesh } = model();
	doc.getRoot().listMaterials()[0]!.setDoubleSided(true);
	const stock = new Map<Gear, { base: Mesh; turn: Mesh }>();
	const surfaces = new Map<Piece["surface"], Mesh>();
	const node = (name: string, parent?: Node) => {
		const it = doc.createNode(name);
		(parent ?? scene).addChild(it);
		return it;
	};
	function put(group: Node, pieces: Piece[], fittings: Fitting[]) {
		for (const p of pieces) {
			const shared = surfaces.get(p.surface) ?? mesh(p.id, p.surface);
			surfaces.set(p.surface, shared);
			node(p.id, group)
				.setMesh(shared)
				.setTranslation([...p.at]);
		}
		for (const f of fittings) {
			const joint = equipment[f.gear];
			const root = node(f.id, group)
				.setTranslation([...f.at])
				.setRotation([0, Math.sin(f.yaw / 2), 0, Math.cos(f.yaw / 2)])
				// GLTFLoader treats extras.pivot as a container transform.
				.setExtras({ hinge: joint.pivot, axis: joint.axis, grip: joint.grip });
			let shared = stock.get(f.gear);
			if (!shared) {
				const { base, turn } = original(f.gear);
				shared = {
					base: mesh(f.gear + "-base", base),
					turn: mesh(f.gear + "-turn", turn),
				};
				stock.set(f.gear, shared);
			}
			for (const name of ["base", "turn"] as const) {
				const n = node(name, root).setMesh(shared[name]);
				if (name === "turn") {
					const [x, y, z] = joint.axis,
						k = Math.sin(f.angle / 2);
					n.setTranslation([...joint.pivot]).setRotation([
						x * k,
						y * k,
						z * k,
						Math.cos(f.angle / 2),
					]);
				}
			}
		}
	}

	if (!sunken)
		put(
			node("ship").setTranslation([0, -plan.asked.draught, 0]),
			shaped(plan),
			plan.fittings,
		);
	else {
		scene.setExtras({ wreck: sunken.record });
		for (const half of sunken.sections) {
			const group = node(half.name);
			group
				.setTranslation([...half.at])
				.setRotation([0, 0, Math.sin(half.roll / 2), Math.cos(half.roll / 2)]);
			group.setExtras({ from: half.from, to: half.to, bounds: half.bounds });
			put(group, half.pieces, half.fittings);
		}
	}
	const bytes = await io.writeBinary(doc);
	const faults = await faultsOfFile(bytes);
	if (faults.length) throw Error(faults.join(", "));
	return bytes;
}
export async function exportShips() {
	for (const plan of [
		...shipKinds.map((kind) => planned({ kind }, 0)),
		planned(beagle, 0),
		...submarineKinds.map((kind) => submarine({ kind }, 0)),
	]) {
		const kind =
			plan.rig === "barque" && plan.asked.outfit === "survey"
				? "beagle"
				: plan.asked.kind;
		const name = folder + "/" + kind;
		await Bun.write(name + ".json", JSON.stringify(plan, null, 2));
		await Bun.write(name + ".glb", await assembled(plan));
		if (plan.rig === "submarine")
			await Bun.write(name + "-web.glb", await compactSubmarine(plan));
		const sunken = wrecked(plan, centreBreak);
		await Bun.write(name + "-wreck.glb", await encoded(plan, sunken));
		await Bun.write(
			name + "-wreck.json",
			JSON.stringify({ plan: kind + ".json", ...sunken.record }, null, 2),
		);
	}
}
