/** What the parts of works/paper-voice give to its scripts and its tests, as far as those take it. */
import type { Episode } from "../../film/episode";
import type { Group, Object3DEventMap } from "three";

export type Lines =
	| "soot"
	| "beforeEdison"
	| "question"
	| "canWeHear"
	| "paris"
	| "earBook"
	| "earIdea"
	| "patent"
	| "upgrade"
	| "airWave"
	| "horn"
	| "bristle"
	| "bigWave"
	| "highWave"
	| "goal"
	| "quote1857"
	| "toEye"
	| "archive"
	| "silentYears"
	| "team"
	| "fragile"
	| "thinkScan"
	| "scan"
	| "virtual"
	| "readLine"
	| "speaker"
	| "mirror"
	| "speedAsk"
	| "demoFast"
	| "demoSlow"
	| "crank"
	| "noClue"
	| "secondLine"
	| "thinkLine"
	| "forkReveal"
	| "ruler"
	| "timecode"
	| "ambiguous"
	| "firstTry"
	| "tenSec"
	| "news"
	| "wait2009"
	| "aminta"
	| "marginNote"
	| "quote1860"
	| "thinkWho"
	| "selfSpeak"
	| "tooHigh"
	| "frenchCount"
	| "halfMath"
	| "halfSpeed"
	| "may2009"
	| "likelyScott"
	| "fullLoop"
	| "closeNote"
	| "finale";
export type Angle =
	| "reverse"
	| "title"
	| "scan"
	| "crank"
	| "ruler"
	| "fork"
	| "ear"
	| "clock"
	| "trace"
	| "page"
	| "foil"
	| "pair"
	| "reader"
	| "eyes"
	| "listening"
	| "shop"
	| "overBook"
	| "print"
	| "glass"
	| "pointGlass"
	| "machine"
	| "mouth"
	| "bell"
	| "membrane"
	| "needle"
	| "groove"
	| "loud"
	| "high"
	| "side"
	| "writing"
	| "overPage"
	| "box"
	| "shelf"
	| "ribbon"
	| "walk"
	| "two"
	| "hand"
	| "keeper"
	| "across"
	| "engineer"
	| "beam"
	| "screen"
	| "digit"
	| "needleLight"
	| "cone"
	| "demo"
	| "paperLab"
	| "second"
	| "tip"
	| "play"
	| "press"
	| "printRun"
	| "margin"
	| "words"
	| "correction"
	| "signature"
	| "count"
	| "math"
	| "twenty"
	| "last";
export type Beat = {
	id: string;
	scene: number;
	start: number;
	end: number;
	view: string;
	text: string;
	voice: string;
	speech?: { start: number; take: { url: URL; seconds: number; gain: number } };
	demos: { start: number; rate: number }[];
};
export type Name =
	| "すすの紙"
	| "耳をまねた機械"
	| "空気のふるえを線にする"
	| "聞くためでは、なかった"
	| "百四十八年後の発見"
	| "光の針で、たどる"
	| "好きな速さで、変わってしまう"
	| "そばに並んだ、もう一本の線"
	| "2008年、世界が聞いた声"
	| "一行の「まちがえました」"
	| "二百五十回の種明かし"
	| "ふるえは、時をこえる";
export type Script = {
	scenes: readonly {
		lines: readonly (readonly [string, string, string?, number?])[];
	}[];
	sampleText: "この声が、聞こえますか？";
	credit: string;
	scott1857: string;
	scott1860: string;
};
export type Assets = {
	assets: Record<
		| "phonautograph"
		| "sheet"
		| "fork"
		| "loupe"
		| "book"
		| "ear"
		| "desk"
		| "archive"
		| "phonograph"
		| "scanner"
		| "speaker"
		| "newspaper"
		| "aminta"
		| "clock",
		URL
	>;
};
export type Office = {
	office: () => { group: Group<Object3DEventMap>; dispose: () => void };
};
export type Cuts = {
	cuts: { view: string; angle: Angle; from: number; to: number }[];
	shots: { from: number; to: number }[];
	shotAt: (frame: number) => {
		k: number;
		view: string;
		angle: Angle;
		from: number;
		to: number;
		id: string;
		scene: number;
		start: number;
		end: number;
		text: string;
		voice: string;
		speech?: {
			start: number;
			take: { url: URL; seconds: number; gain: number };
		};
		demos: { start: number; rate: number }[];
	};
};
export type EpisodePart = { episode: Episode };
export type Takes = {
	takes: Record<Lines | "sample", { url: URL; seconds: number; gain: number }>;
	envelope: number[];
};
export type Track = {
	soundtrack: () => {
		speech: {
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
export type Main = { default: { duration: number } };
export type Timing = {
	at: (time: number) => Beat;
	beats: Beat[];
	chapters: { name: Name; scene: number; start: number; end: number }[];
	duration: number;
	fps: number;
	starts: Record<
		"marginNote" | "quote1860" | "closeNote" | "finale" | "notice" | "holdEnd",
		number
	>;
};
