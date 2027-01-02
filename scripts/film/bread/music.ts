/** bun scripts/film/bread/music.ts <csound-studio> [title steel ...] */
import { mkdir, rm } from "node:fs/promises";
import { basename, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { readPart } from "../json/source";
import type { Music, Timing } from "../../bread/parts";

const { music } = await readPart<Music>("works/bread/music.json");
const { starts } = await readPart<Timing>("works/bread/timing.json");

type Part = {
	by: string;
	place: number;
	loud: number;
	room: number;
	notes: [beat: number, length: number, pitch: number, velocity: number][];
};

// 管の中の刻み、風に揺れる麦、問い、戦争の記憶。番号は音階上の和音の根音。
const chords = {
	mill: [0, 0, 3, 1, 5, 2, 3, 4],
	field: [0, 2, 5, 3, 1, 0, 3, 4],
	ask: [1, 4, 0, 5, 1, 3, 5, 4],
	night: [0, 5, 2, 6, 3, 5, 1, 4],
};
type Setting = readonly [keyof typeof chords, number, number, string, string];
const settings: Record<string, Setting> = {
	title: ["mill", 102, 62, "vibraphone", "clarinet"],
	steel: ["mill", 83, 62, "vibraphone", "bassoon"],
	wheat: ["field", 79, 65, "flute", "nylon-guitar"],
	passage: ["field", 94, 60, "clarinet", "harp"],
	drop: ["ask", 78, 62, "celesta", "clarinet"],
	pressure: ["mill", 103, 57, "marimba", "bassoon"],
	puzzle: ["ask", 91, 62, "pizzicato", "clarinet"],
	crack: ["night", 75, 62, "piano", "vibraphone"],
	layers: ["mill", 90, 60, "marimba", "clarinet"],
	escape: ["field", 88, 65, "clarinet", "pizzicato"],
	grain: ["field", 103, 67, "flute", "marimba"],
	loss: ["night", 63, 62, "piano", "clarinet"],
	paths: ["field", 69, 62, "clarinet", "harp"],
	ending: ["field", 83, 62, "vibraphone", "clarinet"],
};

// 破裂の前に音を引き、問いの後は考える時間を空ける。
const rests = [
	[starts.bang - 0.3, starts.bang + 1.45],
	[starts.burst - 0.25, starts.burst + 1.3],
	[starts.noNitrogen - 2.8, starts.noNitrogen],
	[starts.jobs - 2.8, starts.jobs],
	[starts.without - 2.8, starts.without],
	[starts.loss, starts.loss + 2.3],
] as const;

function score(name: string, start: number, duration: number) {
	const [kind, tempo, key, lead, response] = settings[name]!;
	const bookend = name === "title" || name === "ending";
	const quiet = kind === "night";
	const minor = quiet || kind === "mill";
	const scale = [0, 2, minor ? 3 : 4, 5, 7, quiet ? 8 : 9, minor ? 10 : 11];
	const pitch = (n: number) =>
		key + 12 * Math.floor(n / 7) + scale[(n + 21) % 7]!;
	const meter = kind === "field" && !bookend ? 3 : 4;
	const bars = Math.round((duration * tempo) / (60 * meter));
	const beat = duration / (bars * meter);
	const parts: Part[] = [];
	function line(by: string, place: number, loud: number) {
		const notes: Part["notes"] = [];
		parts.push({ by, place, loud, room: quiet ? 52 : 38, notes });
		return (at: number, len: number, degree: number, v: number) => {
			const t = start + at * beat;
			for (const [a, b] of rests) {
				if (t >= a && t < b) return;
				if (t < a) len = Math.min(len, (a - t) / beat);
			}
			if (len > 0.12) notes.push([at, len, pitch(degree), v]);
		};
	}
	const call = line(lead, 48, 82);
	const reply = line(response, 83, 72);
	const lower = line(kind === "mill" ? "pizzicato" : "cello", 58, 64);
	const middle = line(kind === "field" ? "nylon-guitar" : "piano", 72, 63);
	for (let i = 0; i < bars; i++) {
		const at = meter * i;
		const last = i === bars - 1;
		const degree = last ? 0 : i === bars - 2 ? 4 : chords[kind][i % 8]!;
		const root = degree >= 4 ? degree - 7 : degree;
		const v = 49 + Math.round(5 * Math.sin(i * 1.7));
		lower(at, meter * 0.81, root - 7, v - 4);
		if (last) {
			middle(at + 0.09, 1.9, 2, 43);
			middle(at + 0.18, 1.8, 4, 36);
			call(at, 1.72, bookend ? 7 : 0, 55);
			reply(at + 0.22, 1.4, 4, 44);
			continue;
		}
		if (bookend || i % 8 === 0) {
			// 低く踏んで、跳ね上がり、一音戻る。終幕では長調で答える。
			call(at + 0.04, 0.61, 0, 63);
			call(at + 0.81, 0.28, 2, 48);
			call(at + 1.18, 0.92, 5, 59);
			reply(at + 2.2, 0.66, 4, 56);
			middle(at + 1.53, 1.21, root + 2, 42);
			if (meter === 4) reply(at + 3.1, 0.64, 1, 48);
		} else if (kind === "mill") {
			middle(at + 0.72, 0.45, root + 4, 42);
			lower(at + 2, 0.48, root - 3, v - 8);
			middle(at + 2.75, 0.47, root + 2, 40);
			if (i % 2) {
				call(at + 1.21, 0.52, root + 7, v);
				call(at + 2.05, 0.32, root + 6, v - 7);
				call(at + 3.25, 0.55, root + 4, v + 3);
			} else reply(at + 0.4, 1.85, root - 3, v);
		} else if (kind === "field") {
			middle(at + 0.52, 1.37, root + 4, 45);
			middle(at + 1.46, 0.92, root + 2, 39);
			if (i % 4 === 1) {
				reply(at + 0.21, 0.67, root + 4, v);
				reply(at + 1.05, 1.36, root + 7, v + 3);
			} else if (i % 4 === 2) {
				call(at, 1.24, root + 7, v);
				call(at + 1.41, 0.46, root + 5, v - 5);
				call(at + 2.06, 1.53, root + 4, v - 2);
			} else if (i % 4 === 0) reply(at + 0.71, 1.62, root + 2, v - 2);
		} else if (quiet) {
			middle(at + 0.4, 2.8, root + 4, 38);
			if (i % 2) reply(at + 1.2, 2.34, root, v - 7);
			else {
				call(at + 0.7, 1.7, root + 7, v);
				call(at + 2.65, 1.25, root + 6, v - 6);
			}
		} else {
			middle(at + 0.5, 1.15, root + 2, 41);
			middle(at + 2.5, 1.2, root + 4, 37);
			if (i % 2) {
				call(at + 0.09, 0.44, root + 4, v);
				call(at + 0.8, 0.35, root + 7, v - 4);
				call(at + 1.55, 0.74, root + 8, v + 4);
			} else reply(at + 1.33, 1.85, root + 4, v);
		}
	}
	return { bpm: 60 / beat, seconds: duration + 0.4, parts, take: 1913 + bars };
}

const [studio, ...wanted] = process.argv.slice(2);
if (!studio) throw new Error("Csound Studio の場所を指定してください。");
const { played } = await import(resolve(studio, "src/run.ts"));
const { finished } = await import(resolve(studio, "src/finish.ts"));
const out = join(
	import.meta.dir,
	"../../../verification-reports/film/bread/music",
);
await mkdir(out, { recursive: true });
for (const { url, start, duration } of music) {
	const name = basename(url.pathname, ".mp3");
	if (wanted.length && !wanted.includes(name)) continue;
	const item = score(name, start, duration);
	const raw = join(out, name + ".wav");
	try {
		await played(item, raw);
		const level =
			name === "title"
				? -24
				: name === "ending"
					? -26
					: name === "loss"
						? -34
						: -32;
		const m = await finished(raw, fileURLToPath(url), {
			seconds: item.seconds,
			loud: { all: level },
			ends: 0.5,
		});
		if (
			m.seconds < duration ||
			Math.abs(m.loud - level) > 1 ||
			!Number.isFinite(m.loud)
		)
			throw new Error(name);
		console.log(name, m.seconds, m.loud, m.peak);
	} finally {
		await rm(raw, { force: true });
	}
}
