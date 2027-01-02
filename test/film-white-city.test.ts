import { expect, test } from "bun:test";
import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { MeshBasicMaterial } from "three";
import { buildGrounds, inRing } from "../src/stages/white-city/grounds";
import { buildHalls } from "../src/stages/white-city/halls";
import { createKit } from "../src/stages/white-city/kit";
import {
	administration,
	basin,
	halls,
	inBasin,
	lagoon,
	type Rect,
	shore,
} from "../src/stages/white-city/plan";

const kit = createKit();
buildHalls(kit);
buildGrounds(kit, 1893);
const meshes = kit.meshes(new MeshBasicMaterial());
const feet = (metres: number) => Math.round(metres / 0.3048);
const all = Object.entries(halls) as [string, Rect][];

test("会場を作る物は、合わせて 110 KB に収まる", () => {
	const home = join(import.meta.dir, "../src/stages/white-city");
	const sizes = readdirSync(home).map(
		(name) => statSync(join(home, name)).size,
	);
	expect(sizes.reduce((sum, size) => sum + size, 0)).toBeLessThan(110_000);
});

test("館の大きさは当時の案内書のとおりで、互いにも水にも重ならない", () => {
	const [x0, z0, x1, z1] = halls.manufactures;
	expect([feet(x1 - x0), feet(z1 - z0)]).toEqual([1687, 787]);
	expect(feet(administration.high)).toBe(275);
	const wrong: string[] = [];
	for (const [i, [name, [a, b, c, d]]] of all.entries()) {
		for (const [other, [e, f, g, h]] of all.slice(i + 1))
			if (a < g - 0.1 && c > e + 0.1 && b < h - 0.1 && d > f + 0.1)
				wrong.push(`${name} と ${other}`);
		for (let x = a; x <= c; x += 2)
			for (const z of [b, (b + d) / 2, d])
				if (inBasin(x, z) || inRing(basin, x, z) || inRing(lagoon, x, z))
					wrong.push(`${name} が水の中`);
	}
	expect(wrong).toEqual([]);
	// The colonnade and what stands at its ends are on the land before the lake.
	for (const z of [44, 62])
		for (const x of [-80, -40, 40, 80])
			expect([
				x,
				z,
				inRing([...shore, [-5e3, -80], [-5e3, -5e3], [5e3, -5e3]], x, z),
			]).toEqual([x, z, true]);
});

test("どの形も数がそろい、灯は管理棟から外へ順にともる分だけある", () => {
	for (const { geometry, instanceMatrix } of meshes) {
		for (const { array } of [geometry.getAttribute("position"), instanceMatrix])
			expect(array.every((n) => Number.isFinite(n))).toBe(true);
	}
	const drawn = meshes.reduce(
		(sum, { geometry, count }) =>
			sum + (geometry.getAttribute("position").count / 3) * count,
		0,
	);
	expect(drawn).toBeLessThan(1_300_000);
	expect(kit.lamps.every((n) => Number.isFinite(n))).toBe(true);
	expect(kit.lamps.length / 4).toBeGreaterThan(20_000);
});
