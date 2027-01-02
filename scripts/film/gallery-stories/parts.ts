/** What the parts of works/gallery-stories give to its scripts and its tests, as far as those take it. */

export type Script = {
	script: { from: number; text: string; pause: number }[];
	credit: string;
	cuts: number[];
	lenses: number[][];
	names: string[];
	plates: {
		n: number;
		start: number;
		title: string;
		medium: string;
		place: string;
	}[];
};
export type Timing = {
	duration: number;
	rooms: number[];
	windowOf: (i: number) => number;
	captionAt: (time: number) => string | undefined;
	captionEnd: (line: {
		from: number;
		text: string;
		to: number;
		opening: { text: string; until: number } | undefined;
	}) => number;
	exhibit: (time: number) => number;
	speech: {
		from: number;
		text: string;
		to: number;
		opening: { text: string; until: number } | undefined;
	}[];
};
export type Details = {
	details: {
		n: number;
		width: number;
		height: number;
		left: number;
		top: number;
		w: number;
		h: number;
		url: URL;
	}[];
};
export type Images = { images: URL[] };
export type Display = { installation: (t: number, n: number) => string };
export type Episode = {
	episode: {
		about: string;
		titleAt: number;
		revealOnCue: boolean;
		scenes: {
			name: string;
			lines: {
				from: number;
				text: string;
				to: number;
				opening: { text: string; until: number } | undefined;
			}[];
		}[];
	};
};
export type Main = { default: { duration: number; fps: number } };
export type Moves = {
	framing: (
		t: number,
		aspect: number,
	) => Record<"x" | "y" | "height" | "card", number>;
	takes: [
		number,
		[number, number, number, number?],
		[number, number, number, number?]?,
		number?,
		number?,
	][];
};
