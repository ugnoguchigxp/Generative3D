/** bun scripts/film/dna/music.ts <csound-studio>
 * 豆が止まる一拍と、二組の応答。考える場面では音数を減らす。
 */
import { join, resolve } from "node:path";
import { out } from "./voices";
type Part = {
	by: string;
	place: number;
	room: number;
	notes: [number, number, number, number][];
};
const scores = [
	["title", "marimba", "harp", 104, 5],
	["peas", "pizzicato", "clarinet", 97, 27],
	["garden", "nylon-guitar", "flute", 86, 29],
	["thread", "vibraphone", "harp", 74, 31],
	["castle", "harpsichord", "bassoon", 82, 28],
	["coat", "pizzicato", "marimba", 98, 26],
	["letters", "celesta", "clarinet", 96, 30],
	["pairs", "marimba", "nylon-guitar", 86, 25],
	["photo", "piano", "vibraphone", 69, 36],
	["helix", "harp", "flute", 80, 42],
	["copy", "celesta", "pizzicato", 84, 29],
	["book", "nylon-guitar", "marimba", 88, 26],
	["water", "marimba", "harp", 86, 43],
	["cards", "clarinet", "pizzicato", 92, 32],
	["again", "harp", "marimba", 96, 24],
	["end", "marimba", "harp", 92, 12],
] as const;
const folder = process.argv[2];
if (!folder) throw new Error("Csound Studioの場所を指定してください");
const { played } = await import(resolve(folder, "src/run.ts"));
const { finished } = await import(resolve(folder, "src/finish.ts"));
for (const [index, [name, by, answer, bpm, seconds]] of scores.entries()) {
	const parts: Part[] = [
		{ by, place: 43, room: 23, notes: [] },
		{ by: answer, place: 79, room: 31, notes: [] },
		{ by: "harp", place: 60, room: 20, notes: [] },
	];
	const bars = Math.max(2, Math.floor(((seconds - 1.5) * bpm) / 180));
	const tonic = (
		[62, 62, 67, 65, 62, 60, 65, 67, 62, 67, 67, 65, 62, 60, 62, 62] as const
	)[index]!;
	const shade = ["photo", "castle", "thread", "coat"].includes(name);
	const scale = [0, 2, shade ? 3 : 4, 5, 7, 9, shade ? 10 : 11];
	const pitch = (n: number) =>
		tonic + scale[(n + 21) % 7]! + 12 * Math.floor(n / 7);
	const add = (
		i: number,
		t: number,
		len: number,
		n: number,
		velocity: number,
	) => parts[i]!.notes.push([t, len, pitch(n), velocity]);
	for (let k = 0; k < bars; k++) {
		const at = k * 3 + 0.07;
		const last = k === bars - 1;
		const a = last
			? 0
			: k === bars - 2 && bars > 3
				? 4
				: [0, 5, 3, 1, 2, 5, 1, 4][(k + (index % 3) * 2) % 8]!;
		const pulse = 51 + Math.round(6 * Math.sin(k * 0.93));
		add(2, at, 1.61, a - 14, 51);
		add(2, at + 0.31, 0.95, a - 10, 39);
		if (last) {
			add(0, at, 1.21, 7, 60);
			add(1, at + 0.25, 1, 2, 47);
			continue;
		}
		const side = k % 2;
		if (index === 0 || index === 15 || k % 4 === 0) {
			add(side, at, 0.43, a + 2, pulse + 7);
			add(side, at + 0.69, 0.26, a + 4, pulse - 8);
			add(side, at + 1.03, 0.82, a + 1, pulse);
			add(1 - side, at + 2.15, 0.63, a + 4, pulse - 4);
		} else if ((k + index) % 3 === 1) {
			add(1, at + 0.46, 1.46, a + 2, pulse - 3);
			add(0, at + 2.06, 0.43, a + 4, 42);
			add(0, at + 2.51, 0.36, a + 2, 41);
		} else {
			add(0, at + 0.94, 0.67, a + 4, pulse);
			add(1, at + 1.83, 0.84, a, pulse - 6);
		}
	}
	const raw = join(out, name + ".wav");
	await played({ seconds, bpm, parts, take: 1869 + index }, raw);
	const m = await finished(
		raw,
		join(import.meta.dir, "../../../works/dna/music", name + ".mp3"),
		{
			seconds,
			loud: { all: index === 0 || index === 15 ? -24 : -34 },
			ends: index === 0 ? 0.65 : 1.43,
		},
	);
	if (!Number.isFinite(m.loud) || m.seconds < seconds - 0.05)
		throw new Error(name);
}
