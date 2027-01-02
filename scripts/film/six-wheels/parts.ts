/** What the parts of works/six-wheels give to its scripts and its tests, as far as those take it. */

export type Said = { text: string };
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
export type Timing = {
	duration: number;
	off: (id: string) => number;
	on: (id: string) => number;
	spoken: number;
	beats: Beat[];
};
export type Cuts = { cuts: Cut[] };
export type CutsA = {
	LAUNCH: number;
	START: number;
	landingAt: (t: number) => { gap: number; height: number; fly: number };
	TOUCH: number;
	FOUND: number;
	HELD: number;
	BIG: number;
};
export type CutsB = {
	TEAR: number;
	within: (id: string, u: number) => number;
	STUCK: number;
	TRIO: number;
	PIERCE: number;
	PUSH: number;
	HAUL: number;
	DEPOT: number;
	TIRED: number;
	MORE: number;
};
export type CutsC = {
	waited: { slow: number; back: number };
	SHOVE: number;
	STAB: number;
	POP: number;
	TURN: number;
	TOP: number;
	APRIL: number;
};
export type CutsD = {
	FIELD: number;
	HIT: number;
	LANDS: number;
	LANDS2: number;
	WAITS: number;
	WAITS2: number;
	FIVE: number;
	LAST: number;
	YARD: number;
	FIX: number;
	OVER: number;
	runs: { five: readonly [number, number]; twenty: readonly [number, number] };
	HIT3: number;
	LANDS3: number;
	PAPER: number;
	VANISH: number;
	TAPES: number;
};
export type Drive = {
	meets: {
		front: { top: number };
		middle: { top: number };
		rear: { top: number };
	};
};
export type Places = {
	hubs: {
		front: readonly [number, number];
		middle: readonly [number, number];
		rear: readonly [number, number];
	};
};
export type Main = { default: { duration: number } };
