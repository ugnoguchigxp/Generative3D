import type { Group } from "three";
import type { PropDrawn } from "../../player";
import { pet, teddyBear } from "./animals";
import { disposeShape } from "./mesh";
import {
	basketballHoop,
	beerMug,
	brokenPlate,
	cake,
	omelette,
	soccerGoal,
	toothbrush,
} from "./objects";
import {
	barriers,
	coats,
	petPoses,
	signals,
	shrineKinds,
	trainModes,
} from "./plans";
import type { chatModelPlans } from "./plans";
import {
	crosswalk,
	railwayBarrier,
	shrine,
	trafficSignal,
	wheelchair,
} from "./street";
import { commuterTrain } from "./train";

type Values = Readonly<Record<string, unknown>>;
type Build = { root: Group; runs?: PropDrawn["runs"] };
const pick = (choices: readonly string[], value: unknown) =>
	choices.find((name) => name === value) ?? choices[0]!;

const makers = {
	cat: (v) => pet(true, pick(petPoses, v.pose), pick(coats, v.coat)),
	dog: (v) => pet(false, pick(petPoses, v.pose), pick(coats, v.coat)),
	"teddy-bear": teddyBear,
	"commuter-train": (v) => commuterTrain(pick(trainModes, v.motion)),
	crosswalk,
	"traffic-signal": (v) => trafficSignal(pick(signals, v.phase)),
	"railway-barrier": (v) => railwayBarrier(pick(barriers, v.motion)),
	wheelchair,
	"soccer-goal": soccerGoal,
	"basketball-hoop": basketballHoop,
	shrine: (v) => shrine(pick(shrineKinds, v.kind) === "hall"),
	cake,
	"broken-plate": brokenPlate,
	"beer-mug": beerMug,
	toothbrush,
	"rolled-omelette": omelette,
} satisfies Record<keyof typeof chatModelPlans, (values: Values) => Build>;

function drawn(build: (values: Values) => Build) {
	return (values: Values = {}): PropDrawn => {
		const { root, runs } = build(values);
		root.matrixAutoUpdate = false;
		return {
			object: root,
			lies: 0,
			floats: 0,
			grips: {},
			bulks: () => [],
			...(runs && { runs }),
			dispose: () => disposeShape(root),
		};
	};
}
export const chatModelMakers = Object.fromEntries(
	Object.entries(makers).map(([name, build]) => [name, drawn(build)]),
);
