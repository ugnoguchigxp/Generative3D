/** Fit the camera and cues to the recorded speech. --score is a temporary instrumental screening. */
import { join } from "node:path";
import { mkdir, rename } from "node:fs/promises";
import { heardIn } from "../../sound/cut";
import { secondsOfMp3 } from "../../sound/mp3";
import { lines } from "./voices";
import { landings } from "../../../film/iguanodon/stride";
import { readPart } from "../json/source";
import type { Cuts, Id, Timing } from "./parts";
import { musicCues } from "./music";

const score = process.argv.includes("--score");
const root = join(import.meta.dir, "../../.."),
	out = join(root, "verification-reports/film/bernissart");
await mkdir(out, { recursive: true });
const hz = 48000,
	sample = (t: number) => Math.round(hz * t),
	amp = (db: number) => 10 ** (db / 20);
const ff = ["ffmpeg", "-nostdin", "-loglevel", "error"];
async function read(path: string, rate = hz, channels = 2) {
	const job = Bun.spawn(
		[
			...ff,
			"-i",
			path,
			"-ar",
			String(rate),
			"-ac",
			String(channels),
			"-f",
			"f32le",
			"pipe:1",
		],
		{ stdout: "pipe", stderr: "inherit" },
	);
	const a = new Float32Array(await new Response(job.stdout).arrayBuffer());
	if ((await job.exited) || !a.length) throw Error("音源を読めません " + path);
	return a;
}
function levels(a: Float32Array) {
	let peak = 0,
		power = 0;
	for (const x of a) {
		peak = Math.max(peak, Math.abs(x));
		power += x * x;
	}
	return { peak, rms: Math.sqrt(power / a.length) };
}
// The mouth follows runs of speech measured every 20 ms; gaps under 160 ms include unvoiced consonants.
function phrases(take: Float32Array) {
	const rms: number[] = [];
	const hop = sample(0.02);
	for (let i = 0; i < take.length; i += hop)
		rms.push(levels(take.subarray(i, i + hop)).rms);
	const floor = Math.max(...rms) * amp(-28);
	const spans: [number, number][] = [];
	for (const [i, v] of rms.entries()) {
		if (v < floor) continue;
		const prior = spans.at(-1);
		if (prior && i - prior[1] < 8) prior[1] = i + 1;
		else spans.push([i, i + 1]);
	}
	return spans.map(([a, b]) => [
		Math.max(0, a - 1) / 50,
		Math.min(take.length / hz, (b + 1) / 50),
	]);
}
const lengths: Partial<Record<Id, { seconds: number; phrases?: number[][] }>> =
	{};
const voices = new Map<Id, Float32Array>();
if (!score) {
	for (const { file, id, who } of lines) {
		const { from, to, peak } = heardIn(await read(file, 24000, 1), 44);
		if (peak < -45 || to <= from) throw Error("声の検査 " + id);
		const input = await read(file, hz, 1);
		const take = input.subarray(
			sample(Math.max(0, from - 0.067)),
			sample(to + 0.095),
		);
		voices.set(id, take);
		lengths[id] = {
			seconds: take.length / hz,
			...(who !== "語り" ? { phrases: phrases(take) } : {}),
		};
	}
	const file = join(root, "works/bernissart/lengths.json");
	await Bun.write(file, JSON.stringify(lengths, null, "\t") + "\n");
	if (
		await Bun.spawn([process.execPath, "fmt", file], { stdout: "ignore" })
			.exited
	)
		throw Error("収録時刻の整形に失敗しました");
}
const { beats, duration, moment } = await readPart<Timing>(
	"works/bernissart/timing.json",
);
const { forestPause, forestElapsed, landingTime } = await readPart<Cuts>(
	"works/bernissart/cuts.json",
);
const mix = new Float32Array(2 * sample(duration));
const own = "works/bernissart/fx/",
	props = "works/darwin/fx/";
async function place(
	file: string,
	at: number,
	end: number,
	db: number,
	fade: number,
	loop = false,
	source?: Float32Array,
) {
	const a = source ?? (await read(join(root, file + ".mp3")));
	const peak = levels(a).peak;
	if (!peak) throw Error("無音 " + file);
	const scale = amp(db) / peak;
	const len = Math.min(sample(end - at), loop ? Infinity : a.length / 2);
	const start = sample(at);
	for (let j = 0; j < len; j++) {
		const v =
			scale * Math.min(1, j / sample(fade), (len - j - 1) / sample(fade));
		for (let k = 0; k < 2; k++) {
			const i = (start + j) * 2 + k;
			if (i < mix.length) mix[i] = mix[i]! + a[(j * 2 + k) % a.length]! * v;
		}
	}
}
for (const [a, b, name] of musicCues)
	await place(
		"works/bernissart/music/music-" + name + "-1",
		moment(a),
		b === "credit" ? duration : moment(b),
		-24,
		1.21,
	);
for (const [a, b, name] of [
	["opening", "echo", "mine"],
	["echo", "desk", "hall"],
	["known", "out", "hall"],
	["desk", "blast", "study"],
	["return", "record", "mine"],
	["lift", "bend", "hall"],
] as const)
	await place(own + name + "-1", moment(a), moment(b), -34, 0.51, true);
for (const [id, fx, part, db] of [
	["strike", props + "knock", 0.39, -21],
	["guess", props + "letter", 0.43, -31],
	["pull", own + "tap-1", 0.525, -24],
	["write", props + "letter", 0.37, -30],
	["last", props + "letter", 0.68, -30],
	["letter", props + "letter", 0, -29],
	["blast", "scripts/play/tales/ether/boom-1", 0.774, -16],
	["pieces", own + "rock-1", 0.02, -23],
	["fit", own + "tap-1", 0.36, -23],
	["fit", own + "tap-2", 0.72, -24],
	["trace", own + "tap-1", 0.71, -25],
	["horn", own + "tap-1", 0.69, -23],
	["plate", props + "glass", 0.04, -26],
	["plate", props + "cup", 0.58, -27],
	["wire", "works/atlantic/fx/key", 0, -25],
	["blocks", "works/atlantic/fx/strain", 0.01, -27],
	["restore", own + "tap-1", 0.4, -18],
	["one", own + "tap-2", 0.03, -24],
	["two", own + "tap-1", 0.16, -24],
	["answer", own + "reveal-1", 0.06, -21],
	["rope", props + "creak", 0.1, -25],
	["stand", props + "thud", 0, -28],
	["tilt", props + "creak", 0.2, -29],
] as const) {
	const b = beats.find((it) => it.id === id)!;
	await place(fx, b.start + (b.end - b.start) * part, duration, db, 0.051);
}
await place(props + "grass", moment("skin"), forestPause, -27, 0.42, true);
await place(props + "grass", moment("out"), moment("credit"), -27, 0.42, true);
const thud = await read(join(root, props + "thud.mp3"));
for (const { at, front } of landings(forestElapsed(moment("credit")))) {
	const t = landingTime(at);
	const fade = Math.max(0, t - moment("out")) * 5;
	await place(
		props + "thud",
		t,
		t < forestPause ? Math.min(forestPause, t + 0.45) : t + 0.45,
		(front ? -36 : -29) - fade,
		0.039,
		false,
		thud,
	);
}
let last = 0,
	scene = -1,
	gap = Infinity,
	margin = Infinity;
if (!score)
	for (const b of beats) {
		if (!b.speech) continue;
		const a = voices.get(b.id)!,
			offset = sample(b.speech.start),
			{ peak, rms } = levels(a);
		const gain = Math.min(0.622 / peak, 0.117 / rms);
		if (scene !== b.scene && scene >= 0)
			gap = Math.min(gap, b.speech.start - last);
		last = b.speech.start + a.length / hz;
		scene = b.scene;
		const under = levels(mix.subarray(offset * 2, (offset + a.length) * 2)).rms;
		const duck = Math.min(1, (gain * rms) / (under * 6.32));
		if (under)
			margin = Math.min(margin, 20 * Math.log10((gain * rms) / (under * duck)));
		const width = sample(0.113);
		for (let j = -width; j < a.length + width; j++) {
			const background =
				duck + ((1 - duck) * Math.max(0, -j, j - a.length)) / width;
			const voice =
				(a[j] ?? 0) * gain * Math.min(1, j / 290, (a.length - 1 - j) / 450);
			for (const k of [0, 1]) {
				const i = 2 * (offset + j) + k;
				mix[i] = mix[i]! * background + voice;
			}
		}
	}
const { peak } = levels(mix);
if (
	!Number.isFinite(peak) ||
	peak >= 0.95 ||
	gap < 1 ||
	margin < 13 ||
	last >= moment("credit")
)
	throw Error(JSON.stringify({ peak, gap, margin, last }));
const temp = join(out, "sound-next.mp3");
const job = Bun.spawn(
	[
		...ff,
		"-y",
		"-f",
		"f32le",
		"-ar",
		String(hz),
		"-ac",
		"2",
		"-i",
		"pipe:0",
		"-b:a",
		"160k",
		temp,
	],
	{ stdin: mix, stderr: "inherit" },
);
if (await job.exited) throw Error("合成失敗");
const seconds = secondsOfMp3(await Bun.file(temp).bytes());
if (!seconds || Math.abs(seconds - duration) > 0.06)
	throw Error("音の長さ " + seconds);
const report = {
	seconds,
	duration,
	peakDb: 20 * Math.log10(peak),
	lines: voices.size,
	margin,
	gap,
	last,
};
await rename(temp, join(out, "mix.mp3"));
await Bun.write(join(out, "mix-check.json"), JSON.stringify(report, null, 2));
console.log(report);
