import { expect, test } from "bun:test";
import { join } from "node:path";
import { NodeIO } from "@gltf-transform/core";
import {
	EXTMeshoptCompression,
	KHRMeshQuantization,
} from "@gltf-transform/extensions";
import { getBounds } from "@gltf-transform/functions";
import { MeshoptDecoder } from "meshoptimizer";
import { Vector3 } from "three";
import { mendeleev } from "../src/props/modelled/mendeleev";
import { fileOf, type Model } from "../src/props/modelled/plans";

type Name = keyof typeof mendeleev;
const files = Object.keys(mendeleev) as Name[];
const asset = (name: Name) =>
	join(import.meta.dir, "../src/props/modelled/assets", name + ".glb");
await MeshoptDecoder.ready;
const io = new NodeIO()
	.registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
	.registerDependencies({ "meshopt.decoder": MeshoptDecoder });
async function partsOf(name: Name) {
	const nodes = (await io.read(asset(name))).getRoot().listNodes();
	return new Map(
		nodes.map((node) => {
			const { min, max } = getBounds(node);
			const lo = new Vector3(...min),
				hi = new Vector3(...max);
			return [
				node.getName(),
				{ lo, hi, centre: lo.clone().lerp(hi, 0.5) },
			] as const;
		}),
	);
}

test.each(files)(
	"%s has its Blender source and all its moving parts in a single GLB of at most 20,000 bytes",
	async (name) => {
		expect(
			await Bun.file(
				join(import.meta.dir, "../scripts/stage-props", name + ".blend"),
			).exists(),
		).toBe(true);
		expect(Bun.file(asset(name)).size).toBeLessThanOrEqual(20_000);
		const parts = await partsOf(name);
		const model: Model = mendeleev[name];
		for (const [does, plays] of Object.entries(model.plays!)) {
			expect(fileOf(name, { does })).toBe(name);
			for (const [part, movement] of Object.entries(plays)) {
				expect(parts.has(part)).toBe(true);
				if (movement.with) expect(plays[movement.with]).toBeDefined();
				let last = -Infinity;
				for (const key of movement.keys) {
					expect(key.at).toBeGreaterThan(last);
					last = key.at;
				}
			}
		}
	},
);
