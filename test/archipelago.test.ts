import { expect, test } from "bun:test";
import {
	archipelago,
	atoll,
	channelBend,
	lagoon,
	twins,
} from "../src/algorithms/archipelago";
import { heightAt } from "../src/algorithms/field";
import { shoreOf } from "../src/stages/archipelago/ground";
import { islandNames, islandPlans } from "../src/stages/archipelago/plan";
import { reefWater } from "../src/parts/waters/kinds";

test("the three islands share the same walking routes", () => {
	const ways = islandPlans.atoll.ways;
	for (const name of islandNames) expect(islandPlans[name].ways).toBe(ways);
});

for (const name of islandNames)
	test(`${name} has a dry stage free of palms and a lagoon with a navigable outlet`, () => {
		const { group, groundAt } = shoreOf(name);
		const { bed, passes, stages, palms, settings } = group;
		const at = (x: number, z: number) => heightAt(bed, x, z);
		expect(stages).toHaveLength(name === "twin-islands" ? 2 : 1);
		expect(palms.length).toBeGreaterThan(100);
		expect(palms.every((t) => t.y > 1.5 && t.y === at(t.x, t.z))).toBe(true);
		for (const s of stages) {
			expect(s.width).toBeGreaterThanOrEqual(160);
			expect(s.depth).toBeGreaterThanOrEqual(80);
			expect(s.y).toBeGreaterThan(2);
			let deviation = 0;
			for (let i = -80; i <= 80; i++)
				for (let j = -40; j <= 40; j++)
					deviation = Math.max(deviation, Math.abs(at(s.x + i, s.z + j) - s.y));
			expect(deviation).toBeLessThan(0.001);
			expect(
				palms.every(
					(t) => Math.abs(t.x - s.x) > 80 || Math.abs(t.z - s.z) > 40,
				),
			).toBe(true);
		}
		const plan = islandPlans[name];
		expect(plan.ways).toHaveLength(15);
		for (const {
			between: [a, b],
			by = [],
		} of plan.ways) {
			const path = [plan.marks[a]!.at, ...by, plan.marks[b]!.at];
			for (let k = 1; k < path.length; k++) {
				const from = path[k - 1]!,
					to = path[k]!;
				for (let i = 0; i <= 24; i++) {
					const t = i / 24;
					expect(
						groundAt(
							from[0] * (1 - t) + to[0] * t,
							from[1] * (1 - t) + to[1] * t,
						),
					).toBeCloseTo(0, 4);
				}
			}
		}
		expect(at(0, 0)).toBeCloseTo(-settings.lagoonDepth, 4);
		const { cells, height } = bed;
		for (let k = 0; k < cells; k++)
			for (const i of [
				k,
				k * cells,
				k * cells + cells - 1,
				height.length - 1 - k,
			])
				expect(height[i]).toBe(-12);
		// Trace water alone. The central basin must communicate with the open sea.
		const centre = ((cells + 1) * cells) / 2;
		const queue = [centre],
			wet = new Uint8Array(height.length);
		wet[centre] = 1;
		for (const i of queue) {
			if (i < cells) break;
			for (const k of [i - 1, i + 1, i - cells, i + cells])
				if (!wet[k] && height[k]! < -0.65) {
					wet[k] = 1;
					queue.push(k);
				}
		}
		expect(wet.subarray(0, cells).some(Boolean)).toBe(true);
		for (const c of passes)
			for (let l = c.from; l <= c.to; l += 8) {
				const shift = channelBend(c, (l - c.from) / (c.to - c.from));
				for (const w of [shift - 20, shift, shift + 20])
					expect(at(l * c.x - w * c.z, l * c.z + w * c.x)).toBeLessThan(-5);
			}
		if (name === "lagoon-island") {
			expect(passes).toHaveLength(1);
			// The interior must stay underwater even beyond the search radius for nearby reef edges.
			for (let x = -450; x <= 450; x += 8)
				for (let z = -450; z <= 450; z += 8) expect(at(x, z)).toBeLessThan(-2);
			let shores = 0;
			for (let i = 0; i < 120; i++) {
				const a = (i * Math.PI) / 60;
				for (let l = 300; l <= 1700; l += 8)
					if (at(l * Math.cos(a), l * Math.sin(a)) > 1) {
						shores++;
						break;
					}
			}
			expect(shores).toBeGreaterThan(108);
			expect(shores).toBeLessThan(120);
		}
	}, 60000);

test("fixed seed and depth make the same sheltered reef, while the channels and water depth are adjustable", () => {
	const values = {
		...atoll,
		lagoonDepth: 4.5,
		passes: 0,
		passWidth: undefined,
	};
	const a = archipelago(values, 17),
		b = archipelago(values, 17);
	expect(a.bed.height).toEqual(b.bed.height);
	expect(a.palms).toEqual(b.palms);
	expect(a.passes).toHaveLength(0);
	expect(heightAt(a.bed, 0, 0)).toBeCloseTo(-4.5, 4);
	expect(Math.exp(-2 * reefWater.absorbs[1])).toBeCloseTo(0.1, 3);
}, 60000);

test("rejects incompatible relief and channel dimensions", () => {
	for (const request of [
		{ ...twins, peak: 320 },
		{ ...atoll, peak: 140 },
		{ ...atoll, cayCover: 0.1 },
		{ ...lagoon, passes: 2 },
		{ ...lagoon, lagoonDepth: 9 },
	])
		expect(() => archipelago(request, 7)).toThrow(RangeError);
});
