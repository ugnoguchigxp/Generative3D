/**
 * 左の短い二音に、右から長い一音が答える。水の中で傾くときは棒の音に譲る。
 * bun scripts/sound/archimedes-music.ts <csound-studio> <output folder> [scene ...]
 */
import { mkdir, rm } from "node:fs/promises";
import { join, resolve } from "node:path";
import { music } from "./kinds";

type Movement = {
	title: string;
	seconds: number;
	bpm: number;
	lead: string;
	reply: string;
	bass: number[];
	feel: "water" | "weights" | "letter" | "siege" | "answer";
	/** Time for the viewer to count, or listen to a single sound. */
	hush?: [number, number][];
};
type Part = {
	by: string;
	place: number;
	room: number;
	loud: number;
	notes: [at: number, beats: number, pitch: number, strength: number][];
};
const movements: Record<string, Movement> = {
	s1: {
		title: "金の葉",
		seconds: 58,
		bpm: 86,
		lead: "harp",
		reply: "clarinet",
		bass: [0, 3, -1, 2, 0, -2, 4, 0],
		feel: "water",
	},
	s2: {
		title: "消えた足あと",
		seconds: 39,
		bpm: 112,
		lead: "marimba",
		reply: "bassoon",
		bass: [0, 1, 4, -2, 3, 1],
		feel: "water",
		hush: [[17.7, 22.1]],
	},
	s3: {
		title: "ふちの高さ",
		seconds: 62,
		bpm: 80,
		lead: "nylon-guitar",
		reply: "harp",
		bass: [-2, 0, 1, 3, 4, 0],
		feel: "weights",
	},
	s4: {
		title: "金の線を越える",
		seconds: 71.5,
		bpm: 89,
		lead: "harp",
		reply: "celesta",
		bass: [0, 4, 1, -2, 3, -1, 4, 2],
		feel: "water",
		hush: [[20.5, 24.1]],
	},
	s5: {
		title: "半ミリの間に",
		seconds: 48,
		bpm: 94,
		lead: "pizzicato",
		reply: "marimba",
		bass: [0, 4, -2, 2, 0, 3],
		feel: "weights",
		hush: [[23.5, 26.8]],
	},
	s6: {
		title: "海のかぎ",
		seconds: 39,
		bpm: 67,
		lead: "cello",
		reply: "bassoon",
		bass: [0, 0, -2, -1, 0, -3, -1, 0],
		feel: "siege",
		hush: [
			[20.6, 26.4],
			[33.5, 39],
		],
	},
	s7: {
		title: "片方だけに水を",
		seconds: 49.9,
		bpm: 71,
		lead: "nylon-guitar",
		reply: "flute",
		bass: [-2, 0, 3, 1, -1, 0],
		feel: "letter",
		hush: [[0, 3.3]],
	},
	s8: {
		title: "赤と白",
		seconds: 72,
		bpm: 84,
		lead: "harp",
		reply: "oboe",
		bass: [0, -3, 4, 1, -2, 3, 4, -1],
		feel: "letter",
		hush: [[29.5, 34.0]],
	},
	s9: {
		title: "疑った人が開いた本",
		seconds: 48,
		bpm: 74,
		lead: "clarinet",
		reply: "nylon-guitar",
		bass: [3, 1, 4, 0, -2, 3],
		feel: "letter",
	},
	sections: {
		title: "三つの切り口",
		seconds: 88.5,
		bpm: 91,
		lead: "vibraphone",
		reply: "pizzicato",
		bass: [0, 2, 4, -1, 4, 2, 0, -2],
		feel: "weights",
	},
	s10: {
		title: "反対の皿",
		seconds: 73,
		bpm: 98,
		lead: "marimba",
		reply: "harp",
		bass: [-2, 3, 0, 1, 4, 2],
		feel: "answer",
		hush: [[55.5, 62.6]],
	},
	s11: {
		title: "王への返事",
		seconds: 58,
		bpm: 70,
		lead: "clarinet",
		reply: "cello",
		bass: [0, 1, 3, -2, 4, -1],
		feel: "letter",
		hush: [[21.5, 24.2]],
	},
	s12: {
		title: "ほら、また",
		seconds: 51.5,
		bpm: 84,
		lead: "harp",
		reply: "clarinet",
		bass: [0, 3, -1, 2, -2, 1, 4, 0],
		feel: "answer",
		hush: [
			[6.8, 11.5],
			[45, 54.3],
		],
	},
};

export const musicOf = Object.fromEntries(
	Object.entries(movements).map(([id, m]) => [
		"music-" + id,
		{
			...music(
				"BGM「" + m.title + "」",
				"Original chamber piece for " +
					m.lead +
					" and " +
					m.reply +
					", answering each other across a wooden beam, no vocals",
				m.seconds,
				m.bpm,
			),
			loud: m.feel === "letter" ? -33 : -31,
		},
	]),
);

// D Dorian. The last reply settles a fifth above the returning low D.
const pitch = (n: number) =>
	50 + 12 * Math.floor(n / 7) + [0, 2, 3, 5, 7, 9, 10][((n % 7) + 7) % 7]!;
function compose(m: Movement) {
	const parts: Part[] = [];
	const metre = m.feel === "letter" ? 3 : m.feel === "water" ? 5 : 4;
	const bars = Math.max(
		4,
		Math.round(((m.seconds - 1.6) * m.bpm) / (60 * metre)),
	);
	const beat = (m.seconds - 1.6) / (bars * metre);
	function player(by: string, place: number, loud: number, room = 37) {
		const notes: Part["notes"] = [];
		parts.push({ by, place, loud, room, notes });
		return (at: number, beats: number, degree: number, strength: number) => {
			if (
				m.hush?.some(
					([a, b]) => at * beat < b && (at + beats) * beat > a - 0.65,
				)
			)
				return;
			notes.push([at, beats, pitch(degree), strength]);
		};
	}
	const low = m.feel === "siege";
	const left = player(m.lead, 36, 76),
		right = player(m.reply, 92, 72);
	const step = player(low ? "cello" : "pizzicato", 63, 69, 31);
	const bed = player("strings", 66, 37, 62);
	const touch = player("nylon-guitar", 57, 56);
	for (let i = 0; i < bars; i++) {
		const start = i * metre;
		const end = i === bars - 1;
		const root = end ? 0 : i === bars - 2 ? 4 : m.bass[i % m.bass.length]!;
		const bass = root > 3 ? root - 7 : root;
		const rising = i % 4 < 2;
		const q = rising ? left : right,
			a = rising ? right : left;
		const up = root + 7;
		step(start, low ? 3.3 : 1.06, bass - 7, low ? 58 : 48);
		if (i % 2 === 0 || low || end) {
			bed(start, metre - 0.23, bass + 4, 43);
			bed(start + 0.14, metre - 0.42, bass + 7, 35);
		}
		if (end) {
			left(start + 0.2, 1.8, 7, 53);
			right(start + 0.52, 1.95, 4, 41);
			continue;
		}
		if (low) {
			// The stroke is interrupted at the drop of the ship.
			left(start + 0.54, 2.85, bass, 42 + (i % 4) * 4);
			if (i % 3 === 0) right(start + 2.53, 1, bass + 4, 45);
			else step(start + 3, 0.52, bass - 3, 49);
			continue;
		}
		touch(start + 0.1, 1.17, bass + 4, 52);
		if (i % 4 === 3) {
			touch(start + 1.5, 0.8, up, 46);
			continue;
		}
		if (m.feel === "water") {
			// Three small ripples suspended over two slower beats.
			for (const [k, offset] of [0, 4, 2].entries())
				touch(start + 2 + 0.5 * k, 0.45, bass + offset + 7, 45 - 3 * k);
			q(start + 0.25, 0.49, up, 55);
			q(start + 1.1, 0.34, up + (rising ? 3 : -2), 49);
			a(start + 3.5, 1, up + 1, 44);
		} else if (m.feel === "letter") {
			if (i % 2 === 0) {
				left(start + 0.5, 1.75, up + 2, 48);
				right(start + 2, 1.75, bass + 4, 43);
			} else {
				touch(start + 1.5, 0.71, up + 4, 50);
				left(start + 2.23, 0.51, up + 1, 39);
			}
		} else {
			// Two equal taps on one side are balanced by one longer note on the other.
			q(start + 0.25, 0.32, up + 2, 53);
			q(start + 0.75, 0.32, up + (rising ? 4 : 0), 49);
			a(start + 2.25, 1.12, up + 1, 49);
			if (m.feel === "answer" && i % 2 === 0) {
				q(start + 3, 0.47, up - 1, 47);
				a(start + 3.5, 0.38, up, 41);
			}
		}
	}
	return { parts, bpm: 60 / beat, seconds: m.seconds, take: 3 };
}

if (import.meta.main) {
	const [studio, out, ...wanted] = process.argv.slice(2);
	if (!studio || !out)
		throw new Error("Expected the Csound project and an output directory");
	const { played } = await import(resolve(studio, "src/run.ts"));
	const { finished } = await import(resolve(studio, "src/finish.ts"));
	await mkdir(out, { recursive: true });
	for (const id of wanted.length ? wanted : Object.keys(movements)) {
		const m = movements[id];
		if (!m) throw new Error("Unknown movement " + id);
		const raw = join(out, "." + id + "-" + process.pid + ".wav");
		try {
			await played(compose(m), raw);
			const measured = await finished(
				raw,
				join(out, "music-" + id + "-1.mp3"),
				{ seconds: m.seconds, loud: { all: -18 }, ends: 1.25 },
			);
			console.log(id, measured.seconds, measured.peak);
		} finally {
			await rm(raw, { force: true });
		}
	}
}
