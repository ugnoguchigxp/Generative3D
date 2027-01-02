/** bun scripts/helium/music.ts <Csound Studio> [場面番号…]
 * 太陽に問いかける高い音型と、低いところから応じる石の音型。終わりに同じラへ帰る。
 * 声の決まった後で1場面ずつ長さを合わせ、問いの後は伴奏を休む。
 */
import { mkdir, rm } from "node:fs/promises";
import { join, resolve } from "node:path";
import { out } from "./voices";
import { readPart } from "../film/json/source";
import type { Timing, View } from "./parts";

const { chapters, moment, line } = await readPart<Timing>(
	"works/helium/timing.json",
);

type Note = [number, number, number, number];
type Part = {
	by: string;
	place: number;
	room: number;
	loud: number;
	notes: Note[];
};
type Setting = {
	high: string;
	low: string;
	pulse: string;
	bpm: number;
	move: "float" | "search" | "count";
	minor?: boolean;
};
const settings: Setting[] = [
	{ high: "celesta", low: "clarinet", pulse: "harp", bpm: 83, move: "float" },
	{
		high: "flute",
		low: "cello",
		pulse: "harp",
		bpm: 73,
		move: "float",
		minor: true,
	},
	{
		high: "vibraphone",
		low: "clarinet",
		pulse: "pizzicato",
		bpm: 98,
		move: "search",
	},
	{
		high: "marimba",
		low: "bassoon",
		pulse: "pizzicato",
		bpm: 93,
		move: "count",
	},
	{
		high: "oboe",
		low: "cello",
		pulse: "nylon-guitar",
		bpm: 78,
		move: "float",
		minor: true,
	},
	{
		high: "clarinet",
		low: "bassoon",
		pulse: "marimba",
		bpm: 101,
		move: "search",
	},
	{ high: "pizzicato", low: "marimba", pulse: "harp", bpm: 108, move: "count" },
	{ high: "vibraphone", low: "flute", pulse: "harp", bpm: 85, move: "search" },
	{ high: "celesta", low: "clarinet", pulse: "harp", bpm: 79, move: "float" },
];
// 拍、長さ、ニ音から数えた音階の位置。四小節ずつ二つの声がやり取りする。
type Phrase = [number, number, number][];
const sun: Phrase[] = [
	[
		[0, 0.75, 4],
		[1, 0.4, 8],
		[1.5, 1.3, 7],
	],
	[
		[0.5, 0.5, 6],
		[1, 1.6, 4],
	],
	[
		[0, 1, 2],
		[1.5, 0.4, 4],
		[2, 0.8, 5],
	],
	[[0, 1.8, 3]],
];
const stone: Phrase[] = [
	[
		[0.5, 0.8, 0],
		[1.5, 1.3, 2],
	],
	[
		[0, 0.5, 1],
		[0.75, 0.6, 3],
		[2, 0.6, 5],
	],
	[
		[0.5, 0.4, 3],
		[1, 0.4, 2],
		[1.5, 1.35, 1],
	],
	[[0, 1.8, 4]],
];
const roots = [0, -2, -4, -1, -2, -4, -3, 0];

function score(index: number) {
	const { start, end } = chapters[index]!;
	const { high, low, pulse, bpm, move, minor } = settings[index]!;
	const seconds = end - start + 0.35;
	const until = index === 8 ? moment("hold") - start : end - start;
	const bars = Math.round(((until - 2.1) * bpm) / 180);
	const beat = (until - 2.1) / (3 * bars);
	const parts: Part[] = [];
	function instrument(by: string, place: number, loud: number) {
		const notes: Note[] = [];
		parts.push({ by, place, loud, room: move === "float" ? 62 : 44, notes });
		return notes;
	}
	const upper = instrument(high, 47, 87),
		lower = instrument(low, 80, 79);
	const base = instrument(move === "count" ? "upright-bass" : "cello", 60, 62);
	const pluck = instrument(pulse, 71, 80);
	const scale = minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 6, 7, 9, 11];
	const pitch = (i: number) =>
		62 + 12 * Math.floor(i / 7) + scale[(i + 70) % 7]!;
	const rests: [number, number][] = [];
	function wait(view: View, to: View, tail: number) {
		if (line(view).scene !== index) return;
		rests.push([moment(view, 1) - tail, moment(to) + 0.5]);
	}
	wait("first", "far", 3.5);
	wait("guess", "zoom", 3.1);
	wait("bonus", "third", 1);
	wait("bet", "three", 3.5);
	wait("confirm", "hit", 1.4);
	wait("pattern", "blue", 3.4);
	function play(
		notes: Note[],
		at: number,
		length: number,
		degree: number,
		strength: number,
	) {
		const t = start + at * beat;
		for (const [a, b] of rests) {
			if (t >= a && t < b) return;
			if (t < a) length = Math.min(length, (a - t) / beat - 0.17);
		}
		if (length > 0.1) notes.push([at, length, pitch(degree), strength]);
	}
	for (let bar = 0; bar < bars; bar++) {
		const at = bar * 3 + 0.12,
			k = bar % 8,
			chord = roots[k]!;
		const swell = Math.round(8 * Math.sin((k * Math.PI) / 8));
		if (bar === bars - 1) {
			play(base, at, 2.55, -7, 43);
			play(pluck, at + 0.2, 2.3, 2, 45);
			play(upper, at + 0.4, 2, 4, 53);
			if (index === 8) play(lower, at + 0.4, 2, 4, 43);
			continue;
		}
		play(base, at, move === "float" ? 2.7 : 1.25, chord - 7, 42 + swell);
		const count = move === "count";
		if (count) {
			// 二度のつま弾きの間隔を少しずつ広げる。
			const gap = 0.5 + (bar % 4) * 0.14;
			play(pluck, at, 0.38, chord, 44);
			play(pluck, at + gap, 0.38, chord + 4, 39);
		} else {
			const steps = move === "search" ? [0, 4, 2, 5, 4] : [0, 4, 2];
			steps.forEach((n, j) =>
				play(
					pluck,
					at + j * (move === "search" ? 0.5 : 0.93),
					0.8,
					chord + n,
					38 + swell - j * 2,
				),
			);
		}
		const top = k < 4;
		const motif = (top ? sun : stone)[k % 4]!;
		const swap = Math.floor(bar / 8) % 2 === 1;
		for (const [position, length, n] of motif) {
			const up = swap ? !top : top;
			const shift = up ? 0 : low === "flute" ? 0 : -7;
			play(
				up ? upper : lower,
				at + position,
				length * (count ? 0.65 : 1),
				n + shift,
				54 + swell,
			);
		}
	}
	return { parts, seconds, bpm: 60 / beat, take: 1895 + index };
}
const [studio, ...wanted] = process.argv.slice(2);
if (!studio) throw new Error("Csound Studio の場所を指定してください。");
const { played } = await import(resolve(studio, "src/run.ts"));
const { finished } = await import(resolve(studio, "src/finish.ts"));
const folder = join(import.meta.dir, "../../works/helium/music");
await mkdir(folder, { recursive: true });
await mkdir(out, { recursive: true });
for (const [index, { name, start, end }] of chapters.entries()) {
	const id = String(index + 1);
	if (wanted.length && !wanted.includes(id)) continue;
	const piece = score(index);
	const wav = join(out, id + ".wav");
	try {
		await played(piece, wav);
		const made = await finished(wav, join(folder, id + ".mp3"), {
			seconds: piece.seconds,
			loud: { all: -33.5 },
			ends: 1.1,
		});
		if (made.seconds < end - start || !Number.isFinite(made.loud))
			throw new Error(name);
		console.log(id, name, made.seconds, made.loud, made.peak);
	} finally {
		await rm(wav, { force: true });
	}
}
