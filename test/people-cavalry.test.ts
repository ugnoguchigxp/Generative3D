import { expect, test } from "bun:test";
import { SkinnedMesh, Vector3 } from "three";
import { makeCrowd, type Extra } from "../src/crowd";
import { carryOf, gripsAt } from "../src/crowd/carry";
import { members } from "../src/crowd/people";
import { ranks } from "../src/crowd/plan";
import { soldiers } from "../src/crowd/ranks";
import { joints } from "../src/crowd/shape";
import { horseBones, horseIndex, horseRest, seat } from "../src/crowd/steed";
import { calledIn } from "../scripts/play/japanese";
import { model } from "./people.fixture";

const eras = ranks.values.era.of;
const riders = eras.map((equipment, seed) => ({
	equipment,
	seed,
	mount: "horse" as const,
}));
const height = (mesh: SkinnedMesh, i: number) =>
	mesh.skeleton.bones[i]!.matrixWorld.elements[13]!;

test("all periods ride in one skin with hands on equipment and hips above the moving saddle", () => {
	const cast = makeCrowd(model, riders);
	try {
		const mesh = cast.object;
		const { geometry, skeleton } = mesh;
		const { built } = members(model, riders)[0]!;
		const rest = (name: string) =>
			new Vector3().fromArray(built.joints, 3 * built.rig.names.indexOf(name));
		expect(skeleton.bones).toHaveLength(
			eras.length * (joints.length + horseBones.length),
		);
		expect(geometry.groups).toHaveLength(0);
		expect(geometry.index!.count / 3).toBeLessThan(eras.length * 2500);
		expect(
			geometry
				.getAttribute("skinIndex")
				.array.every((i) => i < skeleton.bones.length),
		).toBeTrue();
		for (const [i, era] of eras.entries()) {
			const matrix = (name: string) =>
				skeleton.bones[i * joints.length + joints.indexOf(name)]!.matrixWorld;
			const ribs =
				skeleton.bones[
					eras.length * joints.length +
						i * horseBones.length +
						horseIndex("ribs")
				]!.matrixWorld;
			const grips = gripsAt(rest("hips").y, carryOf(era)!, true);
			for (const [k, gait] of (["walk", "trot", "canter"] as const).entries()) {
				cast.pose(
					i,
					{
						at: [3, -2],
						yaw: 1.32,
						going: { gait, gone: 3.2 + k * 0.71, total: 15 },
					},
					2.6,
					{ groundAt: () => 0.54 },
				);
				const saddle = new Vector3(...seat)
					.sub(horseRest("ribs"))
					.applyMatrix4(ribs);
				const hips = new Vector3().setFromMatrixPosition(matrix("hips"));
				expect(hips.y - saddle.y).toBeWithin(0.085, 0.155);
				expect(hips.distanceTo(saddle)).toBeLessThan(0.17);
				const foot = (side: string) =>
					new Vector3().setFromMatrixPosition(matrix(side + "_foot"));
				expect(foot("left").distanceTo(foot("right"))).toBeGreaterThan(0.58);
				for (const side of ["left", "right"] as const) {
					const palm = built.hands[side].palm
						.clone()
						.applyMatrix4(matrix(side + "_hand"));
					const grip = grips[side]
						.clone()
						.sub(rest("spine_3"))
						.applyMatrix4(matrix("spine_3"));
					expect(palm.distanceTo(grip)).toBeLessThan(0.025);
				}
			}
		}
	} finally {
		cast.dispose();
	}
});

test("a mixed column shares a loop only within the same mount and grip", () => {
	const soldier = { seed: 21, equipment: "greek" } as const;
	const foot: Extra = { ...soldier, mount: "foot" };
	const cast = makeCrowd(model, [
		soldier,
		{ ...soldier, mount: "horse" },
		foot,
		{ seed: 89, equipment: "roman", mount: "horse" },
	]);
	try {
		const step = cast.cycle(8, 16, () => ({ at: [0, 0], yaw: 0 }));
		const mesh = cast.object;
		for (const i of [1, 2, 3, 0]) step(i, [0, 0, 0], 0, 1.21);
		const hips = (i: number) => height(mesh, i * joints.length);
		expect(hips(0)).toBe(hips(2));
		expect(hips(1)).toBe(hips(3));
		expect(hips(1) - hips(0)).toBeGreaterThan(0.55);
		mesh.skeleton.update();
		const before = mesh.skeleton.boneMatrices!.slice();
		const again = cast.cycle(8, 16, () => ({ at: [0, 0], yaw: 0 }));
		for (const i of [3, 1]) again(i, [0, 0, 0], 0, 1.21);
		mesh.skeleton.update();
		expect(mesh.skeleton.boneMatrices!).toEqual(before);
		expect(mesh.skeleton.bones.length).toBe(
			4 * joints.length + 2 * horseBones.length,
		);
		for (const i of [0, 1]) {
			const foot =
				4 * joints.length + i * horseBones.length + horseIndex("hoofL");
			const sole = new Vector3(0, -horseRest("hoofL").y, 0).applyMatrix4(
				mesh.skeleton.bones[foot]!.matrixWorld,
			);
			expect(Math.abs(sole.y)).toBeLessThan(0.002);
		}
	} finally {
		cast.dispose();
	}
	expect(() => makeCrowd(model, Array(1100).fill(riders[0]))).toThrow("skin");
});

test("the mounted formations keep the infantry counts and can seek through the turn", () => {
	const labels = calledIn("ranks");
	expect(labels.wordOf("mount", "horse")).toBe("騎乗");
	expect(labels.wordOf("mount", "foot")).toBe("徒歩");
	const make = soldiers(model);
	for (const does of ranks.values.does.of) {
		const count = {
			meet: 34,
			chase: 34,
			"turns-round": 34,
			rout: 30,
			past: 30,
			helped: 14,
			alone: 14,
			gallop: 14,
			shoot: 14,
			"under-fire": 28,
		}[does];
		const cast = make({ does, mount: "horse", era: "mongol" });
		try {
			// (Bows and arrows are drawn by themselves.)
			const more = { shoot: 1, "under-fire": 1 }[does as string] ?? 0;
			expect(cast.object.children.length).toBe(1 + more);
			const mesh = cast.object.children[0]!;
			if (!(mesh instanceof SkinnedMesh)) throw Error("Missing cavalry");
			expect(mesh.skeleton.bones).toHaveLength(
				count * (joints.length + horseBones.length),
			);
			const first = count * joints.length;
			const at = (t: number) => {
				cast.runs!(t);
				mesh.skeleton.update();
				expect(mesh.skeleton.boneMatrices!.every(Number.isFinite)).toBeTrue();
				return mesh.skeleton.boneMatrices!.slice();
			};
			const start = at(-Infinity);
			expect(at(0)).toEqual(start);
			const x = () => mesh.skeleton.bones[0]!.matrixWorld.elements[12]!;
			const initial = x();
			const mid = at(2);
			if (does === "chase") expect(x()).toBeGreaterThan(initial + 6);
			if (does === "alone") expect(x()).toBeLessThan(initial - 1);
			// (At a gallop: a walk would have come no further than three metres.)
			if (does === "gallop" || does === "shoot")
				expect(x()).toBeGreaterThan(initial + 9);
			if (does === "turns-round") {
				const heading = () =>
					new Vector3(0, 0, 1).transformDirection(
						mesh.skeleton.bones[first]!.matrixWorld,
					);
				expect(heading().z).toBeLessThan(-0.8);
				at(6);
				expect(heading().x).toBeLessThan(-0.9);
			}
			// (Over a hill they go up with the ground, and do not sink into it.)
			const hips = () => mesh.skeleton.bones[0]!.matrixWorld.elements[13]!;
			at(2);
			const level = hips();
			cast.runs!(2, 2, () => 1.2);
			expect(hips() - level).toBeCloseTo(1.2, 5);
			at(Infinity);
			expect(at(2)).toEqual(mid);
			expect(at(-1)).toEqual(start);
		} finally {
			cast.dispose();
		}
	}
});
