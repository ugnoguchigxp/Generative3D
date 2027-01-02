/** bun scripts/film/ai-history/music.ts <csound-studio> [曲名…] */
import { mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { readPart } from "../json/source";
import type { Edit } from "./parts";

const { duration } = await readPart<Edit>("works/ai-history/edit.json");

const work = join(import.meta.dir, "../../../works/ai-history/music");

// 旧版のオリジナル曲を完奏のまま並べ替える。写真の並列計算と文の並列計算で合奏が戻る。
const cues = [
	["rules", 0, 96, "marimba", "pizzicato", "steps"],
	["choice", 53, 86, "nylon-guitar", "electric-piano", "reply"],
	["weights", 115, 85, "piano", "marimba", "reply"],
	["it", 205, 77, "piano", "vibraphone", "ask"],
	["post", 262, 88, "nylon-guitar", "pizzicato", "reply"],
	["boundary", 355, 74, "vibraphone", "harp", "ask"],
	["pixels", 404, 108, "electric-piano", "marimba", "together"],
	["paper", 505, 86, "celesta", "nylon-guitar", "reply"],
	["go", 554, 66, "vibraphone", "harp", "ask"],
	["parallel", 574, 103, "marimba", "celesta", "together"],
	["rain", 669, 83, "celesta", "nylon-guitar", "reply"],
	["cats", 728, 92, "pizzicato", "celesta", "steps"],
	["points", 828, 60, "marimba", "celesta", "steps"],
	["return", 852, 72, "piano", "vibraphone", "ask"],
] as const;

export const score = cues.map(([name, from, bpm, by, answer, form], i) => ({
	name,
	from,
	to: cues[i + 1]?.[1] ?? duration,
	bpm,
	by,
	answer,
	form,
	file: join(work, name + ".mp3"),
}));

type Note = [beat: number, length: number, pitch: number, velocity: number];
// 低音、内声二つ、旋律の足場二つ。各八小節の後半で問いの行き先を変える。
const chords = {
	D: [38, 54, 57, 62, 69],
	A: [37, 52, 57, 61, 69],
	B: [35, 50, 57, 62, 66],
	G: [43, 55, 59, 62, 71],
	E: [40, 52, 59, 62, 67],
	F: [42, 54, 57, 62, 69],
	S: [45, 52, 55, 62, 69],
	C: [36, 52, 55, 62, 67],
} as const;
const ways = {
	ask: "DABGFEGSDBCGFESA",
	reply: "GFDABFEAGEDFBGSA",
	steps: "BGDAEFGSBDAGCGEA",
	together: "DFGABGEAGAFBCEGS",
};

function compose({
	name,
	from,
	to,
	by,
	answer,
	form,
	bpm,
}: (typeof score)[number]) {
	const seconds = to - from;
	const lead: Note[] = [],
		echo: Note[] = [],
		keys: Note[] = [],
		strings: Note[] = [];
	const bars = Math.round((seconds * bpm) / 240);
	const way = ways[form];
	const tempo = (bars * 240) / seconds;
	for (let bar = 0; bar < bars; bar++) {
		const at = bar * 4;
		const end = bar === bars - 1;
		const home = name === "return";
		const harmony = end
			? home
				? "D"
				: "S"
			: (way[bar % way.length] as keyof typeof chords);
		const [bass, a, b, c, d] = chords[harmony];
		const v = 54 + 9 * Math.sin((Math.PI * (bar % 8)) / 8);
		keys.push([at, 3.6, bass, v + 2], [at + 0.12, 2.7, b, v - 9]);
		if (end) {
			lead.push([at, 2, home ? 62 : 64, 60]);
			keys.push([at, 2.6, a, 50]);
			continue;
		}
		if ((bar % 8 >= 3 || home) && bar % 8 !== 7)
			strings.push([at, 4.03, a, v - 13], [at, 4.03, c, v - 17]);
		// 冒頭のレ・ラ・シ・ミ。最後の問いを受けて初めてレで閉じる。
		// 八小節の後半は応答する側に旋律を渡し、次の頭まで一拍以上空ける。
		if (bar % 8 >= 4) {
			if (bar % 8 === 4) {
				echo.push(
					[at, 1.3, d, v],
					[at + 2, 0.6, c, v - 3],
					[at + 2.75, 1.2, b, v - 7],
				);
			} else if (bar % 8 === 5) {
				lead.push([at + 1, 1.4, a + 12, v], [at + 3, 0.7, c, v - 3]);
			} else if (bar % 8 === 6) {
				echo.push([at + 0.5, 0.8, b, v], [at + 1.5, 2, c, v + 4]);
				lead.push([at + 2.5, 1.4, d, v - 4]);
			} else {
				lead.push([at, 1.8, a + 12, v - 2]);
				continue;
			}
		} else if (bar % 4 === 0) {
			lead.push(
				[at, 0.7, c, v + 10],
				[at + 0.75, 0.6, d, v],
				[at + 1.5, 1.1, d + 2, v - 3],
			);
			echo.push([at + 3, 1.4, c + 2, v + 4]);
		} else if (bar % 4 === 1) {
			echo.push([at + 0.5, 1, d, v], [at + 2, 1.5, b + 12, v - 4]);
			lead.push([at + 3.5, 0.5, c, v - 6]);
		} else if (bar % 4 === 2) {
			lead.push(
				[at + 0.5, 1.3, d, v],
				[at + 2, 0.65, c, v - 5],
				[at + 2.75, 1, a + 12, v],
			);
		} else {
			echo.push([at, 2.4, c, v], [at + 1.5, 1.5, b, v - 5]);
		}
		if (form === "steps" || form === "together") {
			const notes = [a, b, c, b, a + 12, c, d, b];
			for (const [i, note] of notes.entries()) {
				if (form === "steps" && i % 2 === 1) continue;
				(i % 2 ? lead : echo).push([at + i / 2, 0.34, note, v - 14]);
			}
		} else if (form === "reply") {
			const notes = [a, b, c];
			notes.forEach((pitch, i) =>
				keys.push([at + 1 + i * 0.75, 1.1, pitch, v - 7]),
			);
		} else if (bar % 2 === 1) keys.push([at + 2.5, 1.3, a, v - 5]);
	}
	return {
		bpm: tempo,
		seconds,
		take: 1950,
		loose: 0.009,
		parts: [
			{ by, notes: lead, place: 49, room: 57 },
			{ by: answer, notes: echo, place: 83, room: 45 },
			{ by: "electric-piano", notes: keys, place: 64, room: 37 },
			{ by: "strings", notes: strings, loud: 64, room: 70 },
		],
	};
}

if (import.meta.main) {
	const [studio, ...only] = process.argv.slice(2);
	if (!studio) throw Error("Csound Studio の場所を指定してください");
	const { played } = await import(resolve(studio, "src/run.ts"));
	const { finished } = await import(resolve(studio, "src/finish.ts"));
	const out = join(
		import.meta.dir,
		"../../../verification-reports/film/ai-history",
	);
	await mkdir(out, { recursive: true });
	for (const piece of score) {
		if (only.length && !only.includes(piece.name)) continue;
		const raw = join(out, "score.wav");
		const music = compose(piece);
		await played(music, raw);
		await finished(raw, piece.file, {
			seconds: music.seconds,
			loud: { all: -18 },
			ends: 1.6,
		});
		await Bun.file(raw).delete();
	}
}
