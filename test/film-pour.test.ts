import { expect, test } from "bun:test";
import { Group } from "three";
import { glassware, pour } from "../film/glassware";

const open = { graduations: false, stoppered: false };
const options = {
	sourceMl: 220,
	targetMl: 12,
	angle: Math.PI / 3,
	duration: 4,
};

test("a pour starts at the lip, arrives later, and can be sought in either direction", () => {
	const cup = glassware("beaker", open);
	const flask = glassware("flask", open);
	flask.root.position.set(0.1, 0.7, -0.4);
	const action = pour(cup, flask, options);
	const group = new Group();
	group.add(cup.root, flask.root, action.stream);
	const before = action.draw(-1);
	expect(before).toEqual({
		sourceMl: 220,
		targetMl: 12,
		flightMl: 0,
		spilledMl: 0,
	});
	expect(action.draw(1)).toEqual(before);
	expect(cup.root.rotation.z).toBeGreaterThan(0);
	expect(action.stream.visible).toBe(false);
	const first = action.draw(1.32);
	expect(first.flightMl).toBeGreaterThan(0);
	expect(first.targetMl).toBe(12);
	expect(action.stream.visible).toBe(true);
	const frame = action.draw(2.8);
	const geo = action.stream.geometry;
	const positions = geo.getAttribute("position").array.slice();
	expect(frame.sourceMl).toBeCloseTo(cup.retainedMl, 7);
	expect(frame.targetMl).toBeGreaterThan(12);
	expect(frame.flightMl).toBeGreaterThan(0);
	const peak = action.draw(4);
	expect(peak.sourceMl).toBeCloseTo(86.41, 2);
	expect(peak.flightMl).toBeGreaterThan(0);
	const tail = action.draw(4.04);
	expect(tail.flightMl).toBeLessThan(peak.flightMl);
	expect(tail.flightMl).toBeGreaterThan(0);
	expect(tail.sourceMl).toBe(peak.sourceMl);
	const end = action.draw(6);
	expect(cup.root.rotation.z).toBe(0);
	expect(end.sourceMl).toBe(peak.sourceMl);
	expect(end.flightMl).toBe(0);
	expect(action.stream.visible).toBe(false);
	expect(action.draw(2.8)).toEqual(frame);
	expect(geo.getAttribute("position").array).toEqual(positions);
	expect(action.draw(0)).toEqual(before);
	for (const sample of [before, first, frame, peak, tail, end]) {
		expect(sample.sourceMl + sample.targetMl + sample.flightMl).toBeCloseTo(
			232,
			9,
		);
		expect(sample.spilledMl).toBeCloseTo(0, 9);
	}
	action.dispose();
	expect(action.stream.parent).toBeNull();
	cup.dispose();
	flask.dispose();
});

test("an empty or shallow tilt releases nothing, a stopper retains all the liquid", () => {
	const jar = glassware("bottle", { graduations: false });
	const cup = glassware("beaker", open);
	const action = pour(jar, cup, { ...options, angle: 1.8 });
	expect(action.draw(3.6)).toEqual({
		sourceMl: 220,
		targetMl: 12,
		flightMl: 0,
		spilledMl: 0,
	});
	expect(action.stream.visible).toBe(false);
	jar.stopper!.visible = false;
	expect(action.draw(3.6).targetMl).toBeGreaterThan(12);
	action.dispose();
	for (const sourceMl of [0, 220]) {
		const idle = pour(jar, cup, {
			...options,
			sourceMl,
			angle: sourceMl ? 0.3 : 2,
		});
		expect(idle.draw(3.9)).toEqual({
			sourceMl,
			targetMl: 12,
			flightMl: 0,
			spilledMl: 0,
		});
		idle.dispose();
	}
	jar.dispose();
	cup.dispose();
});

test("full, missed and stoppered openings account for the lost volume", () => {
	const flask = glassware("flask", open);
	const vial = glassware("vial", open);
	for (const mode of ["full", "miss", "sealed"]) {
		vial.stopper!.visible = mode === "sealed";
		const action = pour(flask, vial, {
			...options,
			angle: 2,
			offset: mode === "miss" ? [0.03, 0] : [0, 0],
		});
		const end = action.draw(6);
		expect(end.sourceMl).toBe(0);
		expect(end.flightMl).toBe(0);
		expect(end.targetMl).toBe(mode === "full" ? 50 : 12);
		expect(end.spilledMl).toBe(232 - end.targetMl);
		action.dispose();
	}
	expect(() => pour(vial, vial, { sourceMl: 20, angle: 1 })).toThrow(
		RangeError,
	);
	expect(() => pour(vial, flask, options)).toThrow(RangeError);
	expect(() => pour(flask, vial, { ...options, duration: 0 })).toThrow(
		RangeError,
	);
	flask.dispose();
	vial.dispose();
});
test("the lip, retained volume and hit test follow the vessel scales", () => {
	const vial = glassware("vial", open);
	const flask = glassware("flask", open);
	vial.root.scale.set(0.8, 1.5625, 0.8);
	flask.root.scale.set(0.5, 1, 2);
	const action = pour(vial, flask, {
		sourceMl: 45,
		angle: 1.7,
		offset: [0.009, 0],
	});
	const peak = action.draw(4);
	expect(peak.sourceMl).toBeCloseTo(vial.retainedMl, 7);
	expect(peak.targetMl).toBe(0);
	expect(peak.spilledMl).toBeGreaterThan(0);
	flask.root.rotation.y = Math.PI / 2;
	const rotated = action.draw(4);
	expect(rotated.targetMl).toBeCloseTo(
		peak.spilledMl + peak.flightMl - rotated.flightMl,
		6,
	);
	expect(rotated.spilledMl).toBe(0);
	expect(action.stream.position.y).toBeGreaterThan(flask.height);
	action.dispose();
	vial.dispose();
	flask.dispose();
});
