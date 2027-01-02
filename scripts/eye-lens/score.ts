/** bun scripts/eye-lens/score.ts <csound-studio> [番号、music または fx]
 * 「ひ・か・り」の三音を木管と鍵盤で交わす。答えを待つ間は伴奏を休む。
 */
import { mkdir, rm } from "node:fs/promises";
import { join, resolve } from "node:path";
import { out } from "./voices";
import { readPart } from "../film/json/source";
import type { Timing } from "./parts";

const { beats, chapters, starts } = await readPart<Timing>(
	"works/eye-lens/timing.json",
);

type Note = [number, number, number, number];
const settings = [
	["celesta", "clarinet", 72, 0],
	["pizzicato", "oboe", 92, 2],
	["harp", "cello", 67, -3],
	["piano", "french-horn", 108, -5],
	["pizzicato", "clarinet", 114, 0],
	["piano", "oboe", 64, -3],
	["celesta", "cello", 75, -2],
	["harp", "clarinet", 86, 0],
	["piano", "flute", 78, 2],
	["harp", "cello", 69, -5],
	["piano", "clarinet", 84, 4],
	["celesta", "flute", 72, 0],
] as const;
function score({ start, end, scene }: (typeof chapters)[number]) {
	const [keys, wind, tempo, delta] = settings[scene - 1]!;
	const seconds = (scene === 12 ? starts.notice : end) - start;
	const bars = Math.max(2, Math.round(((seconds - 1) * tempo) / 240));
	const beat = (seconds - 1) / bars / 4;
	const hush = beats.filter(
		(b) =>
			b.scene === scene &&
			(b.view.startsWith("wait") || b.view === "read" || b.view === "cannot"),
	);
	const parts = [keys, wind, "cello", "harp"].map((by, i) => ({
		by,
		place: [86, 43, 62, 74][i],
		room: 58,
		loud: 74,
		notes: [] as Note[],
	}));
	function note(i: number, t: number, d: number, n: number, v: number) {
		const at = start + t * beat;
		for (const gap of hush) {
			if (gap.start <= at && at < gap.end) return;
			if (gap.start > at) d = Math.min(d, (gap.start - at) / beat);
		}
		if (d > 0.11) parts[i]!.notes.push([t, d, n + delta, v]);
	}
	const shadow = [3, 6, 7, 10].includes(scene);
	const chords = shadow
		? [
				[50, 57, 65, 69],
				[46, 53, 62, 67],
				[48, 55, 64, 67],
				[45, 52, 61, 67],
			]
		: [
				[50, 57, 66, 69],
				[47, 54, 62, 69],
				[43, 50, 62, 71],
				[45, 52, 61, 69],
			];
	for (let bar = 0; bar < bars; bar++) {
		const last = bar === bars - 1,
			at = bar * 4;
		const [root, fifth, third, top] = chords[last ? 0 : bar % 4]! as [
			number,
			number,
			number,
			number,
		];
		const v = 45 + Math.round(Math.sin(bar * 0.89) * 5);
		note(2, at, last ? 3.15 : 3.62, root - 12, v);
		note(3, at + 0.08, 1.89, fifth, v);
		note(0, at + 0.24, 1.32, third, v + 6);
		if (last) {
			note(1, at + 0.14, 2.65, scene === 12 ? 74 : 62, 50);
			note(0, at + 0.71, 2.36, top, 40);
			continue;
		}
		if (!shadow || bar % 2 === 0) note(3, at + 2.55, 1.09, third, 43);
		if (scene === 4 || scene === 5) {
			for (let j = 1; j <= 6; j++)
				note(0, at + j * 0.5, 0.41, j % 2 ? fifth : top, 41 + j);
		}
		const shift = wind === "cello" ? -12 : 0;
		if (bar % 4 === 0 || bar % 4 === 3) {
			const rises = bar % 4 === 0;
			note(1, at + 0.53, 0.65, top + shift, 52);
			note(1, at + 1.37, 0.49, top + (rises ? 5 : -2) + shift, 55);
			note(1, at + 2.19, 1.5, top + (rises ? 2 : -7) + shift, 48);
		} else if (bar % 4 === 1) {
			note(0, at + 1.22, 0.66, top + 5, 42);
			note(0, at + 2.06, 0.55, top + 2, 46);
			note(0, at + 2.84, 0.86, top, 42);
		}
	}
	return {
		parts,
		seconds: Math.ceil(seconds) + 1,
		bpm: 60 / beat,
		take: 1950 + scene,
		loose: 0.012,
	};
}
const [studio, only] = process.argv.slice(2);
if (!studio) throw Error("Csound Studio の場所を指定してください。");
const { played, effect } = await import(resolve(studio, "src/run.ts"));
const { finished } = await import(resolve(studio, "src/finish.ts"));
const home = join(import.meta.dir, "../../works/eye-lens/sound");
await mkdir(out, { recursive: true });
await mkdir(home, { recursive: true });
const render = async (
	name: string,
	seconds: number,
	level: number,
	make: (path: string) => Promise<void>,
) => {
	const wav = join(out, name + ".wav");
	try {
		await make(wav);
		const result = await finished(wav, join(home, name + ".mp3"), {
			seconds,
			loud: { all: level },
			ends: Math.min(0.6, seconds * 0.2),
		});
		if (result.seconds < seconds - 0.05 || !Number.isFinite(result.loud))
			throw Error(name);
		console.log(name, result.seconds, result.loud);
	} finally {
		await rm(wav, { force: true });
	}
};
if (!only || only === "fx") {
	for (const [name, seconds, loud] of [
		["wind", 13, -38],
		["whoosh", 1.6, -31],
		["clock", 2.6, -33],
		["spin-up", 2.6, -32],
		["factory-fan", 13, -39],
		["mark-seen", 1.4, -31],
		["board-hung", 0.5, -33],
		["heartbeat", 5, -37],
		["hum", 10, -42],
	] as const)
		await render(name, seconds, loud, (wav) => effect(name, seconds, 6, wav));
}
for (const chapter of chapters) {
	if (only && only !== "music" && String(chapter.scene) !== only) continue;
	const item = score(chapter);
	await render(String(chapter.scene), item.seconds, -34, (wav) =>
		played(item, wav),
	);
}
