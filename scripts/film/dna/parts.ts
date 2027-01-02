/** What the parts of works/dna give to its scripts and its tests, as far as those take it. */
import type { Episode } from "../../../film/episode";

export type Line = readonly [Key, string, boolean?, number?];
export type Key =
	| "pots"
	| "wonder"
	| "race"
	| "guess"
	| "half"
	| "crease"
	| "first"
	| "question"
	| "garden"
	| "family"
	| "again"
	| "pod"
	| "found"
	| "count"
	| "ratio"
	| "hidden"
	| "inherit"
	| "cut"
	| "cells"
	| "body"
	| "nucleus"
	| "thread"
	| "spool"
	| "castle"
	| "bandage"
	| "white"
	| "isolate"
	| "name"
	| "doubt"
	| "repeat"
	| "job"
	| "compare"
	| "change"
	| "tailor"
	| "evidence"
	| "carrier"
	| "pocket"
	| "bases"
	| "letters"
	| "word"
	| "example"
	| "order"
	| "lettersPea"
	| "equal"
	| "sort"
	| "pairs"
	| "shoes"
	| "other"
	| "london"
	| "rays"
	| "film"
	| "smudge"
	| "rescue"
	| "measure"
	| "clock"
	| "photo"
	| "cross"
	| "spiral"
	| "share"
	| "model"
	| "rail"
	| "at"
	| "gc"
	| "match"
	| "twist"
	| "helix"
	| "promise"
	| "need"
	| "quiz"
	| "answer"
	| "more"
	| "check"
	| "trick"
	| "unzip"
	| "copy"
	| "twins"
	| "same"
	| "back"
	| "recipe"
	| "gene"
	| "parts"
	| "pageQuiz"
	| "copyPage"
	| "message"
	| "rna"
	| "beads"
	| "fold"
	| "follow"
	| "utensil"
	| "tool"
	| "starch"
	| "branch"
	| "missing"
	| "insert"
	| "broken"
	| "sugar"
	| "water"
	| "big"
	| "dry"
	| "trace"
	| "path"
	| "why"
	| "two"
	| "notRails"
	| "whole"
	| "cards"
	| "one"
	| "enough"
	| "lot"
	| "grid"
	| "turn"
	| "odds"
	| "chance"
	| "correct"
	| "recall"
	| "both"
	| "tell"
	| "return"
	| "answerSeed"
	| "startCell"
	| "cheek"
	| "think"
	| "curious"
	| "finish";
export type View = Key | "title" | "credit";
export type Beat = {
	scene: number;
	view: View;
	start: number;
	end: number;
	text: string;
	voice: string;
	speech?: { start: number; take: { seconds: number } };
};
export type Name =
	| "同じ土、同じ水"
	| "消えたしわが、もどった"
	| "豆の中の、小さな部屋"
	| "お城に届いた包帯"
	| "受けついだ上着"
	| "四つの文字"
	| "数が合うのは、なぜ？"
	| "かくれた手がかり"
	| "ねじれた、はしご"
	| "半分をかくしたら"
	| "豆の中の料理帳"
	| "しわを作る道具？"
	| "丸い豆のかくしもの"
	| "ぼくの中にも？";
export type Script = {
	scenes: readonly { lines: readonly Line[] }[];
	credit: string;
	title: string;
};
export type EpisodePart = { episode: Episode };
export type Helix = {
	mate: { A: "T"; T: "A"; G: "C"; C: "G" };
	problem: ("A" | "T" | "G" | "C")[];
};
export type Lengths = { lengths: Record<string, number> };
export type Main = { default: { fps: number; duration: number } };
export type Phrases = { phrases: Record<string, [number, number][]> };
export type Sound = { effects: readonly [Key, number, URL][]; pieces: URL[] };
export type Timing = {
	at: (time: number) => Beat;
	beats: Beat[];
	chapters: { name: Name; scene: number; start: number; end: number }[];
	close: number;
	duration: number;
	fps: number;
	tempo: number;
};
