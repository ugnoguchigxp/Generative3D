/** What the parts of works/lost-day give to its scripts and its tests, as far as those take it. */
import type { Episode } from "../../film/episode";
import type { Spot } from "../../src/play/registered";
import type { Step } from "../../src/play/ways";

export type Lines =
	| "land"
	| "home"
	| "date"
	| "log"
	| "early"
	| "promise"
	| "replace"
	| "together"
	| "empty"
	| "search"
	| "dark"
	| "ignite"
	| "lit"
	| "flags"
	| "what"
	| "landfall"
	| "sprint"
	| "late"
	| "believed"
	| "read"
	| "lost"
	| "missed"
	| "snore"
	| "sorry"
	| "stayed"
	| "gone"
	| "stay"
	| "morning"
	| "watch"
	| "refuse"
	| "leave"
	| "wait"
	| "glint"
	| "tease"
	| "west"
	| "noon"
	| "race"
	| "bet"
	| "stake"
	| "zero"
	| "one"
	| "oneShip"
	| "two"
	| "nearly"
	| "three"
	| "only"
	| "lap"
	| "tiny"
	| "weds"
	| "thurs"
	| "keep"
	| "regret"
	| "answer"
	| "found"
	| "awake"
	| "sleep"
	| "jump"
	| "ready"
	| "hands"
	| "out"
	| "thanks"
	| "homeAgain";
export type Lens =
	| "two"
	| "reverse"
	| "coast"
	| "ship"
	| "sea"
	| "flag"
	| "port"
	| "dash"
	| "door"
	| "wide"
	| "hesitate"
	| "return"
	| "follow"
	| "diary"
	| "n"
	| "l"
	| "over"
	| "paper"
	| "pass"
	| "lamp"
	| "key"
	| "orbit"
	| "high"
	| "chase"
	| "horizon"
	| "moon"
	| "final";
export type View = Lines | "title" | "note";
export type Frame = Beat;
export type Speech = {
	start: number;
	take: { url: URL; id: string; seconds: number; levels: string };
};
export type Beat = {
	id: string;
	view: View;
	scene: number;
	voice?: string;
	text: string;
	start: number;
	end: number;
	speech?: Speech;
	phrases: number[];
};
export type End = Lines | "note";
export type Script = {
	scenes: readonly [
		{
			lines: readonly [
				readonly ["land", "ニコ", "島だ！　船長、あれがうちの灯台です！"],
				readonly ["home", "船長", string],
				readonly ["date", "ニコ", "今日は、水曜日ですよね？"],
				readonly ["log", "船長", string],
				readonly ["early", "ニコ", "水曜日。よし、一日早く帰れた！"],
				readonly [
					"promise",
					"ニコ",
					"木曜の晩が、あの灯台の最後の夜なんです。",
				],
				readonly ["replace", "船長", "ああ。あっちの新しい塔に、交代か。"],
				readonly ["together", "ニコ", string],
			];
		},
		{
			lines: readonly [
				readonly ["empty", "リア", "木曜日の、日暮れ。……うそつき。"],
				readonly ["search", "リア", "あっ、帆が見える。あの船、こっちに来る。"],
				readonly ["dark", "リア", "もう、岩が見えなくなる。"],
				readonly ["ignite", "リア", "ごめんね、ニコ。これ以上は、待てない。"],
				readonly ["lit", "ニコ", "姉さんだ！　明日、ぼくもあそこに立つんだ。"],
				readonly ["flags", "船長", "おい、港の旗を見ろ。木曜の市だぞ。"],
				readonly ["what", "ニコ", "木曜？　……じゃあ、約束、もう……。"],
				readonly ["landfall", "船長", "さあ、着いた。行ってこい！"],
			];
		},
		{ lines: readonly (readonly [Lines, "ニコ" | "リア", string])[] },
		{ lines: readonly (readonly [Lines, "ニコ" | "リア", string])[] },
		{ lines: readonly (readonly [Lines, "ニコ" | "リア", string])[] },
		{ lines: readonly (readonly [Lines, "ニコ" | "リア", string])[] },
	];
	nico: "ニコ";
	lia: "リア";
	captain: "船長";
	credit: string;
};
export type Acting = {
	keeper: (t: number) => "ニコ" | "船長" | "リア" | undefined;
};
export type Cuts = {
	cuts: { lens: Lens; view: View; from: number; to: number }[];
	cutAt: (f: Frame) => { lens: Lens; view: View; from: number; to: number };
};
export type EpisodePart = { episode: Episode };
export type Main = { default: { duration: number } };
export type Paths = {
	blocking: (f: Frame) => {
		at: Spot;
		yaw: number;
		way?: { kind: string; way: Step[]; run: boolean };
		step?: Step;
	}[];
	phase: (t: number) => number;
	outside: number;
	inside: number;
	paths: { kind: string; way: Step[]; run: boolean }[];
};
export type Timing = {
	at: (time: number) => Frame;
	beats: Beat[];
	chapters: {
		scene: number;
		name:
			| "一日早い帰り"
			| "待てるのは日暮れまで"
			| "水曜のページ"
			| "朝までに探すもの"
			| "一周の約束"
			| "二人の夜番";
		start: number;
		end: number;
	}[];
	duration: number;
	fps: number;
	line: (v: End) => Beat;
	give: number;
	receive: number;
	put: number;
	reclaim: number;
	returnBook: number;
	race: number;
	period: number;
	finish: number;
	tally: (t: number, who: "nico" | "lia") => number;
	passes: readonly [
		{ who: "lia"; time: number; n: number },
		{ who: "nico"; time: number; n: number },
		{ who: "lia"; time: number; n: number },
		{ who: "lia"; time: number; n: number },
		{ who: "nico"; time: number; n: number },
	];
	turn: number;
	on: number;
	off: number;
	say: (v: Lines) => number;
	said: (v: Lines) => number;
	location: (b: Beat) => "coast" | "ship" | "pier" | "tower";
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
export type Steps = { steps: readonly (readonly [number, number, number])[] };
