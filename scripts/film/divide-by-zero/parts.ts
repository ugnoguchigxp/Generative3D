/** What the parts of works/divide-by-zero give to its scripts and its tests, as far as those take it. */
import type { Episode } from "../../../film/episode";

export type Reader = "ブラーマグプタ" | "実験室の人";
export type Said = { text: string; who?: "ブラーマグプタ" | "実験室の人" };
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
export type Cuts1 = { PUSH: readonly [number, number]; FIRST: number };
export type Cuts2 = {
	BEFORE: readonly [number, number];
	ENTERS: number;
	PRESSES: number;
};
export type Cuts3 = {
	CALC: number;
	SIX: number;
	TURNS_LAMP: readonly [number, number];
};
export type Cuts4 = {
	GROWS: number;
	OPENS: readonly [number, number, number, number, number];
	EACH: number;
	SETS: number;
};
export type Cuts5 = {
	OUT: number;
	AGAIN: number;
	CLEARS: number;
	DAWNS: number;
	SWELLS: number;
	TESTS: readonly [number, number, number];
};
export type Cuts6 = {
	CARD: number;
	SEVEN: number;
	SKY7: number;
	SET: number;
	EACH: number;
	ZERO: number;
	ONE: number;
	SKY1000: number;
	FULL: number;
	WRITES: readonly [readonly [number, number], readonly [number, number]];
	sevenAt: (i: number) => readonly [number, number, number];
};
export type Cuts7 = {
	ODD: readonly [number, number, number];
	TURNED: number;
	BURSTS: number;
	CREAKS: readonly [number, number, number];
	FLIP: number;
	SAME: readonly [number, number, number];
	THREE: readonly [number, number];
};
export type Timing = {
	duration: number;
	off: (id: string) => number;
	on: (id: string) => number;
	opens: (scene: number) => number;
	beats: Beat[];
	captionAt: (time: number) => Beat | undefined;
	chapters: object[];
	fps: number;
	word: (id: string, text: string) => number;
};
export type Clank = {
	clanks: (a: number, b: number) => number[];
	EVERY: number;
	morning: (t: number) => { count: number };
};
export type Cuts8 = {
	STOP: number;
	AGAIN: number;
	BIRD: number;
	LAST_CLANK: number;
};
export type Cuts9 = {
	GIVES: number;
	PUTS: readonly [number, number];
	SHOWS: number;
	HANDS: number;
	TILTS: number;
};
export type Cuts = { cuts: readonly Cut[] };
export type EpisodePart = { episode: Episode };
export type Main = { default: { fps: number; duration: number } };
