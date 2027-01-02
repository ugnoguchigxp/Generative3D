/** bun scripts/quantum-cat/music.ts <Csound Studio> [場面番号…]
 * 五本の縞に五音。最初はカイが投げ、シノが返す。波の場面で二声を重ねる。
 */
import { mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { out } from "./voices";
import { readPart } from "../film/json/source";
import type { Timing } from "./parts";

const { chapters, startOf: t } = await readPart<Timing>(
	"works/quantum-cat/timing.json",
);

type Part = {
	by: string;
	place: number;
	room: number;
	loud: number;
	notes: number[][];
};
type Score = {
	bpm: number;
	band: [string, string, string, string];
	roots: number[];
	mode: "ask" | "dots" | "mirror" | "letters";
	rests: [number, number][];
};
const scores: Score[] = [
	{
		bpm: 104,
		band: ["celesta", "clarinet", "pizzicato", "piano"],
		roots: [0, 5, 3, 4, 0, 2, 1, 4],
		mode: "ask",
		rests: [[t.wait - 0.5, t.electron]],
	},
	{
		bpm: 116,
		band: ["piano", "marimba", "upright-bass", "harp"],
		roots: [5, 3, 0, 1, 5, 4, 3, 4],
		mode: "dots",
		rests: [[t.rush - 0.4, t.stripes + 0.8]],
	},
	{
		bpm: 96,
		band: ["flute", "pizzicato", "cello", "celesta"],
		roots: [1, 5, 1, 4, 3, 0, 1, 4],
		mode: "dots",
		rests: [[t.late - 0.5, t.wire]],
	},
	{
		bpm: 77,
		band: ["harp", "clarinet", "cello", "piano"],
		roots: [3, 0, 5, 2, 3, 1, 4, 4],
		mode: "letters",
		rests: [[t.max - 0.4, t.chance + 0.3]],
	},
	{
		bpm: 86,
		band: ["vibraphone", "harp", "pizzicato", "strings"],
		roots: [0, 3, 0, 4, 5, 3, 1, 4],
		mode: "mirror",
		rests: [[t.flat - 1.1, t.gone + 1.3]],
	},
	{
		bpm: 108,
		band: ["marimba", "clarinet", "upright-bass", "nylon-guitar"],
		roots: [3, 4, 5, 2, 3, 4, 0, 0],
		mode: "ask",
		rests: [[t.think - 0.45, t.choice + 0.75]],
	},
	{
		bpm: 94,
		band: ["pizzicato", "bassoon", "upright-bass", "celesta"],
		roots: [0, 0, 1, 4, 5, 3, 2, 1],
		mode: "ask",
		rests: [
			[t.tooBig - 0.4, t.small],
			[t.hold - 0.6, t.justOne + 1.3],
			[t.repeat + 1, t.record],
			[t.machine + 1, t.post],
		],
	},
	{
		bpm: 68,
		band: ["piano", "cello", "harp", "strings"],
		roots: [5, 2, 3, 0, 5, 4, 1, 2],
		mode: "letters",
		rests: [[t.paperCat - 0.6, t.real]],
	},
	{
		bpm: 62,
		band: ["clarinet", "cello", "piano", "harp"],
		roots: [5, 3, 1, 2, 5, 0, 1, 4],
		mode: "letters",
		rests: [
			[t.clock - 0.4, t.linked],
			[t.ask + 2, t.why],
		],
	},
	{
		bpm: 102,
		band: ["celesta", "clarinet", "pizzicato", "piano"],
		roots: [5, 2, 3, 1, 3, 4, 0, 0],
		mode: "mirror",
		rests: [
			[t.return - 1, t.return + 1.3],
			[t.promise, t.bet + 0.6],
			[t.newName, t.credit],
		],
	},
];

// 音階の段で記譜。0 は中央のレ。投げかけの跳躍を、応答では下からたどる。
const degree = (n: number) =>
	62 + 12 * Math.floor(n / 7) + [0, 2, 4, 5, 7, 9, 11][((n % 7) + 7) % 7]!;
type Line = [number, number, number][];
const call: Line = [
	[0, 0.45, 4],
	[0.75, 0.24, 8],
	[1.5, 0.9, 6],
	[2.75, 0.35, 2],
	[3.25, 0.55, 4],
];
const answer: Line = [
	[0.5, 0.65, 0],
	[1.25, 0.3, 2],
	[2, 1.14, 4],
	[3.5, 0.4, 1],
];
const trail: Line = [
	[0.5, 0.3, 2],
	[1.25, 0.3, 4],
	[1.75, 0.22, 7],
	[2.5, 0.35, 6],
	[3.5, 0.26, 4],
];
const ink: Line = [
	[0.25, 1.3, 4],
	[1.75, 0.97, 2],
	[3, 0.76, 1],
];
const echo: Line = [
	[0, 1.76, 2],
	[2, 1.82, 0],
];

function score(index: number) {
	const { start, end } = chapters[index]!;
	const { bpm, band, roots, mode, rests } = scores[index]!;
	const parts: Part[] = band.map((by, i) => ({
		by,
		place: [39, 88, 61, 70][i]!,
		room: mode === "letters" ? 57 : 39,
		loud: [82, 76, 70, 60][i]!,
		notes: [],
	}));
	const beat = 60 / bpm;
	const final = index === 9;
	const play = (
		part: number,
		when: number,
		long: number,
		n: number,
		force: number,
	) => {
		const at = start + when * beat;
		let stop = end - 0.46;
		for (const [a, b] of rests) {
			if (at >= a && at < b) return;
			if (at < a) stop = Math.min(stop, a - 0.3);
		}
		const length = Math.min(long, (stop - at) / beat);
		if (length > 0.12)
			parts[part]!.notes.push([when, length, degree(n), force]);
	};
	for (let bar = 0; start + bar * 4 * beat < (final ? t.credit : end); bar++) {
		const at = bar * 4;
		const root = roots[bar % roots.length]!;
		const bass = root >= 4 ? root - 14 : root - 7;
		const base = root >= 3 ? root - 7 : root;
		const accent = [4, 0, -3, 1, 2, 5, 0, -6][bar % 8]!;
		const put = (
			voice: number,
			line: Line,
			shift: number,
			delay = 0,
			volume = 52,
		) => {
			for (const [p, d, n] of line)
				play(
					voice,
					at + delay + p,
					d,
					base + n + shift,
					volume + accent - (p > 2 ? 5 : 0),
				);
		};
		const odd = bar % 2 === 1;
		play(
			2,
			at,
			mode === "letters" ? 3.6 : 1.13,
			bass < -8 && band[2] === "cello" ? bass : bass - 7,
			46 + accent,
		);
		if (mode === "letters") {
			// 八月の手紙をピアノで、九月の返事をチェロで受ける。
			const second = index === 7 ? start + (at + 2) * beat >= t.reply : odd;
			put(second ? 1 : 0, odd ? echo : ink, second ? -7 : 0, 0, 48);
			if (bar % 4 !== 3) {
				play(3, at + 0.55, 3, base - 3, 38);
				play(3, at + 0.65, 2.9, base + 2, 34);
			}
		} else {
			if (bar % 4 !== 3) play(2, at + 2.5, 0.45, bass - 3, 40);
			play(3, at + 1.25, 1.8, base - 5, 42 + accent);
			play(3, at + 1.3, 1.7, base - 1, 35 + accent);
			if (mode === "ask") {
				if (!odd) put(0, call, 0);
				else put(1, answer, index === 6 ? -7 : 0);
			} else if (mode === "dots") {
				put(odd ? 1 : 0, odd ? trail : call, 0, 0.25, 47);
				if (bar % 4 === 2) put(1, answer, 0, 0.25, 35);
			} else {
				put(0, odd ? trail : call, 0, 0, 46);
				if (bar % 4 !== 3) put(1, answer, 0, 0.36, 42);
			}
		}
	}
	if (final) {
		// 書き直した看板の余韻。初めの五音に返事を重ね、二人が同じレに着く。
		const at = (t.credit - start) / beat + 0.22;
		for (const [a, d, n] of call) play(0, at + a, d, n, 58);
		for (const [a, d, n] of answer) play(1, at + 2 + a, d, n, 49);
		for (const [a, n] of [
			[0, -7],
			[3, -4],
			[5, -3],
			[7, -7],
		] as const)
			play(2, at + a, 1.6, n - 7, 52);
		for (const [i, n] of [-7, -3, 2, 4, 8, 7].entries())
			play(3, at + 7 + i * 0.45, 3.2, n, 48);
		play(0, at + 10, 2, 7, 46);
		play(1, at + 10, 2.45, 0, 44);
	}
	return {
		parts,
		bpm,
		loose: 0.011,
		seconds: Math.ceil(end - start) + 1,
		take: 1924 + index,
	};
}
const [studio, ...wanted] = process.argv.slice(2);
if (!studio) throw Error("Csound Studio の場所を指定してください。");
const { played } = await import(resolve(studio, "src/run.ts"));
const { finished } = await import(resolve(studio, "src/finish.ts"));
const folder = join(import.meta.dir, "../../works/quantum-cat/music");
await mkdir(folder, { recursive: true });
await mkdir(out, { recursive: true });
for (const [i, { start, end, name }] of chapters.entries()) {
	const id = String(i + 1);
	if (wanted.length && !wanted.includes(id)) continue;
	const piece = score(i);
	const wav = join(out, "score.wav");
	await played(piece, wav);
	const report = await finished(wav, join(folder, id + ".mp3"), {
		seconds: piece.seconds,
		loud: { all: i === 8 ? -36 : -34 },
		ends: 1,
	});
	if (report.seconds < end - start || !Number.isFinite(report.loud))
		throw Error(name);
	console.log(id, name, report.seconds, report.loud, report.peak);
}
