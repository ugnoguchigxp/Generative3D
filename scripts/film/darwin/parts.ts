/** What the parts of works/darwin give to its scripts and its tests, as far as those take it. */
import type { Episode } from "../../../film/episode";
import type { PersonNow } from "../../../src/play/scene";
import type { Bulk } from "../../../src/player/drawn";
import type { Object3D, Object3DEventMap } from "three";

export type Put = {
	what: string;
	does?: string;
	n?: number;
	values?: Record<string, string | number>;
	since?: number;
	stays?: number;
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
export type Shot = {
	at: number;
	name: string;
	things?: readonly Put[] | ((t: number) => readonly Put[]);
	people?: (t: number) => readonly Figure[];
	set: readonly Put[];
};
export type Figure = {
	who: string;
	now: PersonNow;
	sees?: Record<string, readonly [number, number, number]>;
};
export type Stood = {
	object: Object3D<Object3DEventMap>;
	ready?: Promise<void>;
	lies: number;
	bulks: (open: number) => readonly Bulk[];
	runs?: (seconds: number, second?: number) => void;
	dispose: () => void;
};
export type Card = { from: number; till: number; rows: readonly string[] };
export type Main = { clock: Clock; default: { duration: number } };
export type Shots = { shotsOf: (clock: Clock) => Shot[] };
export type Beagle = {
	SHIP: number;
	ship: (__0?: { canvas?: "set" | "reefed" | "furled" }) => Stood;
};
export type Script = {
	scenes: { lines: { role: string; text: string }[] }[];
	credit: string;
};
export type Cards = { cardsOf: (__0: Clock) => Card[] };
export type Letters = {
	subtitles: (__0: Clock) => (time: number) => { words: string } | undefined;
};
export type EpisodePart = { episode: Episode };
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
