import { InstancedMesh, type MeshLambertMaterial } from "three";
import { expect, test } from "bun:test";
import { withCanvas } from "../scripts/stadiums/canvas";
import { grove, groveTree } from "../src/parts/trees/grove";
import { SHEET, sheetsOf } from "../src/parts/trees/pictures";

const CELL = SHEET[1];
type Map2 = { data: Uint8Array | null; width: number; height: number };

test("the pictures of a shared tree are of that tree, for a few triangles", () => {
	const tree = groveTree("keyaki");
	const far = tree.afar();
	const many = (index: { count: number } | null) => index!.count / 3;
	expect(many(far.geometry.index)).toBe(16);
	const whole = tree.whole.reduce((n, it) => n + many(it.geometry.index), 0);
	expect(whole).toBeGreaterThan(3000);

	// They stand where the tree does, and are as high and as wide.
	far.geometry.computeBoundingBox();
	const { min, max } = far.geometry.boundingBox!;
	expect(min.y).toBe(0);
	expect(max.y).toBeCloseTo(tree.height, 5);
	const crown = tree.whole[1]!.geometry;
	crown.computeBoundingBox();
	expect(max.x).toBeGreaterThan(crown.boundingBox!.max.x - 0.01);
	expect(max.x).toBeLessThan(crown.boundingBox!.max.x * 1.3);

	// Nothing is painted before it is drawn; then each picture has a crown in it, and the sky about that.
	const map = far.material.map!;
	expect((map.image as Map2).data).toBeNull();
	withCanvas(far.paint!);
	expect("OffscreenCanvas" in globalThis).toBe(false);
	const { data, width, height } = map.image as Map2;
	expect([width, height]).toEqual([...SHEET]);
	const at = (k: number, x: number, y: number) =>
		[...data!.subarray((y * width + k * CELL + x) * 4).subarray(0, 4)] as [
			number,
			number,
			number,
			number,
		];
	for (let k = 0; k < 4; k++) {
		let there = 0;
		let leaves = 0;
		for (let y = 0; y < CELL; y++)
			for (let x = 0; x < CELL; x++) {
				const [r, g, b, a] = at(k, x, y);
				if (x < 3 || y < 3 || x >= CELL - 3 || y >= CELL - 3) expect(a).toBe(0);
				if (a < 128) continue;
				there++;
				if (g > r && g > b) leaves++;
			}
		expect(there / CELL ** 2, `${k}`).toBeWithin(0.25, 0.75);
		expect(leaves / there, `${k}`).toBeGreaterThan(0.85);
	}
	// Its trunk is below, its crown above.
	const row = (y: number) =>
		Array.from({ length: CELL }, (_, x) => at(0, x, y)[3]).filter(
			(a) => a > 128,
		).length;
	expect(row(20)).toBeWithin(3, 20);
	expect(row(170)).toBeGreaterThan(100);
});

test("each sheet is seen from both sides, and the light falls on it from above", () => {
	const { position, normal, index } = sheetsOf({ half: 4, height: 10 });
	const corner = (i: number) => position.subarray(i * 3, i * 3 + 3);
	const sides = new Map<string, number>();
	for (let i = 0; i < index.length; i += 3) {
		const [a, b, c] = [0, 1, 2].map((k) => corner(index[i + k]!)) as [
			Float32Array,
			Float32Array,
			Float32Array,
		];
		const [u, v] = [b, c].map((p) => [0, 1, 2].map((k) => p[k]! - a[k]!)) as [
			number[],
			number[],
		];
		const way = [0, 1, 2].map(
			(k) =>
				u[(k + 1) % 3]! * v[(k + 2) % 3]! - u[(k + 2) % 3]! * v[(k + 1) % 3]!,
		);
		const long = Math.hypot(...way);
		const key = way.map((w) => Math.round((w / long) * 100) + 0).join();
		sides.set(key, (sides.get(key) ?? 0) + long / 2);
		expect(normal[index[i]! * 3 + 1]).toBeGreaterThan(0.8);
	}
	// Three through the trunk and one that lies, each there and back.
	expect(sides.size).toBe(8);
	for (const area of sides.values()) expect(area).toBeWithin(63, 81);
});

test("a grove is drawn as before, of the parts of one tree", () => {
	const root = grove("ginkgo", [
		{ x: 0, z: 0, high: 7, turn: 1 },
		{ x: 5, z: 2, y: 1, high: 9, turn: 2 },
	]);
	expect(root.children).toHaveLength(2);
	for (const mesh of root.children as InstancedMesh[]) {
		expect(mesh.count).toBe(2);
		expect(mesh.instanceMatrix.array[16 + 12]).toBe(5);
		expect(mesh.instanceMatrix.array[16 + 13]).toBe(1);
	}
	expect(
		grove("ginkgo", [{ x: 0, z: 0, high: 7, turn: 1 }], { dress: "bare" })
			.children,
	).toHaveLength(1);
	const flowers = groveTree("cherry", { dress: "flower" }).whole[1]!;
	expect((flowers.material as MeshLambertMaterial).emissiveIntensity).toBe(
		0.22,
	);
});
