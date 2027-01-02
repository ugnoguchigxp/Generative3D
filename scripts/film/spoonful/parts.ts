/** What the parts of works/spoonful give to its scripts and its tests, as far as those take it. */
import type { Episode } from "../../../film/episode";
import type { Group, LatheGeometry, Object3D, Object3DEventMap } from "three";

export type RoleName =
	| "ツブ"
	| "ツブの語り"
	| "リン"
	| "先輩の粒"
	| "先輩の粒たち"
	| "新しい粒たち"
	| "吸い上げられた粒たち"
	| "仲間たち"
	| "ツブとリン"
	| "みんな"
	| "ヒートリー"
	| "ヒートリーの日記"
	| "年上の医者";
export type Effect = {
	at: number;
	of: string;
	long?: number;
	loud?: number;
	fades?: number;
	loops?: boolean;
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
	scenes: { lines: { id: string; voice: RoleName; text: string }[] }[];
	credit: string;
	title: string;
};
export type Kit = { forget: (root: Object3D<Object3DEventMap>) => void };
export type Vessel = {
	distantVial: (fraction: number) => {
		wall: LatheGeometry;
		stopper: LatheGeometry;
		water: LatheGeometry;
	};
	flask: (
		kind: "jar" | "cone" | "beaker",
		size: number,
		color: number,
		share: number,
		specks?: number,
		opacity?: number,
		__6?: object,
	) => {
		root: Group<Object3DEventMap>;
		bottom: number;
		radius: number;
		radiusAt: (y: number) => number;
		set: (y: number, t: number, bright?: number) => number;
	};
	hangingBottle: (
		height: number,
		radius: number,
		air: number,
		color: number,
		opacity: number,
	) => Group<Object3DEventMap>;
};
export type Cues = {
	allBreak: number[];
	breaksToo: number;
	chainsBreak: number[];
	firstBreaks: number;
	wallsBreak: number[];
};
export type EpisodePart = { episode: Episode };
export type Sound = {
	effects: readonly Effect[];
	pieces: readonly Piece[];
	urlOf: (name: string) => URL;
	made: {
		pops: readonly ["wall-pops", number];
		crumbles: readonly ["crumbles", number];
		draws: readonly ["drawn-up", number];
		pours: readonly ["poured", number];
		"sets-down": readonly ["bottle-set", number];
		clock: readonly ["clock", number];
		heart: readonly ["heartbeat", number];
		drop: readonly ["one-drop", number];
		chills: readonly ["snow-falls", number];
		flows: readonly ["drips", number];
		rushes: readonly ["whoosh", number];
		spreads: readonly ["gust", number];
		shakes: readonly ["lapping", number];
		stream: readonly ["stream", number];
		crickets: readonly ["crickets", number];
		engine: readonly ["engine-room", number];
		tanks: readonly ["plant-hum", number];
		car: readonly ["car-within", number];
		pricks: readonly ["button-down", number];
		tin: readonly ["board-hung", number];
		tub: readonly ["clay-set", number];
		bell: readonly ["desk-bell", number];
		one: readonly ["tone", number];
		two: readonly ["tone", number, number];
		"pop-in": readonly ["tone", number, number];
		greets: readonly ["small-box", number];
		sprouts: readonly ["fills-up", number];
		rises: readonly ["to-long-ago", number];
		"falls-back": readonly ["back-to-now", number];
		"ta-da": readonly ["success", number];
		"lets-down": readonly ["letdown", number];
	};
};
export type Timing = {
	at: (time: number) => { id: string };
	beats: {
		id: string;
		scene: number;
		start: number;
		spoken: number;
		stop: number;
		end: number;
	}[];
	close: number;
	cover: number;
	duration: number;
	line: (id: string) => {
		id: string;
		scene: number;
		start: number;
		spoken: number;
		stop: number;
		end: number;
	};
};
