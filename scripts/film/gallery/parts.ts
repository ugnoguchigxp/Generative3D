/** What the parts of works/gallery give to its scripts and its tests, as far as those take it. */

export type Script = {
	script: { from: number; text: string; pause: number }[];
	credit: string;
	cuts: number[];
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
	exhibit: (time: number) => number;
	speech: {
		from: number;
		text: string;
		to: number;
		opening: { text: string; until: number } | undefined;
	}[];
};
export type Display = { installation: (time: number, n: number) => string };
export type Episode = {
	episode: {
		titleAt: number;
		revealOnCue: boolean;
		scenes: {
			to: number;
			lines: {
				from: number;
				text: string;
				to: number;
				opening: { text: string; until: number } | undefined;
			}[];
		}[];
	};
};
export type Images = { images: URL[] };
export type Main = { default: { duration: number; fps: number } };
export type Moves = { viewAt: (time: number) => { zoom: number } };
