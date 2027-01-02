/** Two mouth morphs (open, rounded) and the horizontal stretch of the lips.
 * These are visible shapes, not a transcription. In particular, several
 * consonants share the closed or the narrow shape. */
const poses: Record<string, readonly [number, number, number]> = {
	a: [1, 0, 0],
	i: [0.56, 0.12, 0.34],
	// U keeps the jaw nearly still. O opens vertically inside rounded corners.
	u: [0.02, 0.68, -0.09],
	e: [0.78, 0.08, 0.25],
	o: [0.54, 0.46, -0.14],
	m: [0, 0, 0],
	s: [0.28, 0.12, 0.32],
};

const rate = 8000;
const size = 256;
const taper = Float32Array.from(
	{ length: size },
	(_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / size),
);
// Goertzel bins 62.5 Hz apart. The taper spreads a harmonic over adjacent bins.
const bins = Float32Array.from(
	{ length: 60 },
	(_, i) => 2 * Math.cos((2 * Math.PI * (i + 2) * 2) / size),
);

function shape(frame: Float32Array) {
	let low = 0,
		mid = 0,
		open = 0,
		back = 0,
		front = 0,
		air = 0;
	for (let k = 0; k < bins.length; k++) {
		const c = bins[k]!;
		let p = 0,
			q = 0;
		for (let j = 0; j < size; j++) {
			const v = frame[j]! + c * p - q;
			q = p;
			p = v;
		}
		const power = p * p + q * q - c * p * q;
		const hz = ((k + 2) * rate * 2) / size;
		if (hz < 375) low += power;
		else if (hz < 625) mid += power;
		else if (hz < 938) open += power;
		else if (hz < 1563) back += power;
		else if (hz < 3000) front += power;
		else air += power;
	}
	// Sibilants, then a muffled closure. The two broad resonance regions
	// left over tell us how far to open the jaw and whether to spread the lips.
	if (air > 0.42 * (low + mid + open + back + front)) return "s";
	if (mid + open + back + front + air <= 0.014 * low) return "m";
	if (open > 0.68 * mid && open > 0.08 * low && open > 0.55 * front) return "a";
	if (front > 0.48 * back && front > 0.06 * (mid + open + low))
		return mid + open > 0.48 * low ? "e" : "i";
	return mid + open > 0.45 * low ? "o" : "u";
}

/** Centre each 32 ms window on the corresponding loudness sample. Use
 * the stronger channel of a stereo voice, even if the two cancel in mono. */
export function voiceShapes(
	channels: readonly Float32Array[],
	sampleRate: number,
	steps: number,
) {
	const length = channels[0]?.length ?? 0;
	if (!length) return "";
	let voice = channels[0]!;
	let best = -1;
	for (const channel of channels) {
		let total = 0;
		for (const v of channel) total += v * v;
		if (total > best) {
			voice = channel;
			best = total;
		}
	}
	const samples = new Float32Array(Math.ceil((length * rate) / sampleRate));
	for (let i = 0; i < samples.length; i++) {
		const from = Math.floor((i * sampleRate) / rate);
		const to = Math.min(
			length,
			Math.max(from + 1, Math.floor(((i + 1) * sampleRate) / rate)),
		);
		let sum = 0;
		for (let j = from; j < to; j++) sum += voice[j]!;
		samples[i] = sum / (to - from);
	}
	const frame = new Float32Array(size);
	let shapes = "";
	for (let i = 0; i < steps; i++) {
		const from = Math.round((i * rate) / stepsPerSecond) - size / 2;
		for (let j = 0; j < size; j++)
			frame[j] = taper[j]! * (samples[from + j] ?? 0);
		shapes += shape(frame);
	}
	return shapes;
}

export const stepsPerSecond = 50;

/** Neighbouring shapes blend into each other without any history on seek. */
export function mouthAt(shapes: string, at: number) {
	const i = Math.floor(at),
		f = at - i;
	let ah = 0,
		oh = 0,
		spread = 0;
	for (let j = -1; j <= 2; j++) {
		const pose = poses[shapes[i + j] ?? "m"];
		if (!pose) continue;
		const amount =
			j === -1
				? 0.2 * (1 - f)
				: j === 0
					? 0.6 - 0.4 * f
					: j === 1
						? 0.2 + 0.4 * f
						: 0.2 * f;
		ah += amount * pose[0];
		oh += amount * pose[1];
		spread += amount * pose[2];
	}
	return { ah, oh, spread };
}
