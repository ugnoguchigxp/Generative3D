/** What the parts of works/helen-on-stage give to its scripts and its tests, as far as those take it. */
import type { Episode } from "../../../film/episode";
import type { PerspectiveCamera } from "three";

type View =
	| "curtain"
	| "question"
	| "list"
	| "clue"
	| "taste"
	| "sign"
	| "secret"
	| "spring"
	| "receive"
	| "choose"
	| "confused"
	| "water"
	| "meaning"
	| "awakening"
	| "repeat"
	| "where"
	| "ask"
	| "tap"
	| "teacher"
	| "thirty"
	| "naming"
	| "liveThings"
	| "bloom"
	| "next"
	| "abstract"
	| "pattern"
	| "pause"
	| "think"
	| "mind"
	| "bridge"
	| "letter"
	| "choice"
	| "glare"
	| "living"
	| "fear"
	| "wages"
	| "prepare"
	| "dream"
	| "book"
	| "chase"
	| "mother"
	| "flavour"
	| "source"
	| "backstage"
	| "radio"
	| "empty"
	| "breath"
	| "listening"
	| "again"
	| "yourTurn"
	| "return"
	| "fingers"
	| "heart"
	| "bow";
type Role = "lady" | "narrator" | "helen" | "anne";
export type Take = {
	url: URL;
	offset: number;
	seconds: number;
	gain: number;
	rests: [number, number][];
};
export type Beat = {
	view: View;
	scene: number;
	role: Role;
	text: string;
	start: number;
	end: number;
	stop: number;
	speech?: { take: Take };
};
export type Script = {
	names: Record<Role, string>;
	scenes: readonly (readonly [
		string,
		readonly (readonly [View, Role, string, number])[],
	])[];
};
export type Timing = {
	at: (t: number) => {
		t: number;
		view: View;
		scene: number;
		role: Role;
		text: string;
		start: number;
		end: number;
		stop: number;
		speech?: { take: Take };
	};
	beats: Beat[];
	caption: (b: {
		t: number;
		view: View;
		scene: number;
		role: Role;
		text: string;
		start: number;
		end: number;
		stop: number;
		speech?: { take: Take };
	}) => string;
	cue: (key: View, index?: number) => number;
	fps: number;
	ticks: number[];
	chapters: object[];
	duration: number;
	freeze: number;
	marks: Record<View, Beat>;
	speaking: (b: {
		t: number;
		view: View;
		scene: number;
		role: Role;
		text: string;
		start: number;
		end: number;
		stop: number;
		speech?: { take: Take };
	}) => object | undefined;
};
export type EpisodePart = { episode: Episode };
export type Main = { default: { duration: number } };
export type Takes = { takes: Partial<Record<View, Take>> };
export type Camera = {
	cameraAt: (
		b: {
			t: number;
			view: View;
			scene: number;
			role: Role;
			text: string;
			start: number;
			end: number;
			stop: number;
			speech?: { take: Take };
		},
		camera: PerspectiveCamera,
	) => { kind: string; start: number; end: number };
};
