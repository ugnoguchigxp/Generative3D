import { expect, test } from "bun:test";
import { SkinnedMesh, Vector3 } from "three";
import { longship } from "../film/longship";
import { makeCrowd } from "../src/crowd";
import { features, members } from "../src/crowd/people";
import { joints } from "../src/crowd/shape";
import { boat } from "../src/things/boat";
import { model } from "./people.fixture";
import { readPart } from "../scripts/film/json/source";
import type { Extra } from "../src/crowd/people";

type Crew = { crew: Extra[] };
type Fjord = { period: number; progress: (time: number) => number };
type Main = { default: { duration: number; fps: number } };

const { crew } = await readPart<Crew>("works/longship/crew.json");
const { period, progress } = await readPart<Fjord>("works/longship/fjord.json");
const { default: film } = await readPart<Main>("works/longship/main.json");

test("the Norse crew fills thirteen double benches with different rowers", () => {
	const rig = longship();
	const hull = boat({ kind: "sail", rig: "longship", hoist: 0 });
	expect(hull.seats).toEqual(rig.places.map((p) => p.seat));
	expect(crew).toHaveLength(26);
	expect(new Set(crew.map((c) => c.seed)).size).toBe(26);
	const looks = crew.map(features);
	expect(looks.every((l) => l.outfit === "viking" && !l.equipment)).toBeTrue();
	expect(new Set(looks.map((l) => l.headwear))).toEqual(
		new Set(["iron", "wool", "bare"]),
	);
	expect(new Set(looks.map((l) => l.beard)).size).toBe(4);
	expect(new Set(looks.map((l) => l.cut)).size).toBe(6);
});

test("the blades pull aft underwater, feather on the return and keep a fixed pivot", () => {
	const rig = longship();
	for (const { pin, stroke } of rig.places) {
		const pull = stroke(0.25),
			recovery = stroke(0.75);
		expect(pull.blade.y).toBeLessThan(rig.draught - 0.12);
		expect(pull.feather).toBe(0);
		expect(recovery.blade.y).toBeGreaterThan(rig.draught + 0.3);
		expect(Math.abs(recovery.feather)).toBeGreaterThan(1.2);
		expect(stroke(0.1).blade.z - stroke(0.4).blade.z).toBeGreaterThan(1.9);
		expect(stroke(0.9).blade.z - stroke(0.6).blade.z).toBeGreaterThan(1.9);
		for (const phase of [0, 0.25, 0.5, 0.75, 1]) {
			const s = stroke(phase);
			expect(s.blade.distanceTo(pin)).toBeCloseTo(3.02, 6);
			expect(s.hand("left").sub(pin).cross(s.direction).length()).toBeLessThan(
				1e-6,
			);
		}
		expect(stroke(1).blade.distanceTo(stroke(0).blade)).toBeLessThan(1e-6);
	}
	const speed = (t: number) => (progress(t + 0.01) - progress(t - 0.01)) / 0.02;
	expect(speed(0)).toBeGreaterThan(1);
	expect(speed(period / 2)).toBeGreaterThan(speed(0) + 0.4);
	expect(film.duration * film.fps).toBe(432);
	expect(progress(film.duration) - progress(0)).toBeGreaterThan(29);
});

test("both palms follow each oar through the full cycle with feet and hips planted, even after seeking", () => {
	const rig = longship(),
		group = makeCrowd(model, crew),
		data = members(model, crew);
	try {
		const step = rig.animate(group);
		const { skeleton } = group.object;
		expect(group.object).toBeInstanceOf(SkinnedMesh);
		expect(skeleton.bones).toHaveLength(26 * joints.length);
		const pose = (phase: number) => {
			step(phase);
			skeleton.update();
			return skeleton.boneMatrices!.slice();
		};
		const first = pose(0.37);
		let deviation = 0;
		for (let k = 0; k < 64; k++) {
			const motion = step(k / 64);
			for (const [i, { built }] of data.entries()) {
				const bone = (name: string) =>
					skeleton.bones[i * joints.length + joints.indexOf(name)]!.matrixWorld;
				const seat = rig.places[i]!.seat;
				const hip = new Vector3().setFromMatrixPosition(bone("hips"));
				expect(Math.abs(hip.z - seat[2])).toBeLessThan(0.05);
				expect(hip.y - seat[1]).toBeCloseTo(0.12, 2);
				for (const side of ["left", "right"] as const) {
					const palm = built.hands[side].palm
						.clone()
						.applyMatrix4(bone(side + "_hand"));
					deviation = Math.max(
						deviation,
						palm.distanceTo(motion[i]!.hand(side)),
					);
					const ankle = new Vector3().setFromMatrixPosition(
						bone(side + "_foot"),
					);
					expect(ankle.y - rig.plan.floor).toBeCloseTo(0.087, 2);
				}
			}
		}
		expect(deviation).toBeLessThan(0.025);
		expect(pose(0.37)).toEqual(first);
	} finally {
		group.dispose();
	}
});
