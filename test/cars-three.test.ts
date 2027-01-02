import { expect, test } from "bun:test";
import { Box3, Vector3 } from "three";
import { carNames } from "../src/algorithms/car";
import {
	carMaterials,
	disposeCarMaterials,
	sceneCar,
} from "../src/parts/cars/three";

const materials = carMaterials("silver");
test("every car stands on the ground in three.js, its front to +z", () => {
	for (const name of carNames) {
		const own = sceneCar(name, materials, {}, 0, 0);
		const box = new Box3().setFromObject(own.group);
		expect(Math.abs(box.min.y)).toBeLessThan(0.02);
		expect(box.max.z - box.min.z).toBeGreaterThan(own.made.size[2] - 0.05);
		expect(own.group.getObjectByName("front.L")!.position.z).toBeGreaterThan(0);
		own.dispose();
	}
}, 30_000);
test("its wheels turn as far as it goes, and a wheel stays where it is", () => {
	const own = sceneCar("sedan", materials, {}, 0, 0);
	const wheel = own.group.getObjectByName("front.L")!;
	const at = wheel.position.clone();
	own.roll(wheel.position.y * Math.PI);
	// Half a turn, forwards: what was on top is below.
	const top = new Vector3(0, 1, 0).applyQuaternion(wheel.quaternion);
	expect(top.y).toBeCloseTo(-1);
	own.roll(wheel.position.y * 0.1);
	expect(
		new Vector3(0, 1, 0).applyQuaternion(wheel.quaternion).z,
	).toBeGreaterThan(0);
	expect(wheel.position).toEqual(at);
	own.dispose();
});
test("doors turn outwards, those on a rail go back, and a bed tips to the rear", () => {
	const middle = (own: ReturnType<typeof sceneCar>, joint: string) => {
		own.group.updateMatrixWorld(true);
		return new Box3()
			.setFromObject(own.group.getObjectByName(joint)!)
			.getCenter(new Vector3());
	};
	const moved = (name: Parameters<typeof sceneCar>[0], joint: string) => {
		const own = sceneCar(name, materials, {}, 0, 0);
		const shut = middle(own, joint);
		own.open(joint, 1);
		const open = middle(own, joint);
		own.open(joint, 0);
		expect(middle(own, joint).distanceTo(shut)).toBeLessThan(1e-6);
		own.dispose();
		return open.sub(shut);
	};
	for (const name of [
		"sedan",
		"beetle",
		"toyoda-aa",
		"delivery-truck",
		"jeep",
		"model-t",
	] as const) {
		expect(moved(name, "door1.L").x).toBeGreaterThan(0.1);
		expect(moved(name, "door1.R").x).toBeLessThan(-0.1);
		expect(moved(name, "bonnet").y).toBeGreaterThan(0.1);
	}
	for (const side of ["L", "R"]) {
		const delta = moved("delivery-truck", `cargo.${side}`);
		expect(delta.z).toBeLessThan(-0.3);
		expect(delta.x * (side === "L" ? 1 : -1)).toBeGreaterThan(0.3);
	}
	expect(moved("toyoda-aa", "door2.L").x).toBeGreaterThan(0.1);
	const slid = moved("step-wagon", "door2.L");
	expect(slid.z).toBeLessThan(-0.6);
	expect(slid.x).toBeGreaterThan(0);
	expect(moved("dump", "bed").y).toBeGreaterThan(1);
	expect(moved("bus", "door1.front").z).toBeGreaterThan(0.3);
	expect(moved("school-bus", "stop").x).toBeGreaterThan(0.2);
	const own = sceneCar("sedan", materials, {}, 0, 0);
	expect(() => own.open("sunroof", 1)).toThrow("sunroof");
	own.dispose();
	disposeCarMaterials(materials);
});
