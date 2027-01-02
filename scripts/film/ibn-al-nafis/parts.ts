/** What the parts of works/ibn-al-nafis give to its scripts and its tests, as far as those take it. */
import type { Episode } from "../../../film/episode";

export type Reader =
	"イブン・ナフィース" | "ガレノス" | "ハーヴィー" | "マルピーギ";
export type Said = {
	text: string;
	who?: "イブン・ナフィース" | "ガレノス" | "ハーヴィー" | "マルピーギ";
};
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
export type CutsA = {
	A1: number;
	DROPS: readonly [number, number];
	SLIDES: number[];
};
export type CutsE = {
	GO: number;
	TOSSED: number;
	LAND: number;
	WAITS: number;
	BUMP: number;
	HOME: number;
};
export type CutsF = { STUCK: number; F2: number };
export type CutsH = { SHARP: number; GUESS: number; PEELS: number };
export type CutsI = { READ: number; STUCK: number; PEN: number; OPENS: number };
export type Timing = {
	duration: number;
	off: (id: string) => number;
	on: (id: string) => number;
	spoken: number;
	beats: Beat[];
	chapters: object[];
	fps: number;
	BEAT: number;
};
export type Cuts = {
	cuts: readonly Cut[];
	rehearsed: readonly { cut: Cut; time: number }[];
};
export type CutsG = {
	BURST: number;
	DRY: number;
	PUSH: number;
	PUSH2: number;
	TIES: number[];
	TIED2: number;
	GUSHES: number;
};
export type CutsJ = {
	FALLS: number;
	LUBS: number[];
	PAIRED: number;
	LOOSE: number;
	RINGS10: number;
	OPENS10: number;
	FIRST10: number;
};
export type EpisodePart = { episode: Episode };
export type Layout = {
	PITS: readonly [
		{ y: number; deep: number },
		{ y: number; deep: number },
		{ y: number; deep: number },
	];
	tunnel: {
		seen: readonly (readonly [number, number])[];
		guessed: readonly (readonly [number, number])[];
	};
	wallAt: (y: number) => number;
};
export type Main = { default: { fps: number; duration: number } };
export type CutsB = { FIRST: number };
export type CutsC = { STICK: number; RINGS: number; OPENS: number };
export type CutsD = { TAPS: readonly [number, number]; LOOSE: number };
