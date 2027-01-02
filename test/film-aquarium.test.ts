import { expect, test } from "bun:test";
import { Raycaster, Vector3 } from "three";
import { gate, passage, tank } from "../film/aquarium/tank";

const water = tank();
const hits = (x: number, y: number) =>
	new Raycaster(new Vector3(x, y, 3), new Vector3(0, 0, -1), 0, 6)
		.intersectObject(water.panel)
		.filter(({ object }) => object !== water.door).length;

test("the partition is solid but for its two holes", () => {
	water.scene.updateMatrixWorld(true);
	for (const x of [-gate, gate]) expect(hits(x, 0)).toBe(0);
	for (const [x, y] of [
		[0, 0],
		[4.4, 0.8],
		[-gate, 1.05],
	] as const)
		expect(hits(x, y)).toBeGreaterThan(0);
});
test("every fish of the school crosses the partition inside the hole it was sent to", () => {
	for (const via of [gate, -gate])
		for (let k = 0; k < 8; k++)
			for (const back of [false, true]) {
				const { at } = passage(-1.7, via, -gate, k, 0.5, back);
				expect(at.z).toBeCloseTo(0, 4);
				expect(Math.abs(at.x - via)).toBeLessThan(0.18);
				const start = passage(-1.7, via, -gate, k, 0, back).at.z;
				expect(Math.sign(start)).toBe(back ? -1 : 1);
			}
});
test("the river hides the partition and the dish, and any second can be set directly", () => {
	water.set(5, "river", { x: 1, z: 0, depth: 1 });
	expect([water.panel.visible, water.dish.visible]).toEqual([false, false]);
	water.set(2);
	expect([water.panel.visible, water.dish.visible]).toEqual([true, true]);
	const other = tank();
	other.set(2);
	expect(water.scene.fog).toEqual(other.scene.fog);
});
