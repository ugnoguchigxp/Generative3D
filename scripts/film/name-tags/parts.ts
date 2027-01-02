/** What the parts of works/name-tags give to its scripts and its tests, as far as those take it. */
import type { Group, Object3DEventMap, Vector3 } from "three";

export type Reader = "町の悪口" | "ソクラテス" | "聖書";
export type Said = { text: string; who?: "町の悪口" | "ソクラテス" | "聖書" };
export type Beat = { id: string; scene: number; from: number };
export type Cut = { at: number };
export type Script = { scenes: readonly { lines: readonly Said[] }[] };
export type CutsB = {
	TOPS: number;
	COURT: readonly [number, number];
	TIED: number;
	CLASH: number;
	STROLLS: readonly [number, number];
	LEAVES: number;
	LOOSE: number;
	DROPS: number;
};
export type CutsF = {
	LIFTS: number;
	PUT3: number;
	OPEN3: number;
	PEELS: number;
	FLIPS: number;
	MOVES: number;
	TURNS: number;
	SLIPS: number;
};
export type CutsG = {
	G13: number;
	WRITES7: number;
	ALONE: readonly [number, number];
	offers: (t: number) => { grip: Vector3; open: number; roll: number };
	OPENS7: number;
	RISE7: number;
	TAKEN: number;
	SHOWN: readonly [number, number, number, number];
	FIRST: number;
	SECOND: number;
	BURST: number;
	FLIPS7: number[];
	SOAKS: readonly [number, number];
	FOURTH: number;
	ARRIVES: number;
};
export type Timing = {
	duration: number;
	off: (id: string) => number;
	on: (id: string) => number;
	spoken: number;
	beats: Beat[];
};
export type Cuts = { cuts: readonly Cut[] };
export type CutsC = {
	SNAP: number;
	LOVED: number;
	STALL: number;
	LIKED: number;
	SOUR: number;
	SWEET: number;
	WHITE: number;
	PASSES: number;
	RENAMED: number;
	SWAPS: number;
	BOTH: number;
};
export type CutsD = {
	raise: (
		it: Pick<
			{
				shade: {
					object: Group<Object3DEventMap>;
					low: number;
					high: number;
					round: number;
					open: (u: number) => void;
					shelter: () =>
						| { at: readonly [number, number, number]; round: number }
						| undefined;
					clear: (
						at: readonly [number, number, number],
						ball: number,
					) => number;
					dispose: () => void;
				};
			},
			"shade"
		>,
		__1: readonly [number, number],
		way: number,
		open: number,
		over: number,
		head?: number,
	) => readonly [number, number, number];
	DROP: number;
	POURS: number;
	CLEARS: number;
	RISEN: number;
	LOVE: number;
	OPENS: number;
};
export type Othello = {
	game: (moves?: number) => { cells: Int8Array<ArrayBuffer>; record: number[] };
	swayed: (__0: { cells: Int8Array<ArrayBuffer>; record: number[] }) => {
		flip: number;
		from: number;
		to: number;
	};
};
export type CutsA = {
	PUT1: number;
	PUT2: number;
	OPEN1: number;
	OPEN2: number;
	AGAIN: number;
	NAMED: number;
};
export type CutsE = {
	GARDEN: readonly [number, number];
	PASSED: number;
	WRITES: number;
	FALLS: number;
	COLD: readonly [number, number];
	LEAF: number;
};
