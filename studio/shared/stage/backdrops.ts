import {
	defaultFlightChoice,
	type FlightChoice,
} from "../../../src/themes/flight/environment";
import {
	defaultSubmarineChoice,
	type SubmarineChoice,
} from "../../../src/themes/submarine/environment";
import {
	defaultTrainChoice,
	type TrainChoice,
} from "../../../src/themes/train/environment";
import {
	defaultWalkChoice,
	type WalkChoice,
} from "../../../src/themes/walk/environment";
import type { Vision } from "../../../src/parts/vision/kinds";
import type { Backdrop } from "./gallery";

export type { WalkArea, WalkLand } from "../../../src/themes/walk/environment";

type Look = { vision: Vision };
export type Settings = {
	space: Look;
	train: Look & TrainChoice;
	submarine: Look & SubmarineChoice;
	walk: Look & WalkChoice & { again: number };
	flight: Look & FlightChoice;
};

/** Start in daylight even at night. Each theme keeps its own choices during a visit. */
export const initial: Settings = {
	space: { vision: "none" },
	train: { ...defaultTrainChoice, time: "day", vision: "none" },
	submarine: { ...defaultSubmarineChoice, time: "day", vision: "none" },
	walk: {
		...defaultWalkChoice,
		time: "day",
		land: "garden",
		season: "autumn",
		again: 0,
		vision: "none",
	},
	flight: { ...defaultFlightChoice, time: "day", vision: "none" },
};

/** Only load the chosen renderer. Its settings may change while it loads. */
export async function backdrop(id: Backdrop["id"]) {
	switch (id) {
		case "space": {
			const { createSpace } = await import("../../../src/themes/space");
			return (host: HTMLElement, wake: () => void) => {
				const scene = createSpace(host, wake);
				return {
					scene,
					adjust: ({ space }: Settings) => scene.vision(space.vision),
				};
			};
		}
		case "train": {
			const { createTrain } = await import("../../../src/themes/train");
			return (host: HTMLElement, wake: () => void) => {
				const scene = createTrain(host, wake);
				return {
					scene,
					adjust({ train: { vision, ...choice } }: Settings) {
						scene.vision(vision);
						scene.environment(choice);
					},
				};
			};
		}
		case "submarine": {
			const { createSubmarine } = await import("../../../src/themes/submarine");
			return (host: HTMLElement, wake: () => void) => {
				const scene = createSubmarine(host, wake);
				return {
					scene,
					adjust({ submarine: { vision, ...choice } }: Settings) {
						scene.vision(vision);
						scene.environment(choice);
					},
				};
			};
		}
		case "walk": {
			const { createWalk } = await import("../../../src/themes/walk");
			return (host: HTMLElement, wake: () => void) => {
				const scene = createWalk(host, wake);
				return {
					scene,
					adjust({ walk: { vision, again, ...choice } }: Settings) {
						scene.vision(vision);
						scene.environment(choice, again);
					},
				};
			};
		}
		case "flight": {
			const { createAerial } = await import("../../../src/themes/flight");
			return (host: HTMLElement, wake: () => void) => {
				const scene = createAerial(host, wake);
				return {
					scene,
					adjust({ flight: { vision, ...choice } }: Settings) {
						scene.vision(vision);
						scene.environment(choice);
					},
				};
			};
		}
	}
}
