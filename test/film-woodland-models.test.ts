import { expect, test } from "bun:test";
import { Box3, Group, Vector3 } from "three";
import { readPart } from "../scripts/film/json/source";

type Models = {
	prepare(): Promise<() => void>;
	clearKit(): void;
	camp(parent: Group): void;
	bunk(
		parent: Group,
		front: boolean,
	): (winter: boolean, t: number, section: boolean) => void;
	pot(parent: Group, x: number, z: number): void;
	stick(parent: Group): void;
	burr(parent: Group, x: number, z: number): void;
	canvasBag(parent: Group): void;
	ear(parent: Group, side: number): void;
	pond(parent: Group): (frame: { t: number; u: number }) => void;
};

const models = await readPart<Models>("works/island-harvest/models.json");

test("woodland models can be placed in metres without a film, actors or camera", async () => {
	for (const [name, build] of Object.entries(models))
		expect(typeof build, name).toBe("function");
	const clear = await models.prepare();
	try {
		const sizes = (place: (parent: Group) => void) => {
			const parent = new Group();
			place(parent);
			const box = new Box3().setFromObject(parent);
			expect(box.isEmpty()).toBe(false);
			expect([...box.min, ...box.max].every(Number.isFinite)).toBe(true);
			return box.getSize(new Vector3());
		};
		expect(sizes(models.camp).x).toBeGreaterThan(6);
		expect(sizes((p) => models.bunk(p, true)(true, 6.21, true)).x).toBeCloseTo(
			2,
			1,
		);
		expect(sizes((p) => models.pot(p, 0, 0)).z).toBeCloseTo(0.24, 2);
		expect(sizes(models.stick).y).toBeCloseTo(0.47, 2);
		expect(sizes((p) => models.burr(p, 0, 0)).x).toBeCloseTo(0.11, 2);
		expect(sizes(models.canvasBag).y).toBeCloseTo(0.28, 2);
		expect(sizes((p) => models.ear(p, 1)).y).toBeGreaterThan(0.5);
		expect(sizes((p) => models.pond(p)({ t: 1, u: 0.23 })).z).toBeGreaterThan(
			4,
		);
	} finally {
		clear();
		models.clearKit();
	}
});
