/** What the parts of works/xray give to its scripts and its tests, as far as those take it. */
import type { Episode } from "../../film/episode";

export type View = Key;
export type Key =
	| "title"
	| "question"
	| "opening"
	| "bookShadow"
	| "handShadow"
	| "lab"
	| "sleeveOn"
	| "glow"
	| "glowFar"
	| "paper1"
	| "whatGoes"
	| "quizNote"
	| "cardsAsk"
	| "cardsWait"
	| "cardsShow"
	| "bookShow"
	| "metalAsk"
	| "metalAsk2"
	| "metalWait"
	| "aluShow"
	| "leadShow"
	| "densityAsk"
	| "paper3"
	| "modelGrain"
	| "modelCompare"
	| "foilShow"
	| "boxIntro"
	| "boxAsk"
	| "boxWait"
	| "boxOpen"
	| "boxNote"
	| "handBack"
	| "handDensity"
	| "paperHand"
	| "mirrorTest"
	| "magnetTest"
	| "nameX"
	| "paperX"
	| "plateIntro"
	| "wifeHand"
	| "polarityAsk"
	| "polarityWait"
	| "polarityShow"
	| "polarityCompare"
	| "printNote"
	| "blackPaper"
	| "blackExplain"
	| "blackReveal"
	| "publish"
	| "hospital"
	| "shield"
	| "leadAgain"
	| "hospitalEnd"
	| "recap"
	| "recap2"
	| "boardEnd"
	| "notice"
	| "holdEnd"
	| "fadeEnd";
export type Lens =
	| "title"
	| "track"
	| "pair"
	| "end"
	| "apron"
	| "tube"
	| "room"
	| "yui"
	| "toko"
	| "overYui"
	| "overToko"
	| "sample"
	| "above"
	| "edge"
	| "light"
	| "across"
	| "diary"
	| "grains"
	| "optics"
	| "chalk"
	| "rings"
	| "negative"
	| "compare"
	| "follow"
	| "pickup"
	| "shoulder"
	| "discovery"
	| "window"
	| "lining";
export type Frame = {
	scene: number;
	id: string;
	start: number;
	end: number;
	shot: number;
	view: Key;
	text: string;
	voice: string;
	speech?: { start: number; take: { url: URL; seconds: number } };
	time: number;
	local: number;
	progress: number;
	name: string;
};
export type Beat = {
	scene: number;
	id: string;
	start: number;
	end: number;
	shot: number;
	view: Key;
	text: string;
	voice: string;
	speech?: { start: number; take: { url: URL; seconds: number } };
};
export type Script = {
	scenes: readonly {
		lines: readonly (readonly [number, Key, string, "レントゲンの論文"?])[];
	}[];
	credit: string;
};
export type Assets = {
	assets: Record<
		| "apron"
		| "tube"
		| "screen"
		| "book"
		| "cards"
		| "plates"
		| "weightbox"
		| "magnet"
		| "cassette",
		URL
	>;
};
export type Cuts = {
	cuts: { view: Key; lens: Lens; start: number; end: number }[];
	sceneAt: (time: number) => {
		hand: boolean;
		book: boolean;
		lens: Lens;
		cutStart: number;
		cutEnd: number;
		push: number;
		scene: number;
		id: string;
		start: number;
		end: number;
		shot: number;
		view: Key;
		text: string;
		voice: string;
		speech?: { start: number; take: { url: URL; seconds: number } };
		time: number;
		local: number;
		progress: number;
		name: string;
	};
};
export type EpisodePart = { episode: Episode };
export type Main = { default: { fps: number; duration: number } };
export type Timing = {
	at: (time: number) => Frame;
	beats: Beat[];
	chapters: {
		name: string;
		scene: number;
		start: number;
		end: number;
		parts: Beat[];
	}[];
	counted: (local: number) => number;
	densityGuide: { wood: number; alu: number; lead: number };
	graspLead: number;
	polarity: (mode: "screen" | "plate" | "print") => {
		background: string;
		bone: string;
	};
	releaseCatch: number;
	transmission: Record<
		| "blackPaper"
		| "book1000"
		| "foil1"
		| "foilStack"
		| "flesh"
		| "alu15mm"
		| "bone"
		| "lead1_5mm",
		number
	>;
	weightCount: number;
	wordsAt: (__0: Frame) => string;
	duration: number;
	fps: number;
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
