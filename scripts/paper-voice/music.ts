/** bun scripts/paper-voice/music.ts <Csound Studio> [scene numbers...]
 * The upper instrument asks a question. The lower one takes twice as long to answer it. */
import { mkdir, rm } from "node:fs/promises";
import { join, resolve } from "node:path";
import { out } from "./voices";
import { readPart } from "../film/json/source";
import type { Timing } from "./parts";

const { beats, chapters, starts } = await readPart<Timing>(
	"works/paper-voice/timing.json",
);

type Note = [at: number, length: number, midi: number, velocity: number];
const scenes = [
	["celesta", "cello", "harp", 76],
	["clarinet", "cello", "nylon-guitar", 90],
	["marimba", "bassoon", "pizzicato", 108],
	["oboe", "cello", "harp", 70],
	["vibraphone", "clarinet", "pizzicato", 89],
	["flute", "clarinet", "electric-piano", 92],
	["marimba", "bassoon", "pizzicato", 100],
	["celesta", "cello", "harp", 80],
	["flute", "clarinet", "piano", 96],
	["vibraphone", "cello", "pizzicato", 81],
	["clarinet", "bassoon", "harp", 88],
	["celesta", "cello", "harp", 74],
] as const;
function score(index: number) {
	const { start, end } = chapters[index]!;
	const [high, low, plucked, bpm] = scenes[index]!;
	const limit = (index === 11 ? starts.holdEnd : end) - start - 1.8;
	const bars = Math.round((limit * bpm) / 240);
	const beat = limit / (4 * bars);
	const pitched: Note[] = [],
		reply: Note[] = [],
		strings: Note[] = [],
		bass: Note[] = [];
	const rests = beats
		.filter((b) => b.scene === index + 1 && b.speech)
		.flatMap((b) => {
			const { start: time, take } = b.speech!;
			if (
				b.demos.length ||
				b.view === "thinkScan" ||
				b.view === "thinkLine" ||
				b.view === "thinkWho"
			)
				return [[time + take.seconds - 1.35, b.end + 0.1]];
			if (b.view === "quote1860" || b.view === "forkReveal")
				return [[b.start - 0.8, b.start + 2.3]];
			return [];
		});
	const brighter = [1, 2, 5, 8, 11].includes(index);
	const scale = brighter ? [0, 2, 4, 5, 7, 9, 11] : [0, 2, 3, 5, 7, 9, 10];
	const add = (
		part: Note[],
		at: number,
		long: number,
		step: number,
		vel: number,
	) => {
		const time = start + at * beat;
		for (const [from, to] of rests) {
			if (time >= from! && time < to!) return;
			if (time < from!) long = Math.min(long, (from! - time) / beat);
		}
		if (long > 0.13)
			part.push([
				at,
				long,
				62 + 12 * Math.floor(step / 7) + scale[(step + 21) % 7]!,
				vel,
			]);
	};
	const slow = index === 0 || index === 3 || index === 11;
	for (let bar = 0; bar < bars; bar++) {
		const base = bar * 4 + 0.08;
		const root = [0, -2, -4, -1, -3, -5, -1, -2][bar % 8]!;
		if (bar === bars - 1) {
			add(bass, base, 3, -14, 49);
			add(strings, base + 0.2, 2.6, -3, 46);
			add(reply, base + 0.45, 2.35, 0, 42);
			add(pitched, base + 0.9, 2, 7, 47);
			break;
		}
		const v = Math.round(47 + 6 * Math.sin(bar * 1.1));
		add(bass, base, slow ? 3.65 : 1.8, root - 7, 39);
		add(strings, base + 0.12, 0.84, root, 43);
		add(strings, base + 1.42, 0.92, root + 4, 39);
		add(strings, base + 2.92, 0.72, root + 2, 42);
		if (!slow && bar % 2) add(strings, base + 3.47, 0.38, root + 4, 30);
		if (bar % 4 === 0 || bar % 4 === 2) {
			const q = bar % 4 === 0 ? 0 : 2;
			add(pitched, base + 0.45, 0.42, root + 4 + q, v);
			add(pitched, base + 1, 0.72, root + 7 + q, v + 5);
			add(pitched, base + 1.89, 1.51, root + 5 + q, v - 2);
		} else {
			add(reply, base, 0.84, root - 3, v - 1);
			add(reply, base + 1.1, 1.44, root, v);
			add(reply, base + 2.88, 1, root - 2, v - 4);
		}
	}
	return {
		parts: [
			{ by: high, notes: pitched, place: 48, room: 52, loud: 79 },
			{ by: low, notes: reply, place: 76, room: 42, loud: 75 },
			{ by: plucked, notes: strings, place: 68, room: 51, loud: 68 },
			{
				by: slow ? "cello" : "upright-bass",
				notes: bass,
				place: 60,
				room: 38,
				loud: 58,
			},
		],
		seconds: end - start + 0.3,
		bpm: 60 / beat,
		take: 1860 + index,
	};
}
const [studio, ...wanted] = process.argv.slice(2);
if (!studio) throw Error("Csound Studio の場所を指定してください。");
const { played } = await import(resolve(studio, "src/run.ts"));
const { finished } = await import(resolve(studio, "src/finish.ts"));
const folder = join(import.meta.dir, "../../works/paper-voice/music");
await mkdir(folder, { recursive: true });
await mkdir(out, { recursive: true });
for (const [i, { name, start, end }] of chapters.entries()) {
	const id = String(i + 1);
	if (wanted.length && !wanted.includes(id)) continue;
	const piece = score(i),
		wav = join(out, id + ".wav");
	try {
		await played(piece, wav);
		const result = await finished(wav, join(folder, id + ".mp3"), {
			seconds: piece.seconds,
			loud: { all: -35.5 },
			ends: 1.18,
		});
		if (result.seconds < end - start || !Number.isFinite(result.loud))
			throw Error(name);
		console.log(id, result.seconds, result.loud, result.peak);
	} finally {
		await rm(wav, { force: true });
	}
}
