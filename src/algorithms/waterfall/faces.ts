import { noise2 } from "../value-noise";
import { smooth } from "../vector";
import type { Face } from "./drop";
import type { WaterfallForm } from "./kinds";
import type { Along } from "./line";
import { TREAD } from "./limits";

/** Fallen rock lies as steep as this: metres out for each metre up. */
const LIES = 1.35;

/** How far what falls has spread to each side of where it left the lip, once it is `down` metres lower: little at first. */
export const fanned = (
	{ fan, high }: Pick<WaterfallForm, "fan" | "high">,
	down: number,
) => (0.5 * fan * Math.max(0, down) ** 2) / high;

/** How much of its steps the cliff still has `off` metres beyond the end of the lip: along its banks they run out into a plain wall. */
function stepsAt(form: WaterfallForm, off: number) {
	const from = fanned(form, form.high) + form.high * 0.06;
	const out = form.ledges.reduce((sum, [, wide]) => sum + wide, 0);
	return 1 - smooth(from, from + Math.max(form.high * 0.4, out * 0.6), off);
}

/**
 * The face of the cliff at one place of its edge, from the side: corners from its top down to the pool, two for each step.
 * Water and rock both go by it. `off`: metres beyond the end of the lip; `top`: how high the rock is there. `where`: the place so far down, for water that spreads to both sides on its way.
 */
export function faceAt(
	form: WaterfallForm,
	it: Pick<Along, "x" | "z">,
	off = 0,
	top = form.high,
	where: (down: number) => Pick<Along, "x" | "z"> = () => it,
): Face {
	const { high, ledges, lean, talus, uneven } = form;
	const there = ledges.length ? stepsAt(form, off) : 1;
	const wave = high * 0.16 + 0.4;
	const moved = (use: number, down: number) => {
		const { x, z } = where(down);
		return (
			uneven * (2 * noise2(x / wave + 31 * use, z / wave + 17 * use, 57) - 1)
		);
	};
	const face: [number, number][] = [[0, top]];
	const put = (out: number, y: number) =>
		face.push([out, Math.max(0, Math.min(y, face.at(-1)![1]))]);
	// (As it would be if all steps were as they are asked for: so none is moved further than the next.)
	let [out, y] = [0, high];
	ledges.forEach(([drop, wide, slide = lean], k) => {
		const next = ledges[k + 1]?.[0] ?? Math.max(0, y - drop - talus);
		const own =
			y -
			drop +
			0.42 * Math.min(drop, next) * moved(2 * k + 1, high - y + drop);
		const goes = wide * there * (1 + 0.75 * moved(2 * k + 2, high - y + drop));
		out += drop * (lean + (slide - lean) * there);
		put(out, own);
		put(out + goes, own - goes * TREAD);
		out += goes;
		y -= drop + wide * TREAD;
	});
	const low = face.at(-1)![1];
	const heap = Math.min(talus, low);
	put(out + lean * (low - heap), heap);
	if (talus > 0) put(face.at(-1)![0] + LIES * heap, 0);
	return face;
}

/** What of a face lies under `y`. */
export function under(face: Face, y: number): Face {
	const k = Math.max(
		0,
		face.findLastIndex((corner) => corner[1] >= y),
	);
	const [a, b] = [face[k]!, face[k + 1] ?? face[k]!];
	const t = (a[1] - y) / (a[1] - b[1] || 1);
	return [
		[a[0] + (b[0] - a[0]) * Math.min(1, Math.max(0, t)), y],
		...face.slice(k + 1),
	];
}

/** How far out a face stands at `y`: as it does at its ends over the one and under the other. */
export function outAt(face: Face, y: number) {
	const k = face.findIndex((corner) => corner[1] < y);
	if (k === 0) return face[0]![0];
	if (k < 0) return face.at(-1)![0];
	const [a, b] = [face[k - 1]!, face[k]!];
	return a[0] + ((b[0] - a[0]) * (a[1] - y)) / (a[1] - b[1] || 1);
}
