/** What the parts of works/perspective give to its scripts and its tests, as far as those take it. */

export type Script = { script: { id: string; text: string }[]; credit: string };
export type Timing = {
	cue: (n: number, u?: number) => number;
	duration: number;
	chapters: { from: number; to: number }[];
	lines: {
		seconds: number;
		levels?: string;
		shapes?: string;
		from: number;
		to: number;
		id: string;
		text: string;
		cut: number;
	}[];
	lineAt: (time: number) =>
		| {
				seconds: number;
				levels?: string;
				shapes?: string;
				from: number;
				to: number;
				id: string;
				text: string;
				cut: number;
		  }
		| undefined;
	shots: Record<"n" | "from" | "to" | "span", number>[];
	shotAt: (time: number) => Record<"n" | "from" | "to" | "span", number>;
};
export type Edit = {
	setup: (
		n: number,
		u: number,
	) => "seat" | "guide" | "rig" | "door" | "bench" | "gallery";
	seatedView: (t: number) => boolean;
	rehearsal: (n: number, u: number) => number;
};
export type Episode = {
	episode: {
		scenes: {
			lines: { from: number; to: number; text: string }[];
			from: number;
			to: number;
		}[];
	};
};
export type Machine = { projectBar: (z: number) => { h: number; x: number } };
export type Main = { default: { duration: number } };
