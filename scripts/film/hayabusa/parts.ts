/** What the parts of works/hayabusa give to its scripts and its tests, as far as those take it. */
import type { Episode } from "../../../film/episode";

export type Cue = {
	id: string;
	scene: number;
	line: number;
	text: string;
	start: number;
	stop: number;
	end: number;
};
export type Script = { scenes: { lines: string[] }[] };
export type Timing = {
	at: (id: string) => number;
	cue: (id: string) => Cue;
	duration: number;
	chapters: { from: number; to: number }[];
	credit: string;
	cues: Cue[];
	fps: number;
	moment: (time: number) => Cue;
};
export type EpisodePart = { episode: Episode };
export type Main = { default: { fps: number; duration: number } };
export type Engine = {
	reveal: (
		time: number,
	) => Record<"top" | "bottom" | "right" | "left", boolean>;
};
