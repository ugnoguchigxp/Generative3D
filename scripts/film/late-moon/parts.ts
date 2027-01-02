/** What the parts of works/late-moon give to its scripts and its tests, as far as those take it. */
import type { Episode } from "../../../film/episode";

export type Reader = "カッシーニ" | "レーマー";
export type Said = { text: string; who?: "カッシーニ" | "レーマー" };
export type Beat = {
	id: string;
	scene: number;
	text: string;
	from: number;
	to: number;
};
export type Cut = { at: number };
export type Trial = { T: number; many: number };
export type Script = {
	scenes: readonly { lines: readonly Said[] }[];
	credit: string;
};
export type CutsC = {
	ARRIVE: number;
	BRIGHT: number;
	FREED: number;
	FREEZE: number;
	START: number;
	glow: (t: number) => number;
	FLY: number;
	REPORT: number;
};
export type Timing = {
	duration: number;
	off: (id: string) => number;
	on: (id: string) => number;
	beats: Beat[];
	chapters: object[];
	CLICK: number;
	fps: number;
};
export type Cuts = { cuts: readonly Cut[] };
export type CutsB = {
	landing: (it: Trial, k: number) => number;
	trials: Record<"still" | "back" | "early" | "none", Trial>;
	LIT: number;
};
export type Corridor = { EVERY: number };
export type EpisodePart = { episode: Episode };
export type Main = { default: { fps: number; duration: number } };
export type Orbit = {
	JUPITER: number;
	LAP: number;
	LAPS: number;
	laterAt: (day: number) => number;
	minutesAt: (day: number) => number;
	NOVEMBER: number;
};
