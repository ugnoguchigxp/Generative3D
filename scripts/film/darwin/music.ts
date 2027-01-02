/** The music of the film, by Csound Studio: one tune in six quavers to the bar, that every scene has in its own way. */
import { mkdir, rm } from "node:fs/promises";
import { join, resolve } from "node:path";
import { out, work } from "./voices";
import { readPart } from "../json/source";
import type { Chapter, Clock, Take, Timing } from "./parts";

const { REST, sequence } = await readPart<Timing>("works/darwin/timing.json");

/** Within a bar: from which quaver, how many of them, and which step of the scale. */
type Bar = readonly (readonly [from: number, long: number, step: number])[];
type Note = [second: number, seconds: number, pitch: number, how: number];
type Part = {
	by: string;
	place: number;
	loud: number;
	room: number;
	notes: Note[];
};

const TUNE: readonly Bar[] = [
	[
		[0, 2, 4],
		[2, 1, 5],
		[3, 3, 4],
	],
	[
		[0, 2, 2],
		[2, 1, 3],
		[3, 3, 5],
	],
	[
		[0, 1, 7],
		[1, 1, 6],
		[2, 1, 5],
		[3, 3, 3],
	],
	[
		[0, 2, 4],
		[2, 1, 3],
		[3, 3, 1],
	],
	[
		[0, 2, 4],
		[2, 1, 5],
		[3, 2, 7],
		[5, 1, 8],
	],
	[
		[0, 2, 9],
		[2, 1, 8],
		[3, 3, 6],
	],
	[
		[0, 1, 7],
		[1, 1, 5],
		[2, 1, 3],
		[3, 2, 4],
		[5, 1, 6],
	],
	[[0, 6, 7]],
];
const UNDER = [0, 5, 3, 4, 0, 2, 3, 0];
/** What answers it: longer notes, and other chords. */
const REPLY: readonly Bar[] = [
	[[0, 6, 7]],
	[
		[0, 4, 5],
		[4, 2, 7],
	],
	[[0, 6, 4]],
	[
		[0, 3, 6],
		[3, 3, 4],
	],
	[[0, 6, 9]],
	[
		[0, 4, 7],
		[4, 2, 5],
	],
	[
		[0, 3, 3],
		[3, 3, 5],
	],
	[[0, 6, 4]],
];
const BELOW = [5, 3, 0, 4, 5, 3, 1, 4];

type Mood = {
	lead: string;
	reply: string;
	/** What goes on under it, and how. */
	under: string;
	goes: "roll" | "lilt" | "tick" | "held";
	bass: string;
	/** Seconds for a quaver, and semitones from D. */
	quaver: number;
	shift: number;
	sad?: true;
};
/** Of the first chapter, the second, and so on. */
const moods: readonly Mood[] = [
	{
		lead: "clarinet",
		reply: "flute",
		under: "pizzicato",
		goes: "lilt",
		bass: "upright-bass",
		quaver: 0.27,
		shift: 0,
	},
	{
		lead: "oboe",
		reply: "french-horn",
		under: "harp",
		goes: "roll",
		bass: "cello",
		quaver: 0.31,
		shift: -2,
	},
	{
		lead: "flute",
		reply: "bassoon",
		under: "nylon-guitar",
		goes: "lilt",
		bass: "upright-bass",
		quaver: 0.28,
		shift: 3,
	},
	{
		lead: "recorder",
		reply: "clarinet",
		under: "harp",
		goes: "roll",
		bass: "pizzicato",
		quaver: 0.32,
		shift: 0,
	},
	{
		lead: "clarinet",
		reply: "cello",
		under: "nylon-guitar",
		goes: "lilt",
		bass: "cello",
		quaver: 0.31,
		shift: -3,
		sad: true,
	},
	{
		lead: "bassoon",
		reply: "clarinet",
		under: "pizzicato",
		goes: "tick",
		bass: "pizzicato",
		quaver: 0.26,
		shift: 0,
		sad: true,
	},
	{
		lead: "flute",
		reply: "strings",
		under: "harp",
		goes: "roll",
		bass: "cello",
		quaver: 0.34,
		shift: 5,
	},
	{
		lead: "oboe",
		reply: "cello",
		under: "marimba",
		goes: "tick",
		bass: "upright-bass",
		quaver: 0.29,
		shift: -3,
		sad: true,
	},
	{
		lead: "clarinet",
		reply: "flute",
		under: "harp",
		goes: "roll",
		bass: "pizzicato",
		quaver: 0.3,
		shift: 2,
		sad: true,
	},
	{
		lead: "marimba",
		reply: "clarinet",
		under: "pizzicato",
		goes: "lilt",
		bass: "upright-bass",
		quaver: 0.25,
		shift: 5,
	},
	{
		lead: "clarinet",
		reply: "cello",
		under: "nylon-guitar",
		goes: "roll",
		bass: "cello",
		quaver: 0.33,
		shift: 0,
		sad: true,
	},
	{
		lead: "recorder",
		reply: "bassoon",
		under: "marimba",
		goes: "tick",
		bass: "pizzicato",
		quaver: 0.27,
		shift: 3,
	},
	{
		lead: "piano",
		reply: "cello",
		under: "harp",
		goes: "held",
		bass: "cello",
		quaver: 0.37,
		shift: -2,
		sad: true,
	},
	{
		lead: "french-horn",
		reply: "oboe",
		under: "harp",
		goes: "roll",
		bass: "cello",
		quaver: 0.32,
		shift: 0,
	},
	{
		lead: "celesta",
		reply: "flute",
		under: "harp",
		goes: "held",
		bass: "cello",
		quaver: 0.33,
		shift: 2,
	},
	{
		lead: "clarinet",
		reply: "flute",
		under: "pizzicato",
		goes: "lilt",
		bass: "upright-bass",
		quaver: 0.27,
		shift: 0,
	},
];
const FIGURES: Record<
	Mood["goes"],
	readonly (readonly [from: number, long: number, step: number])[]
> = {
	roll: [
		[0, 1.6, 0],
		[1, 1.6, 4],
		[2, 1.6, 7],
		[3, 1.6, 9],
		[4, 1.6, 7],
		[5, 1.4, 4],
	],
	lilt: [
		[0, 0.8, 0],
		[2, 0.7, 4],
		[3, 0.8, 7],
		[5, 0.7, 4],
	],
	tick: [
		[0, 0.6, 0],
		[1, 0.5, 4],
		[2, 0.5, 2],
		[3, 0.6, 4],
		[4, 0.5, 2],
		[5, 0.5, 4],
	],
	held: [
		[0, 5.5, 0],
		[0.12, 5.4, 4],
		[0.24, 5.2, 9],
	],
};

/** Parts of one piece, and how a step of its scale sounds. */
function paper(
	{ shift, sad }: Pick<Mood, "shift" | "sad">,
	seconds: number,
	quiet: readonly (readonly [number, number])[],
) {
	const scale = sad ? [0, 2, 3, 5, 7, 9, 10] : [0, 2, 4, 5, 7, 9, 11];
	const pitch = (step: number) =>
		62 + shift + 12 * Math.floor(step / 7) + scale[((step % 7) + 7) % 7]!;
	const parts: Part[] = [];
	return {
		parts,
		part(by: string, place: number, loud: number, room = 42) {
			const notes: Note[] = [];
			parts.push({ by, place, loud, room, notes });
			/** `sign`: it belongs to the picture, and is heard where all else rests. */
			return (
				at: number,
				long: number,
				step: number,
				how: number,
				sign = false,
			) => {
				let lasts = Math.min(long, seconds - at - 0.3);
				if (!sign)
					for (const [from, to] of quiet) {
						if (at >= from && at < to) return;
						if (at < from) lasts = Math.min(lasts, from - at);
					}
				if (at >= 0 && lasts > 0.05) notes.push([at, lasts, pitch(step), how]);
			};
		},
	};
}

/** Where nothing is played: whoever watches has been asked something, or something has happened. */
function rests({ voice: v, word: w, stop, cue }: Clock): [number, number][] {
	const after = (id: string): [number, number] => [
		stop(id) - 0.25,
		cue(id).end + 0.2,
	];
	return [
		[w("1-2", "べりっ") - 0.5, w("1-2", "……いた") + 0.6],
		after("1-5"),
		[w("1-6", "……口に"), v("1-7") + 0.3],
		[w("2-2", "そのわけは") + 0.5, w("2-2", "鼻の形") + 0.4],
		[w("3-3", "しゅーっ") - 0.5, v("3-4") + 0.3],
		[w("5-4", "でも……") - 0.1, v("5-5") - 0.2],
		[w("6-2", "でも、ちがう"), w("6-3", "カメの一言")],
		[w("8-1", "はっと") - 0.2, w("8-1", "人は、")],
		after("8-6"),
		[w("9-1", "……あっ") - 0.4, w("9-2", "こまる物の")],
		[stop("10-3"), w("10-4", "ハツカダイコン")],
		[stop("10-5") - 0.2, v("10-6") + 0.1],
		after("12-3"),
		[stop("12-4") - 0.3, v("12-5") + 0.1],
		[w("13-3", "……同じだ") - 0.1, w("13-3", "ダーウィンが")],
		[stop("15-3") - 0.2, w("15-4", "……花が")],
		after("15-6"),
		after("16-4"),
	];
}
/** The notes that belong to what is seen: [scene, second, steps up or down one after another, seconds between them]. */
function signs({
	voice: v,
	word: w,
}: Clock): [
	scene: number,
	at: number,
	by: "run" | "bell",
	steps: number[],
	each: number,
][] {
	const run = [0, 2, 1, 3, 2, 4, 3, 5, 4, 6, 5, 7, 9];
	return [
		[1, v("1-8") - 0.1, "run", run, 0.07],
		[6, v("6-3"), "run", run, 0.07],
		[9, w("9-1", "……あっ") + 0.35, "run", run, 0.07],
		[9, v("9-2") + 0.45, "bell", [4, 7], 0.02],
		[8, w("8-1", "はっと"), "bell", [2, 6, 9], 0.09],
		[10, v("10-6") - 0.25, "bell", [4, 7, 9], 0.11],
		...[0, 1, 2, 3, 4, 5, 6, 7].map(
			(n): [number, number, "bell", number[], number] => [
				10,
				w("10-7", "六十四") + 0.45 + 0.4 * n,
				"bell",
				[n, n + 2],
				0.05,
			],
		),
		[12, v("12-5"), "bell", [0, 4, 7, 9, 11], 0.06],
		[13, w("13-3", "……同じだ") + 0.5, "bell", [3, 6], 0.02],
		[14, w("14-1", "『種の起源』"), "bell", [0, 4, 7, 9], 0.07],
		[15, v("15-4"), "bell", [2, 4], 0.14],
		[15, w("15-4", "……花が") + 0.4, "bell", [7, 9, 11, 14], 0.17],
		[16, w("16-4", "先に、"), "bell", [4], 0],
		[16, v("16-6") + 0.25, "bell", [0, 4, 7], 0.02],
	];
}

function chapterPiece(clock: Clock, { scene, start, end }: Chapter) {
	const mood = moods[scene - 1]!;
	const { quaver: q } = mood;
	const last = scene === moods.length;
	// (The closing music starts after the last spoken line.)
	const seconds = (last ? clock.ending : end) - start + 0.4;
	const quiet = rests(clock).map(([a, b]) => [a - start, b - start] as const);
	const { parts, part } = paper(mood, seconds, quiet);
	const lead = part(mood.lead, 46, 82);
	const reply = part(mood.reply, 84, 64, 52);
	const under = part(mood.under, 72, 66);
	const bass = part(mood.bass, 58, 66, 38);
	const run = part("marimba", 52, 92);
	const bell = part("celesta", 78, 92, 60);
	const bar = 6 * q;
	for (let n = 0; n * bar < seconds; n++) {
		const at = n * bar;
		// Two bars alone; then by turns the tune, what answers it, and the tune only in part.
		const k = n - 2;
		const turn = Math.floor(Math.max(0, k) / 8);
		const i = ((k % 8) + 8) % 8;
		const answers = turn % 3 === 1;
		const root = k < 0 ? 0 : (answers ? BELOW : UNDER)[i]!;
		const swell = 46 + Math.round(4 * Math.sin(n * 0.8));
		for (const [from, long, step] of FIGURES[mood.goes])
			under(
				at + from * q,
				long * q,
				(root > 3 ? root - 7 : root) + step,
				swell - (from ? 6 : 0),
			);
		bass(at, 2.7 * q, (root > 2 ? root - 7 : root) - 7, swell + 4);
		if (n % 2)
			bass(at + 3 * q, 2.4 * q, (root > 2 ? root - 7 : root) - 3, swell - 4);
		if (k < 0) continue;
		if (answers)
			for (const [from, long, step] of REPLY[i]!)
				reply(at + from * q, long * q * 0.95, step, 52);
		else if (turn % 3 === 0 || i > 3)
			for (const [from, long, step] of TUNE[i]!)
				lead(
					at + from * q,
					long * q * 0.92,
					step + (turn % 6 === 3 ? 7 : 0),
					56 + (from ? 0 : 5),
				);
	}
	for (const [of, at, by, steps, each] of signs(clock))
		if (of === scene)
			for (const [n, step] of steps.entries())
				(by === "run" ? run : bell)(
					at - start + n * each,
					by === "run" ? 0.12 : 1.3,
					step + 7,
					by === "run" ? 113 : 96,
					true,
				);
	return { seconds, parts, take: 1809 + scene };
}
/** Feet that run, letters that come, and a pen that taps: seconds of works/darwin's title. */
function titlePiece() {
	const seconds = 5.4;
	const { parts, part } = paper({ shift: 0 }, seconds, []);
	const run = part("marimba", 50, 92);
	const pluck = part("pizzicato", 76, 80);
	const bell = part("celesta", 80, 86, 62);
	const low = part("cello", 60, 74);
	for (let n = 0; n < 21; n++) {
		const at = 0.18 + 0.092 * n;
		run(
			at,
			0.1,
			[0, 2, 1, 3, 2, 4, 3, 5, 4, 6, 5, 7, 4, 6, 5, 7, 6, 8, 7, 9, 8][n]! +
				(n % 2 ? 7 : 0),
			58 + n,
		);
		if (n % 4 === 0) pluck(at, 0.2, [0, 3, 4, 1, 4, 4][n / 4]! - 7, 66);
	}
	for (const [n, step] of [-7, 0, 4, 7, 9].entries()) {
		pluck(2.3 + 0.012 * n, 1.6, step, 84);
		bell(2.32 + 0.05 * n, 2, step + 7, 62);
	}
	low(2.3, 2.7, -7, 56);
	return { seconds, parts, take: 1809 };
}
/** The second half of the tune once more, slower, and home. */
function lastPiece() {
	const seconds = REST;
	const { parts, part } = paper({ shift: 0 }, seconds, []);
	const lead = part("clarinet", 48, 84, 56);
	const with_ = part("celesta", 82, 66, 62);
	const under = part("harp", 72, 72, 56);
	const held = part("strings", 64, 52, 60);
	const bass = part("cello", 58, 70, 48);
	const q = 0.35;
	for (const [n, i] of [4, 5, 6].entries()) {
		const at = 0.25 + n * 6 * q;
		const root = UNDER[i]!;
		for (const [from, long, step] of TUNE[i]!) {
			lead(at + from * q, long * q * 0.95, step, 62);
			with_(at + from * q, long * q, step + 7, 44);
		}
		for (const [from, long, step] of FIGURES.roll)
			under(at + from * q, long * q, root + step - (root > 3 ? 7 : 0), 52);
		bass(at, 5.6 * q, root - 7, 54);
		for (const step of [0, 2, 4]) held(at, 5.8 * q, root + step, 40);
	}
	const home = 0.25 + 18 * q + 0.12;
	lead(home, 3.2, 7, 60);
	for (const [n, step] of [-7, 0, 4, 7, 9, 11, 14].entries())
		under(home + 0.09 * n, 3.4, step, 58);
	for (const step of [0, 2, 4, 7]) held(home, 3.8, step, 42);
	bass(home, 3.8, -7, 56);
	return { seconds, parts, take: 1882 };
}

if (import.meta.main) {
	const [studio, ...wanted] = process.argv.slice(2);
	if (!studio) throw new Error("Csound Studio の場所を指定してください");
	const { played } = await import(resolve(studio, "src/run.ts"));
	const { finished } = await import(resolve(studio, "src/finish.ts"));
	const { takes } = await readPart<{ takes: Take[] }>(join(work, "takes.json"));
	const clock = sequence(takes);
	const folder = join(work, "music");
	await mkdir(out, { recursive: true });
	await mkdir(folder, { recursive: true });
	const pieces = [
		{ name: "title", make: titlePiece, loud: -21, ends: 0.8 },
		...clock.chapters.slice(1).map((chapter) => ({
			name: String(chapter.scene),
			make: () => chapterPiece(clock, chapter),
			// (Under a voice all the time: what is said has to be easy to follow.)
			loud: -39.5,
			ends: 1.2,
		})),
		{ name: "end", make: lastPiece, loud: -22, ends: 1.6 },
	].filter(({ name }) => !wanted.length || wanted.includes(name));
	for (let i = 0; i < pieces.length; i += 4)
		await Promise.all(
			pieces.slice(i, i + 4).map(async ({ name, make, loud, ends }) => {
				const { seconds, parts, take } = make();
				const wav = join(out, `music-${name}.wav`);
				try {
					// (A beat is a second here.)
					await played(
						{
							parts: parts.filter(({ notes }) => notes.length),
							bpm: 60,
							loose: 0.007,
							seconds,
							take,
						},
						wav,
					);
					const it = await finished(wav, join(folder, `${name}.mp3`), {
						seconds,
						loud: { all: loud },
						ends,
					});
					if (
						it.seconds < seconds - 0.05 ||
						!Number.isFinite(it.loud) ||
						it.peak >= 0
					)
						throw new Error(`曲の長さか音量 ${name}`);
					console.log(name, it.seconds.toFixed(1), it.loud, it.peak);
				} finally {
					await rm(wav, { force: true });
				}
			}),
		);
}
