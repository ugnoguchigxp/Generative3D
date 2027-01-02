/** The music of the film, by Csound Studio. Edison has a tune that stays firm on the beat, Tesla one that leaps up between the beats. They are heard apart, or against each other, until the falls: there, and at the end, it is heard that both fit together. */
import { mkdir, rm } from "node:fs/promises";
import { join, resolve } from "node:path";
import { out, work } from "./voices";
import { readPart } from "../json/source";
import type { Chapter, Clock, Take, Timing } from "./parts";

const { REST, sequence } = await readPart<Timing>(
	"works/current-of-light/timing.json",
);

/** Within a bar of four: from which beat, how many of them, and which step of the scale. */
type Bar = readonly (readonly [from: number, long: number, step: number])[];
type Note = [second: number, seconds: number, pitch: number, how: number];
type Part = {
	by: string;
	place: number;
	loud: number;
	room: number;
	notes: Note[];
};
const EDISON: readonly Bar[] = [
	[
		[0, 0.9, 4],
		[1, 0.9, 4],
		[2, 2, 2],
	],
	[
		[0, 0.9, 5],
		[1, 0.9, 5],
		[2, 2, 7],
	],
	[
		[0, 0.9, 5],
		[1, 0.9, 5],
		[2, 1, 4],
		[3, 1, 3],
	],
	[
		[0, 3, 4],
		[3, 0.9, 4],
	],
	[
		[0, 0.9, 4],
		[1, 0.9, 4],
		[2, 2, 7],
	],
	[
		[0, 0.9, 6],
		[1, 0.9, 6],
		[2, 2, 4],
	],
	[
		[0, 1, 5],
		[1, 1, 3],
		[2, 2, 1],
	],
	[[0, 3.8, 0]],
];
const TESLA: readonly Bar[] = [
	[
		[0.5, 0.5, 0],
		[1, 0.5, 2],
		[1.5, 0.5, 4],
		[2, 2, 7],
	],
	[
		[0.5, 0.5, 0],
		[1, 0.5, 2],
		[1.5, 0.5, 5],
		[2, 1.5, 9],
		[3.5, 0.5, 7],
	],
	[
		[0.5, 0.5, 3],
		[1, 0.5, 5],
		[1.5, 0.5, 7],
		[2, 2, 10],
	],
	[
		[0, 1, 8],
		[1, 1, 6],
		[2, 2, 4],
	],
	[
		[0.5, 0.5, 2],
		[1, 0.5, 4],
		[1.5, 0.5, 7],
		[2, 2, 9],
	],
	[
		[0, 1.5, 9],
		[1.5, 0.5, 8],
		[2, 2, 6],
	],
	[
		[0.5, 0.5, 3],
		[1, 0.5, 5],
		[1.5, 0.5, 8],
		[2, 1, 7],
		[3, 1, 6],
	],
	[[0, 3.8, 7]],
];
const ROOTS = [0, 5, 3, 4, 0, 2, 3, 0];

type Who = "edison" | "tesla" | "both" | "turns";
type Mood = {
	/** Whose tune it is; by turns, eight bars each; or both at once. */
	whose: Who;
	edison: string;
	tesla: string;
	under: string;
	goes: "roll" | "march" | "tick" | "held" | "rush";
	bass: string;
	/** Seconds for a beat, and semitones from D. */
	beat: number;
	shift: number;
	/** In minor all along, or from that second of the film on. */
	sad?: true | ((clock: Clock) => number);
};
/** Of the first scene, the second, and so on. */
const moods: readonly Mood[] = [
	{
		whose: "tesla",
		edison: "bassoon",
		tesla: "celesta",
		under: "strings",
		goes: "held",
		bass: "cello",
		beat: 0.62,
		shift: -2,
		sad: true,
	},
	{
		whose: "edison",
		edison: "clarinet",
		tesla: "flute",
		under: "pizzicato",
		goes: "tick",
		bass: "upright-bass",
		beat: 0.54,
		shift: 0,
	},
	{
		whose: "edison",
		edison: "french-horn",
		tesla: "flute",
		under: "pizzicato",
		goes: "march",
		bass: "upright-bass",
		beat: 0.46,
		shift: 3,
	},
	{
		whose: "edison",
		edison: "french-horn",
		tesla: "flute",
		under: "harp",
		goes: "roll",
		bass: "cello",
		beat: 0.6,
		shift: -2,
	},
	{
		whose: "turns",
		edison: "bassoon",
		tesla: "clarinet",
		under: "nylon-guitar",
		goes: "march",
		bass: "upright-bass",
		beat: 0.5,
		shift: 0,
	},
	{
		whose: "tesla",
		edison: "bassoon",
		tesla: "flute",
		under: "harp",
		goes: "roll",
		bass: "cello",
		beat: 0.58,
		shift: 2,
		sad: ({ word }) => word("shake", "話は、それきり"),
	},
	{
		whose: "turns",
		edison: "bassoon",
		tesla: "clarinet",
		under: "marimba",
		goes: "tick",
		bass: "upright-bass",
		beat: 0.48,
		shift: 0,
		sad: ({ voice }) => voice("joke"),
	},
	{
		whose: "edison",
		edison: "french-horn",
		tesla: "oboe",
		under: "pizzicato",
		goes: "march",
		bass: "upright-bass",
		beat: 0.5,
		shift: 5,
		sad: ({ voice }) => voice("touch"),
	},
	{
		whose: "tesla",
		edison: "french-horn",
		tesla: "violin",
		under: "harp",
		goes: "roll",
		bass: "cello",
		beat: 0.52,
		shift: 0,
	},
	{
		whose: "turns",
		edison: "bassoon",
		tesla: "oboe",
		under: "strings",
		goes: "rush",
		bass: "cello",
		beat: 0.52,
		shift: -3,
		sad: true,
	},
	{
		whose: "edison",
		edison: "piano",
		tesla: "oboe",
		under: "strings",
		goes: "held",
		bass: "cello",
		beat: 0.66,
		shift: -2,
		sad: true,
	},
	{
		whose: "tesla",
		edison: "french-horn",
		tesla: "clarinet",
		under: "marimba",
		goes: "tick",
		bass: "upright-bass",
		beat: 0.48,
		shift: 2,
	},
	{
		whose: "both",
		edison: "french-horn",
		tesla: "violin",
		under: "harp",
		goes: "roll",
		bass: "cello",
		beat: 0.52,
		shift: 0,
	},
	{
		whose: "turns",
		edison: "piano",
		tesla: "clarinet",
		under: "strings",
		goes: "held",
		bass: "cello",
		beat: 0.68,
		shift: 3,
	},
	{
		whose: "both",
		edison: "clarinet",
		tesla: "flute",
		under: "nylon-guitar",
		goes: "roll",
		bass: "upright-bass",
		beat: 0.54,
		shift: 0,
	},
];
const FIGURES: Record<Mood["goes"], Bar> = {
	roll: [
		[0, 1.2, 0],
		[0.5, 1.2, 4],
		[1, 1.2, 7],
		[1.5, 1.2, 9],
		[2, 1.2, 11],
		[2.5, 1.2, 9],
		[3, 1, 7],
		[3.5, 0.9, 4],
	],
	march: [
		[0, 0.5, 0],
		[1, 0.4, 4],
		[1, 0.4, 7],
		[2, 0.5, 0],
		[3, 0.4, 4],
		[3, 0.4, 7],
	],
	tick: [
		[0, 0.3, 0],
		[0.5, 0.25, 7],
		[1, 0.3, 4],
		[1.5, 0.25, 7],
		[2, 0.3, 0],
		[2.5, 0.25, 7],
		[3, 0.3, 4],
		[3.5, 0.25, 7],
	],
	held: [
		[0, 3.9, 0],
		[0.05, 3.8, 4],
		[0.1, 3.7, 9],
	],
	rush: [0, 1, 2, 3, 4, 5, 6, 7].map(
		(n) => [n / 2, 0.4, n % 4 === 3 ? 4 : 0] as const,
	),
};

type Pitch = (step: number, at: number) => number;
const scaleOf = (shift: number, sad: (at: number) => boolean): Pitch => {
	const scales = [
		[0, 2, 4, 5, 7, 9, 11],
		[0, 2, 3, 5, 7, 8, 10],
	];
	return (step, at) =>
		62 +
		shift +
		12 * Math.floor(step / 7) +
		scales[+sad(at)]![((step % 7) + 7) % 7]!;
};
/** Parts of one piece. */
function paper(
	pitch: Pitch,
	seconds: number,
	quiet: readonly (readonly [number, number])[] = [],
) {
	const parts: Part[] = [];
	return {
		parts,
		part(by: string, place: number, loud: number, room = 42) {
			const notes: Note[] = [];
			parts.push({ by, place, loud, room, notes });
			return (at: number, long: number, step: number, how: number) => {
				let lasts = Math.min(long, seconds - at - 0.3);
				for (const [from, to] of quiet) {
					if (at >= from && at < to) return;
					if (at < from) lasts = Math.min(lasts, from - at);
				}
				if (at >= 0 && lasts > 0.05)
					notes.push([at, lasts, pitch(step, at), Math.round(how)]);
			};
		},
	};
}

/** Where a short piece of its own is heard, loud, because nobody speaks: its name, from when, and to when. */
export const alone = (clock: Clock): [string, number, number][] => {
	const { cue, stop, voice: v } = clock;
	const after = (id: string): [number, number] => [stop(id), cue(id).end];
	return [
		["lit", v("lit") - 1.2, cue("lit").end],
		["fixes", ...after("aboard")],
		["goodman", ...after("goodman")],
		["turns", stop("motor") - 0.3, cue("motor").end],
		["gone", ...after("gone")],
		["blaze", v("blaze") - 0.4, cue("blaze").end + 1],
		["arrives", v("buffalo") - 0.5, v("buffalo") + 4],
		["wonderful", ...after("wonderful")],
	];
};
/** Where nothing is played: something has happened, or whoever watches has been asked something. */
function rests(clock: Clock): [number, number][] {
	const { voice: v, word: w, stop, cue } = clock;
	return [
		...alone(clock).map(([, from, to]): [number, number] => [
			from - 0.3,
			to - 0.4,
		]),
		[w("photo", "じつは") - 0.7, w("photo", "じつは") + 1],
		[stop("question") - 0.3, cue("question").end],
		[stop("crack") - 1.6, cue("crack").end],
		[v("silent") - 0.2, w("silent", "そして")],
		[stop("heard") - 0.2, v("goodman") + 0.2],
		[stop("beach") - 1.2, v("shake") + 1.2],
		[stop("shake") - 0.2, cue("shake").end],
		[v("joke") - 0.3, w("joke", "たちの")],
		[stop("resign") - 0.2, cue("resign").end + 0.4],
		[stop("enemy") - 0.2, cue("enemy").end],
		[w("show", "動物") - 0.4, v("wires") + 0.6],
		[w("wires", "その上で") - 0.3, v("prohibit") + 0.4],
		[w("royalty", "……") - 0.3, w("royalty", "交流の")],
		[v("night") - 0.6, v("blaze")],
		[v("switch") + 1.5, v("run")],
		[stop("never") - 0.3, cue("never").end],
	];
}

function scenePiece(clock: Clock, { scene, start, end }: Chapter) {
	const mood = moods[scene - 1]!;
	const { beat, sad } = mood;
	// (The closing music starts after the last spoken line.)
	const seconds = (scene === moods.length ? clock.ending : end) - start + 0.4;
	const dark = typeof sad === "function" ? sad(clock) - start : sad ? 0 : 1e9;
	const quiet = rests(clock).map(([a, b]) => [a - start, b - start] as const);
	const { parts, part } = paper(
		scaleOf(mood.shift, (at) => at >= dark - 0.2),
		seconds,
		quiet,
	);
	const his = part(mood.edison, 46, 84, 48);
	const other = part(mood.tesla, 82, 74, 54);
	const under = part(mood.under, 70, mood.goes === "held" ? 54 : 64, 48);
	const bass = part(mood.bass, 58, 66, 38);
	const bar = 4 * beat;
	for (let n = 0; n * bar < seconds; n++) {
		const at = n * bar;
		// Two bars alone; then eight with a tune, and two alone again.
		const k = n - 2;
		const round = Math.floor(k / 10);
		const i = k < 0 ? 0 : k % 10;
		const root = i < 8 ? ROOTS[i]! : i === 8 ? 3 : 4;
		const low = root > 3 ? root - 7 : root;
		const swell = 46 + 4 * Math.sin(n * 0.8);
		for (const [from, long, step] of FIGURES[mood.goes])
			under(
				at + from * beat,
				long * beat,
				low + step - (mood.goes === "rush" ? 7 : 0),
				swell - (from ? 6 : 0),
			);
		bass(at, 1.9 * beat, low - 7, swell + 5);
		if (mood.goes !== "held") bass(at + 2 * beat, 1.8 * beat, low - 3, swell);
		if (k < 0 || i > 7) continue;
		const turn = round % 2;
		if (
			mood.whose === "both" ||
			mood.whose === "edison" ||
			(mood.whose === "turns" && !turn)
		)
			for (const [from, long, step] of EDISON[i]!)
				his(at + from * beat, long * beat * 0.94, step, from ? 56 : 61);
		if (
			(mood.whose === "both" && (round || i > 3)) ||
			mood.whose === "tesla" ||
			(mood.whose === "turns" && turn)
		)
			for (const [from, long, step] of TESLA[i]!)
				other(
					at + from * beat,
					long * beat * 0.95,
					step + (mood.whose === "both" ? 7 : 0),
					56,
				);
	}
	return { seconds, parts, take: 1880 + scene };
}
const major = (shift: number) => scaleOf(shift, () => false);
const minor = (shift: number) => scaleOf(shift, () => true);
/** Bars of both tunes together, with all that plays; `soft`: as many of the first are kept down, under a voice. */
function together(
	{ part }: ReturnType<typeof paper>,
	bars: readonly number[],
	from: number,
	beat: number,
	loud: number,
	soft = 0,
) {
	const his = part("french-horn", 44, 92, 52);
	const other = part("violin", 84, 84, 56);
	const with_ = part("celesta", 92, 70, 62);
	const harp = part("harp", 72, 74, 56);
	const held = part("strings", 62, 66, 60);
	const bass = part("cello", 56, 74, 46);
	for (const [n, i] of bars.entries()) {
		const at = from + n * 4 * beat;
		const how = loud - (n < soft ? 40 : 0);
		const root = ROOTS[i]!;
		const low = root > 3 ? root - 7 : root;
		for (const [b, long, step] of EDISON[i]!)
			his(at + b * beat, long * beat * 0.95, step, how);
		for (const [b, long, step] of TESLA[i]!) {
			other(at + b * beat, long * beat * 0.96, step + 7, how - 4);
			with_(at + b * beat, long * beat, step + 14, how - 16);
		}
		for (const [b, long, step] of FIGURES.roll)
			harp(at + b * beat, long * beat, low + step, how - 10);
		for (const step of [0, 2, 4])
			held(at, 3.95 * beat, low + step + 7, how - 18);
		bass(at, 3.9 * beat, low - 7, how - 4);
	}
	const [home, how] = [from + bars.length * 4 * beat, loud];
	return (long: number) => {
		for (const [n, step] of [-7, 0, 4, 7, 9, 11, 14, 16, 18].entries())
			harp(home + 0.07 * n, long, step, how - 6);
		for (const step of [0, 4, 7, 9]) held(home, long, step, how - 14);
		his(home, long * 0.9, 4, how - 4);
		other(home, long * 0.9, 14, how - 8);
		bass(home, long, -7, how - 2);
	};
}
const pieces: Record<
	string,
	(seconds: number) => { seconds: number; parts: Part[]; take: number }
> = {
	/** Two that run at each other, and a stroke: seconds of the title. */
	title() {
		const seconds = 5.4;
		const sheet = paper(minor(0), seconds);
		const his = sheet.part("french-horn", 38, 100, 48);
		const other = sheet.part("violin", 88, 88, 52);
		const low = sheet.part("cello", 60, 92, 44);
		const bell = sheet.part("tubular-bells", 64, 74, 60);
		const strings = sheet.part("strings", 64, 74, 56);
		for (let n = 0; n < 8; n++) {
			low(0.1 + n * 0.27, 0.24, n % 2 ? -3 : -7, 66 + 3 * n);
			if (n % 2 === 0) his(0.1 + n * 0.27, 0.24, 4, 70 + 2 * n);
			other(
				0.235 + n * 0.27,
				0.13,
				[0, 2, 4, 7, 9, 11, 14, 16][n]!,
				62 + 3 * n,
			);
			other(0.37 + n * 0.27, 0.1, [2, 4, 7, 9, 11, 14, 16, 18][n]!, 60 + 3 * n);
		}
		for (const step of [0, 2, 4, 7]) strings(2.4, 2.7, step, 78);
		his(2.4, 2.5, 4, 84);
		other(2.4, 2.5, 14, 74);
		low(2.4, 2.6, -14, 88);
		bell(2.4, 2.8, 0, 70);
		return { seconds, parts: sheet.parts, take: 1899 };
	},
	/** The thread shines. */
	lit(seconds) {
		const sheet = paper(major(0), seconds);
		const strings = sheet.part("strings", 64, 76, 62);
		const bell = sheet.part("celesta", 76, 92, 64);
		const horn = sheet.part("french-horn", 46, 78, 56);
		for (const [n, step] of [0, 4, 9, 14].entries())
			strings(1 + 0.05 * n, seconds, step, 52);
		for (const [n, step] of [7, 11, 14, 18, 21].entries())
			bell(1.1 + 0.16 * n, 3, step, 60 - 3 * n);
		horn(1.9, seconds, 4, 54);
		return { seconds, parts: sheet.parts, take: 1 };
	},
	/** A night's work in a few seconds. */
	fixes(seconds) {
		const beat = 0.2;
		const sheet = paper(major(0), seconds);
		const tick = sheet.part("marimba", 52, 92, 40);
		const pluck = sheet.part("pizzicato", 78, 84, 40);
		const lead = sheet.part("clarinet", 72, 86, 48);
		const low = sheet.part("upright-bass", 60, 84, 36);
		const many = Math.floor((seconds - 1.5) / beat);
		for (let n = 0; n < many; n++) {
			const root = [0, 0, 3, 4][Math.floor(n / 4) % 4]!;
			tick(n * beat, 0.16, root + [0, 4, 7, 4][n % 4]!, 60 + n);
			if (n % 2 === 0) pluck(n * beat, 0.2, root + 7, 62);
			if (n % 4 === 0) low(n * beat, 0.5, root - 7, 70);
		}
		for (const [n, step] of [4, 5, 6, 7, 9].entries())
			lead((many - 5 + n) * beat, 0.19, step, 66 + n);
		for (const step of [0, 4, 7, 11]) pluck(many * beat, 1, step, 78);
		lead(many * beat, 0.9, 11, 72);
		low(many * beat, 1, -7, 78);
		return { seconds, parts: sheet.parts, take: 2 };
	},
	/** What he heard behind his back. */
	goodman(seconds) {
		const beat = 0.42;
		const sheet = paper(major(0), seconds + 0.6);
		const other = sheet.part("clarinet", 74, 88, 54);
		const harp = sheet.part("harp", 56, 78, 56);
		for (const [from, long, step] of TESLA[0]!)
			other(0.1 + from * beat, long * beat * 1.5, step, 62);
		for (const [n, step] of [0, 4, 9, 11].entries())
			harp(0.1 + 0.1 * n, 3, step, 56);
		return { seconds: seconds + 0.6, parts: sheet.parts, take: 3 };
	},
	/** It turns. */
	turns(seconds) {
		const beat = 0.34;
		const sheet = paper(major(0), seconds + 0.5);
		const other = sheet.part("violin", 80, 92, 54);
		const horn = sheet.part("french-horn", 46, 80, 54);
		const harp = sheet.part("harp", 60, 80, 54);
		const low = sheet.part("cello", 58, 80, 44);
		for (const [n, i] of [0, 4].entries()) {
			const at = 0.05 + n * 4 * beat;
			for (const [from, long, step] of TESLA[i]!)
				other(at + from * beat, long * beat, step + 7, 66 + 4 * n);
			for (const [from, long, step] of FIGURES.roll)
				harp(at + from * beat, long * beat, step, 58);
			for (const step of [0, 4]) horn(at, 3.9 * beat, step, 56);
			low(at, 3.9 * beat, -7, 62);
		}
		return { seconds: seconds + 0.5, parts: sheet.parts, take: 4 };
	},
	/** The name is not there any more: his tune, and not to its end. */
	gone(seconds) {
		const sheet = paper(minor(-2), seconds + 0.8);
		const piano = sheet.part("piano", 58, 90, 62);
		for (const [from, step] of [
			[0.1, 4],
			[0.75, 4],
			[1.4, 2],
		] as const)
			piano(from, 1.6, step, 50);
		return { seconds: seconds + 0.8, parts: sheet.parts, take: 5 };
	},
	/** All the lamps at once. */
	blaze(seconds) {
		const sheet = paper(major(0), seconds);
		const beat = (seconds - 3.2) / 16;
		// (The first bar is under the voice that tells how many they are.)
		const full = 0.42 + 4 * beat;
		const drum = sheet.part("timpani", 60, 88, 50);
		for (let n = 0; n < 7; n++)
			drum(full - 0.5 + n * 0.07, 0.1, -7, 40 + 6 * n);
		drum(full, 1.8, -7, 86);
		drum(full + 8 * beat, 1.5, -3, 72);
		together(sheet, [0, 1, 3, 4], 0.42, beat, 84, 1)(2.6);
		return { seconds, parts: sheet.parts, take: 6 };
	},
	/** The falls have come to the town. */
	arrives(seconds) {
		const beat = 0.36;
		const sheet = paper(major(0), seconds);
		together(sheet, [6], 0.35, beat, 74)(1.8);
		return { seconds, parts: sheet.parts, take: 7 };
	},
	/** What he said of him, and a smile. */
	wonderful(seconds) {
		const sheet = paper(major(3), seconds + 0.6);
		const piano = sheet.part("piano", 50, 84, 62);
		const other = sheet.part("clarinet", 78, 76, 58);
		const held = sheet.part("strings", 64, 56, 60);
		for (const [n, step] of [4, 4, 7].entries())
			piano(0.1 + 0.5 * n, 1.8, step, 52);
		for (const step of [0, 4]) held(0.1, 3, step, 42);
		other(1.1, 1.6, 9, 52);
		return { seconds: seconds + 0.6, parts: sheet.parts, take: 8 };
	},
	/** The second half of both tunes, slower, and home. */
	end() {
		const sheet = paper(major(0), REST);
		together(sheet, [4, 5, 6], 0.2, 0.62, 62)(3.6);
		return { seconds: REST, parts: sheet.parts, take: 9 };
	},
};

if (import.meta.main) {
	const [studio, ...wanted] = process.argv.slice(2);
	if (!studio) throw new Error("Csound Studio の場所を指定してください");
	const { played } = await import(resolve(studio, "src/run.ts"));
	const { finished } = await import(resolve(studio, "src/finish.ts"));
	const { takes } = await readPart<{ takes: Take[] }>(join(work, "takes.json"));
	const clock = sequence(takes);
	const folder = join(work, "music");
	await mkdir(out, { recursive: true });
	await mkdir(folder, { recursive: true });
	const all = [
		{ name: "title", make: () => pieces.title!(0), loud: -20, ends: 0.8 },
		...clock.chapters.slice(1).map((chapter) => ({
			name: String(chapter.scene),
			make: () => scenePiece(clock, chapter),
			// (Under a voice all the time: what is said has to be easy to follow.)
			loud: -38.5,
			ends: 1.2,
		})),
		...alone(clock).map(([name, from, to]) => ({
			name,
			make: () => pieces[name]!(to - from),
			loud:
				{ blaze: -20, gone: -29, wonderful: -28, arrives: -31 }[name] ?? -25,
			ends: 0.7,
		})),
		{ name: "end", make: () => pieces.end!(0), loud: -21, ends: 1.8 },
	].filter(({ name }) => !wanted.length || wanted.includes(name));
	for (let i = 0; i < all.length; i += 6)
		await Promise.all(
			all.slice(i, i + 6).map(async ({ name, make, loud, ends }) => {
				const { seconds, parts, take } = make();
				const wav = join(out, `music-${name}.wav`);
				try {
					// (A beat is a second here.)
					await played(
						{
							parts: parts.filter(({ notes }) => notes.length),
							bpm: 60,
							loose: 0.007,
							seconds,
							take,
						},
						wav,
					);
					const it = await finished(wav, join(folder, `${name}.mp3`), {
						seconds,
						loud: { all: loud },
						ends,
					});
					if (
						it.seconds < seconds - 0.05 ||
						!Number.isFinite(it.loud) ||
						it.peak >= 0
					)
						throw new Error(`曲の長さか音量 ${name}`);
					console.log(name, it.seconds.toFixed(1), it.loud, it.peak);
				} finally {
					await rm(wav, { force: true });
				}
			}),
		);
}
