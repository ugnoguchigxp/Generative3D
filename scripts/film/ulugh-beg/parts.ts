/** What the parts of works/ulugh-beg give to its scripts and its tests, as far as those take it. */
import type { Episode } from "../../../film/episode";

export type Reader = "カーシー" | "ウルグ・ベク";
export type Said = { text: string; who?: "カーシー" | "ウルグ・ベク" };
export type Beat = {
	id: string;
	scene: number;
	text: string;
	from: number;
	to: number;
};
export type Cut = { at: number };
export type Script = {
	scenes: readonly { lines: readonly Said[] }[];
	credit: string;
};
export type CutsA = { BLOWS: readonly [number, number] };
export type CutsD = { FELL: number; LET: number };
export type CutsG = { NOONAT: number; COUNT: readonly [number, number] };
export type CutsH = {
	AFTER: number;
	RUN: { run: readonly [number, number]; near: readonly [number, number] };
	FILED: number;
	LATER: number;
};
export type CutsI = {
	CLINK: number;
	GLIDE: readonly [number, number];
	GONG: number;
	BRUSH: readonly [number, number];
	FALL: readonly [number, number];
};
export type Timing = {
	off: (id: string) => number;
	on: (id: string) => number;
	spoken: number;
	beats: Beat[];
	chapters: object[];
	duration: number;
	fps: number;
};
export type Cuts = {
	cuts: readonly Cut[];
	rehearsed: readonly { cut: Cut; time: number }[];
};
export type EpisodePart = { episode: Episode };
export type Main = { default: { fps: number; duration: number } };
export type Sun = {
	DEEP: number;
	GAP: number;
	HALF_YEAR: number;
	HOLE: number;
	lands: (
		sun: number,
		hole?: number,
		far?: number,
	) => readonly [number, number];
	onDay: (day: number) => number;
	R: number;
	STEP: number;
	SUMMER: number;
	WINTER: number;
};
export type CutsHill = { PERIOD: number };
