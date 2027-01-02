/** The boards of a frontier town, with words on them that one can read. */
import type { SignPut } from "../../algorithms/frontier";
import {
	bar,
	board,
	type Built,
	type Frame,
	type Of,
	type P,
	quad,
	sheet,
	within,
} from "../../algorithms/house/pieces";
import { typeset } from "../../things/kit/typeset";

/** How far a letter's edge may be off, in parts of how high it is: nobody comes nearer than some metres. */
const ROUGH = 0.012;
/** Metres that a board stands out of the wall, and the letters out of that: less, and from afar one could not tell which is before. */
const [THICK, OUT] = [0.05, 0.014] as const;

/** An outline with the fewest corners that are not off by more than `by`. */
function plainer(ring: readonly P[], by: number): P[] {
	const between = (a: number, b: number): P[] => {
		const [p, q] = [ring[a]!, ring[b % ring.length]!];
		const [dx, dy] = [q[0] - p[0], q[1] - p[1]];
		const long = Math.hypot(dx, dy);
		let [most, far] = [by, -1];
		for (let i = a + 1; i < b; i++) {
			const [ex, ey] = [ring[i]![0] - p[0], ring[i]![1] - p[1]];
			const off = long
				? Math.abs(ex * dy - ey * dx) / long
				: Math.hypot(ex, ey);
			if (off > most) [most, far] = [off, i];
		}
		return far < 0 ? [p] : [...between(a, far), ...between(far, b)];
	};
	// (From one corner to the one that is furthest from it, and back.)
	const [x, y] = ring[0]!;
	const far = ring.reduce(
		(best, p, i) =>
			Math.hypot(p[0] - x, p[1] - y) >
			Math.hypot(ring[best]![0] - x, ring[best]![1] - y)
				? i
				: best,
		0,
	);
	return [...between(0, far), ...between(far, ring.length)];
}
type Letters = { shapes: (readonly P[])[][]; wide: number };
const known = new Map<string, Letters>();
/** The words as flat shapes, each an outline and its holes, in parts of how high a capital is, with their middle over 0. */
function lettersOf(words: string): Letters {
	const before = known.get(words);
	if (before) return before;
	const { drawings } = typeset({
		words,
		font: "heavy-serif",
		weight: 0,
		slant: 0,
		stretch: 1,
		spacing: 0.05,
		rows: 1,
		align: "middle",
		curve: 0,
	});
	const shapes = drawings.map((rings) =>
		rings
			.map((ring) => plainer(ring, ROUGH))
			.filter(({ length }) => length > 2),
	);
	const wide = 2 * Math.max(...shapes.flat(2).map(([x]) => Math.abs(x)));
	const made = { shapes, wide };
	known.set(words, made);
	return made;
}

/** One board in the frame of its house. */
export function signOn(out: Built, house: Frame, sign: SignPut, seed: number) {
	const { words, at, turn, wide, high, look, both, bare } = sign;
	const [w, h] = [wide / 2, high / 2];
	const back = both ? -THICK / 2 : 0;
	const paint: Of = { stuff: "paint", tint: look.board, seed: seed % 256 };
	const ink: Of = { stuff: "paint", tint: look.ink, seed: 3 };
	const f = within(house, at, turn);
	if (!bare)
		board(out, f, [-w, -h, back], [w, h, back + THICK], paint, {
			but: both ? "" : "b",
		});
	const { shapes, wide: long } = lettersOf(words);
	const letters = Math.min(sign.letters, (wide - (bare ? 0 : 0.16)) / long);
	const sides = both ? [f, within(house, at, turn + Math.PI)] : [f];
	for (const own of sides) {
		const z = bare ? 0 : back + THICK + OUT;
		for (const rings of shapes) {
			const [outline, ...holes] = rings.map((ring) =>
				ring.map(([x, y]): P => [x * letters, (y - 0.5) * letters]),
			);
			if (outline) sheet(out, own, outline, holes, z, ink);
		}
		if (bare) continue;
		// A line along its edge.
		const [a, b, thin] = [w - 0.045 * high, h - 0.07 * high, 0.022 * high];
		for (const [x0, x1, y0, y1] of [
			[-a, a, b - thin, b],
			[-a, a, -b, -b + thin],
			[-a, -a + thin, -b, b],
			[a - thin, a, -b, b],
		] as const)
			quad(
				out,
				own,
				[
					[x0, y0, z],
					[x1, y0, z],
					[x1, y1, z],
					[x0, y1, z],
				],
				ink,
			);
	}
	if (both)
		for (const x of [-w * 0.7, w * 0.7])
			bar(
				out,
				f,
				[x, h, 0],
				[x, h + 0.14, 0],
				0.018,
				0.018,
				{
					stuff: "iron",
					tint: [0.2, 0.19, 0.18],
				},
				[0, 0, 1],
			);
}
