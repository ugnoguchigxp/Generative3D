/** bun scripts/film/perspective/music.ts ../csound-studio */
import { resolve, join } from "node:path";
import { mkdir } from "node:fs/promises";
export const beds = [
	["wall", 3, 7, 68, "clarinet"],
	["stone", 9, 11, 62, "flute"],
	["two", 14, 18, 79, "pizzicato"],
	["eye", 21, 25, 66, "clarinet"],
	["rail", 26, 31, 76, "harp"],
	["space", 35, 40, 62, "flute"],
	["lower", 42, 45, 70, "pizzicato"],
	["needle", 47, 51, 68, "clarinet"],
	["near", 55, 59, 64, "harp"],
	["milk", 61, 65, 59, "flute"],
] as const;
type Note = [number, number, number, number];
/** 題の5秒。竪琴の上る音に、1.1秒で目が絵へ移るところからクラリネットが入る。 */
const cover = {
	seconds: 5,
	bpm: 60,
	take: 1659,
	parts: [
		{
			by: "harp",
			place: 70,
			room: 63,
			notes: [
				[0.05, 2.2, 53, 54],
				[0.4, 1.8, 57, 50],
				[0.75, 1.6, 60, 52],
				[1.1, 1.6, 64, 56],
				[1.9, 2.8, 65, 58],
				[1.95, 2.8, 69, 54],
				[2, 2.8, 72, 52],
				[3, 1.6, 67, 42],
			] satisfies Note[],
		},
		{
			by: "clarinet",
			place: 45,
			room: 64,
			notes: [
				[1.1, 0.5, 72, 54],
				[1.5, 0.45, 74, 56],
				[1.9, 2.6, 77, 60],
			] satisfies Note[],
		},
		{
			by: "cello",
			place: 55,
			room: 60,
			notes: [
				[0.05, 1.8, 41, 46],
				[1.9, 2.8, 41, 52],
			] satisfies Note[],
		},
	],
};
if (import.meta.main) {
	const studio = resolve(process.argv[2]!);
	const { played } = await import(join(studio, "src/run.ts"));
	const { finished } = await import(join(studio, "src/finish.ts"));
	const { work } = await import("./voices");
	const out = resolve(work, "../../verification-reports/film/perspective");
	await mkdir(join(work, "music"), { recursive: true });
	await mkdir(out, { recursive: true });
	const title = join(work, "music", "title.mp3");
	if (!(await Bun.file(title).exists())) {
		const raw = join(out, "music.wav");
		await played(cover, raw);
		await finished(raw, title, { seconds: 5, loud: { all: -19 }, ends: 0.8 });
	}
	const chords = [
		[41, 57, 60, 67],
		[45, 55, 60, 64],
		[38, 53, 57, 64],
		[43, 53, 58, 62],
		[36, 52, 55, 62],
		[41, 52, 57, 60],
	];
	for (const [i, [name, , , bpm, by]] of beds.entries()) {
		const file = join(work, "music", name + ".mp3");
		if (await Bun.file(file).exists()) continue;
		const seconds = 50;
		const bass: Note[] = [],
			melody: Note[] = [],
			keys: Note[] = [];
		for (let j = 0; j < Math.floor(((seconds - 2) * bpm) / 240); j++) {
			const [b, a, c, d] = chords[(j + i * 2) % chords.length]!;
			const t = j * 4;
			bass.push([t, 3.5, b!, 43]);
			const notes =
				i % 2 ? [a!, d!, c!, c! + 12, d!] : [c!, a!, d!, a! + 12, c!];
			for (const [k, m] of notes.entries())
				keys.push([t + [0, 0.5, 1.5, 2.25, 3][k]!, 1.2, m, 47 + ((j + k) % 5)]);
			if (j % 3 !== 2)
				melody.push(
					[t + 0.5, 0.8, d!, 50],
					[t + 1.5, 1.15, (j % 2 ? c! : a!) + 12, 56],
					[t + 3, 0.85, c! + 5, 46],
				);
		}
		const raw = join(out, "music.wav");
		await played(
			{
				seconds,
				bpm,
				take: 1660 + i,
				loose: 0.018,
				parts: [
					{ by: "cello", notes: bass, place: 43, room: 60 },
					{ by: "harp", notes: keys, place: 70, room: 63 },
					{ by, notes: melody, place: 55, room: 64 },
				],
			},
			raw,
		);
		await finished(raw, file, { seconds, loud: { all: -19 }, ends: 1.5 });
	}
}
