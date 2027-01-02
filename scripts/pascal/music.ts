/** bun scripts/pascal/music.ts <csound-studio> [scene ...]
 * Two answering figures. The left stays in the garden. The right descends,
 * stops halfway on the return journey and lands in unison in the courtyard.
 */
import { mkdir, rm } from "node:fs/promises";
import { join, resolve } from "node:path";
import { out } from "./voices";
import { readPart } from "../film/json/source";
import type { Timing } from "./parts";

const { chapters } = await readPart<Timing>("works/pascal/timing.json");

type Part = {
	by: string;
	place: number;
	loud: number;
	room: number;
	notes: [beat: number, beats: number, key: number, velocity: number][];
};
const score = [
	["celesta", "harp", 84, 0, 3],
	["marimba", "clarinet", 97, 1, 4],
	["nylon-guitar", "flute", 82, 0, 3],
	["harp", "clarinet", 73, 2, 3],
	["pizzicato", "celesta", 92, 0, 4],
	["harp", "pizzicato", 106, 1, 3],
	["marimba", "bassoon", 91, 2, 4],
	["nylon-guitar", "vibraphone", 83, 1, 3],
	["celesta", "harp", 80, 0, 3],
	["harpsichord", "clarinet", 96, 1, 4],
	["pizzicato", "marimba", 106, 2, 3],
	["harp", "flute", 68, 0, 3],
] as const;

function write({ scene, start, end, parts: lines }: (typeof chapters)[number]) {
	const [first, second, pulse, mode, bar] = score[scene - 1]!;
	const seconds = end - start + 0.5;
	const until = scene === 12 ? lines.at(-1)!.start - start : seconds - 0.5;
	const bars = Math.max(4, Math.round(((until - 1.3) * pulse) / (60 * bar)));
	const beat = (until - 1.3) / (bar * bars);
	const parts: Part[] = [];
	// Stop the two voices of the music together before each prediction.
	const rests = lines
		.filter((b) => !b.text)
		.map((b) => [b.start - start - 0.55, b.end - start + 0.1] as const);
	if (scene === 12)
		rests.push([lines[2]!.start - start - 0.3, lines[2]!.end - start - 0.45]);
	const scale = [0, 2, 4, 5, 7, 9, 11];
	const pitch = (n: number) =>
		62 + 12 * Math.floor(n / 7) + scale[((n % 7) + 7) % 7]!;
	function staff(by: string, place: number, loud: number) {
		const notes: Part["notes"] = [];
		parts.push({ by, place, loud, room: 48, notes });
		return (at: number, span: number, n: number, v: number) => {
			const time = at * beat;
			for (const [a, b] of rests) {
				if (time >= a && time < b) return;
				if (time < a) span = Math.min(span, (a - time) / beat);
			}
			if (span > 0.12) notes.push([at, span, pitch(n), v]);
		};
	}
	const fixed = staff(first, 39, 80);
	const travel = staff(second, 89, 74);
	const bass = staff(
		scene === 11 || scene === 5 ? "pizzicato" : "cello",
		56,
		63,
	);
	const inner = staff("nylon-guitar", 68, 70);
	const paths = [
		[0, 5, 3, 4, 2, 3, 1, 4],
		[5, 3, 0, 2, 1, 5, 3, 4],
		[1, 5, 3, 2, 5, 0, 1, 4],
	];
	for (let i = 0; i < bars; i++) {
		const a = i * bar,
			last = i === bars - 1;
		const root = last ? 0 : i === bars - 2 ? 4 : paths[mode]![i % 8]!;
		const low = root > 3 ? root - 7 : root;
		const weight = 42 + Math.round(6 * Math.sin(i * 1.2));
		bass(a, bar * 0.78, low - 7, weight);
		if (last) {
			fixed(a + 0.13, 1.95, 7, 52);
			travel(a + 0.13, 1.65, 7, 48);
			inner(a + 0.28, 2, 2, 39);
			inner(a + 0.54, 1.7, 4, 36);
			continue;
		}
		inner(a + bar / 3, 0.65, low + 2, 36);
		inner(a + (bar * 2) / 3, 0.7, low + 4, 39);
		if (i % 4 === 3) {
			travel(a + 0.5, 1.3, low + 6, 40);
			continue;
		}
		const anchor = 7;
		const answer =
			scene === 7
				? -3
				: scene === 8
					? -1
					: scene === 9
						? 0
						: scene === 6
							? Math.floor((4 * i) / bars)
							: [0, -2, 1, -1][i % 4]!;
		if (scene === 11) {
			for (let k = 0; k < 5; k++)
				(k % 2 === 0 ? fixed : travel)(
					a + 0.47 * k,
					0.3,
					low + [7, 4, 2, 4, 7][k]!,
					48 - k * 3,
				);
		} else if (scene === 3 || scene === 4 || scene === 10 || scene === 12) {
			if (i % 2 === 0) {
				fixed(a + 0.14, 0.75, low + 4, 52);
				fixed(a + 1.06, 0.45, low + 7, 43);
				travel(a + 1.66, 1.62, low + 9, 45);
			} else {
				travel(a + 0.12, 1.3, low + 7, 42);
				fixed(a + 1.96, 0.78, low + 4, 47);
			}
		} else {
			fixed(a + 0.16, 0.68, anchor, weight + 12);
			fixed(a + 0.92, 0.39, anchor - 3, weight);
			travel(a + 1.53, 0.43, anchor - 3 + answer, weight + 5);
			travel(a + 2.08, 0.8, anchor + answer, weight + 10);
			if (bar === 4 && i % 2 === 0) inner(a + 3.42, 0.36, low + 7, 42);
		}
	}
	return { seconds, bpm: 60 / beat, parts, take: scene + 48 };
}

const [studio, ...wanted] = process.argv.slice(2);
if (!studio) throw new Error("Csound Studio の場所を指定してください。");
const { played } = await import(resolve(studio, "src/run.ts"));
const { finished } = await import(resolve(studio, "src/finish.ts"));
const music = join(import.meta.dir, "../../works/pascal/music");
await mkdir(out, { recursive: true });
await mkdir(music, { recursive: true });
for (const ch of chapters) {
	const name = String(ch.scene);
	if (wanted.length && !wanted.includes(name)) continue;
	if (ch.parts.some((b) => b.speech && b.speech.take.url.protocol !== "file:"))
		throw new Error("収録前 " + name);
	const item = write(ch);
	const wav = join(out, name + ".wav");
	try {
		await played(item, wav);
		const m = await finished(wav, join(music, name + ".mp3"), {
			seconds: item.seconds,
			loud: { all: -32 },
			ends: 1.15,
		});
		if (m.seconds < ch.end - ch.start || !Number.isFinite(m.loud))
			throw new Error(name);
		console.log(name, m.seconds, m.loud, m.peak);
	} finally {
		await rm(wav, { force: true });
	}
}
