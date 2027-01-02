/** What the parts of works/current-of-light give to its scripts and its tests, as far as those take it. */
import type { Episode } from "../../../film/episode";
import type { Extra } from "../../../src/crowd/people";
import type { PersonNow } from "../../../src/play/scene";

export type Voice = "語り" | "エジソン" | "テスラ";
export type Put = {
	what: string;
	does?: string;
	n?: number;
	values?: Record<string, string | number>;
	at: readonly [number, number, number];
	yaw?: number;
	much?: number;
	in?: readonly [string, "left" | "right", ("fingers" | "palm")?];
	called?: string;
};
export type Chapter = {
	name: string;
	scene: number;
	start: number;
	end: number;
};
export type Clock = {
	chapters: Chapter[];
	beats: Beat[];
	duration: number;
	ending: number;
	cue: (id: string) => Beat;
	voice: (id: string) => number;
	stop: (id: string) => number;
	word: (id: string, said: string) => number;
};
export type Beat = {
	id: string;
	scene: number;
	end: number;
	text: string;
	speech?: { start: number; take: Take };
};
export type Take = { url: URL; seconds: number };
export type Scene = {
	lines: readonly (readonly [string, "語り" | "エジソン" | "テスラ", string])[];
};
export type Card = {
	from: number;
	till: number;
	rows: readonly string[];
	plain?: boolean;
};
export type Shot = {
	at: number;
	name: string;
	things?: readonly Put[] | ((t: number) => readonly Put[]);
	people?: (t: number) => readonly Figure[];
	crowds?: readonly Crowd[];
	lamps?: (t: number) => number;
	set: readonly Put[];
};
export type Figure = {
	who: string;
	now: PersonNow;
	sees?: Record<string, readonly [number, number, number]>;
	up?: number;
};
export type Crowd = {
	extras: readonly Extra[];
	stand: (i: number, t: number) => { now: PersonNow } | undefined;
};
export type Script = { scenes: readonly Scene[]; credit: string };
export type Cards = { cardsOf: (clock: Clock) => Card[] };
export type EpisodePart = { episode: Episode };
export type Letters = {
	subtitles: (__0: Clock) => (time: number) => { words: string } | undefined;
};
export type Main = { default: { duration: number }; clock: Clock };
export type Shots = { shotsOf: (clock: Clock) => Shot[] };
export type Timing = {
	fps: number;
	REST: number;
	sequence: (takes: readonly Take[]) => Clock;
};
export type Track = {
	soundtrack: (clock: Clock) => {
		voices: {
			url: URL;
			start: number;
			offset?: number;
			gain?: number;
			duration?: number;
			rate?: number;
			fades?: readonly [number, number];
		}[];
		bed: {
			url: URL;
			start: number;
			offset?: number;
			gain?: number;
			duration?: number;
			rate?: number;
			fades?: readonly [number, number];
		}[];
	};
};
