/** What the parts of works/carry-the-one give to its scripts and its tests, as far as those take it. */
import type { Episode } from "../../../film/episode";

export type Note = { at: number; key: number };
export type Effect = {
	at: number;
	of: string;
	long?: number;
	loud?: number;
	fades?: number;
};
export type Piece = {
	name: string;
	of: string;
	key?: number;
	from: number;
	to: number;
	loud?: number;
};
export type Script = {
	scenes: { lines: { id: string; voice: string; text: string }[] }[];
	credit: string;
};
export type Claw = {
	train: (
		starts: readonly number[],
		turns: readonly number[],
		long?: number,
		clawed?: boolean,
	) => {
		shown: (i: number, t: number) => number;
		arm: (i: number, t: number) => number;
		drops: number[][];
	};
};
export type Cues = {
	imaginedNotes: readonly Note[];
	songAt: number;
	songNotes: readonly { at: number; key: number; voice: number }[];
	songTurns: number;
};
export type EpisodePart = { episode: Episode };
export type Models = {
	counted: (
		value: number,
		count: number,
		t: number,
		apart?: number,
	) => number[];
};
export type Sound = {
	effects: readonly Effect[];
	pieces: readonly Piece[];
	urlOf: (name: string) => URL;
	made: {
		tap: readonly ["button-up", number];
		"set-down": readonly ["clay-set", number];
		gear: readonly ["gear-tick", number];
		claw: readonly ["claw-falls", number];
		handle: readonly ["wooden-works", number];
		"steam-puff": readonly ["steam-valve", number];
		press: readonly ["press-down", number];
		loom: readonly ["loom-beat", number];
		relay: readonly ["relay-clicks", number];
		knob: readonly ["knob-turns", number];
		hum: readonly ["plant-hum", number];
		fits: readonly ["fits-in", number];
		punch: readonly ["tape-punches", number];
		reader: readonly ["conveyor", number];
		tube: readonly ["candle-out", number];
		"button-down": readonly ["button-down", number];
		"button-up": readonly ["button-up", number];
		key: readonly ["relay-clicks", number];
		printer: readonly ["line-printed", number];
		disk: readonly ["disk-goes-in", number];
		typing: readonly ["soft-keys", number];
		game: readonly ["old-game", number];
		grains: readonly ["grains-pour", number];
		"key-1": readonly ["tone", number, number];
		"key-3": readonly ["tone", number, number];
		"key-5": readonly ["tone", number, number];
		"key-7": readonly ["tone", number, number];
	};
};
export type Timing = {
	at: (time: number) => { id: string };
	beats: {
		id: string;
		start: number;
		spoken: number;
		stop: number;
		end: number;
	}[];
	close: number;
	cover: number;
	duration: number;
	finaleAt: number;
};
