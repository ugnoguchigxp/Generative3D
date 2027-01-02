/** --draft は未収録の試写に限り、字幕と伴奏・効果音で組む。全行の読みの確認後は引数を外す。 */
import { mkdir, rename } from "node:fs/promises";
import { join } from "node:path";
import { voiceMotion } from "../../../src/play/speech";
import { heardIn } from "../../sound/cut";
import { secondsOfMp3 } from "../../sound/mp3";
import { beds } from "./music";
import { work, lines } from "./voices";
import { readPart } from "../json/source";
import type { Timing } from "./parts";

export const fx: Array<[string, number, number, number]> = [
	["pours", 1, 0, 0.26],
	["pours", 1, 0.39, 0.21],
	["drop", 1, 0.78, 0.12],
	["wood", 8, 0.16, 0.18],
	["bell", 10, 0.71, 0.13],
	["glass", 12, 0.08, 0.12],
	["glass", 13, 0.21, 0.13],
	["wood", 17, 0.61, 0.22],
	["glass", 18, 0.75, 0.16],
	["wood", 20, 0.94, 0.16],
	["tap", 22, 0.53, 0.12],
	["wood", 25, 0.59, 0.14],
	["tap", 28, 0.39, 0.13],
	["tap", 28, 0.81, 0.13],
	["pen", 29, 0.06, 0.14],
	["wood", 31, 0.19, 0.12],
	["wood", 31, 0.38, 0.12],
	["paper", 34, 0.19, 0.2],
	["tap", 34, 0.55, 0.14],
	["scratch", 35, 0.44, 0.125],
	["tap", 38, 0.88, 0.12],
	["glass", 39, 0.26, 0.1],
	["tap", 44, 0.25, 0.14],
	["scratch", 46, 0.71, 0.12],
	["tap", 48, 0.21, 0.16],
	["pen", 49, 0.07, 0.13],
	["pen", 49, 0.62, 0.13],
	["paper", 50, 0.06, 0.16],
	["pen", 51, 0.05, 0.09],
	["pen", 53, 0.01, 0.09],
	["paper", 56, 0.37, 0.12],
	["wood", 64, 0.73, 0.088],
	["pours", 64, 0.88, 0.15],
	["drop", 65, 0.17, 0.15],
	["drop", 65, 0.55, 0.1],
];

if (import.meta.main) {
	const out = join(work, "../../verification-reports/film/perspective");
	await mkdir(out, { recursive: true });
	const draft = process.argv.includes("--draft");
	const ledger = join(work, "lengths.json");
	if (draft && Object.keys(await Bun.file(ledger).json()).length)
		throw Error("収録済みの尺を保護するため試写用の音を作りません");
	const rate = 48000;
	const sample = (t: number) => Math.round(t * rate);
	const ff = ["ffmpeg", "-nostdin", "-loglevel", "error"];
	async function read(file: string, channels = 2) {
		const p = Bun.spawn(
			[
				...ff,
				"-i",
				file,
				"-ar",
				String(rate),
				"-ac",
				String(channels),
				"-f",
				"f32le",
				"-",
			],
			{ stdout: "pipe", stderr: "inherit" },
		);
		const v = new Float32Array(await new Response(p.stdout).arrayBuffer());
		if ((await p.exited) || !v.length) throw Error(file);
		return v;
	}
	function stats(v: Float32Array) {
		let peak = 0,
			sum = 0;
		for (const x of v) {
			peak = Math.max(peak, Math.abs(x));
			sum += x * x;
		}
		return { peak, rms: Math.sqrt(sum / v.length) };
	}
	const takes = new Map<string, Float32Array>();
	if (!draft) {
		const lengths: Record<
			string,
			{ seconds: number; shapes?: string; levels?: string }
		> = {};
		for (const { id, file } of lines) {
			const pcm = await read(file, 1);
			const { from, to, peak } = heardIn(
				pcm.filter((_, i) => i % 2 === 0),
				45,
			);
			if (peak < -40 || to <= from) throw Error("無音 " + id);
			const v = pcm.subarray(
				sample(Math.max(0, from - 0.072)),
				sample(to + 0.106),
			);
			lengths[id] = { seconds: v.length / rate, ...voiceMotion([v], rate) };
			takes.set(id, v);
		}
		await Bun.write(ledger, JSON.stringify(lengths, null, "\t") + "\n");
		if (
			await Bun.spawn([process.execPath, "fmt", ledger], { stdout: "ignore" })
				.exited
		)
			throw Error("尺の記録失敗");
	}
	const {
		cue,
		duration,
		chapters,
		lines: timeline,
	} = await readPart<Timing>("works/perspective/timing.json");
	const track = new Float32Array(sample(duration) * 2);
	function place(
		v: Float32Array,
		start: number,
		length: number,
		limit: number,
		target: number,
		fade: number,
	) {
		const at = sample(start),
			len = Math.min(sample(length), v.length / 2, track.length / 2 - at);
		const { peak, rms } = stats(v);
		if (!peak || len <= 0) throw Error("無音 " + start);
		const scale = Math.min(limit / peak, target / rms);
		for (let i = 0; i < len; i++) {
			const f =
				scale * Math.min(1, i / sample(fade), (len - 1 - i) / sample(fade));
			for (const ch of [0, 1]) {
				const j = (at + i) * 2 + ch;
				track[j] = track[j]! + v[2 * i + ch]! * f;
			}
		}
	}
	// 題は始めの音から録音のまま鳴らす。
	place(
		await read(join(work, "music", "title.mp3")),
		0,
		cue(1),
		0.3,
		0.06,
		0.02,
	);
	for (const [id, a, b] of beds) {
		const v = await read(join(work, "music", id + ".mp3"));
		if (id === "wall") {
			place(v, cue(a), cue(4, 0.45) - cue(a), 0.122, 0.027, 1);
			place(
				v.subarray(2 * sample(14)),
				cue(5),
				cue(b) - cue(5),
				0.122,
				0.027,
				1,
			);
		} else place(v, cue(a), cue(b) - cue(a), 0.122, 0.027, 1.15);
	}
	for (const [name, n, u, v] of fx)
		place(
			await read(join(work, "fx", name + ".mp3")),
			cue(n, u),
			4,
			v,
			0.06,
			0.009,
		);
	let margin = 100;
	for (const line of timeline) {
		const v = takes.get(line.id);
		if (!v) continue;
		const { peak, rms } = stats(v),
			gain = Math.min(0.736 / peak, 0.129 / rms);
		const start = sample(line.from),
			edge = sample(0.145);
		let power = 0;
		for (let i = -edge; i < v.length + edge; i++) {
			const f = Math.max(
				0,
				Math.min(1, 1 + i / edge, 1 + (v.length - i) / edge),
			);
			const voice = (v[i] ?? 0) * gain;
			for (let ch = 0; ch < 2; ch++) {
				const j = 2 * (start + i) + ch;
				const under = track[j]! * (1 - 0.69 * f);
				if (i >= 0 && i < v.length) power += under * under;
				track[j] = under + voice;
			}
		}
		if (power > 0)
			margin = Math.min(
				margin,
				20 * Math.log10((gain * rms) / Math.sqrt(power / v.length / 2)),
			);
	}
	const gap = Math.min(
		...chapters
			.slice(1)
			.map(
				(c) =>
					timeline.find((l) => l.from >= c.from)!.from -
					timeline.filter((l) => l.from < c.from).at(-1)!.to,
			),
	);
	const { peak, rms } = stats(track);
	if (!Number.isFinite(peak) || peak > 0.94 || gap < 1 || margin < 15)
		throw Error(JSON.stringify({ peak, gap, margin }));
	const next = join(out, "next.mp3");
	const job = Bun.spawn(
		[
			...ff,
			"-y",
			"-f",
			"f32le",
			"-ar",
			String(rate),
			"-ac",
			"2",
			"-i",
			"pipe:0",
			"-b:a",
			"160k",
			next,
		],
		{ stdin: track, stderr: "inherit" },
	);
	if (await job.exited) throw Error("合成失敗");
	const seconds = secondsOfMp3(await Bun.file(next).bytes());
	if (!seconds || Math.abs(seconds - duration) > 0.06)
		throw Error("音の尺 " + seconds);
	const report = {
		draft,
		seconds,
		duration,
		peak,
		rms,
		voices: takes.size,
		gap,
		margin: draft ? null : margin,
		music: beds.length,
		effects: fx.length,
	};
	await rename(next, join(out, "mix.mp3"));
	await Bun.write(join(out, "mix-check.json"), JSON.stringify(report, null, 2));
	console.log(report);
}
