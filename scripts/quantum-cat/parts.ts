/** What the parts of works/quantum-cat give to its scripts and its tests, as far as those take it. */
import type { Episode } from "../../film/episode";
import type { Step } from "../../src/play/ways";

export type Lines =
	| "model"
	| "push"
	| "flat"
	| "title"
	| "clock"
	| "small"
	| "source"
	| "trace"
	| "machine"
	| "box"
	| "screen"
	| "second"
	| "count"
	| "open"
	| "close"
	| "pattern"
	| "unknown"
	| "scope"
	| "wire"
	| "flip"
	| "write"
	| "first"
	| "pitch"
	| "point"
	| "guess"
	| "wait"
	| "miss"
	| "ouch"
	| "electron"
	| "many"
	| "report"
	| "gather"
	| "rush"
	| "stripes"
	| "grains"
	| "follow"
	| "flight"
	| "alone"
	| "late"
	| "plates"
	| "puzzle"
	| "rewind"
	| "louis"
	| "erwin"
	| "meaning"
	| "max"
	| "chance"
	| "birth"
	| "both"
	| "cross"
	| "peaks"
	| "tall"
	| "trough"
	| "gone"
	| "rule"
	| "frames"
	| "which"
	| "choose"
	| "think"
	| "choice"
	| "winner"
	| "edge"
	| "bands"
	| "again"
	| "cheat"
	| "tooBig"
	| "hold"
	| "hit"
	| "justOne"
	| "repeat"
	| "luck"
	| "record"
	| "post"
	| "august"
	| "powder"
	| "blast"
	| "reply"
	| "paperCat"
	| "real"
	| "safe"
	| "risk"
	| "linked"
	| "sum"
	| "remember"
	| "different"
	| "ask"
	| "why"
	| "debate"
	| "return"
	| "meToo"
	| "promise"
	| "bet"
	| "compare"
	| "newName"
	| "answer"
	| "welcome"
	| "credit"
	| "fade";
export type Lens =
	| "title"
	| "monitor"
	| "track"
	| "pair"
	| "box"
	| "wide"
	| "kai"
	| "shino"
	| "nearK"
	| "nearS"
	| "overK"
	| "overS"
	| "behind"
	| "detail"
	| "scope"
	| "wire"
	| "slate"
	| "letter"
	| "cat"
	| "watch"
	| "sign"
	| "flip"
	| "write"
	| "door";
export type Cut = { lens: Lens; from: number; to: number };
export type Name =
	| "開館前の約束"
	| "二十分を早送り"
	| "追いつけない"
	| "粒に波がある"
	| "山と谷を足す"
	| "二つの窓"
	| "もう一個だけ"
	| "手紙の返事"
	| "箱の一時間"
	| "看板の書き直し";
export type End =
	| "calm"
	| "glad"
	| "laughing"
	| "surprised"
	| "angry"
	| "troubled"
	| "sad"
	| "relieved"
	| "grave"
	| "smirk"
	| "blazing"
	| "smitten"
	| "under"
	| "pained";
export type Script = {
	scenes: readonly {
		lines: readonly (readonly [
			Lines,
			number,
			"" | "カイ" | "シノ",
			string,
			"演出" | "実験" | "歴史" | "波" | "測定" | "書簡",
			Lens,
			(readonly [number, Lens])?,
		])[];
	}[];
	kai: "カイ";
	shino: "シノ";
	credit: string;
};
export type Track = {
	clips: {
		url: URL;
		start: number;
		offset: number;
		duration: number;
		gain: number;
	}[];
	backing: { url: URL; start: number; duration: number }[];
	effects: readonly {
		url: URL;
		start: number;
		offset?: number;
		gain?: number;
		duration?: number;
		rate?: number;
		fades?: readonly [number, number];
	}[];
};
export type Ink = { countAt: (time: number) => number };
export type Lettering = {
	lettering: (
		seconds: number,
		c?: CanvasRenderingContext2D,
	) => { x: number; y: number };
};
export type Takes = {
	takes: { seconds: number; phrases: [number, number][] }[];
};
export type Assets = {
	assets: Record<
		| "sign"
		| "monitor"
		| "microscope"
		| "biprism"
		| "slate"
		| "letter"
		| "pen"
		| "cat"
		| "box"
		| "watch",
		URL
	>;
};
export type EpisodePart = { episode: Episode };
export type Main = {
	default: {
		fps: number;
		duration: number;
		size: [number, number];
		seed: number;
	};
	inserts: Set<Lens>;
};
export type Spots = {
	experiment: (seed: number) => { x: number; y: number }[];
	secondSeed: number;
	radius: number;
	halfWidth: number;
	total: number;
	weight: (x: number) => number;
	windows: readonly [number, number];
};
export type Timing = {
	at: (time: number) => {
		subtitle: string;
		saying: object | undefined;
		lens: Lens;
		from: number;
		scene: number;
		view: Lines;
		start: number;
		end: number;
		text: string;
		voice: "" | "カイ" | "シノ";
		next: { at: number } | undefined;
		cuts: Cut[];
		speech:
			| {
					take: { seconds: number; phrases: [number, number][] };
					start: number;
			  }
			| undefined;
	};
	beats: {
		scene: number;
		view: Lines;
		start: number;
		end: number;
		text: string;
		voice: "" | "カイ" | "シノ";
		next: { at: number } | undefined;
		cuts: Cut[];
		speech:
			| {
					take: { seconds: number; phrases: [number, number][] };
					start: number;
			  }
			| undefined;
	}[];
	chapters: { name: Name; start: number; end: number }[];
	cuts: Cut[];
	duration: number;
	fps: number;
	startOf: Record<Lines, number>;
};
export type Acting = {
	paths: Step[][][];
	mood: (view: Lines | undefined, lead: boolean) => End;
};
