/** bun scripts/film/bernissart/music.ts <csound-studio> */
import { mkdir, mkdtemp, rename, rm } from "node:fs/promises";
import { join, resolve } from "node:path";
import score from "../../../works/bernissart/music/score.json" with { type: "json" };
import { readPart } from "../json/source";
import type { Id, Timing } from "./parts";

type Piece = keyof typeof score;
export const musicCues: readonly (readonly [Id, Id, Piece])[] = [
	["opening", "strike", "title"],
	["joint", "desk", "mine"],
	["desk", "blast", "study"],
	["blast", "third", "compare"],
	["third", "plate", "question"],
	["plate", "return", "now"],
	["return", "shaft", "mine"],
	["shaft", "first", "compare"],
	["first", "fingers", "question"],
	["proof", "bend", "study"],
	["bend", "skin", "compare"],
	["skin", "out", "now"],
	["out", "credit", "end"],
];

// Sine oscillators and an algorithmic room give the whole score one set of instruments.
const orchestra = `sr = 48000
ksmps = 32
nchnls = 2
0dbfs = 1
gaL init 0
gaR init 0

instr Pluck
 kBody expseg 1, p3, 0.015
 kOvertone expseg 1, p3, 0.001
 kWindow linen 1, 0.012, p3, 0.08
 aFund oscili 1, p4, 1
 aWood oscili 0.34, p4 * 2.001, 1
 aRing oscili 0.10, p4 * 3.013, 1
 aLeft, aRight pan2 p5 * kWindow * (aFund * kBody + (aWood + aRing) * kOvertone), p6
 gaL += aLeft
 gaR += aRight
endin

instr Bed
 kWindow linen 1, p3 * 0.25, p3, p3 * 0.36
 aFund oscili 1, p4, 1
 aSecond oscili 0.17, p4 * 2.002, 1
 aThird oscili 0.07, p4 * 2.996, 1
 aLeft, aRight pan2 p5 * kWindow * (aFund + aSecond + aThird), p6
 gaL += aLeft
 gaR += aRight
endin

instr Room
 aWetL, aWetR reverbsc gaL, gaR, 0.69, 4800
 outs gaL + 0.17 * aWetL, gaR + 0.17 * aWetR
 clear gaL, gaR
endin`;

const hertz = (pitch: number) => 440 * 2 ** ((pitch - 69) / 12);

function scoreFor(name: Piece, seconds: number) {
	const { pace, roots, figure, depth } = score[name];
	const bars = Math.max(1, Math.round((seconds * pace) / 240));
	const beat = (seconds - 0.35) / (bars * 4);
	const notes = ["f1 0 16384 10 1", `i "Room" 0 ${seconds}`];
	const add = (
		instrument: "Pluck" | "Bed",
		at: number,
		long: number,
		pitch: number,
		level: number,
		pan: number,
	) => {
		notes.push(
			`i "${instrument}" ${(at * beat).toFixed(4)} ${(long * beat).toFixed(4)} ${hertz(pitch).toFixed(4)} ${level.toFixed(4)} ${pan}`,
		);
	};
	for (let bar = 0; bar < bars; bar++) {
		const at = 4 * bar;
		const note = roots[bar % roots.length]!;
		const closing = bars > 1 && bar === bars - 1;
		const root = closing && name === "end" ? roots[0]! : note;
		const breath = 0.88 + 0.1 * Math.sin((bar * Math.PI) / 4);
		add("Bed", at + 0.02, 3.75, root, 0.09 * depth * breath, 0.45);
		add("Bed", at + 0.51, 3.1, root + 19, 0.022 * breath, 0.64);
		if (closing) {
			add("Pluck", at + 0.2, 2.8, root + 24, 0.067, 0.48);
			continue;
		}
		for (const [i, [offset, long, pitch]] of figure.entries()) {
			if (bar % 4 === 3 && i === figure.length - 1) continue;
			add(
				"Pluck",
				at + offset!,
				long!,
				root + 24 + pitch!,
				(0.09 - i * 0.011) * breath,
				i % 2 === 0 ? 0.34 : 0.67,
			);
		}
		if (bar % 4 === 2 && name !== "question")
			add("Pluck", at + 2.94, 0.73, root + 31, 0.037, 0.76);
	}
	return `<CsoundSynthesizer>
<CsOptions>
-d -m0 -W -f
</CsOptions>
<CsInstruments>
${orchestra}
</CsInstruments>
<CsScore>
${notes.join("\n")}
</CsScore>
</CsoundSynthesizer>`;
}

if (import.meta.main) {
	const studio = process.argv[2];
	if (!studio) throw new Error("Csound Studio の場所を指定してください。");
	const { csound, run } = await import(resolve(studio, "src/tools.ts"));
	const { finished } = await import(resolve(studio, "src/finish.ts"));
	const { duration, moment } = await readPart<Timing>(
		"works/bernissart/timing.json",
	);
	const root = resolve(import.meta.dir, "../../..");
	const reports = join(root, "verification-reports/film/bernissart");
	await mkdir(reports, { recursive: true });
	const work = await mkdtemp(join(reports, "new-score-"));
	const lengths = new Map<Piece, number>();
	for (const [from, to, piece] of musicCues) {
		const seconds = (to === "credit" ? duration : moment(to)) - moment(from);
		lengths.set(piece, Math.max(lengths.get(piece) ?? 0, seconds));
	}
	const files: string[] = [];
	const report = [];
	try {
		for (const [name, longest] of lengths) {
			const seconds = longest + 0.12;
			const csd = join(work, `${name}.csd`);
			const raw = join(work, `${name}.wav`);
			const file = `music-${name}-1.mp3`;
			await Bun.write(csd, scoreFor(name, seconds));
			await run([csound, "-o", raw, csd]);
			const measured = await finished(raw, join(work, file), {
				seconds,
				loud: { all: -22 },
				ends: 0.45,
			});
			if (measured.seconds < longest || measured.peak >= 0)
				throw new Error(`${name} の長さまたは音量が合いません。`);
			report.push({ name, longest, ...measured });
			files.push(file);
		}
		for (const file of files)
			await rename(
				join(work, file),
				join(root, "works/bernissart/music", file),
			);
		await Bun.write(
			join(reports, "music-check.json"),
			JSON.stringify(report, null, 2),
		);
		console.log(report);
	} finally {
		await rm(work, { recursive: true, force: true });
	}
}
