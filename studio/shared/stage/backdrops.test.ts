/** @jest-environment jsdom */
import { expect, it, vi } from "bun:test";
import { backdrop, initial, type Settings } from "./backdrops";
import { backdrops } from "./gallery";

const vision = vi.fn();
const environment = vi.fn();
const create = () => ({ vision, environment });
vi.mock("../../../src/themes/space", () => ({ createSpace: create }));
vi.mock("../../../src/themes/train", () => ({ createTrain: create }));
vi.mock("../../../src/themes/submarine", () => ({ createSubmarine: create }));
vi.mock("../../../src/themes/walk", () => ({ createWalk: create }));
vi.mock("../../../src/themes/flight", () => ({ createAerial: create }));

it("forwards only the selected theme's options to its renderer", async () => {
	const settings: Settings = {
		space: { vision: "anime" },
		train: { ...initial.train, landscape: "fields", vision: "light" },
		submarine: { ...initial.submarine, water: "clear", vision: "pixel" },
		walk: { ...initial.walk, garden: "pond", again: 2, vision: "metal" },
		flight: { ...initial.flight, land: "ocean", vision: "manga" },
	};
	for (const { id } of backdrops) {
		const start = await backdrop(id);
		const layer = start(document.createElement("div"), vi.fn());
		environment.mockClear();
		layer.adjust(settings);
		expect(vision).toHaveBeenLastCalledWith(settings[id].vision);
		if (id === "space") expect(environment).not.toHaveBeenCalled();
		else if (id === "walk") {
			const { vision: _, again, ...choice } = settings.walk;
			expect(environment).toHaveBeenCalledWith(choice, again);
		} else {
			const { vision: _, ...choice } = settings[id];
			expect(environment).toHaveBeenCalledWith(choice);
		}
	}
});
