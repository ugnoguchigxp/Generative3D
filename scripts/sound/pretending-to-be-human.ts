/** How the tale of Turing and his game (../play/tales/pretending-to-be-human.json) is heard: so far its steps alone. */
import tale from "../play/tales/pretending-to-be-human.json" with { type: "json" };
import { taleScore } from "./tale";

export const pretendingToBeHuman = taleScore("pretending-to-be-human", tale, {
	walks: ["plain-road", "checked-floor", "painted-floor"],
	sounds: {},
	// (Its sounds and music are still to be made. The title has its own already.)
	scenes: Object.fromEntries(
		tale.scenes
			.slice(1)
			.map(({ id }) => [id, { around: [], music: [] }] as const),
	),
	deeds: [],
});
