import { expect, it } from "bun:test";
import { mkdirSync, mkdtempSync } from "node:fs";
import { join } from "node:path";
import { repositoryRoot } from "../root";
import {
	carTrial,
	frontPath,
	initial,
	physicsClip,
	trials,
	truckPose,
} from "../stage/simulation";
import { buildDrives } from "./drives";

it("6つの GLB の終点と車載カメラを確認し、表示値と照合する", async () => {
	const folder = join(repositoryRoot(), "verification-reports/studio");
	mkdirSync(folder, { recursive: true });
	const out = mkdtempSync(join(folder, "drives-"));
	const files = new Set<string>();
	await buildDrives(out, files);
	expect(files.size).toBe(2);
	const loaded = new Set<number>();
	for (const direction of ["left", "straight", "right"] as const)
		for (const friction of ["0.35", "0.8"] as const) {
			const run = carTrial({ ...initial, direction, friction, time: 3 });
			const clip = await physicsClip(
				await Bun.file(join(out, trials[run.index]!.url)).arrayBuffer(),
			);
			clip.set(3);
			const body = clip.object.getObjectByName("chassis")!;
			expect(Math.round(1000 * body.position.x)).toBe(run.forward);
			expect(Math.abs(-1000 * body.position.z - run.left)).toBeLessThan(0.51);
			expect(clip.object.getObjectByName("onboard")).toBeDefined();
			clip.dispose();
			loaded.add(run.index);
		}
	expect(loaded.size).toBe(6);
});
it("フォークリフトの前輪軸と後輪操舵を記録の両端とカーブの途中で読む", () => {
	expect(frontPath).toHaveLength(61);
	expect(frontPath[0]![1]).toBeCloseTo(-1.8);
	expect(truckPose(0).steer).toBe(0);
	expect(truckPose(3.05).heading).toBeCloseTo(1.25 / 1.5, 5);
	expect(truckPose(3.05).steer).toBeLessThan(0);
	expect(truckPose(6).heading).toBeCloseTo(Math.PI / 2, 5);
});
