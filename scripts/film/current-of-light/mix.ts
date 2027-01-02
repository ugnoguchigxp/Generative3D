/** Mixes the film as it is heard, and looks for what is wrong with it: clipping, a voice that is covered, a pause that is too short or long. */
import { mkdir, rm } from "node:fs/promises";
import { join } from "node:path";
import { secondsOfMp3 } from "../../sound/mp3";
import { openBrowser } from "../browser";
import { out } from "./voices";
import { readPart } from "../json/source";
import type { Main, Timing, Track } from "./parts";

const { clock } = await readPart<Main>("works/current-of-light/main.json");
const { fps } = await readPart<Timing>("works/current-of-light/timing.json");
const { soundtrack } = await readPart<Track>(
	"works/current-of-light/track.json",
);

const { chapters, beats, duration } = clock;
const rate = 48000;
const count = Math.round(duration * fps);
const samples = Math.round(duration * rate);
const db = (power: number) => 10 * Math.log10(power + 1e-16);
const { voices, bed } = soundtrack(clock);
for (const [i, { name, start }] of chapters.entries()) {
	const clip = bed[i]!;
	const long = secondsOfMp3(await Bun.file(clip.url).bytes());
	if (!long || long < clip.duration! - 0.05 || clip.start !== start)
		throw new Error(`曲が短い ${name}`);
}
const spoken = beats.flatMap(({ id, scene, speech }) =>
	speech ? [{ ...speech, id, scene }] : [],
);
if (voices.length !== spoken.length) throw new Error("声の本数");
let [shortest, longest] = [Infinity, 0];
for (const [i, { id, scene, start }] of spoken.entries()) {
	const before = spoken[i - 1];
	if (!before) continue;
	const gap = start - (before.start + before.take.seconds);
	const other = before.scene !== scene;
	if (other) shortest = Math.min(shortest, gap);
	longest = Math.max(longest, gap);
	if (gap < (other ? 1 : 0) - 1e-7 || gap > 9)
		throw new Error(`声の間 ${id} ${gap}`);
}
await mkdir(out, { recursive: true });
/** A film with only some of the sounds, and nothing to see. */
const heard = async (name: "voices" | "all") => {
	const file = join(out, `heard-${name}.ts`);
	await Bun.write(
		file,
		`import { sound } from "../../../film/audio";
import film, { clock } from "../../../works/current-of-light/main.json";
import { soundtrack } from "../../../works/current-of-light/track.json";
const { voices, bed } = soundtrack(clock);
export default { ...film, create: () => ({ canvas: document.createElement("canvas"), audio: sound(${name === "all" ? "[...voices, ...bed]" : "voices"}), draw() {}, dispose() {} }) };
`,
	);
	return file;
};
const session = await openBrowser(out, new AbortController().signal);
const mixed: Float32Array[] = [];
let [peak, over] = [0, 0];
const lines = spoken.map(({ id, start, take }) => ({
	id,
	from: Math.round(start * rate),
	to: Math.round((start + take.seconds) * rate),
	voice: [0, 0],
	rest: [0, 0],
}));
const all = join(out, "mix.pcm");
try {
	for (const name of ["all", "voices"] as const) {
		const file = await heard(name);
		const film = await session.load(file);
		try {
			const { plan } = await film.info("default");
			if (plan.total !== count)
				throw new Error(`映像と録音の長さ ${plan.total} ${count}`);
			if (!(await film.start("default", 1920, 1080)))
				throw new Error(`音がありません ${name}`);
			if (name === "all") await rm(all, { force: true });
			const writer = name === "all" ? Bun.file(all).writer() : undefined;
			let [at, part] = [0, 0];
			await film.audio(count, fps, 0, samples, async (bytes) => {
				const now = new Float32Array(
					bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length),
				);
				if (writer) {
					for (const x of now) {
						peak = Math.max(peak, Math.abs(x));
						if (Math.abs(x) > 1) over++;
					}
					mixed.push(now);
					writer.write(bytes);
					await writer.flush();
				} else {
					const both = mixed[part++]!;
					if (both.length !== now.length) throw new Error("録音の長さ");
					for (const line of lines) {
						const from = Math.max(line.from - at, 0) * 2;
						const to = Math.min(line.to - at, now.length / 2) * 2;
						for (let s = from; s < to; s++) {
							line.voice[s % 2]! += now[s]! ** 2;
							line.rest[s % 2]! += (both[s]! - now[s]!) ** 2;
						}
					}
				}
				at += now.length / 2;
			});
			await writer?.end();
			if (at !== samples) throw new Error(`録音の長さ ${at} ${samples}`);
		} finally {
			await film.dispose();
			await rm(file, { force: true });
		}
	}
} finally {
	await session.dispose();
}
const above = lines
	.map(({ id, voice, rest }) => ({
		id,
		dB: Math.min(...voice.map((v, side) => db(v) - db(rest[side]!))),
	}))
	.sort((a, b) => a.dB - b.dB);
console.log({
	duration,
	peak: db(peak * peak),
	over,
	shortest,
	longest,
	lines: lines.length,
	lowest: above.slice(0, 5),
});
if (!(peak > 0 && peak < 1) || over || above.some(({ dB }) => !(dB >= 6)))
	throw new Error("音量を直してください");
const encode = Bun.spawn(
	[
		..."ffmpeg -y -loglevel error -nostdin -f f32le -ac 2 -ar".split(" "),
		String(rate),
		"-i",
		all,
		..."-codec:a libmp3lame -b:a 160k".split(" "),
		join(out, "mix.mp3"),
	],
	{ stderr: "inherit" },
);
if (await encode.exited) throw new Error("聴くための音を作れません");
await rm(all, { force: true });
