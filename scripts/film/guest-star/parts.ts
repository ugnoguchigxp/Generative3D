/** What the parts of works/guest-star give to its scripts and its tests, as far as those take it. */

export type Reader =
	| "記録"
	| "楊惟徳"
	| "ハッブル"
	| "ダイフェンダク"
	| "オールト"
	| "メイオールとオールト";
export type Said = { text: string; who?: Reader };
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
	SUN: number;
	BLUE: number;
	BRIDGE: number;
	FIRST: number;
	SECOND: number;
	THIRD: number;
};
export type CutsB = {
	SHUT: number;
	DAY_IN: number;
	SUMMER_IN: number;
	SAGE_IN: number;
	GONE_IN: number;
};
export type CutsC = {
	STUCK_IN: number;
	MOVED_IN: number;
	MIDDLE_IN: number;
	BLINK: number;
	PERIOD: number;
	RULER: number;
	ONE: number;
	TWO: number;
	strides: (t: number) => number;
	RUN: number;
	RAN: number;
};
export type CutsE = {
	BACK: number;
	REACHED: number;
	FORWARD: number;
	FORWARDED: number;
	HALT: number;
	STEADY_IN: number;
	TOGETHER: number;
	tried: (t: number) => number;
	TRIED: number;
	TRY_BIG: number;
	yearBack: (t: number) => number;
	yearOn: (t: number) => number;
	FASTER_IN: number;
	TURNED: number;
	walkedBack: (t: number) => number;
	DRAFT: number;
	PRINT: number;
};
export type Timing = {
	duration: number;
	off: (id: string) => number;
	on: (id: string) => number;
	spoken: number;
	beats: Beat[];
};
export type Cuts = { cuts: readonly Cut[]; rehearsed: { cut: Cut }[] };
export type CutsF = {
	COUNTED: number;
	FULL: number;
	RATE: number;
	turns: (t: number) => number;
	LAMP: number;
	HEART_IN: number;
	PULSE_IN: number;
	WIND_IN: number;
	FIRST: number;
};
export type Main = { default: { duration: number } };
export type Moves = { DROP: number };
export type Tries = {
	EARLY_STEPS: number;
	NOW: number;
	paced: (born: number) => (year: number) => number;
	POINT: number;
	RECORD: number;
	stepsTo: (year: number) => number;
	STRIDE: number;
};
export type CutsD = {
	DAWN: number;
	SEA: number;
	SECOND_BLUE: number;
	FRIEND: number;
	BECAME_IN: number;
	ASK: number;
	RING: number;
	WRITES: number;
	LETTER: number;
	LIGHTS: number;
};
export type CutsG = {
	WRITE: number;
	COPIES: number;
	PLACE_IN: number;
	CIRCLE: number;
	OPENED: number;
	RIGHT: number;
	FLASH: number;
};
