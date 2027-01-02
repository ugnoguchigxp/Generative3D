/** ミツバチの地図。八の字の左右に合わせて、同じ四音を逆向きに返す。
 * bun scripts/sound/bee-map-music.ts <csound-studio> <output folder> [name ...]
 * Only the resulting MP3s are needed by the theatre.
 */
import { mkdir, rm } from "node:fs/promises";
import { join, resolve } from "node:path";
import { music } from "./kinds";

type Note = [beat: number, beats: number, key: number, velocity: number];
type Part = {
	by: string;
	notes: Note[];
	place: number;
	loud: number;
	room: number;
};
type Air = {
	label: string;
	seconds: number;
	bpm: number;
	lead: string;
	reply: string;
	sequence: string;
	key: number;
	flying?: boolean;
	still?: boolean;
};

/** Keys count semitones from G, and the letters below are the basses. A tune may span a cut. */
const airs: Record<string, Air> = {
	dawn: {
		label: "朝の皿",
		seconds: 64,
		bpm: 101,
		lead: "marimba",
		reply: "clarinet",
		sequence: "GBCDAEDG",
		key: 0,
	},
	trail: {
		label: "七番を追う",
		seconds: 99,
		bpm: 107,
		lead: "pizzicato",
		reply: "marimba",
		sequence: "ECGDBECD",
		key: 0,
	},
	garden: {
		label: "庭から畑へ",
		seconds: 71,
		bpm: 94,
		lead: "nylon-guitar",
		reply: "piano",
		sequence: "CGBEACDG",
		key: 2,
	},
	loops: {
		label: "二つの輪",
		seconds: 47,
		bpm: 114,
		lead: "clarinet",
		reply: "pizzicato",
		sequence: "GDAEBACD",
		key: 2,
	},
	sun: {
		label: "花の上を通る光",
		seconds: 62,
		bpm: 79,
		lead: "harp",
		reply: "celesta",
		sequence: "CEGBACDG",
		key: 0,
		still: true,
	},
	up: {
		label: "真っ暗な部屋",
		seconds: 74,
		bpm: 76,
		lead: "piano",
		reply: "clarinet",
		sequence: "EBCEACDG",
		key: 0,
		still: true,
	},
	field: {
		label: "四方の皿",
		seconds: 57,
		bpm: 97,
		lead: "marimba",
		reply: "nylon-guitar",
		sequence: "ACEBCEAD",
		key: -2,
	},
	east: {
		label: "二つの出発点",
		seconds: 106,
		bpm: 89,
		lead: "pizzicato",
		reply: "piano",
		sequence: "EGACBEDA",
		key: -2,
	},
	promise: {
		label: "夕方の約束",
		seconds: 39,
		bpm: 79,
		lead: "piano",
		reply: "harp",
		sequence: "CEGDAEDG",
		key: 0,
		still: true,
	},
	home: {
		label: "私の指が先に着いた",
		seconds: 46,
		bpm: 93,
		lead: "clarinet",
		reply: "marimba",
		sequence: "GBCDECDG",
		key: 0,
		flying: true,
	},
};

export const beeMusic = Object.fromEntries(
	Object.entries(airs).map(([name, air]) => [
		"music-" + name,
		{
			...music(
				"BGM（" + air.label + "）",
				"Original chamber music in six-eight, " +
					air.lead +
					" answered by " +
					air.reply +
					" over soft plucked strings, no vocals",
				air.seconds,
				air.bpm,
			),
			loud: -31,
		},
	]),
);

// Bass, close inner voices, and the three upper notes of the call.
type Chord = [number, number, number, number, number, number, number];
const chords: Record<string, Chord> = {
	G: [43, 55, 59, 62, 67, 71, 74],
	B: [47, 54, 59, 62, 66, 71, 74],
	C: [48, 55, 60, 64, 67, 72, 76],
	D: [50, 57, 62, 66, 69, 74, 78],
	E: [40, 55, 59, 64, 67, 71, 76],
	A: [45, 52, 60, 64, 69, 72, 76],
};

function score(air: Air) {
	const parts: Part[] = [];
	const seat = (by: string, place: number, loud: number, room = 45) => {
		const notes: Note[] = [];
		parts.push({ by, place, loud, room, notes });
		return (at: number, long: number, note: number, how: number) =>
			notes.push([at, long, note, how]);
	};
	const call = seat(air.lead, 45, 85);
	const reply = seat(air.reply, 84, 77);
	const pluck = seat(air.still ? "nylon-guitar" : "harp", 58, 74);
	const bass = seat(air.still ? "cello" : "pizzicato", 67, 74);
	const bow = seat("strings", 74, 38, 62);
	// Leave the last search clear. The closing phrase starts on landing, 7.6 s after the 6.783 s invitation.
	const rest = air.flying ? 14.383 : 0;
	const bars = Math.round(((air.seconds - rest - 1) * air.bpm) / 180);
	const bpm = (180 * bars) / (air.seconds - rest - 1);
	const first = (rest * bpm) / 60;
	for (let i = 0; i < bars; i++) {
		const at = first + 3 * i;
		const end = i === bars - 1;
		const bar = i % 8;
		const verse = Math.floor(i / 8);
		const chord = end ? "G" : i === bars - 2 ? "D" : air.sequence[bar]!;
		const [root, low, mid, top, a, b, c] = chords[chord]!;
		const accent = bar === 0 ? 5 : bar === 7 ? -6 : 0;
		const light = air.still || verse % 3 === 1;
		bass(at, air.still ? 2.5 : 0.88, root, 52 + accent);
		pluck(at + 0.04, 1.7, mid, 46);
		if (end) {
			pluck(at + 0.14, 2, top, 46);
			call(at + 0.21, 1.83, a, 47);
			if (air.flying) reply(at + 0.28, 2, a + 12, 49);
			continue;
		}
		if (!light && bar % 2 === 0) bass(at + 1.5, 0.6, low, 40);
		if (bar !== 7) pluck(at + 1, 0.93, top, 40);
		pluck(at + 1.5, 1.05, verse % 2 === 0 ? a : low, 47);
		if (!light && bar % 2 === 1) pluck(at + 2.5, 0.46, mid, 37);
		if (air.still || air.flying || verse % 3 === 2) {
			bow(at, 2.94, low, 44);
			bow(at + 0.07, 2.8, top, 40);
		}
		// A short lift and a longer glide. Leave alternate bars for the voices.
		const outward = verse % 2 === 0 ? call : reply;
		const inward = verse % 2 === 0 ? reply : call;
		if (bar === 0 || bar === 4) {
			outward(at + 0.01, 0.86, a, 63 + accent);
			outward(at + 1, 0.35, c, 52);
			outward(at + 1.5, 0.8, b, 58);
			outward(at + 2.5, 0.41, top, 48);
		} else if (bar === 2 || bar === 6) {
			inward(at + 0.48, 0.43, top, 49);
			inward(at + 1, 0.41, b, 52);
			inward(at + 1.5, 0.4, c, 55);
			inward(at + 2, 0.85, a, 51);
		} else if (verse % 3 === 2 || air.flying) {
			inward(at + 0.49, 1.14, bar === 3 ? top : a, 46);
			if (bar !== 7) outward(at + 2, 0.55, b, 43);
		}
	}
	return { parts, bpm, key: air.key, seconds: air.seconds, take: 1 };
}

if (import.meta.main) {
	const [studio, out, ...names] = process.argv.slice(2);
	if (!studio || !out)
		throw new Error("Expected csound-studio and output directories");
	const { played } = await import(resolve(studio, "src/run.ts"));
	const { finished } = await import(resolve(studio, "src/finish.ts"));
	await mkdir(out, { recursive: true });
	for (const name of names.length ? names : Object.keys(airs)) {
		const air = airs[name];
		if (!air) throw new Error("Unknown piece " + name);
		const raw = join(out, "." + name + "-" + process.pid + ".wav");
		try {
			await played(score(air), raw);
			const levels = await finished(
				raw,
				join(out, "music-" + name + "-1.mp3"),
				{
					seconds: air.seconds,
					loud: { all: -18 },
					ends: 1.1,
				},
			);
			console.log(name, levels);
		} finally {
			await rm(raw, { force: true });
		}
	}
}
