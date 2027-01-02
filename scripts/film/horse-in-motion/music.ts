/** 題の5秒の曲。bun scripts/film/horse-in-motion/music.ts ../csound-studio */
import { mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { work } from "./voices";

type Note = [number, number, number, number];
/** 走る馬は、四拍と、音のないすきま。つま弾きの四つと休みをくり返し、1.1秒で写真技師の目がサリーへ移るところからクラリネットが入る。 */
const gait = [0, 0.11, 0.2, 0.31].map((after, i) => ({ after, step: i }));
const strides: [number, number[]][] = [
	[0.05, [50, 57, 62, 66]],
	[0.75, [50, 57, 62, 69]],
	[1.45, [47, 54, 62, 66]],
	[2.15, [47, 54, 62, 71]],
	[2.85, [43, 55, 62, 67]],
	[3.55, [45, 57, 61, 64]],
];
const cover = {
	seconds: 5,
	bpm: 60,
	take: 1878,
	parts: [
		{
			by: "pizzicato",
			place: 62,
			room: 58,
			notes: strides.flatMap(([at, chord]) =>
				gait.map(({ after, step }): Note => [
					at + after,
					0.3,
					chord[step]!,
					step ? 50 : 58,
				]),
			),
		},
		{
			by: "clarinet",
			place: 46,
			room: 64,
			notes: [
				[1.1, 0.4, 69, 54],
				[1.5, 0.6, 74, 58],
				[2.15, 0.65, 78, 60],
				[2.85, 0.65, 76, 57],
				[3.55, 1.2, 73, 52],
			] satisfies Note[],
		},
		{
			by: "cello",
			place: 54,
			room: 60,
			notes: [
				[0.05, 1.35, 38, 50],
				[1.45, 1.35, 35, 50],
				[2.85, 0.65, 43, 50],
				[3.55, 1.3, 45, 46],
			] satisfies Note[],
		},
	],
};
if (import.meta.main) {
	const studio = resolve(process.argv[2]!);
	const { played } = await import(join(studio, "src/run.ts"));
	const { finished } = await import(join(studio, "src/finish.ts"));
	const out = resolve(work, "../../verification-reports/film/horse-in-motion");
	await mkdir(join(work, "music"), { recursive: true });
	await mkdir(out, { recursive: true });
	const raw = join(out, "music.wav");
	await played(cover, raw);
	await finished(raw, join(work, "music", "title.mp3"), {
		seconds: 5,
		loud: { all: -19 },
		ends: 0.8,
	});
}
