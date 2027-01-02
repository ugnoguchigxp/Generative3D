import {
	DoubleSide,
	Group,
	Mesh,
	MeshLambertMaterial,
	TorusGeometry,
} from "three";
import { clamp, smooth, type V } from "../../../algorithms/vector";
import { oak } from "../../../parts/trees/broadleaves";
import { growth } from "../../../parts/trees/growth";
import {
	bladeGeometry,
	boughs,
	growingTree,
	limbs,
} from "../../../parts/trees/growing";
import { youngWillow } from "./years";

/** The model ground is cut away in front of the roots. The crown spreads back over the soil. */
function overHole() {
	const habit = {
		...oak.habit,
		height: 1.9,
		girth: 0.031,
		tip: 0.003,
		internode: { long: 0.101 },
	};
	const foliage = { ...oak.foliage, long: 0.29, wide: 0.24 };
	const crown = boughs(
		{ ...oak, habit, foliage },
		{
			leaves: 36,
			leaf: [0.052, 0.091],
			wide: 0.61,
			shape: "ovate",
			stalk: [0.004, 0.008],
		},
		[0.484, 1.56, 0.148],
	);
	const at = crown.tree.at.map(([x, y, z]): V => [
		x,
		y,
		z - 0.21 * smooth(0, 0.83, y),
	]);
	const tree = growingTree({ ...crown, tree: growth({ ...crown.tree, at }) });
	tree.object.position.set(0, 0.406, 0.24);
	tree.set({ progress: 1, summer: 1, open: 1, autumn: 0 });
	return { object: tree.object, dispose: tree.dispose };
}

/** Bind the same bare limbs at the right edge of the pan. Let the tips fan out beyond the cords. */
function dugOut() {
	const { tree } = youngWillow();
	const object = new Group();
	const at = tree.at.map(([x, y, z]): V => {
		const along = 0.542 + 0.535 * y;
		const bound = 1 - smooth(0, 0.53, Math.abs(along - 1.51));
		const spread = 0.31 - 0.22 * bound;
		const base =
			0.5575 - 0.089 * smooth(0, 0.6, y) + 0.087 * smooth(0.65, 1.8, y);
		return [along, Math.max(0.439, base - x * spread), 0.02 + z * spread];
	});
	const wood = limbs(growth({ ...tree, at }));
	wood.set(1);
	const tie = new Mesh(
		new TorusGeometry(0.077, 0.011, 6, 24),
		new MeshLambertMaterial({ color: 0xb88c50 }),
	);
	tie.rotation.y = Math.PI / 2;
	tie.position.set(1.51, 0.555, 0.02);
	tie.castShadow = true;
	object.add(wood.mesh, tie);
	return {
		object,
		dispose() {
			wood.dispose();
			tie.geometry.dispose();
			tie.material.dispose();
		},
	};
}

/** A single shoot in a small pot. Alternate the leaves around the stem. */
function seedling() {
	const object = new Group();
	object.position.set(0, 0.68, 0.03);
	const at = Array.from({ length: 11 }, (_, i): V => [
		0.012 * Math.sin(i * 0.67),
		0.029 * i,
		0.006 * Math.sin(i),
	]);
	const tree = growth({
		at,
		parent: at.map((_, i) => i - 1),
		radius: at.map((_, i) => 0.006 - i * 0.00037),
	});
	const stem = limbs(tree);
	object.add(stem.mesh);
	const shape = bladeGeometry({
		leaves: 1,
		leaf: [0.08, 0.11],
		shape: "ovate",
		wide: 0.52,
		stalk: [0, 0],
	});
	const leaves = at.slice(2, -1).map((_, j) => {
		const n = j + 2;
		const leaf = new Mesh(
			shape,
			new MeshLambertMaterial({
				color: j > 6 ? 0x9fb563 : 0x739747,
				side: DoubleSide,
			}),
		);
		leaf.position.set(...at[n]!);
		leaf.rotation.order = "YXZ";
		leaf.rotation.y = 2.4 * j;
		leaf.castShadow = leaf.receiveShadow = true;
		object.add(leaf);
		return { leaf, n };
	});
	function set(seconds: number) {
		const u = 0.36 + 0.64 * clamp((seconds - 0.6) / 5.4);
		stem.set(u);
		for (const { leaf, n } of leaves) {
			const open = smooth(
				tree.reached[n]!,
				Math.min(1, tree.reached[n]! + 0.21),
				u,
			);
			leaf.visible = open > 0;
			leaf.rotation.z = -0.24 - open * 1.05;
			leaf.scale.setScalar(open * (0.08 + 0.028 * Math.sin(n * 0.36)));
		}
	}
	set(-Infinity);
	return {
		object,
		set,
		dispose() {
			shape.dispose();
			for (const { leaf } of leaves) leaf.material.dispose();
			stem.dispose();
		},
	};
}

export function plantedOn(
	name: string,
	kind: string,
): { object: Group; set?(seconds: number): void; dispose(): void } | undefined {
	if (name === "treehole") return overHole();
	if (name === "greatscales" && kind === "dug-tree") return dugOut();
	if (name === "dialscale" && kind === "plant") return seedling();
}
