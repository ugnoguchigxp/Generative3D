/** How a work is heard that says so itself (../../src/play/heard.ts), as a score has it (./score.ts). */
import { linesOf, trackOf, type Shelf } from "../../src/player/track";
import type { Work } from "../../src/play";
import type { Heard, Voice } from "./score";
import { sounds, voices } from "./shelf";

/** (How long a sound is does not matter yet.) */
const made = Object.fromEntries(
	Object.keys(sounds).map((name) => [name, { data: "", seconds: 0 }]),
);
export function writtenIn(
	work: Work,
	feet: Pick<Shelf, "steps" | "wet">,
): Heard {
	const shelf = { steps: {}, wet: [], clips: made };
	const { scenes = {}, deeds = [] } =
		trackOf(work, { sounds }, shelf, () => undefined) ?? {};
	const lines = linesOf(work);
	const spoken = lines.map(({ who = "", asked }): [string, Voice] => {
		const { name, pace, high } = asked;
		const voice = voices[name];
		if (!voice) throw new Error(`no such voice: ${name}`);
		const { voice: own, model } = voice;
		const as = { pace, ...(high !== 1 && { high }) };
		return [who, { ...(model !== undefined && { model }), voice: own, ...as }];
	});
	return {
		voices: Object.fromEntries(spoken),
		// Only older scores supply their own readings. Keep the script's readings on their events.
		readings: {},
		scenes,
		deeds,
		...feet,
	};
}
