/**
 * 登っていく節が、上の「レ」の一つ手前で、するりと滑り落ちる。槍も、勇気の言葉も、そうして逃げる。最後の曲だけが、上の「レ」に着く。
 * bun scripts/sound/socrates-music.ts <csound-studio> <output folder> [piece ...]
 */
import { mkdir, rm } from "node:fs/promises";
import { join, resolve } from "node:path";
import { music } from "./kinds";

type Piece = {
	title: string;
	/** Longer than the scenes that it is played under. */
	seconds: number;
	bpm: number;
	/** What climbs, and what it slips away in. */
	lead: string;
	reply: string;
	/** The steps that the bars stand on. */
	bass: readonly number[];
	feel: "talk" | "slow" | "sea" | "low";
	/** It gets there. */
	arrives?: true;
};
const pieces: Record<string, Piece> = {
	march: {
		title: "鎧の見せ物",
		seconds: 60,
		bpm: 108,
		lead: "bassoon",
		reply: "clarinet",
		bass: [0, 4, 0, 3, 0, 4, 1, 4],
		feel: "talk",
	},
	ashamed: {
		title: "はずかしい話",
		seconds: 48,
		bpm: 76,
		lead: "clarinet",
		reply: "nylon-guitar",
		bass: [0, -2, 3, 4, 0, 1, 3, 4],
		feel: "slow",
	},
	asker: {
		title: "聞く人",
		seconds: 62,
		bpm: 98,
		lead: "pizzicato",
		reply: "recorder",
		bass: [0, 3, 1, 4, -2, 3, 1, 4],
		feel: "talk",
	},
	retreat: {
		title: "負けた日の道",
		seconds: 48,
		bpm: 66,
		lead: "cello",
		reply: "oboe",
		bass: [0, 0, -2, -1, 0, 3, -2, 4],
		feel: "low",
	},
	sea: {
		title: "すべる槍",
		seconds: 84,
		bpm: 132,
		lead: "marimba",
		reply: "recorder",
		bass: [0, 0, 3, 4, 0, 1, 3, 4],
		feel: "sea",
	},
	vote: {
		title: "一票",
		seconds: 118,
		bpm: 92,
		lead: "nylon-guitar",
		reply: "clarinet",
		bass: [0, 1, 3, 4, -2, 0, 1, 4],
		feel: "talk",
	},
	chase: {
		title: "逃げながら戦う",
		seconds: 48,
		bpm: 104,
		lead: "cello",
		reply: "french-horn",
		bass: [0, 0, -1, 0, -2, -1, 0, 4],
		feel: "low",
	},
	search: {
		title: "同じものは何か",
		seconds: 112,
		bpm: 88,
		lead: "harp",
		reply: "bassoon",
		bass: [0, 3, -2, 4, 1, 3, 0, 4],
		feel: "talk",
	},
	scales: {
		title: "二人の兵",
		seconds: 76,
		bpm: 72,
		lead: "vibraphone",
		reply: "cello",
		bass: [0, -2, 0, -1, 0, 3, 1, 4],
		feel: "slow",
	},
	again: {
		title: "空の手",
		seconds: 48,
		bpm: 84,
		lead: "harp",
		reply: "recorder",
		bass: [0, 3, 1, 4, 0, 3, -2, 4],
		feel: "slow",
	},
	knows: {
		title: "知っていること",
		seconds: 128,
		bpm: 82,
		lead: "flute",
		reply: "nylon-guitar",
		bass: [-2, 3, 0, 4, 1, 3, 0, 4],
		feel: "talk",
	},
	dawn: {
		title: "さがしに行く",
		seconds: 116,
		bpm: 80,
		lead: "clarinet",
		reply: "harp",
		bass: [0, 3, -2, 4, 0, 1, 3, 4],
		feel: "slow",
		arrives: true,
	},
};

export const musicOf = Object.fromEntries(
	Object.entries(pieces).map(([id, { title, lead, reply, ...it }]) => [
		`music-${id}`,
		{
			...music(
				`BGM「${title}」`,
				`Original chamber piece for ${lead} and ${reply} over plucked strings, a line that climbs and slips away before its last note, no vocals`,
				it.seconds,
				it.bpm,
			),
			loud: it.feel === "sea" ? -30 : -32,
		},
	]),
);

/** Steps of the scale of D that has a minor third and a major sixth. */
const pitch = (step: number) =>
	50 +
	12 * Math.floor(step / 7) +
	[0, 2, 3, 5, 7, 9, 10][((step % 7) + 7) % 7]!;
/** Beats in a bar, and how the climb and the slip lie in them: beat, how long, and the step of the scale. */
const metre = { talk: 4, slow: 3, sea: 6, low: 4 } as const;
type Line = readonly (readonly [at: number, long: number, step: number])[];
const climbs: Record<Piece["feel"], Line> = {
	talk: [
		[0.5, 0.45, 7],
		[1, 0.45, 9],
		[1.5, 0.45, 10],
		[2, 0.9, 11],
		[3, 0.45, 11],
		[3.5, 0.45, 12],
		[4, 1.6, 13],
	],
	slow: [
		[0, 0.95, 7],
		[1, 0.95, 9],
		[2, 0.95, 11],
		[3, 1.4, 12],
		[4.5, 1.3, 13],
	],
	sea: [
		[0, 0.9, 7],
		[1, 0.9, 9],
		[2, 0.9, 11],
		[3, 1.8, 12],
		[5, 0.9, 11],
		[6, 2.4, 13],
	],
	low: [
		[0, 1.9, 4],
		[2, 0.95, 5],
		[3, 0.95, 7],
		[4, 2.8, 6],
	],
};
const slips: Record<Piece["feel"], Line> = {
	talk: [
		[2, 0.24, 12],
		[2.25, 0.24, 11],
		[2.5, 0.24, 10],
		[2.75, 0.24, 9],
		[3, 0.8, 8],
	],
	slow: [
		[0.5, 0.45, 12],
		[1, 0.45, 11],
		[1.5, 0.45, 10],
		[2, 0.9, 8],
	],
	sea: [
		[3, 0.32, 13],
		[3.33, 0.32, 12],
		[3.67, 0.32, 11],
		[4, 0.32, 10],
		[4.33, 0.32, 9],
		[4.67, 1, 8],
	],
	low: [
		[0, 0.45, 8],
		[0.5, 0.45, 7],
		[1, 0.95, 6],
		[2, 1.8, 4],
	],
};

type Part = {
	by: string;
	place: number;
	loud: number;
	room: number;
	notes: [at: number, beats: number, pitch: number, strength: number][];
};
function compose(m: Piece) {
	const parts: Part[] = [];
	const beats = metre[m.feel];
	const bars = Math.round(((m.seconds - 1.6) * m.bpm) / (60 * beats));
	const beat = (m.seconds - 1.6) / (bars * beats);
	const seat = (by: string, place: number, loud: number, room = 38) => {
		const notes: Part["notes"] = [];
		parts.push({ by, place, loud, room, notes });
		return (at: number, long: number, step: number, strength: number) => {
			notes.push([at, long, pitch(step), strength]);
		};
	};
	const low = m.feel === "low";
	const lead = seat(m.lead, 40, 76);
	const reply = seat(m.reply, 88, 70);
	const step = seat(low ? "cello" : "pizzicato", 62, 70, 30);
	const touch = seat("nylon-guitar", 54, 55);
	const bed = seat("strings", 70, 36, 62);
	const drum = seat(low ? "timpani" : "pizzicato", 66, 52, 45);
	for (let i = 0; i < bars; i++) {
		const start = i * beats;
		const end = i === bars - 1;
		const root = end ? 0 : m.bass[i % m.bass.length]!;
		const down = root > 2 ? root - 7 : root;
		if (end) {
			step(start, 2, -7, 56);
			bed(start, beats - 0.2, 4, 42);
			lead(start + 0.1, 1.9, 7, 50);
			reply(start + 0.3, 2, m.arrives ? 14 : 11, 48);
			continue;
		}
		// What it walks on.
		if (m.feel === "talk") {
			step(start, 0.8, down, 54);
			step(start + 2, 0.7, down + 4, 44);
			for (const at of [1, 3])
				for (const above of [4, 6]) touch(start + at, 0.5, root + above, 38);
		} else if (m.feel === "slow") {
			step(start, 1.6, down, 50);
			touch(start + 0.5, 1.4, down + 7, 40);
			touch(start + 1, 1.4, down + 9, 38);
			touch(start + 1.5, 1.4, down + 11, 41);
			touch(start + 2.25, 0.7, down + 9, 34);
		} else if (m.feel === "sea") {
			step(start, 0.9, down, 56);
			step(start + 3, 0.9, down + 4, 46);
			for (const at of [2, 5]) touch(start + at, 0.6, root + 4, 41);
			if (i % 2) touch(start + 4, 0.6, root + 6, 34);
		} else {
			for (const at of [0, 1, 2, 3])
				step(start + at, 0.8, down, at === 0 ? 58 : 44);
			if (i % 2 === 0) drum(start, 2, -7, 48);
		}
		if (i % 2 === 0 || low) {
			bed(start, beats - 0.15, root + 2, 40);
			bed(start, beats - 0.15, root + 4, 36);
		}
		// Four bars are one try: it climbs in two of them, slips in the third, and is not there in the last.
		const [turn, bar] = [Math.floor(i / 4), i % 4];
		const later = i >= bars - 5;
		if (turn % 3 === 2 && !later) continue;
		if (bar === 0 && i + 2 < bars)
			for (const [at, long, on] of climbs[m.feel])
				lead(start + at, long, on, 52 + 2 * at);
		else if (bar === 2 && !(m.arrives && later))
			for (const [at, long, on] of slips[m.feel])
				reply(start + at, long, on, 56 - 3 * at);
	}
	return { parts, bpm: 60 / beat, seconds: m.seconds, take: 1 };
}

if (import.meta.main) {
	const [studio, out, ...wanted] = process.argv.slice(2);
	if (!studio || !out)
		throw new Error("Expected the Csound project and an output directory");
	const { played } = await import(resolve(studio, "src/run.ts"));
	const { finished } = await import(resolve(studio, "src/finish.ts"));
	await mkdir(out, { recursive: true });
	for (const id of wanted.length ? wanted : Object.keys(pieces)) {
		const piece = pieces[id];
		if (!piece) throw new Error(`Unknown piece ${id}`);
		const raw = join(out, `.${id}-${process.pid}.wav`);
		try {
			await played(compose(piece), raw);
			const { seconds, peak } = await finished(
				raw,
				join(out, `music-${id}-1.mp3`),
				{ seconds: piece.seconds, loud: { all: -18 }, ends: 1.2 },
			);
			console.log(id, seconds, peak);
		} finally {
			await rm(raw, { force: true });
		}
	}
}
