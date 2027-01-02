import { expect, test } from "bun:test";
import { Box3 } from "three";
import { registered } from "../scripts/play/registered";
import tale from "../scripts/play/tales/the-fluff-robot.json" with { type: "json" };
import { check, sceneAt, timetables } from "../src/play";
import { createCutcar } from "../src/props/modelled/cutcar";
import { modelled } from "../src/props/modelled";
import { body } from "./play.fixture";
import { standIn } from "./stand-ins";

test("the battery line stays behind the people, including the mechanic in the last scene", async () => {
	const judged = check(tale, registered);
	expect(judged.faults).toEqual([]);
	if (!judged.work) throw new Error("no work");
	const { cast, props } = judged.work;
	const bodies = Object.fromEntries(cast.map(({ id }) => [id, body]));
	const tables = timetables(judged, registered, { bodies });
	const lines = props.filter(({ prop }) => prop === "packline");
	const checked: string[] = [];
	const page = standIn();
	try {
		for (const table of tables) {
			const line = lines.find(({ id }) => table.things.has(id));
			if (!line) continue;
			const belt = modelled.packline!(line.values);
			try {
				await belt.ready;
				const start = table.opens.get(line.id)?.from ?? Infinity;
				const box = new Box3();
				let nearest = Infinity;
				for (let t = table.from; t < table.to; t += 0.1) {
					const { people, things } = sceneAt(table, t);
					const placed = things.get(line.id);
					if (!placed?.at) throw new Error(line.id);
					const { at, yaw } = placed;
					belt.runs!(t - start);
					belt.object.matrix
						.makeRotationY(yaw)
						.setPosition(at[0], belt.lies, at[1]);
					belt.object.updateMatrixWorld(true);
					// Include the rails and moving batteries. Leave space for feet on either side of a mark.
					const front = box.setFromObject(belt.object, true).max.z;
					for (const person of people.values())
						nearest = Math.min(nearest, person.at[1] - front);
				}
				expect(Number.isFinite(nearest), table.scene).toBe(true);
				expect(nearest, table.scene).toBeGreaterThanOrEqual(0.4);
				checked.push(table.scene);
			} finally {
				belt.dispose();
			}
		}
	} finally {
		page.restore();
	}
	expect(checked).toEqual(["jam", "battery", "flows", "what-for"]);
});

test("the cutaway lifts the body clear of the mat and pack and closes back on them, even when seeking", () => {
	const car = createCutcar();
	const bounds = (part: string) =>
		new Box3().setFromObject(car.object.getObjectByName(part)!, true);
	const at = (time: number) => {
		car.runs!(time);
		car.object.updateMatrixWorld(true);
		return { body: bounds("body"), mat: bounds("mat"), pack: bounds("pack") };
	};
	try {
		const shut = at(0);
		expect(shut.body.min.y + car.lies).toBeCloseTo(0, 2);
		expect(shut.body.max.x - shut.body.min.x).toBeWithin(4.3, 4.4);
		expect(shut.body.max.y + car.lies).toBeWithin(1.45, 1.48);
		expect(shut.pack.max.y).toBeCloseTo(shut.mat.min.y, 3);
		const apart = at(3);
		expect(apart.body.min.y - apart.mat.max.y).toBeGreaterThan(0.04);
		expect(apart.mat.min.y - apart.pack.max.y).toBeCloseTo(0.36, 3);
		expect(apart.pack.equals(shut.pack)).toBe(true);
		expect(at(6.8)).toEqual(shut);
		expect(at(3)).toEqual(apart);
	} finally {
		car.dispose();
	}
});

test("the socket takes the cable and then its cover, with the microphone only in the sound experiment", () => {
	const car = createCutcar({ does: "two-then-one" });
	const shown = (name: string) =>
		car.object.getObjectByName(name)!.parent!.visible;
	try {
		car.runs!(1.4);
		expect(shown("front-motor")).toBe(true);
		expect(shown("wire")).toBe(true);
		expect(shown("blank")).toBe(false);
		expect(car.object.getObjectByName("microphone")).toBeUndefined();
		car.runs!(5.2);
		expect(shown("front-motor")).toBe(false);
		expect(shown("wire")).toBe(false);
		expect(shown("blank")).toBe(true);
		car.runs!(2);
		expect(shown("wire")).toBe(true);
		expect(shown("blank")).toBe(false);
	} finally {
		car.dispose();
	}
	for (const does of ["with-mat", "without-mat"]) {
		const listen = createCutcar({ does });
		try {
			expect(listen.object.getObjectByName("microphone")).toBeDefined();
			expect(!!listen.object.getObjectByName("mat")).toBe(does === "with-mat");
		} finally {
			listen.dispose();
		}
	}
});
