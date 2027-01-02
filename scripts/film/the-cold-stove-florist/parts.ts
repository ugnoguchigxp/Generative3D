/** What the parts of works/the-cold-stove-florist give to its scripts and its tests, as far as those take it. */
import type { Episode } from "../../../film/episode";
import type { MadeAnimal } from "../../../src/animals/animal";
import type { AskedAnimal } from "../../../src/animals/asked";
import type { MotionFrame } from "../../../src/animals/motion";
import type { PersonNow } from "../../../src/play/scene";
import type { Vector3 } from "three";

export type Cue = Key;
export type Key =
	| "title"
	| "done"
	| "record"
	| "ten"
	| "more"
	| "limit"
	| "forty"
	| "microphone"
	| "refuse"
	| "order"
	| "sugar"
	| "best"
	| "howMany"
	| "once"
	| "practice"
	| "every"
	| "empty"
	| "reminds"
	| "cat"
	| "heat"
	| "flight"
	| "learn"
	| "wait"
	| "cold"
	| "me"
	| "today"
	| "test"
	| "timer"
	| "manual"
	| "read"
	| "fast"
	| "counts"
	| "mismatch"
	| "second"
	| "again"
	| "different"
	| "plan"
	| "seven"
	| "stores"
	| "next"
	| "last"
	| "send"
	| "smile"
	| "save"
	| "ask"
	| "answer"
	| "now";
export type Shop = object;
export type LensName =
	| "title"
	| "junior"
	| "order"
	| "two"
	| "worry"
	| "overJ"
	| "hearth"
	| "alarm"
	| "flight"
	| "senior"
	| "cold"
	| "timer"
	| "seven"
	| "smile"
	| "keys"
	| "text"
	| "take"
	| "workbench"
	| "log"
	| "deadline"
	| "sum"
	| "mic"
	| "dictate"
	| "typo"
	| "logBoth"
	| "blank"
	| "landing"
	| "shun"
	| "hover"
	| "retreat"
	| "decide"
	| "leaf"
	| "paper"
	| "bench"
	| "count"
	| "fixed"
	| "result"
	| "compare"
	| "check"
	| "write"
	| "evening"
	| "clock"
	| "correct"
	| "sent"
	| "calendar";
export type Take = { view: Key; url: URL; offset: number; seconds: number };
export type Beat = {
	scene: number;
	view: Key;
	start: number;
	end: number;
	text: string;
	speech?: { start: number; take: Take };
};
export type Script = {
	scenes: readonly [
		{
			lines: readonly (readonly [
				Key,
				"語り" | "若い社員" | "先輩",
				string,
				string,
				number,
				number?,
			])[];
		},
		{
			lines: readonly [
				readonly [
					"order",
					"若い社員",
					"お届け先は、佐藤様。バラを十五本。",
					"dictate/order",
					number,
					number,
				],
				readonly ["sugar", "若い社員", string, "typo/worry", number, number],
				readonly [
					"best",
					"若い社員",
					"やっぱり、手で打つのがいちばんです。",
					"two",
					number,
				],
				readonly [
					"howMany",
					"先輩",
					"何回、失敗したんだ。",
					"senior/two",
					number,
				],
				readonly ["once", "若い社員", "……一回です。", "worry", number],
				readonly [
					"practice",
					"先輩",
					"手で打つのは、何回やった？",
					"overJ",
					number,
				],
				readonly [
					"every",
					"若い社員",
					"そりゃ、毎日。もう何年も……。",
					"junior/logBoth",
					number,
				],
				readonly [
					"empty",
					"若い社員",
					"声の方は、最初の一回しか、記録がない。",
					"blank/worry",
					number,
				],
			];
		},
		{
			lines: readonly [
				readonly [
					"reminds",
					"先輩",
					"マーク・トウェインの、猫の話を知ってる？",
					"senior/two",
				],
				readonly [
					"cat",
					"語り",
					"あるとき、猫がストーブの上に座りました。",
					"hearth",
					number,
					number,
				],
				readonly [
					"heat",
					"語り",
					"ところが、そこは熱かった！",
					"alarm",
					number,
				],
				readonly ["flight", "語り", "", "flight", number],
				readonly [
					"learn",
					"若い社員",
					"そりゃ、もう熱いストーブには座りませんよ。",
					"landing/junior",
					number,
				],
				readonly ["wait", "先輩", "そう。ところがね。", "senior", number],
				readonly ["cold", "先輩", string, string, number, number],
				readonly ["me", "語り", "", "take/decide", number],
			];
		},
		{
			lines: readonly [
				readonly ["today", "先輩", string, "overJ/two", number],
				readonly ["test", "若い社員", string, "junior/leaf/paper", number],
				readonly ["timer", "若い社員", string, "two/timer/bench", number],
			];
		},
		{
			lines: readonly (readonly [
				Key,
				"語り" | "若い社員" | "先輩",
				string,
				string,
				number,
			])[];
		},
		{
			lines: readonly [
				readonly ["next", "語り", "", "evening/clock", number],
				readonly [
					"last",
					"若い社員",
					"佐藤様。バラ、十五本。よし、合ってる。",
					"correct/keys",
					number,
				],
				readonly [
					"send",
					"若い社員",
					"四軒分、送信しました！",
					"sent/two",
					number,
				],
				readonly [
					"smile",
					"先輩",
					"佐藤さんも、ちゃんと人間に戻れたね。",
					"senior/junior",
					number,
				],
				readonly ["save", "若い社員", string, "calendar/two", number],
				readonly [
					"ask",
					"先輩",
					"いちばん速いやり方が、もう分かったのに？",
					"overJ",
					number,
				],
				readonly [
					"answer",
					"若い社員",
					"ええ。いちばん速いです。",
					"junior",
					number,
				],
				readonly ["now", "若い社員", "今のところは。", "smile", number],
			];
		},
	];
	J: "若い社員";
	S: "先輩";
	N: "語り";
};
export type Cat = {
	tabby: (animal: MadeAnimal) => (
		t: number,
		back: boolean,
	) => {
		x: number;
		yaw: number;
		feet: number[];
		pos: [number, number, number];
		frame: MotionFrame;
	};
	floristCat: AskedAnimal;
};
export type DeskWork = {
	drawIn: (t: number) => { x: number };
	seven: (t: number) => { lift: number };
	shy: (t: number) => Vector3;
	slipPoint: (x: number, fraction: number, t: number) => Vector3;
};
export type EpisodePart = { episode: Episode };
export type Motion = {
	air: number;
	cold: (
		t: number,
	) => Record<
		| "y"
		| "pitch"
		| "sit"
		| "squash"
		| "look"
		| "shock"
		| "fly"
		| "t"
		| "x"
		| "yaw",
		number
	>;
	coldFoot: (
		body: Record<
			| "x"
			| "y"
			| "yaw"
			| "pitch"
			| "sit"
			| "squash"
			| "look"
			| "shock"
			| "fly"
			| "t",
			number
		>,
		front: boolean,
		side: number,
	) => { x: number; y: number; z: number };
	jump: (
		t: number,
	) => Record<
		| "x"
		| "y"
		| "yaw"
		| "pitch"
		| "sit"
		| "squash"
		| "look"
		| "shock"
		| "fly"
		| "t",
		number
	>;
	landX: number;
	rim: number;
	stoveX: number;
};
export type RecordPart = {
	records: (
		s: object,
	) => (b: {
		lens: LensName;
		scene: number;
		view: Key;
		start: number;
		end: number;
		text: string;
		speech?: { start: number; take: Take };
	}) => void;
};
export type Performance = {
	performance: (
		b: {
			lens: LensName;
			scene: number;
			view: Key;
			start: number;
			end: number;
			text: string;
			speech?: { start: number; take: Take };
		},
		who: "若い社員" | "先輩",
		part: PersonNow,
	) => { one: number; lean: number; lift: number };
};
export type Timing = {
	beats: Beat[];
	caption: (b: {
		lens: LensName;
		scene: number;
		view: Key;
		start: number;
		end: number;
		text: string;
		speech?: { start: number; take: Take };
	}) => string;
	cuts: { lens: LensName; from: number; to: number }[];
	duration: number;
	fps: number;
	freeze: number;
	marks: Record<Key, Beat>;
	shotAt: (frame: number) => {
		lens: LensName;
		scene: number;
		view: Key;
		start: number;
		end: number;
		text: string;
		speech?: { start: number; take: Take };
	};
};
export type Track = {
	clips: {
		url: URL;
		start: number;
		offset?: number;
		gain?: number;
		duration?: number;
		rate?: number;
		fades?: readonly [number, number];
	}[];
};
