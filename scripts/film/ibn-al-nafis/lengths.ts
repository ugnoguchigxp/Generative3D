/** 録った声の、前後の無音を切った長さと口の開きを、作品の lengths.json に書く。尺は、ここから決まる。 */
import { join } from "node:path";
import { voiceMotion } from "../../../src/play/speech";
import { heardIn } from "../../sound/cut";
import { lines, work } from "./voices";

export const hz = 48000;
export const sample = (seconds: number) => Math.round(hz * seconds);
export async function read(file: string, channels = 2) {
	const p = Bun.spawn(
		[
			"ffmpeg",
			"-nostdin",
			"-loglevel",
			"error",
			"-i",
			file,
			"-ac",
			String(channels),
			"-ar",
			String(hz),
			"-f",
			"f32le",
			"-",
		],
		{
			stdout: "pipe",
			stderr: "inherit",
		},
	);
	const data = new Float32Array(await new Response(p.stdout).arrayBuffer());
	if ((await p.exited) || !data.length) throw Error(file);
	return data;
}
export const takes = new Map<string, Float32Array>();
const lengths: Record<
	string,
	{ seconds: number; levels?: string; shapes?: string }
> = {};
for (const { id, file, who } of lines) {
	const pcm = await read(file, 1);
	const { from, to, peak } = heardIn(
		pcm.filter((_, i) => i % 2 === 0),
		45,
	);
	if (peak < -40 || to <= from) throw Error(`無音 ${id}`);
	const v = pcm.subarray(sample(Math.max(0, from - 0.072)), sample(to + 0.106));
	lengths[id] = {
		seconds: Math.round((v.length / hz) * 1000) / 1000,
		...(who !== "語り" && voiceMotion([v], hz)),
	};
	takes.set(id, v);
}
const ledger = join(work, "lengths.json");
await Bun.write(ledger, `${JSON.stringify(lengths, null, "\t")}\n`);
if (
	await Bun.spawn([process.execPath, "fmt", ledger], { stdout: "ignore" })
		.exited
)
	throw Error("収録の長さを整形できません");
