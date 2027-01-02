import { expect, test } from "bun:test";
import { europeanWay } from "../scripts/european-town/way";
import { visits } from "../src/algorithms/european-town/regions";
import { createSceneryClock } from "../src/parts/climate/clock";
import { createWalker } from "../src/parts/walking/walker";
import { europeanStreet } from "../src/places/town/european";
import { europeanView } from "../src/places/town/european-view";
import { createCityScene } from "../src/places/town/scene";
import { createWalkRenderer } from "../src/themes/walk/renderer";
import { standIn } from "./stand-ins";

test("a European town is drawn at every year along its street, and releases its geometry", async () => {
	const page = standIn();
	const canvas = page
		.host(400, 225)
		.appendChild(document.createElement("canvas"));
	const renderer = createWalkRenderer(canvas);
	const clock = createSceneryClock(() => new Date(2026, 5, 1, 12));
	clock.environment({ time: "day", season: "summer", weather: "fine" });
	let road = europeanStreet(40, "vienna-1750");
	const scene = createCityScene(renderer, road, europeanView, {
		vision: "none",
	});
	let walker = createWalker(europeanWay(road), 1488, "walk");
	let seconds = 0;
	const draw = (step: number, whole: boolean) =>
		scene.draw(
			walker.pose(step, whole),
			seconds,
			clock.frame((seconds += step), step, whole, true),
			whole,
			step,
		);
	try {
		scene.resize(400, 225, 1);
		await new Promise<void>((done, failed) =>
			scene.raise(
				done,
				failed,
				clock.frame(0, 0, true, false),
				walker.pose(0, true),
			),
		);
		draw(0, true);
		expect(walker.walked).toBeCloseTo(1488, 0);
		const card = page.cards.at(-1)!;
		expect(card.draws.some((d) => d.program.uniforms.has("uBase"))).toBe(true);
		clock.environment({ time: "night", season: "winter", weather: "rain" });
		for (const pace of ["jog", "bike", "walk"] as const) {
			walker.pace = pace;
			const before = walker.walked;
			for (let i = 0; i < 14; i++) {
				walker.step(0.25);
				draw(0.25, false);
			}
			expect(walker.walked).toBeGreaterThan(before);
			expect(walker.walked - before).toBeLessThan(28);
		}
		clock.environment({ time: "day", season: "summer", weather: "fine" });
		for (const visit of visits) {
			road = europeanStreet(40, visit);
			scene.restart(road);
			walker = createWalker(europeanWay(road), 1488, "walk");
			const drawn = card.draws.length;
			draw(1, true);
			expect(card.draws.length, visit).toBeGreaterThan(drawn);
		}
		expect(page.cards).toHaveLength(1);
		// The shared tree kit's impostors too, and not only the walls.
		for (const name of ["uGrain", "uBoards", "uCardNear", "uSprays"])
			expect(
				card.draws.some((d) => d.program.uniforms.has(name)),
				name,
			).toBe(true);
	} finally {
		scene.dispose();
		renderer.dispose();
		page.restore();
	}
	// Nothing of the town's: only the empty textures and the frames that three.js keeps for itself.
	expect(page.cards.at(-1)!.held()).toEqual({ Framebuffer: 3, Texture: 4 });
});
