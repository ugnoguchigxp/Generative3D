import { expect, test } from "bun:test";
import { edoBlock, half, onFoot, span } from "../src/algorithms/japan-streets";
import { createWalker } from "../src/parts/walking/walker";
import { edoRoad } from "../src/themes/walk/edo-way";
import { walkAreas, walkLands } from "../src/themes/walk/environment";

test("the walk goes to the places that are drawn for Eumenes, and to no others", () => {
	expect([...walkLands].sort()).toEqual([
		"cyberpunk",
		"edo",
		"garden",
		"hangar",
		"nature",
		"spacestation",
		"steampunk",
		"tiny",
	]);
	expect(Object.keys(walkAreas).sort()).toEqual([...walkLands].sort());
});

test("the walk through Edo keeps to where one can go, across block boundaries", () => {
	for (const area of walkAreas.edo) {
		const seed = 37;
		const road = edoRoad(seed, area);
		const blocks = new Map<number, ReturnType<typeof edoBlock>>();
		const walker = createWalker(road.way, 0, "bike");
		let aside = 0;
		while (walker.walked < 780) {
			const {
				eye: [x, y, z],
				yaw,
				pitch,
			} = walker.pose(0.04, false);
			expect(Number.isFinite(x + y + z + yaw + pitch)).toBe(true);
			aside = Math.max(aside, Math.abs(z));
			const n = Math.floor((x + half) / span);
			if (!blocks.has(n)) blocks.set(n, edoBlock(BigInt(n), seed));
			expect(onFoot(blocks.get(n)!, x - n * span, z)).toBe(true);
			walker.step(0.04);
		}
		if (area === "wells") expect(aside).toBeGreaterThan(9);
		if (area === "omote") expect(aside).toBeLessThan(2.1);
	}
});
