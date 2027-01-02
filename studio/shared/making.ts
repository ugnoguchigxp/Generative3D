/** What only the server reads from outside the studio: it writes works and makes pages of them. */
import type {} from "../../scripts/play/page";
export {
	playURL,
	library,
	filmHTML,
	infoOf,
	dataOf,
} from "../../scripts/play/library";
export { turn } from "../../scripts/workshop";
export { recordSrt } from "../../scripts/play/srt";
export {
	encodeMovie,
	checkVideo,
	videoTools,
	type VideoTools,
} from "../../scripts/film/video";
export { claude } from "../../scripts/write/claude";
export { clashingIn } from "../../scripts/write/clashing";
export { findingWith } from "../../scripts/write/finding";
export {
	round,
	type Ask,
	type Helps,
	type Round,
} from "../../scripts/write/round";
export {
	codeOf,
	drawingOf,
	lookOf,
	lookPrompt,
	mendPrompt,
	planOf,
	planPrompt,
	redrawPrompt,
	writePrompt,
} from "../../scripts/made/ask";
export { cagePage, cagePath, cagePolicy } from "../../scripts/made/cage";
export { cutVoice } from "../../scripts/sound/cut";
export { isMp3, secondsOfMp3 } from "../../scripts/sound/mp3";
export { scoreOf } from "../../scripts/sound/score-of";
export { recordingsOf, saidIn } from "../../scripts/sound/score";
export { separate } from "../../scripts/play/separate";
export { sampleFile, trackFor, voiceFile } from "../../scripts/sound/kept";
export { createLarm } from "../../scripts/sound/larm";
export { larmOfEumenes } from "../../scripts/sound/neighbour";
export type { Clip } from "../../src/player";

// Checking and editing are synchronous. Bun bundles this module but initializes it
// only on the first use of a stage or prop, even when the API is a single file.
export function parts() {
	return require("./making/parts") as typeof import("./making/parts");
}

export const openPreview: typeof import("../../scripts/play/theater").openPreview =
	async (...args) =>
		(await import("../../scripts/play/theater")).openPreview(...args);

export const pageOf: typeof import("../../scripts/play/build").pageOf = async (
	...args
) => (await import("../../scripts/play/build")).pageOf(...args);

/** The menu needs the titles, but none of the scripts and cues imported by the scores. */
export async function scoreFor(id: string) {
	const { scores } = await import("../../scripts/sound/scores");
	return Object.hasOwn(scores, id) ? scores[id] : undefined;
}
