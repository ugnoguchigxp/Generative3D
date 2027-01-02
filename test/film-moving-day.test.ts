import { expect, test } from "bun:test";
import { Box3, Group, Mesh, MeshBasicMaterial } from "three";
import { movingTruck } from "../film/moving-day";
import { workshop } from "../film/workshop";
import { standIn } from "./stand-ins";

test("the moving van has a full cab, rolling wheels and its name on both sides of the box", () => {
	const page = standIn();
	try {
		const k = workshop();
		const parent = new Group();
		const truck = movingTruck(k, parent);
		try {
			const { group } = truck;
			const load = new Box3().setFromObject(group.getObjectByName("load")!);
			const screen = new Box3().setFromObject(group.getObjectByName("screen")!);
			expect(screen.min.z).toBeGreaterThan(load.max.z);
			const names = group.children.filter(
				(c) =>
					c instanceof Mesh &&
					c.material instanceof MeshBasicMaterial &&
					c.material.map,
			);
			expect(names).toHaveLength(2);
			for (const side of [-1, 1]) {
				const sign = names.find((n) => Math.sign(n.position.x) === side)!;
				expect(Math.abs(sign.position.x)).toBeGreaterThan(load.max.x);
				expect(Math.sin(sign.rotation.y)).toBeCloseTo(side);
				expect(sign.position.z).toBeWithin(load.min.z, load.max.z);
			}
			truck.roll(0.6);
			for (const joint of ["front.L", "front.R", "rear.L", "rear.R"]) {
				const wheel = group.getObjectByName(joint)!;
				expect(wheel.quaternion.w).toBeCloseTo(
					Math.cos(0.3 / wheel.position.y),
				);
				expect(new Box3().setFromObject(wheel, true).min.y).toBeCloseTo(0, 2);
			}
		} finally {
			truck.dispose();
			k.dispose();
		}
		expect(parent.children).toHaveLength(0);
	} finally {
		page.restore();
	}
});
