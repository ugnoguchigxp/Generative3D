/** What the parts of works/atlantic give to its scripts and its tests, as far as those take it. */
import type { ShipPlan } from "../../src/algorithms/boat/ship";
import type { Step } from "../../src/play/ways";
import type { Room } from "../../src/rooms";

export type View = Key;
export type Key =
	| "title"
	| "running"
	| "part"
	| "depth"
	| "sink"
	| "family"
	| "joy"
	| "safe"
	| "wake"
	| "ocean"
	| "town"
	| "code"
	| "proposal"
	| "news"
	| "paper"
	| "globe"
	| "west"
	| "east"
	| "fast"
	| "channel"
	| "armour"
	| "gathering"
	| "pencil"
	| "forest"
	| "bay"
	| "gap"
	| "pay"
	| "brake"
	| "jam"
	| "brakeFix"
	| "parting"
	| "pulse"
	| "station"
	| "line1858"
	| "soon"
	| "brother"
	| "first"
	| "flicker"
	| "silent"
	| "doubt"
	| "hundred"
	| "copper"
	| "clock"
	| "full"
	| "blank"
	| "avoid"
	| "london"
	| "cross"
	| "pledge"
	| "tandem"
	| "stride"
	| "eastern"
	| "fault"
	| "mend"
	| "snap"
	| "witness"
	| "lost"
	| "diameter"
	| "question"
	| "wait"
	| "route"
	| "across"
	| "catch"
	| "lift"
	| "strain"
	| "link"
	| "empty"
	| "memory"
	| "gale"
	| "regret"
	| "absent"
	| "prayer"
	| "plan"
	| "promise"
	| "wire"
	| "dial"
	| "guard"
	| "drum"
	| "once"
	| "certain"
	| "second"
	| "laying"
	| "post"
	| "envelope"
	| "new"
	| "gulf"
	| "packet"
	| "united"
	| "turn"
	| "albany"
	| "surface"
	| "slip"
	| "again"
	| "rock"
	| "move"
	| "both"
	| "order"
	| "why"
	| "think"
	| "break"
	| "short"
	| "remain"
	| "lighter"
	| "rise"
	| "saw"
	| "deck"
	| "test"
	| "call"
	| "listen"
	| "glint"
	| "words"
	| "connected"
	| "onward"
	| "long"
	| "gulfAsk"
	| "reply"
	| "message"
	| "celebrate"
	| "door"
	| "gratitude"
	| "splice"
	| "telegram"
	| "wrong"
	| "trace"
	| "pause"
	| "right"
	| "back"
	| "ashore"
	| "ahead"
	| "storm"
	| "homeward"
	| "answer"
	| "land"
	| "flight"
	| "mobile"
	| "antenna"
	| "seabed"
	| "glass"
	| "light"
	| "network"
	| "percent"
	| "detour"
	| "fix"
	| "baggage"
	| "end"
	| "credit"
	| "hold"
	| "fade";
export type Name =
	| "失敗の知らせ"
	| "船を追い越すには"
	| "指なら、ひとまたぎ"
	| "二隻が離れていく"
	| "道の向こうへ"
	| "どこに、かぎを掛ける"
	| "船が引き返す日"
	| "妻に手紙を書いてください"
	| "海の底の手ごたえ"
	| "切ったら、どうなる"
	| "六文字の返事"
	| "家へ向かうのに、反対へ"
	| "スマホに線はついていない";
export type Lines =
	| ""
	| "フィールドの回想"
	| "フィールドから妻へ"
	| "兄からフィールドへ"
	| "フィールドの手紙"
	| "フィールドの言葉を記録から"
	| "フィールドから岸の仲間へ"
	| "船から岸への電報"
	| "岸からの返事";
export type Angle =
	| "lost"
	| "strain"
	| "celebrate"
	| "answer"
	| "reverse"
	| "buoy"
	| "lamp"
	| "wheel"
	| "opening"
	| "insert"
	| "startled"
	| "rail"
	| "pairDown"
	| "watchSide"
	| "overDesk"
	| "reading"
	| "bench"
	| "engineer"
	| "watchRoom"
	| "received"
	| "watchDoubt"
	| "acrossDeck"
	| "cabin"
	| "disbelief"
	| "hook"
	| "wonder"
	| "bareWheel"
	| "leaving"
	| "beach"
	| "eyes"
	| "consult"
	| "boots"
	| "follow"
	| "together"
	| "bearing"
	| "lean"
	| "watchHook"
	| "stoneFace"
	| "deadpan"
	| "lookWest"
	| "westShip"
	| "puzzle"
	| "nightWatch"
	| "leftEnd"
	| "relieved"
	| "send"
	| "finger"
	| "smile";
export type Beat = {
	scene: number;
	start: number;
	end: number;
	view: Key;
	text: string;
	role: string;
	speech?: {
		start: number;
		take: { url: URL; offset: number; seconds: number };
	};
};
export type Script = {
	script: readonly {
		name: Name;
		lines: readonly (readonly [number, Key, string, Lines])[];
	}[];
	credit: string;
};
export type Shots = {
	cuts: { view: Key; angle: Angle; start: number; end: number }[];
	shots: { view: Key; angle: Angle; start: number; end: number }[];
	shotAt: (t: number) => {
		view: Key;
		angle: Angle;
		start: number;
		end: number;
	};
};
export type Steps = {
	footsteps: { boots: readonly (readonly [number, "step1" | "step2"])[] };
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
		score: {
			url: URL;
			start: number;
			offset?: number;
			gain?: number;
			duration?: number;
			rate?: number;
			fades?: readonly [number, number];
		}[];
		effects: {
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
export type Assets = {
	assets: Record<
		| "grapnel"
		| "section"
		| "buoy"
		| "sheave"
		| "saw"
		| "lamp"
		| "meter"
		| "scale"
		| "key",
		URL
	>;
	shared: { stone: URL; bookcase: URL };
	household: { desk: URL; papers: URL; reel: URL };
	cableRadius: number;
};
export type Rooms = { telegraphRoom: (site: "shore" | "ship") => Room };
export type Ships = {
	planOf: (name: "eastern" | "albany" | "medway") => ShipPlan;
	ships: readonly ["eastern", "medway", "albany"];
};
export type Main = { default: { duration: number; fps: number } };
export type Timing = {
	action: Record<"buoy" | "centerHook" | "leftHook" | "break" | "cut", number>;
	at: (time: number) => Beat;
	beats: Beat[];
	chapters: { scene: number; name: Name; start: number; end: number }[];
	cue: (view: Key) => Beat;
	salvage: (
		time: number,
	) => Record<
		| "east"
		| "support"
		| "moving"
		| "medway"
		| "eastDrop"
		| "centerDrop"
		| "leftDrop"
		| "middle"
		| "west"
		| "split"
		| "up"
		| "rightY"
		| "centerY"
		| "leftY",
		number
	>;
	subtitle: (b: Beat) => string;
	telegram: (
		time: number,
	) => Record<"east" | "north" | "ocean" | "bay" | "land", number>;
	duration: number;
	fps: number;
};
export type Paths = { walkDeck: Step[]; approach: Step[]; returnToSea: Step[] };
