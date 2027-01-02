/** What the parts of works/helium give to its scripts and its tests, as far as those take it. */
import type { Episode } from "../../film/episode";

export type View = Key;
export type Key =
	| "name"
	| "title"
	| "pair"
	| "again"
	| "bigger"
	| "guess"
	| "hold"
	| "found"
	| "gas"
	| "base"
	| "search"
	| "summary"
	| "join"
	| "reverse"
	| "fill"
	| "pattern"
	| "unknown"
	| "read"
	| "ask"
	| "headline"
	| "peeking"
	| "tiny"
	| "first"
	| "far"
	| "fetch"
	| "how"
	| "eclipse"
	| "loop"
	| "india"
	| "bright"
	| "scope"
	| "prism"
	| "white"
	| "hydrogen"
	| "stripes"
	| "few"
	| "other"
	| "element"
	| "try"
	| "compare"
	| "extra"
	| "salt"
	| "flame"
	| "zoom"
	| "miss"
	| "rethink"
	| "space"
	| "interval"
	| "maybe"
	| "hidden"
	| "change"
	| "linked"
	| "where"
	| "empty"
	| "lava"
	| "catch"
	| "hunt"
	| "argon"
	| "letter"
	| "report"
	| "mineral"
	| "all"
	| "remove"
	| "notebook"
	| "newYellow"
	| "shared"
	| "done"
	| "bonus"
	| "third"
	| "brighter"
	| "retry"
	| "send"
	| "handoff"
	| "tubes"
	| "crookes"
	| "echo"
	| "single"
	| "both"
	| "bet"
	| "show"
	| "three"
	| "gap"
	| "return"
	| "confirm"
	| "hit"
	| "measure"
	| "telegram"
	| "wonder"
	| "big"
	| "others"
	| "cover"
	| "objection"
	| "blue"
	| "late"
	| "inside"
	| "close"
	| "note"
	| "fade";
export type Name =
	| "手紙の一行目"
	| "太陽のふち"
	| "色をほどく"
	| "ミナの答え"
	| "ロッキャーも考え直した"
	| "ラムゼーが探していたもの"
	| "手紙の二行目"
	| "板をどけたら"
	| "いちばん大きな知らせ";
export type Shot = {
	angle: Angle;
	action: string;
	start: number;
	end: number;
	beat: Beat;
};
export type Angle =
	| "track"
	| "flame"
	| "plate"
	| "wide"
	| "stone"
	| "mina"
	| "ritsu"
	| "left"
	| "right"
	| "instrument"
	| "top"
	| "flask"
	| "discharge"
	| "side"
	| "projected";
export type Beat = {
	view: Key;
	text: string;
	who: "" | "ラムゼー" | "ミナ" | "リツ" | "ロッキャー" | "クルックス";
	scene: number;
	start: number;
	end: number;
	pause: number;
	speech?: { start: number; take: { seconds: number } };
};
export type Script = {
	scenes: readonly {
		name: Name;
		direction: string;
		lines: readonly (readonly [
			Key,
			string,
			number,
			"" | "ラムゼー" | "ミナ" | "リツ" | "ロッキャー" | "クルックス",
		])[];
	}[];
	credit: string;
	title: string;
	label: (
		who: "" | "ラムゼー" | "ミナ" | "リツ" | "ロッキャー" | "クルックス",
		view: Key,
	) => string;
};
export type Assets = {
	assets: Record<
		| "folio"
		| "bookmark"
		| "shutter"
		| "prominence"
		| "scope"
		| "prism"
		| "tube"
		| "flame"
		| "volcano"
		| "letter"
		| "cleveite"
		| "balloon",
		URL
	>;
};
export type Cuts = {
	shots: Shot[];
	shotAt: (frame: number) => Shot;
	angles: Record<
		| "plate"
		| "wide"
		| "stone"
		| "track"
		| "mina"
		| "ritsu"
		| "left"
		| "right"
		| "instrument"
		| "top"
		| "flame"
		| "flask"
		| "discharge"
		| "side"
		| "projected",
		string
	>;
};
export type Main = {
	default: {
		fps: number;
		size: [number, number];
		seed: number;
		duration: number;
	};
};
export type EpisodePart = { episode: Episode };
export type Spectrum = {
	spectrum: (
		view: Key,
		u: number,
	) => {
		top: { label: string; lines: number[] };
		bottom: { label: string; lines: number[] };
		zoom: number;
		join: number;
		add: number;
		cropped: boolean;
		cover: number;
	};
	position: (nm: number, zoom: number) => number;
	measureByHand: (
		view: "space" | "gap",
		u: number,
	) => { left: number; right: number };
};
export type Timing = {
	at: (frame: number) => Beat;
	beats: Beat[];
	chapters: { name: Name; frame: number; start: number; end: number }[];
	fps: number;
	line: (view: Key) => Beat;
	marks: Record<
		| "light"
		| "gas"
		| "argon"
		| "match"
		| "withdraw"
		| "third"
		| "secondBlue"
		| "firstTube"
		| "secondTube",
		number
	>;
	moment: (view: Key, fraction?: number) => number;
	total: number;
};
export type Track = {
	soundtrack: () => {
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
