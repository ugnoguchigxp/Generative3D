/** Mouth opening measured from an isolated voice. One base-36 digit every 20 ms fits in a film's take list. */
import { voiceShapes, mouthAt, stepsPerSecond as RATE } from "./articulation";
const STEPS = 35;

export function voiceLevels(
	channels: readonly Float32Array[],
	sampleRate: number,
) {
	const length = channels[0]?.length ?? 0;
	const count = Math.ceil((length * RATE * 2) / sampleRate);
	const rms = new Float32Array(count);
	let peak = 0;
	// Ten-millisecond windows. Combine powers so opposite phases cannot cancel a voice.
	for (let i = 0, from = 0; i < count; i++) {
		const to = Math.min(
			length,
			Math.round(((i + 1) * sampleRate) / (RATE * 2)),
		);
		let power = 0;
		for (const channel of channels)
			for (let j = from; j < to; j++) power += channel[j]! ** 2;
		rms[i] = Math.sqrt(power / (Math.max(1, to - from) * channels.length));
		peak = Math.max(peak, rms[i]!);
		from = to;
	}
	// Ignore the floor below -40 dB relative to this line. Compress the rest for softer syllables.
	const loud = rms.map((v) => Math.sqrt(Math.max(0, v / (peak || 1) - 0.01)));
	let levels = "";
	for (let i = 0; i < count; i += 2) {
		// A symmetric taper starts the lips moving just before the sound without shifting its peaks.
		let sum = 0;
		for (let j = 0; j < 4; j++)
			sum += (4 - j) * ((loud[i - j - 1] ?? 0) + (loud[i + j] ?? 0));
		levels += Math.round((STEPS * sum) / 20).toString(36);
	}
	return levels;
}

/** Both measurements share one timeline, including leading and trailing rests. */
export function voiceMotion(
	channels: readonly Float32Array[],
	sampleRate: number,
) {
	const levels = voiceLevels(channels, sampleRate);
	return { levels, shapes: voiceShapes(channels, sampleRate, levels.length) };
}

/** Seconds since they began, duration, and, for a measured voice, mouth opening from 0 to 1. */
export type Speech = {
	since: number;
	long: number;
	strength?: number;
	mouth?: ReturnType<typeof mouthAt>;
};

/** Keep the timing of the whole line for gestures, including during rests. */
export function speechAt(
	since: number,
	long: number,
	levels?: string,
	shapes?: string,
): Speech {
	if (levels === undefined) return { since, long };
	const at = since * RATE;
	const i = Math.floor(at);
	const read = (n: number) => parseInt(levels[n] ?? "0", 36) / STEPS;
	const strength =
		since < 0 || since >= long
			? 0
			: read(i) * (i + 1 - at) + read(i + 1) * (at - i);
	return {
		since,
		long,
		strength,
		...(shapes && { mouth: mouthAt(shapes, at) }),
	};
}
