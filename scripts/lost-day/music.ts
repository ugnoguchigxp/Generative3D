/** bun scripts/lost-day/music.ts <csound-studio> [場面…]
 * 船からの呼び声を島が折り返す。回廊で光を数えるあいだは、歯車と足音だけにする。
 */
import { mkdir, rm } from "node:fs/promises";
import { join, resolve } from "node:path";
import { out } from "./voices";
import { readPart } from "../film/json/source";
import type { Timing } from "./parts";

const { chapters, on, off, finish, say, said } = await readPart<Timing>(
	"works/lost-day/timing.json",
);

type Note = [beat: number, beats: number, key: number, velocity: number];
type Part = {
	by: string;
	place: number;
	loud: number;
	room: number;
	notes: Note[];
};
const voices = [
	["clarinet", "flute", "harp", "pizzicato"],
	["clarinet", "oboe", "celesta", "cello"],
	["clarinet", "violin", "harp", "cello"],
	["flute", "clarinet", "pizzicato", "pizzicato"],
	["clarinet", "flute", "celesta", "cello"],
	["clarinet", "violin", "harp", "cello"],
] as const;

// 6/8。姉の返事は上から降りてくる。最後の夜番では、二つの節が同じ音で結ぶ。
type Phrase = [number, number, number][];
const call: Phrase = [
	[0, 1.3, 0],
	[1.5, 0.45, 2],
	[2, 2.6, 4],
	[5, 0.85, 1],
	[6, 1.7, 3],
	[8, 0.8, 2],
	[9, 2.3, 1],
];
const echo: Phrase = [
	[0, 2.6, 5],
	[3, 0.85, 4],
	[4, 1.6, 2],
	[6, 2.7, 1],
	[9, 2.55, 0],
];
const bridge: Phrase = [
	[0, 2.8, 2],
	[3, 1.35, 3],
	[4.5, 1.4, 5],
	[6, 2.3, 4],
	[8.5, 0.4, 2],
	[9, 2.65, 3],
];

function write({ scene, start, end }: (typeof chapters)[number]) {
	const parts: Part[] = [];
	const seconds = end - start + 0.5;
	const [boat, island, rope, floor] = voices[scene - 1]!;
	const staff = (by: string, place: number, loud: number) => {
		const notes: Note[] = [];
		parts.push({ by, place, loud, room: 48, notes });
		return (t: number, span: number, key: number, v: number) =>
			notes.push([t - start, span, key, v]);
	};
	const n = staff(boat, 45, 76),
		l = staff(island, 83, 73),
		pluck = staff(rope, 74, 57),
		bass = staff(floor, 59, 64);
	const stretches = [
		[[start, end - 0.67]],
		[
			[start + 0.2, say("ignite") - 0.2],
			[on + 0.72, say("what") - 0.13],
		],
		[[start, say("sorry") - 0.4]],
		[
			[start + 0.54, say("refuse") - 0.5],
			[say("tease") + 0.45, end - 1.1],
		],
		[[finish + 2, end - 0.75]],
		[
			[say("keep") + 0.87, said("awake") + 0.3],
			[say("jump") + 0.35, off - 1.12],
			[said("homeAgain") + 0.45, end - 2.42],
		],
	] as const;
	for (const [part, [a, b]] of stretches[scene - 1]!.entries()) {
		const count = Math.max(
			1,
			Math.round((b - a) / [4.63, 6, 5.43, 3.35, 5.42, 5.79][scene - 1]!),
		);
		const unit = (b - a) / (12 * count);
		const last = scene === 6 && part === 2;
		const mode =
			scene === 2 || (scene === 3 && !part)
				? [0, 2, 3, 5, 7, 9, 10]
				: [0, 2, 4, 5, 7, 9, 11];
		const pitch = (k: number) =>
			62 + Math.floor(k / 7) * 12 + mode[((k % 7) + 7) % 7]!;
		for (let i = 0; i < count; i++) {
			const bar = a + i * 12 * unit;
			const final = i === count - 1;
			const cycle = (i + (scene === 2 ? 1 : 0)) % 4;
			const root = final ? 0 : [0, 5, 3, 4][cycle]!;
			const melody = (
				play: typeof n,
				phrase: Phrase,
				move: number,
				strength: number,
			) => {
				for (const [time, span, key] of phrase)
					play(
						bar + unit * time,
						span * unit,
						pitch(key + move),
						strength - (time >= 9 ? 7 : 0),
					);
			};
			if (last && final) {
				melody(
					n,
					[
						[0, 3.9, 2],
						[4, 1.8, 1],
						[6, 5, 0],
					],
					0,
					51,
				);
				melody(l, echo, 0, 46);
			} else if (scene === 2 && !part) melody(l, i % 2 ? bridge : echo, 0, 56);
			else if (final) melody(l, echo, 0, 53);
			else if (cycle === 0) melody(n, call, scene === 4 ? 2 : 0, 56);
			else if (cycle === 1) melody(l, echo, 0, 59);
			else if (cycle === 2) melody(n, bridge, 0, 51);
			else
				melody(
					l,
					[
						[3, 2.45, 4],
						[6, 2.5, 3],
						[9, 2.36, 1],
					],
					0,
					51,
				);
			const low = root > 3 ? root - 7 : root;
			bass(bar, unit * (final ? 10 : 5.6), pitch(low - 7), 52);
			if (!final) bass(bar + 6 * unit, unit * 4.9, pitch(low - 10), 45);
			const broken = scene === 4 ? [0, 2, 4, 6, 8, 10] : [0, 3, 5, 7, 9];
			for (const [j, beat] of broken.entries()) {
				if (final && beat > 6) break;
				pluck(
					bar + unit * beat,
					unit * 1.76,
					pitch(low + [0, 4, 2, 7, 4, 2][j]!),
					j % 3 ? 43 : 48,
				);
			}
		}
	}
	return {
		seconds,
		bpm: 60,
		parts: parts.filter((p) => p.notes.length),
		take: scene + 207,
	};
}
const [studio, ...wanted] = process.argv.slice(2);
if (!studio) throw new Error("Csound Studio の場所を指定してください。");
const { played } = await import(resolve(studio, "src/run.ts"));
const { finished } = await import(resolve(studio, "src/finish.ts"));
const music = join(import.meta.dir, "../../works/lost-day/music");
await mkdir(out, { recursive: true });
await mkdir(music, { recursive: true });
for (const chapter of chapters) {
	const name = String(chapter.scene);
	if (wanted.length && !wanted.includes(name)) continue;
	const item = write(chapter);
	const wav = join(out, `${name}.wav`);
	try {
		await played(item, wav);
		const made = await finished(wav, join(music, `${name}.mp3`), {
			seconds: item.seconds,
			loud: { all: -34 },
			ends: 1.15,
		});
		if (
			made.seconds < chapter.end - chapter.start ||
			!Number.isFinite(made.loud)
		)
			throw new Error(`BGM ${name}`);
		console.log(name, made.seconds, made.loud, made.peak, item.bpm.toFixed(1));
	} finally {
		await rm(wav, { force: true });
	}
}
