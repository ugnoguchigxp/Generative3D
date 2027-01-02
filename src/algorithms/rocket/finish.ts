import { randomOf } from "../random";
import { circle, Kit, pi, quad, radial, tau, type Paint } from "./kit";
import type { Part } from "./types";

// Five columns per character, from the bottom of a cylinder towards its nose.
// The strips follow the curved skin and need no font or decal in the GLB.
const glyphs: Record<string, number[]> = {
	"0": [62, 81, 73, 69, 62],
	"1": [0, 66, 127, 64, 0],
	"2": [66, 97, 81, 73, 70],
	"3": [33, 65, 69, 75, 49],
	"4": [24, 20, 18, 127, 16],
	"5": [39, 69, 69, 69, 57],
	"6": [60, 74, 73, 73, 48],
	"7": [1, 113, 9, 5, 3],
	"8": [54, 73, 73, 73, 54],
	"9": [6, 73, 73, 41, 30],
	A: [126, 9, 9, 9, 126],
	B: [127, 73, 73, 73, 54],
	C: [62, 65, 65, 65, 34],
	D: [127, 65, 65, 34, 28],
	E: [127, 73, 73, 73, 65],
	F: [127, 9, 9, 9, 1],
	G: [62, 65, 73, 73, 122],
	H: [127, 8, 8, 8, 127],
	I: [0, 65, 127, 65, 0],
	J: [32, 64, 65, 63, 1],
	K: [127, 8, 20, 34, 65],
	L: [127, 64, 64, 64, 64],
	M: [127, 2, 12, 2, 127],
	N: [127, 4, 8, 16, 127],
	O: [62, 65, 65, 65, 62],
	P: [127, 9, 9, 9, 6],
	Q: [62, 65, 81, 33, 94],
	R: [127, 9, 25, 41, 70],
	S: [38, 73, 73, 73, 50],
	T: [1, 1, 127, 1, 1],
	U: [63, 64, 64, 64, 63],
	V: [31, 32, 64, 32, 31],
	W: [127, 32, 24, 32, 127],
	X: [99, 20, 8, 20, 99],
	Y: [7, 8, 112, 8, 7],
	Z: [97, 81, 73, 69, 67],
	"-": [8, 8, 8, 8, 8],
};
function stencil(k: Kit, r: number, h: number, text: string) {
	const step = Math.min(0.122 * r, (0.39 * h) / (text.length * 6)),
		y = h * 0.47 - ((6 * text.length - 1) * step) / 2;
	for (const a of [0, pi])
		for (const [i, ch] of [...text].entries()) {
			for (const [j, mask] of glyphs[ch]!.entries()) {
				const base = y + (i * 6 + j) * step;
				for (let row = 0; row < 7; row++) {
					if (!(mask & (1 << row))) continue;
					const from = row;
					while (row < 6 && mask & (1 << (row + 1))) row++;
					k.patch(
						"blue",
						1.011 * r,
						a + ((from - 3.5) * step) / r,
						a + ((row - 2.5) * step) / r,
						base,
						base + step,
					);
				}
			}
		}
}

// Successive stains extend up the skin with irregular feathered edges.
// Coverage and colour depend on service wear. The seed only changes the pattern.
function stains(
	k: Kit,
	r: number,
	h: number,
	wear: number,
	seed: number,
	metal: boolean,
) {
	const rng = randomOf(seed, 1830),
		n = k.sides * (metal ? 2 : 4);
	const tones: Paint[] = metal
		? ["heat", "oxide", "soot"]
		: [
				"patina",
				"haze",
				"dust",
				"smoke",
				"ash",
				"umber",
				"cinder",
				"char",
				"soot",
			];
	const top = wear * Math.min(0.47 * h, 5.8 * r),
		bottom = metal ? 0 : 0.074 * h;
	const rim = Array.from(
		{ length: n },
		(_, i) => 0.67 + 0.046 * Math.cos((i * tau * 5) / n) + rng() * 0.17,
	);
	for (const [j, paint] of tones.entries()) {
		const radius = r * (1.0025 + j * 0.00059);
		for (const [i, a] of circle(n).entries()) {
			const b = a + tau / n,
				reach = top * (1 - (0.84 * j) / (tones.length - 1));
			const u = bottom + reach * rim[i]!,
				v = bottom + reach * rim[(i + 1) % n]!;
			quad(
				k.get(paint),
				radial(radius, a, bottom),
				radial(radius, b, bottom),
				radial(radius, b, v),
				radial(radius, a, u),
				radial(1, (a + b) / 2),
			);
		}
	}
}

export function finishShell(
	k: Kit,
	p: Part,
	r: number,
	h: number,
	seed: number,
) {
	if (!k.detail) return;
	if (p.wear)
		stains(k, r, h, p.wear, seed, p.of === "ship" || p.style === "heavy");
	if (p.mark) stencil(k, r, h, p.mark);
}
