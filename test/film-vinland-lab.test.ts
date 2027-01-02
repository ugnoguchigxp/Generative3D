import { expect, test } from "bun:test";
import { Quaternion, Vector3 } from "three";
import { castOf } from "../src/acting";
import { dresser } from "../src/people/dress";
import { bent, moved } from "../src/people/rig";
import { model } from "./people.fixture";
import { readPart } from "../scripts/film/json/source";
import type { LabHand, LabSamples } from "../scripts/film/vinland/parts";

const { researcher } = await readPart<LabHand>("works/vinland/lab-hand.json");
const { sampleStand, sampleTube, transfer } = await readPart<LabSamples>(
	"works/vinland/lab-samples.json",
);

test("白衣の左右の手袋は手首の太さに合わせて広がり、曲げても腕の骨から外れない", () => {
	const { dress, rig } = dresser(model);
	const radii = [-1, 0, 1].map((size) => {
		const person = castOf({
			...researcher,
			body: { wristWide: size, wristThick: size },
		});
		expect(person.wear.over).toBe("labCoat");
		expect(person.wear.gloves).toBe("medicalGloves");
		expect(person.wear.glovesColour).toBe(researcher.wear.glovesColour);
		const { pieces, made } = dress(person);
		const cuff = pieces.find((o) => o.name === "gloves")!;
		expect(cuff.at.every(Number.isFinite)).toBeTrue();
		return ["left", "right"].map((side) => {
			const hand = side + "_hand";
			const wrist = rig.names.indexOf(hand);
			const at = new Vector3().fromArray(made.joints, wrist * 3);
			const bones = moved(rig, made.joints, {
				turns: new Map([
					[
						side + "_elbow",
						new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), 1),
					],
					[hand, new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), 0.54)],
				]),
				hips: new Vector3(),
			});
			const flexed = bent(cuff.at, cuff, bones);
			const center = at.clone().applyMatrix4(bones[wrist]!);
			let closest = Infinity;
			for (let i = 0; i < cuff.at.length / 3; i++) {
				const p = new Vector3().fromArray(cuff.at, i * 3);
				if (p.x * at.x < 0) continue;
				closest = Math.min(closest, p.distanceTo(at));
				expect(
					new Vector3().fromArray(flexed, i * 3).distanceTo(center),
				).toBeLessThan(0.072);
				let held = 0;
				for (let j = 4 * i; j < 4 * i + 4; j++) {
					const name = rig.names[cuff.of[j]!]!;
					if (name.startsWith(side + "_")) held += cuff.hold[j]!;
				}
				if (held !== 255) throw new Error(side + " " + held);
			}
			expect(closest).toBeLessThan(0.04);
			return closest;
		});
	});
	for (const side of [0, 1]) {
		expect(radii[0]![side]!).toBeLessThan(radii[1]![side]!);
		expect(radii[1]![side]!).toBeLessThan(radii[2]![side]!);
	}
});

test("木片は03番の試験管に落ち、丸底に着いてから手袋の指でキャップを押す", () => {
	const rack = sampleStand();
	const tubes = Object.values(rack.spots!).map(({ at }, i) => {
		const tube = sampleTube(i);
		tube.root.position.set(...at);
		return tube;
	});
	expect(tubes.map((t) => t.sealed)).toEqual([
		true,
		true,
		false,
		true,
		true,
		true,
	]);
	const tube = tubes[2]!;
	const sample = (u: number) => transfer(tube, u);
	const bottom = 0.004 + rack.spots!.slot3!.at[1];
	const top = bottom + tube.height;
	const floor = bottom + tube.heightAt(0);
	const halfway = sample(3);
	const end = sample(6);
	expect(sample(0).open).toBe(1);
	expect(sample(1.5).open).toBe(0);
	let falling = 0;
	for (let k = 0; k <= 144; k++) {
		const u = k / 24;
		const { chip, tip } = sample(u);
		expect(tube.stopper!.visible).toBe(k >= 117);
		expect(tube.sealed).toBe(u >= 5.48);
		if (u >= 5.12 && u <= 5.57) {
			const { finger } = sample(u);
			expect(finger.x).toBeCloseTo(chip.x, 7);
			expect(finger.z).toBeCloseTo(chip.z, 7);
			expect(finger.y).toBeCloseTo(bottom + 0.1 + tube.stopper!.position.y, 7);
		}
		if (u < 4.12) expect(chip.distanceTo(tip)).toBe(0);
		if (u > 1.67 && u < 4.12) expect(chip.y).toBeGreaterThan(top);
		if (u > 4.12) {
			expect(chip.x).toBeCloseTo(0.03, 6);
			expect(chip.z).toBeCloseTo(0.076, 6);
			if (chip.y > end.chip.y) falling++;
		}
	}
	expect(falling).toBeGreaterThanOrEqual(2);
	const bore = tube.radius - tube.heightAt(0);
	expect(end.chip.y).toBeGreaterThan(floor + 0.0008);
	expect(
		Math.hypot(0.0042, 0.001, bottom + tube.radius - (end.chip.y - 0.0008)),
	).toBeCloseTo(bore, 7);
	expect(end.finger.y).toBeGreaterThan(sample(5.5).finger.y + 0.03);
	expect(tubes.every((t) => t.sealed)).toBeTrue();
	expect(end.tip.distanceTo(end.chip)).toBeGreaterThan(0.16);
	expect(sample(3)).toEqual(halfway);
	expect(tube.sealed).toBeFalse();
	expect(tube.stopper!.visible).toBeFalse();
	for (const it of tubes) it.dispose();
});
