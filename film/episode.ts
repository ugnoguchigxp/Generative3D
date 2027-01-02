/** What the player of all episodes (./player.ts) lists of a film. A work has it beside its main.json, in episode.json. */
type Line = {
	/** Whose words they are; without it, the narrator's. */
	who?: string;
	text: string;
	/** Before the second part of this line is heard, list only its opening. */
	opening?: { text: string; until: number };
	/** Seconds of the film. */
	from: number;
	to: number;
};
export type Episode = {
	title: string;
	/** Whom or what it is about, in a few words (a name, not what happens): it stands behind the title in the catalogue. */
	about?: string;
	/** A second at which its title is seen: of this the catalogue has its picture. */
	titleAt: number;
	/** In a story with questions, keep the answers out of the replay list until their cue. */
	revealOnCue?: boolean;
	/** One after the other, up to the end of the film. */
	scenes: readonly {
		name: string;
		from: number;
		to: number;
		lines: readonly Line[];
	}[];
	/** Of the models in src/props/modelled, those that it is drawn with. A page has all of them with it where this is missing. */
	props?: readonly string[];
};

type Beat = {
	scene: number;
	start: number;
	end: number;
	text: string;
	voice?: string;
	speech?: { start: number; take: { seconds: number } };
};
type Chapter = { scene: number; name: string; start: number; end: number };
/** The scenes of a film whose timetable has chapters, and beats in them with what is said. */
export const scenesOf = (
	chapters: readonly Chapter[],
	beats: readonly Beat[],
): Episode["scenes"] =>
	chapters.map(({ scene, name, start, end }) => ({
		name,
		from: start,
		to: end,
		lines: beats
			.filter((beat) => beat.scene === scene && beat.text)
			.map(({ text, voice, start, end, speech }) => ({
				text,
				who: voice,
				from: start,
				to: speech ? speech.start + speech.take.seconds : end,
			})),
	}));
