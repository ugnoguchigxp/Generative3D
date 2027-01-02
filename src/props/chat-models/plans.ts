import type { V } from "../../algorithms/vector";
import type { PropPlan } from "../../play/registered";

export const petPoses = ["sit", "sleep", "walk"] as const;
export const coats = ["brown", "charcoal", "cream"] as const;
export const signals = ["red", "amber", "green"] as const;
export const barriers = ["up", "down", "lower"] as const;
export const trainModes = ["arrive", "depart", "open", "closed"] as const;
export const shrineKinds = ["torii", "hall"] as const;

function words<const T extends readonly string[]>(of: T, means: string) {
	return { of, usual: of[0]!, means };
}
function model(means: string, size: V, solid = false): PropPlan {
	return {
		version: 1,
		means,
		can: [],
		fronts: true,
		room: () => ({ size, ...(solid && { solid: true }) }),
	};
}
function animal(name: "cat" | "dog", size: V): PropPlan {
	return {
		...model(
			`One ${name} on its own. It sits and moves its tail, sleeps, or walks about two metres straight ahead during the first three seconds of the scene. No one can pick it up`,
			size,
		),
		values: {
			pose: words(petPoses, "how the animal behaves"),
			coat: words(coats, "the main coat colour"),
		},
	};
}
export const chatModelPlans = {
	cat: animal("cat", [0.26, 0.47, 0.78]),
	dog: animal("dog", [0.43, 0.64, 1.14]),
	"teddy-bear": model(
		"A seated teddy bear with round ears and a cloth bow, as a display",
		[0.38, 0.5, 0.29],
	),
	"commuter-train": {
		...model(
			"One full-size commuter railway car with sliding doors. On station-platform place it at rail-car, set yaw to zero, and use from-platform or along-the-platform. It can arrive and open its doors or close them and leave; nobody boards",
			[20, 4.24, 2.95],
		),
		straight: 0,
		values: {
			motion: words(
				trainModes,
				"whether it arrives and opens, closes and leaves, or stays in one state",
			),
		},
	},
	crosswalk: model(
		"A zebra crossing with nine off-white stripes, painted flush over a level street. It is not a standing sign; use a wide or high shot",
		[6.46, 0.006, 3.3],
	),
	"traffic-signal": {
		...model(
			"A horizontal Japanese road traffic signal on a pole, with one lit lens, facing forward",
			[1.56, 3.71, 0.36],
		),
		values: { phase: words(signals, "the single lamp that is lit") },
	},
	"railway-barrier": {
		...model(
			"A yellow and black railway crossing gate with a crossbuck. The arm can be up, down, or lower during the first seconds; the red lamps flash on a closed crossing",
			[3.86, 4.22, 0.48],
		),
		values: {
			motion: words(barriers, "the motion or position of the barrier"),
		},
	},
	wheelchair: model(
		"An unoccupied manual wheelchair with rear push rims, little front casters, footrests and a dark cloth seat. A parked prop; do not have someone sit in it, push it or ride it",
		[0.74, 0.95, 0.91],
		true,
	),
	"soccer-goal": model(
		"A full-size white soccer or football goal with a net, 7.32 m wide. Its open face is forward; place outdoors with room for the whole frame",
		[7.44, 2.45, 1.7],
	),
	"basketball-hoop": model(
		"An outdoor basketball goal with a white backboard, orange rim 3.05 m from the ground, a hanging net and a metal post",
		[1.8, 3.94, 1.6],
	),
	shrine: {
		...model(
			"A Japanese Shinto shrine prop: a freestanding vermilion torii gate or the front of a worship hall with steps and a dark roof. The hall is for an exterior shot",
			[4.26, 3.4, 0.35],
		),
		room: (values) =>
			values.kind === "hall"
				? { size: [5.42, 3.95, 4.45], solid: true }
				: { size: [4.25, 3.43, 0.35] },
		values: { kind: words(shrineKinds, "a torii gate or a worship hall") },
	},
	cake: model(
		"A round celebration cake with pale icing, red berries and a plate; a tabletop prop",
		[0.33, 0.18, 0.33],
	),
	"broken-plate": model(
		"The pieces of one broken ceramic plate spread on a floor or table, with a blue ring that continues across the pieces. Already broken",
		[0.4, 0.04, 0.37],
	),
	"beer-mug": model(
		"A large clear handled drinking mug, filled with an amber drink with pale foam. It rests on a table",
		[0.19, 0.15, 0.13],
	),
	toothbrush: model(
		"A manual toothbrush lying flat, with a teal handle and short pale bristles at the other end. Use a close shot",
		[0.02, 0.024, 0.2],
	),
	"rolled-omelette": model(
		"A rectangular tamagoyaki frying pan with a rolled Japanese omelette in it, ready to show from just above",
		[0.15, 0.075, 0.34],
	),
} satisfies Record<string, PropPlan>;
