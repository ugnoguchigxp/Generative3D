import { expect, test } from "bun:test";
import {
	Box3,
	InstancedMesh,
	Mesh,
	Matrix4,
	Vector3,
	type Object3D,
} from "three";
import { growth, tipsAt } from "../src/parts/trees/growth";
import { growingTree } from "../src/parts/trees/growing";
import { createWillow } from "../src/props/modelled/planting";
import { paths } from "../src/props/modelled/planting/grains";
import {
	season,
	spring,
	summers,
	youngWillow,
} from "../src/props/modelled/planting/years";
import { modelled } from "../src/props/modelled";
import { models } from "../src/props/modelled/plans";
import { standIn } from "./stand-ins";

test("the fork stays put and thickens while the tips travel, even through a zero length segment", () => {
	const tree = growth({
		at: [
			[0, 0, 0],
			[0, 1, 0],
			[0, 1, 0],
			[0, 2, 0],
			[1, 1, 0],
		],
		parent: [-1, 0, 1, 2, 1],
		radius: [0.05, 0.04, 0.04, 0.01, 0.01],
	});
	expect(tree.tip(4, 0)).toEqual([0, 0, 0]);
	expect(tree.tip(4, 0.25)).toEqual([0, 0.5, 0]);
	expect(tree.tip(4, 0.75)).toEqual([0.5, 1, 0]);
	expect(tree.tip(1, 0.75)).toEqual([0, 1, 0]);
	expect(tree.tip(2, 0.5)).toEqual([0, 1, 0]);
	expect(tree.thickness(1, 0.75)).toBeGreaterThan(tree.thickness(1, 0.5));
	expect(tipsAt(tree, 1)).toEqual([3, 4]);
	const { tree: willow } = youngWillow();
	for (const [i, p] of willow.parent.entries()) {
		if (p < 0) continue;
		expect(willow.reached[i]!).toBeGreaterThanOrEqual(willow.reached[p]!);
		expect(willow.fraction(i, willow.reached[p]! - 0.001)).toBe(0);
		expect(willow.fraction(i, 1)).toBe(1);
	}
});
function mesh(object: Object3D, name: string) {
	const m = object.getObjectByName(name);
	if (!(m instanceof InstancedMesh)) throw new Error(name);
	return m;
}
function snapshot(object: Object3D) {
	const out: number[] = [];
	object.traverse((part) => {
		if (part instanceof Mesh && part.name === "wood")
			out.push(Bun.hash.crc32(part.geometry.getAttribute("position").array));
		if (!(part instanceof InstancedMesh) || !part.count) return;
		out.push(
			part.count,
			Bun.hash.crc32(part.instanceMatrix.array.subarray(0, part.count * 16)),
		);
		if (part.instanceColor)
			out.push(
				Bun.hash.crc32(part.instanceColor.array.subarray(0, part.count * 3)),
			);
	});
	return out;
}
test("four winters keep their branches, and the fifth summer is the title tree, regardless of seeking", () => {
	const [bud, live, full, air] = (
		["planted", "grows", "grown", "of-air"] as const
	).map((does) => createWillow({ does }));
	const frame = (t: number) => {
		live!.runs!(t);
		return snapshot(live!.object);
	};
	expect(frame(-1)).toEqual(snapshot(bud!.object));
	const bare = live!.object.getObjectByName("wood");
	if (!(bare instanceof Mesh)) throw new Error("wood");
	const leaves = mesh(live!.object, "leaves");
	const before = frame(5.34);
	let count = 0;
	const frames = [];
	for (const year of summers.keys()) {
		const start = spring(year);
		frame(start);
		expect(leaves.count).toBe(0);
		frame(start + 0.98);
		const wood = bare.geometry.drawRange.count;
		expect(leaves.count).toBeGreaterThan(count);
		count = leaves.count;
		air!.runs!(start + 0.98);
		expect(mesh(air!.object, "leaves").count).toBe(count);
		expect(mesh(air!.object, "grains").count).toBeGreaterThan(0);
		frames.push(frame(start + 1.45));
		if (year < 4) {
			expect(leaves.count).toBeLessThan(count);
			expect(leaves.count).toBeGreaterThan(0);
			frame(start + 1.88);
			expect(leaves.count).toBe(0);
			expect(bare.geometry.drawRange.count).toBe(wood);
			const twig = snapshot(live!.object);
			expect(frame(spring(year + 1))).toEqual(twig);
		}
	}
	expect(count).toBe(128 * 62);
	expect(frame(100)).toEqual(snapshot(full!.object));
	const box = new Box3().setFromObject(full!.object, true);
	for (const p of [box.max, box.min]) {
		expect(Math.abs(p.y)).toBeLessThanOrEqual(1.75);
		expect(Math.abs(p.x)).toBeLessThanOrEqual(1.15);
		expect(Math.abs(p.z)).toBeLessThanOrEqual(0.675);
	}
	expect(frame(5.34)).toEqual(before);
	for (let year = 4; year >= 0; year--)
		expect(frame(spring(year) + 1.45)).toEqual(frames[year]!);
	air!.runs!(17);
	const end = snapshot(air!.object);
	air!.runs!(4.6);
	air!.runs!(40);
	expect(snapshot(air!.object)).toEqual(end);
	for (const it of [bud, live, full, air]) it!.dispose();
});
test("air reaches a real leaf in each summer and follows the wood to its foot", () => {
	const b = youngWillow();
	const tree = growingTree(b);
	const leaf = mesh(tree.object, "leaves");
	const mat = new Matrix4(),
		base = new Vector3();
	for (const [i, u] of summers.entries()) {
		tree.set(season(spring(i) + 0.97));
		const places = new Set<string>();
		const key = (v: Vector3) =>
			v
				.toArray()
				.map((n) => n.toFixed(5))
				.join(",");
		for (let k = 0; k < leaf.count; k++) {
			leaf.getMatrixAt(k, mat);
			places.add(key(base.setFromMatrixPosition(mat)));
		}
		const routes = paths(b.tree, tree.anchors(u), u);
		expect(routes).toHaveLength(8);
		for (const { way } of routes) {
			expect(places.has(key(way[0]!))).toBe(true);
			expect(way.at(-1)!.y).toBe(0);
			expect(way.length).toBeGreaterThan(3);
		}
	}
	tree.dispose();
});
test("only the intended models grow a tree, and their assembled size includes it", async () => {
	const page = standIn();
	try {
		for (const [name, does, hasTree] of [
			["treehole", "hole-opens", true],
			["greatscales", "dug-tree", true],
			["greatscales", "soil", false],
			["dialscale", "plant", true],
			["dialscale", "chair", false],
		] as const) {
			const prop = modelled[name]!({ does });
			await prop.ready;
			prop.runs!(-1);
			const wood = prop.object.getObjectByName("wood");
			expect(!!wood).toBe(hasTree);
			if (wood) {
				prop.object.updateMatrixWorld(true);
				const start = new Box3().setFromObject(wood, true);
				prop.runs!(10);
				prop.object.updateMatrixWorld(true);
				const after = new Box3().setFromObject(wood, true);
				if (name === "dialscale")
					expect(after.max.y - start.max.y).toBeGreaterThan(0.14);
				if (name === "greatscales")
					expect(after.max.y - start.max.y).toBeGreaterThan(0.1);
				const size = new Box3()
					.setFromObject(prop.object, true)
					.getSize(new Vector3());
				for (const [k, extent] of models[name].size.entries())
					expect(size.getComponent(k)).toBeWithin(extent * 0.8, extent + 0.005);
			}
			prop.dispose();
		}
	} finally {
		page.restore();
	}
});
