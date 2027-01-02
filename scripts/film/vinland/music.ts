/** bun scripts/film/vinland/music.ts <csound-studio> */
import { mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";
export const work = resolve(import.meta.dir, "../../../works/vinland");
export const out = resolve(
	import.meta.dir,
	"../../../verification-reports/film/vinland",
);
// Times relative to the first wave. The tiller, the missing step and the turn have no accompaniment.
export const cues = [
	["wake", -5, 11, 68, "french-horn", "DGAD"],
	["fog", 35, 58, 84, "clarinet", "DCAFGEAD"],
	["west", 104, 136, 93, "flute", "CFGDACGE"],
	["home", 148, 185, 72, "cello", "AGDFCEDG"],
	["father", 192, 221, 65, "clarinet", "DGFEGCAD"],
	["offshore", 242, 272, 99, "french-horn", "AGDCDGFA"],
	["woods", 321, 353, 81, "flute", "FDGACFGD"],
	["salmon", 370, 420, 101, "recorder", "DCFDGACE"],
	["search", 465, 481, 103, "pizzicato", "AEDC"],
	["fruit", 486, 549, 102, "clarinet", "DGCFEDAG"],
	["years", 566, 611, 71, "harp", "DFAEAGCD"],
	["bark", 642, 676, 78, "celesta", "CAGDGFAD"],
	["load", 688, 704, 68, "cello", "DGAD"],
	["aboard", 753, 782, 87, "french-horn", "GAFDEACD"],
	["hands", 794, 833, 73, "flute", "FDGEACGD"],
] as const;
type Note = [number, number, number, number];
const chords = {
	D: [38, 53, 57, 64],
	G: [43, 55, 58, 62],
	A: [45, 52, 57, 60],
	F: [41, 53, 60, 65],
	C: [36, 52, 55, 62],
	E: [40, 55, 58, 64],
} as const;
function music([name, from, to, bpm, by, form]: (typeof cues)[number]) {
	const seconds = to - from,
		bars = Math.floor(((seconds - 1.6) * bpm) / 180);
	const bass: Note[] = [],
		harp: Note[] = [],
		reed: Note[] = [],
		viola: Note[] = [];
	for (let i = 0; i < bars; i++) {
		const end = i === bars - 1;
		const [b, x, y, z] =
			chords[end ? "D" : (form[i % form.length] as keyof typeof chords)];
		const t = i * 3,
			v = 48 + Math.round(9 * Math.sin(i * 1.94));
		bass.push([t, 2.73, b, v + 3]);
		if (i % 2 || end || name === "wake")
			viola.push([t, 2.76, y, v - 5], [t + 0.33, 2.33, x, v - 7]);
		if (!end) {
			const pattern =
				i % 3 === 1 ? [x, z, y, x + 12, y, z] : [b + 12, y, z, y, x, y];
			for (const [j, n] of pattern.entries())
				if (j % 2 === 0 || bpm > 80)
					harp.push([t + 0.5 * j, 0.84, n, v + 4 - (j % 3) * 6]);
		}
		const high =
			by === "flute" || by === "recorder" || by === "celesta" ? 12 : 0;
		if (end) reed.push([t, 2.62, 62 + high, v + 4]);
		else if (i % 4 === 0)
			reed.push(
				[t + 0.5, 0.39, y + high, v],
				[t + 1, 1.42, z + high, v + 10],
				[t + 2.5, 0.46, x + 12 + high, v + 3],
			);
		else if (i % 4 === 1)
			reed.push([t, 1.18, z + high, v + 8], [t + 1.5, 0.89, y + high, v - 2]);
		else if (i % 4 === 2)
			reed.push([t + 1, 0.84, x + high, v + 2], [t + 2, 0.68, y + high, v]);
		else harp.push([t + 0.5, 2, z + 12, v], [t + 1.5, 1.4, y + 12, v]);
	}
	return {
		bpm,
		seconds,
		take: 993 + from,
		loose: 0.014,
		parts: [
			{ by, notes: reed, place: 46, room: 66 },
			{ by: "harp", notes: harp, place: 79, room: 51 },
			{ by: "cello", notes: bass, place: 62, room: 56 },
			{ by: "strings", notes: viola, place: 66, room: 69, loud: 64 },
		],
	};
}
if (import.meta.main) {
	const studio = process.argv[2]!;
	const { played } = await import(resolve(studio, "src/run.ts"));
	const { finished } = await import(resolve(studio, "src/finish.ts"));
	const { make } = await import(resolve(studio, "src/book.ts"));
	for (const dir of [out, join(work, "music"), join(work, "fx")])
		await mkdir(dir, { recursive: true });
	for (const cue of cues) {
		const tune = music(cue),
			file = join(work, "music", cue[0] + ".mp3");
		if (await Bun.file(file).exists()) continue;
		const raw = join(out, "music.wav");
		await played(tune, raw);
		await finished(raw, file, {
			seconds: tune.seconds,
			loud: { all: -19 },
			ends: 1.35,
		});
		await Bun.file(raw).delete();
	}
	for (const source of [
		"wind",
		"sea-waves",
		"lapping",
		"crickets",
		"hearth",
		"hum",
		"stream",
		"rain",
	]) {
		const file = join(work, "fx", source + ".mp3");
		if (!(await Bun.file(file).exists()))
			await make(source, { take: 17, seconds: 28, loud: -36 }, file);
	}
	for (const [source, key] of [
		["atlantic", "splash"],
		["atlantic", "strain"],
		["atlantic", "step1"],
		["atlantic", "step2"],
		["current-of-light", "wood"],
		["paper-voice", "paper"],
		["paper-voice", "pen"],
	]) {
		await Bun.write(
			join(work, "fx", key + ".mp3"),
			Bun.file(join(work, "..", source!, "fx", key + ".mp3")),
		);
	}
}
