/**
 * The themes of the works (./title-music.ts), each played by what the work is played with, and in the keys of its first
 * and last music. That of a new tale lies in JSON beside its script (scripts/play/tales/<tale>/theme.json): nothing is
 * added to this file.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { repositoryRoot } from "../root";
import type { Scale } from "./title-music";

export type Theme = {
	by: string;
	answer: string;
	/** The one that plays below them. */
	under: string;
	/** The key at home, 60 being the middle C, and the scale: in the title, and at the end. */
	home: readonly [title: number, end: number];
	scale: readonly [title: Scale, end: Scale];
	/** How far the letters have come, from 0 to 1, and which step of the scale is heard then. */
	theme: readonly (readonly [at: number, step: number])[];
	/** By how many steps of the scale `by` plays it higher. */
	low?: number;
	/** What is struck, and at which seconds, as things are seen to hit something. */
	strikes?: readonly {
		by: string;
		at: readonly number[];
		key: number;
		loud?: number;
	}[];
};

/** Evenly, one after the other. */
const even = (...steps: number[]) =>
	steps.map((step, i) => [i / (steps.length - 1), step] as const);
const WOOD = 76;
const drum = "drum-kit";
const G = 55;
const A = 57;
const C = 60;
const D = 50;
const F = 53;
const [EFLAT, AFLAT] = [51, 56];

const inTypeScript: Readonly<Record<string, Theme>> = {
	// The beam goes down on one side, and up on the other.
	archimedes: {
		by: "clarinet",
		answer: "harp",
		under: "cello",
		home: [D, A],
		scale: ["major", "dorian"],
		theme: [
			[0, 11],
			[0.2, 9],
			[0.4, 7],
			[0.55, 4],
			[0.7, 7],
			[0.85, 9],
			[1, 11],
		],
	},
	// It dances in six-eight.
	"bee-map": {
		by: "marimba",
		answer: "nylon-guitar",
		under: "pizzicato",
		home: [G, G],
		scale: ["major", "major"],
		theme: [
			[0, 4],
			[0.17, 5],
			[0.25, 4],
			[0.33, 7],
			[0.5, 9],
			[0.67, 8],
			[0.75, 7],
			[0.83, 9],
			[1, 11],
		],
	},
	// Round, and across.
	"circle-and-cross": {
		by: "celesta",
		answer: "koto",
		under: "pizzicato",
		home: [D, D],
		scale: ["major", "major"],
		theme: [
			[0, 7],
			[0.25, 11],
			[0.5, 9],
			[0.75, 4],
			[1, 11],
		],
	},
	"clever-hans": {
		by: "clarinet",
		answer: "pizzicato",
		under: "upright-bass",
		home: [G, G],
		scale: ["major", "major"],
		theme: [
			[0, 4],
			[0.33, 7],
			[0.5, 6],
			[0.67, 7],
			[0.83, 8],
			[1, 9],
		],
		strikes: [
			{ by: drum, at: [0.35, 0.7, 1.05, 1.4, 1.75], key: WOOD, loud: 88 },
		],
	},
	// A waltz for a show: the bag is filled, and the last note is asked, not said.
	ether: {
		by: "clarinet",
		answer: "piano",
		under: "cello",
		home: [G, D],
		scale: ["major", "major"],
		theme: [
			[0, 4],
			[0.18, 5],
			[0.32, 6],
			[0.5, 9],
			[0.68, 8],
			[0.82, 7],
			[1, 8],
		],
	},
	"eight-barrels": {
		by: "shamisen",
		answer: "koto",
		under: "koto",
		home: [G, G],
		scale: ["yo", "yo"],
		theme: [
			[0, 5],
			[0.3, 5],
			[0.45, 6],
			[0.6, 8],
			[0.8, 7],
			[1, 8],
		],
	},
	// The wire goes round once, over the top and back to where it was.
	// Drops fall, one after the other, and stay where they are.
	"falling-together": {
		by: "marimba",
		answer: "harp",
		under: "cello",
		home: [C, C],
		scale: ["major", "major"],
		theme: [
			[0, 11],
			[0.16, 9],
			[0.32, 8],
			[0.48, 7],
			[0.66, 4],
			[0.84, 8],
			[1, 7],
		],
	},
	faraday: {
		by: "clarinet",
		answer: "harp",
		under: "cello",
		home: [D, D],
		scale: ["major", "major"],
		theme: [
			[0, 7],
			[0.17, 9],
			[0.33, 11],
			[0.5, 14],
			[0.67, 11],
			[0.83, 9],
			[1, 7],
		],
	},
	// Five blasts, too weak each by itself.
	"five-feeble-blasts": {
		by: "marimba",
		answer: "piano",
		under: "cello",
		home: [G, G],
		scale: ["dorian", "major"],
		theme: [
			[0, 7],
			[0.25, 7],
			[0.5, 8],
			[0.75, 8],
			[1, 11],
		],
		strikes: [
			{
				by: "french-horn",
				at: [0.35, 0.68, 1.01, 1.34, 1.67],
				key: 43,
				loud: 60,
			},
		],
	},
	// Three times it does not get there.
	"fourth-launch": {
		by: "piano",
		answer: "strings",
		under: "timpani",
		home: [D, D],
		scale: ["minor", "major"],
		theme: [
			[0, 7],
			[0.09, 9],
			[0.2, 7],
			[0.29, 10],
			[0.4, 7],
			[0.49, 11],
			[0.64, 7],
			[0.73, 9],
			[0.82, 11],
			[0.91, 13],
			[1, 14],
		],
	},
	"game-boy-and-proteins": {
		by: "celesta",
		answer: "harp",
		under: "cello",
		home: [D, G],
		scale: ["major", "major"],
		theme: [
			[0, 14],
			[0.13, 9],
			[0.27, 11],
			[0.4, 7],
			[0.55, 12],
			[0.7, 9],
			[0.85, 11],
			[1, 14],
		],
	},
	// On soft feet, two by two.
	"hairy-patients": {
		by: "pizzicato",
		answer: "nylon-guitar",
		under: "bassoon",
		home: [G, G],
		scale: ["dorian", "major"],
		theme: [
			[0, 7],
			[0.12, 8],
			[0.35, 9],
			[0.47, 8],
			[0.7, 7],
			[0.82, 9],
			[1, 11],
		],
	},
	// Wheels go round below, and a face looks up.
	hisashige: {
		by: "koto",
		answer: "harp",
		under: "pizzicato",
		home: [D, D],
		scale: ["yo", "yo"],
		theme: [
			[0, 5],
			[0.25, 7],
			[0.5, 6],
			[0.75, 8],
			[1, 10],
		],
	},
	// Seven go round, and the third of them is not there; it comes last of all.
	mendeleev: {
		by: "vibraphone",
		answer: "harp",
		under: "cello",
		home: [D, D],
		scale: ["major", "major"],
		theme: [
			[0, 7],
			[0.14, 9],
			[0.43, 14],
			[0.57, 16],
			[0.71, 14],
			[0.86, 9],
			[1, 11],
		],
	},
	// It counts on, and does not tire.
	"pretending-to-be-human": {
		by: "music-box",
		answer: "pizzicato",
		under: "upright-bass",
		home: [AFLAT, AFLAT],
		scale: ["major", "major"],
		theme: even(7, 9, 7, 10, 7, 11, 7, 12, 11),
	},
	// Over seven bridges, and there is one too many.
	"seven-bridges": {
		by: "nylon-guitar",
		answer: "harp",
		under: "pizzicato",
		home: [C - 12, G],
		scale: ["major", "major"],
		theme: even(7, 8, 9, 11, 9, 12, 11),
	},
	"show-me-it-moves": {
		by: "piano",
		answer: "harp",
		under: "cello",
		home: [D, D],
		scale: ["major", "major"],
		theme: [
			[0, 11],
			[0.2, 9],
			[0.4, 7],
			[0.5, 4],
			[0.7, 7],
			[0.85, 9],
			[1, 12],
		],
	}, // It climbs, slips back out of the hand, and is there only at the last letter.
	socrates: {
		by: "clarinet",
		answer: "harp",
		under: "pizzicato",
		home: [D, D],
		scale: ["dorian", "dorian"],
		theme: [
			[0, 7],
			[0.16, 9],
			[0.32, 11],
			[0.48, 13],
			[0.6, 12],
			[0.7, 11],
			[0.8, 10],
			[1, 14],
		],
	},

	"tesla-at-sunset": {
		by: "violin",
		answer: "piano",
		under: "upright-bass",
		home: [EFLAT, EFLAT],
		scale: ["major", "major"],
		theme: [
			[0, 7],
			[0.17, 9],
			[0.33, 11],
			[0.5, 9],
			[0.67, 11],
			[0.83, 14],
			[1, 13],
		],
	},
	"the-bed-that-cannot-move": {
		by: "oboe",
		answer: "harp",
		under: "cello",
		home: [D, D],
		scale: ["dorian", "dorian"],
		theme: [
			[0, 7],
			[0.2, 11],
			[0.35, 10],
			[0.5, 9],
			[0.7, 8],
			[1, 7],
		],
	},
	"the-fluff-robot": {
		by: "marimba",
		answer: "pizzicato",
		under: "upright-bass",
		home: [A, D],
		scale: ["minor", "major"],
		theme: [
			[0, 7],
			[0.1, 7],
			[0.3, 9],
			[0.4, 9],
			[0.6, 11],
			[0.7, 11],
			[0.9, 10],
			[1, 11],
		],
	},
	// Heavy steps through the snow.
	"thor-the-bride": {
		by: "violin",
		answer: "harp",
		under: "cello",
		home: [G, A],
		scale: ["dorian", "minor"],
		theme: [
			[0.12, 4],
			[0.3, 7],
			[0.5, 8],
			[0.62, 7],
			[0.8, 9],
			[1, 11],
		],
	},
	"two-ounces": {
		by: "piano",
		answer: "marimba",
		under: "cello",
		home: [D, D],
		scale: ["major", "major"],
		theme: [
			[0, 7],
			[0.25, 8],
			[0.45, 9],
			[0.6, 11],
			[0.8, 12],
			[1, 14],
		],
	},
	// The same few notes, and twice they do not end alike.
	"two-wards": {
		by: "piano",
		answer: "nylon-guitar",
		under: "cello",
		home: [D, D],
		scale: ["dorian", "major"],
		theme: [
			[0, 7],
			[0.2, 9],
			[0.35, 8],
			[0.6, 4],
			[0.8, 6],
			[1, 7],
		],
	},
	"unread-letters": {
		by: "cello",
		answer: "piano",
		under: "cello",
		home: [F, G],
		scale: ["major", "major"],
		theme: [
			[0, 0],
			[0.25, 4],
			[0.45, 5],
			[0.7, 4],
			[1, 7],
		],
	},
	"water-for-one": {
		by: "nylon-guitar",
		answer: "harp",
		under: "cello",
		home: [D, D],
		scale: ["major", "major"],
		theme: [
			[0, 14],
			[0.2, 11],
			[0.4, 12],
			[0.55, 9],
			[0.75, 8],
			[1, 7],
		],
	},
	// Three lights, one after the other; the third goes out, and then they come back from the other side.
	"which-light": {
		by: "vibraphone",
		answer: "harp",
		under: "cello",
		home: [D, D],
		scale: ["dorian", "dorian"],
		theme: [
			[0, 7],
			[0.15, 9],
			[0.3, 11],
			[0.55, 11],
			[0.7, 9],
			[0.85, 7],
			[1, 11],
		],
	},
	"who-remembers-the-speed": {
		by: "marimba",
		answer: "piano",
		under: "pizzicato",
		home: [D, D],
		scale: ["major", "major"],
		theme: [
			[0, 7],
			[0.13, 8],
			[0.26, 9],
			[0.4, 7],
			[0.55, 9],
			[0.7, 11],
			[0.85, 12],
			[1, 14],
		],
	},
	// The sun goes over it all.
	"without-going-there": {
		by: "harp",
		answer: "celesta",
		under: "cello",
		home: [D, D],
		scale: ["major", "major"],
		theme: [
			[0, 5],
			[0.17, 7],
			[0.33, 9],
			[0.5, 12],
			[0.7, 11],
			[0.85, 9],
			[1, 8],
		],
	},
};
/** The themes in JSON, by the names of the tales in whose folders they lie. */
export const themesIn = (tales: string): Record<string, Theme> =>
	Object.fromEntries(
		[...new Bun.Glob("*/theme.json").scanSync(tales)]
			.sort()
			.map((path) => [
				dirname(path),
				JSON.parse(readFileSync(join(tales, path), "utf8")),
			]),
	);
export const themes: Readonly<Record<string, Theme>> = {
	...themesIn(join(repositoryRoot(), "scripts/play/tales")),
	...inTypeScript,
};
