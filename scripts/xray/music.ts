/** bun scripts/xray/music.ts <csound-studio> [scene ...]
 * Two answering figures in a quiet darkroom: a light upper voice (passing through)
 * and a muted lower voice (stopped by dense matter). Rests completely during all
 * prediction pauses and after the closing notice.
 */
import { mkdir, rm } from "node:fs/promises";
import { join, resolve } from "node:path";
import { out } from "./voices";
import { readPart } from "../film/json/source";
import type { Timing } from "./parts";

const { chapters } = await readPart<Timing>("works/xray/timing.json");

type Part = {
	by: string;
	place: number;
	loud: number;
	room: number;
	notes: [beat: number, beats: number, key: number, velocity: number][];
};

const score = [
	["celesta", "harp", 84, 0, 3],
	["vibraphone", "clarinet", 80, 1, 4],
	["marimba", "harp", 94, 0, 4],
	["pizzicato", "bassoon", 98, 2, 4],
	["celesta", "vibraphone", 86, 0, 3],
	["marimba", "pizzicato", 104, 1, 3],
	["harp", "flute", 78, 0, 3],
	["vibraphone", "clarinet", 88, 2, 4],
	["harp", "celesta", 76, 1, 3],
	["nylon-guitar", "flute", 84, 0, 3],
	["marimba", "harp", 90, 0, 4],
	["harp", "celesta", 72, 0, 3],
] as const;

function write({ scene, start, end, parts: lines }: (typeof chapters)[number]) {
	const [first, second, pulse, mode, bar] = score[scene - 1]!;
	const seconds = end - start + 0.5;
	const noticeLine = lines.find((b) => b.view === "notice");
	const until = noticeLine ? noticeLine.start - start - 0.2 : seconds - 0.5;
	const bars = Math.max(4, Math.round(((until - 1.2) * pulse) / (60 * bar)));
	const beat = Math.max(0.35, (until - 1.2) / (bar * bars));
	const parts: Part[] = [];

	// Silence all music during prediction pauses (empty text except title).
	const rests = lines
		.filter((b) => !b.text && b.view !== "title")
		.map((b) => [b.start - start - 0.5, b.end - start + 0.1] as const);

	const scale = [0, 2, 4, 5, 7, 9, 11];
	const pitch = (n: number) =>
		60 + 12 * Math.floor(n / 7) + scale[((n % 7) + 7) % 7]!;

	function staff(by: string, place: number, loud: number) {
		const notes: Part["notes"] = [];
		parts.push({ by, place, loud, room: 46, notes });
		return (at: number, span: number, n: number, v: number) => {
			const time = at * beat;
			if (time >= until - 0.3) return;
			for (const [a, b] of rests) {
				if (time >= a && time < b) return;
				if (time < a) span = Math.min(span, (a - time) / beat);
			}
			if (span > 0.12) notes.push([at, span, pitch(n), v]);
		};
	}

	const light = staff(first, 38, 76);
	const shadow = staff(second, 86, 70);
	const bass = staff(
		scene === 4 || scene === 6 ? "pizzicato" : "cello",
		58,
		58,
	);
	const inner = staff("nylon-guitar", 66, 64);

	const paths = [
		[0, 5, 3, 4, 2, 3, 1, 4],
		[5, 3, 0, 2, 1, 5, 3, 4],
		[1, 5, 2, 4, 0, 3, 5, 4],
	];

	for (let i = 0; i < bars; i++) {
		const a = i * bar;
		const last = i === bars - 1;
		const root = last ? 0 : i === bars - 2 ? 4 : paths[mode]![i % 8]!;
		const low = root > 3 ? root - 7 : root;
		const weight = 40 + Math.round(5 * Math.sin(i * 1.1));
		bass(a, bar * 0.78, low - 7, weight);
		if (last) {
			light(a + 0.12, 1.9, 7, 48);
			shadow(a + 0.16, 1.7, 7, 44);
			inner(a + 0.25, 2, 2, 36);
			inner(a + 0.5, 1.7, 4, 34);
			continue;
		}
		inner(a + bar / 3, 0.65, low + 2, 34);
		inner(a + (bar * 2) / 3, 0.65, low + 4, 36);
		if (i % 4 === 3) {
			shadow(a + 0.5, 1.25, low + 5, 38);
			continue;
		}
		const anchor = 7;
		const shift = [0, -2, 1, -1][i % 4]!;
		if (scene === 3 || scene === 4 || scene === 6) {
			light(a + 0.18, 0.5, anchor, weight + 10);
			light(a + 0.92, 0.42, anchor - 2, weight + 4);
			shadow(a + 1.56, 0.55, anchor - 3 + shift, weight + 6);
			shadow(a + 2.2, 0.75, anchor + shift, weight + 8);
		} else if (scene === 9 || scene === 12) {
			light(a + 0.14, 1.1, low + 7, weight + 6);
			shadow(a + 1.45, 1.2, low + 4, weight + 4);
			inner(a + 2.1, 0.75, low + 2, weight - 2);
		} else {
			light(a + 0.16, 0.66, anchor, weight + 10);
			light(a + 0.92, 0.38, anchor - 3, weight);
			shadow(a + 1.55, 0.44, anchor - 3 + shift, weight + 5);
			shadow(a + 2.12, 0.78, anchor + shift, weight + 8);
		}
	}
	return { seconds, bpm: 60 / beat, parts, take: scene + 71 };
}

const [studio, ...wanted] = process.argv.slice(2);
if (!studio) throw new Error("Csound Studio の場所を指定してください。");
const { played } = await import(resolve(studio, "src/run.ts"));
const { finished } = await import(resolve(studio, "src/finish.ts"));
const music = join(import.meta.dir, "../../works/xray/music");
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
			loud: { all: -33 },
			ends: 1.15,
		});
		if (m.seconds < ch.end - ch.start || !Number.isFinite(m.loud))
			throw new Error(name);
		console.log(name, m.seconds, m.loud, m.peak);
	} finally {
		await rm(wav, { force: true });
	}
}
