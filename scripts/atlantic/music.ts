/** bun scripts/atlantic/music.ts <csound-studio> [場面番号…]
 * 「海の両岸」。8分の6拍子。短い二音と、長く伸びて戻ってくる一音を
 * 左右で受け渡す。最後だけ両方の奏者が同時に弾く。 */
import { mkdir, rm } from "node:fs/promises";
import { join, resolve } from "node:path";
import { out } from "./voices";
import { readPart } from "../film/json/source";
import type { Timing, View } from "./parts";

const { chapters, cue } = await readPart<Timing>("works/atlantic/timing.json");

type Part = {
	by: string;
	place: number;
	loud: number;
	room: number;
	notes: [number, number, number, number][];
};
type Chapter = (typeof chapters)[number];
// 呼ぶ楽器、返す楽器、伴奏、付点四分音符の速さ、調、弾き方。
const colors = [
	["clarinet", "harp", "nylon-guitar", 64, "minor", "swell"],
	["marimba", "clarinet", "harp", 88, "major", "key"],
	["french-horn", "clarinet", "pizzicato", 81, "minor", "sail"],
	["marimba", "bassoon", "pizzicato", 73, "dorian", "key"],
	["cello", "flute", "nylon-guitar", 83, "dorian", "sail"],
	["bassoon", "marimba", "pizzicato", 89, "major", "key"],
	["clarinet", "harp", "pizzicato", 69, "minor", "pull"],
	["oboe", "cello", "harp", 70, "dorian", "pull"],
	["cello", "clarinet", "nylon-guitar", 63, "minor", "swell"],
	["celesta", "flute", "harp", 74, "major", "key"],
	["celesta", "clarinet", "harp", 68, "minor", "swell"],
	["cello", "oboe", "harp", 72, "major", "swell"],
	["clarinet", "flute", "harp", 78, "major", "sail"],
] as const;
const scales = {
	major: [0, 2, 4, 5, 7, 9, 11],
	minor: [0, 2, 3, 5, 7, 8, 10],
	dorian: [0, 2, 3, 5, 7, 9, 10],
};
// 各組は、拍、長さ、和音の根音から何段上か。
const calls: [number, number, number][][] = [
	[
		[0.5, 0.7, 4],
		[1.5, 0.65, 5],
		[2.5, 2.65, 7],
	],
	[
		[0, 1.8, 7],
		[2, 1, 6],
		[3, 1.7, 4],
	],
	[
		[0, 0.8, 2],
		[1, 0.8, 4],
		[2, 1.1, 5],
		[3.5, 2.1, 4],
	],
	[
		[0, 2.7, 2],
		[4, 1, 0],
	],
	[
		[0, 1.6, 7],
		[2, 0.8, 5],
		[3, 2.6, 4],
	],
	[
		[0.5, 1, 4],
		[1.5, 1, 2],
		[2.5, 2.8, 0],
	],
	[
		[0, 0.8, 4],
		[1, 0.8, 5],
		[2, 1.7, 4],
		[4, 1.6, 1],
	],
	[[0, 4.4, 0]],
];
const roots = [0, -2, 3, -3, 2, -1, -3, 0];

function compose({ scene, start, end }: Chapter) {
	const [left, right, strings, pulse, mode, way] = colors[scene - 1]!;
	const until = Math.min(end, cue("credit").start) - start;
	const bars = 2 * Math.max(2, Math.round(((until - 1.1) * pulse) / 240));
	const unit = (until - 1.1) / (bars * 6);
	const parts: Part[] = [];
	const quiet: [number, number][] = [];
	function rest(from: View, to: View = from, head = 0, tail = 1) {
		const a = cue(from),
			b = cue(to);
		if (a.scene !== scene) return;
		quiet.push([
			a.start + (a.end - a.start) * head - start - 0.62,
			b.start + (b.end - b.start) * tail - start + 0.18,
		]);
	}
	rest("running", "part");
	rest("silent", "silent", 0.52);
	rest("snap", "snap", 0.34);
	rest("wait");
	rest("full", "blank", 0.88);
	rest("avoid");
	rest("tandem", "stride", 0.65, 0.34);
	rest("regret", "prayer", 0.83, 0.45);
	rest("pause");
	rest("end");
	rest("link", "link", 0, 0.87);
	rest("slip", "slip", 0.3, 0.8);
	rest("again", "rock", 0.9, 0.8);
	rest("think");
	rest("break", "break", 0.56, 0.91);
	rest("saw", "saw", 0.44, 0.98);
	// 提示した電鍵の音のあと、岸で待つ二秒と光が動く二秒。船で返事を受けて節が戻る。
	rest("call", "words", 0.01, 0.2);
	rest("gulfAsk", "message", 0.7, 0.52);
	rest("door", "gratitude", 0, 0.43);
	const key = (degree: number) =>
		62 + 12 * Math.floor(degree / 7) + scales[mode][((degree % 7) + 7) % 7]!;
	function staff(by: string, place: number, loud: number, octave: number) {
		const notes: Part["notes"] = [];
		parts.push({ by, place, loud, room: 46, notes });
		return (at: number, span: number, n: number, velocity: number) => {
			const t = at * unit;
			let release = (at + span) * unit;
			for (const [a, b] of quiet) {
				if (t >= a && t < b) return;
				if (t < a) release = Math.min(release, a);
			}
			if (release - t > 0.08)
				notes.push([at, (release - t) / unit, key(n + octave * 7), velocity]);
		};
	}
	const call = staff(
		left,
		39,
		75,
		left === "bassoon" || left === "cello" ? -1 : 0,
	);
	const reply = staff(
		right,
		92,
		68,
		right === "cello" || right === "bassoon" ? -1 : 0,
	);
	const bass = staff(way === "key" ? "pizzicato" : "cello", 61, 68, -2);
	const harp = staff(strings, 72, 72, -1);
	for (let i = 0; i < bars; i++) {
		const last = i === bars - 1;
		const k = i >= bars - 2 ? 8 + i - bars : i % 8;
		const root = roots[k]!,
			a = i * 6;
		const v = Math.round(42 + 7 * Math.sin((Math.PI * (i + 0.5)) / bars));
		if (last) {
			bass(a, 4.6, 0, 44);
			harp(a + 0.1, 3, 4, 41);
			harp(a + 0.3, 3, 9, 36);
			call(a, 4, 0, 52);
			if (scene === 13) reply(a, 4.1, 7, 49);
			continue;
		}
		bass(a, way === "key" ? 1.5 : 3.65, root, v);
		if (way === "sail") bass(a + 3, 2.45, root + 4, v - 5);
		if (way === "pull") {
			// 三か所の支え。低、中、高が二拍ずつずれて加わる。
			[0, 4, 9].forEach((n, j) =>
				harp(a + 2 * j, 1.6, root + n, v - 6 + j * 3),
			);
		} else if (way === "key") {
			[0, 1, 2].forEach((j) =>
				harp(a + j * 0.87, 0.52, root + 4, v - 6 - 4 * j),
			);
			if (i % 2) harp(a + 4.5, 0.84, root + 7, v - 3);
		} else {
			const arpeggio = way === "sail" ? [0, 4, 7, 9, 7, 4] : [0, 4, 9];
			arpeggio.forEach((n, j) =>
				harp(
					a + (j * 6) / arpeggio.length,
					1.74,
					root + n,
					v - (j % 3 ? 11 : 6),
				),
			);
		}
		const outgoing = (i + scene) % 4 < 2;
		if (way === "swell" && !outgoing && i % 2 === 1) continue;
		for (const [offset, length, degree] of calls[k]!) {
			const pitch = root + degree;
			const on = a + offset;
			if (scene === 13 && i >= bars / 2) {
				call(on, length * 0.93, pitch, v + 7);
				reply(on + 0.05, length * 0.9, pitch + 2, v);
			} else if (outgoing) call(on, length * 0.93, pitch, v + 9);
			else reply(on, length * 0.94, pitch, v + 6);
		}
	}
	return {
		parts,
		seconds: Math.ceil(end - start) + 1,
		bpm: 60 / unit,
		take: 1866 + scene,
		loose: 0.014,
	};
}

const [studio, ...only] = process.argv.slice(2);
if (!studio) throw new Error("Csound Studio の場所を指定してください。");
const { played } = await import(resolve(studio, "src/run.ts"));
const { finished } = await import(resolve(studio, "src/finish.ts"));
const dir = join(import.meta.dir, "../../works/atlantic/music");
await mkdir(dir, { recursive: true });
await mkdir(out, { recursive: true });
for (const chapter of chapters) {
	const id = String(chapter.scene);
	if (only.length && !only.includes(id)) continue;
	const item = compose(chapter);
	const wav = join(out, "score-" + id + ".wav");
	try {
		await played(item, wav);
		const made = await finished(wav, join(dir, id + ".mp3"), {
			seconds: item.seconds,
			loud: { all: -33.5 },
			ends: 0.72,
		});
		if (!(
			made.seconds > chapter.end - chapter.start && Number.isFinite(made.loud)
		))
			throw new Error("曲を確認してください " + id);
		console.log(id, chapter.name, made.seconds, made.loud, made.peak);
	} finally {
		await rm(wav, { force: true });
	}
}
