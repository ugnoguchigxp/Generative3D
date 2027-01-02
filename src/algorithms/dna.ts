/** DNA double helix and genome windows for illustrations. Distances are those of the model, in metres. */
import { counted, placed, positive, seeded, within } from "./limits";
import { randomOf } from "./random";

export const mate = { A: "T", T: "A", G: "C", C: "G" } as const;
export type Base = keyof typeof mate;

export type WindowOfDna = {
	/** A supplied strand, or a made-up one indexed by seed and position. */
	sequence?: string;
	/** Zero-based position in the strand, including for a made-up one. */
	start?: number;
	count?: number;
};

/** Only the letters in frame are made, even when the view starts billions of letters in. */
export function genome(
	{
		sequence,
		start = 0,
		count = typeof sequence === "string" ? sequence.length - start : 24,
	}: WindowOfDna,
	seed: number,
) {
	seeded(seed);
	counted("start", start, 0, Number.MAX_SAFE_INTEGER);
	counted("count", count, 1, 16384);
	counted("last position", start + (count - 1), start, Number.MAX_SAFE_INTEGER);
	if (sequence !== undefined) {
		if (typeof sequence !== "string" || start + count > sequence.length)
			throw new RangeError("sequence must cover the requested window");
		const text = sequence.slice(start, start + count);
		if (/[^ACGT]/.test(text))
			throw new RangeError("sequence uses A, C, G and T");
		return text.split("") as Base[];
	}
	return Array.from({ length: count }, (_, i) => {
		const index = start + i;
		const pick = randomOf(seed, Math.floor(index / 2 ** 32), index)();
		return "ACGT"[Math.floor(pick * 4)] as Base;
	});
}

export type DnaSize = WindowOfDna & {
	radius?: number;
	span?: number;
	pairsPerTurn?: number;
};
export type DnaPose = {
	/** Radians about +x at the centre. */
	angle?: number;
	/** From a flat ladder to a right-handed helix. */
	twist?: number;
	/** Separation of the half rungs in metres. */
	open?: number;
};
type Point = readonly [number, number, number];

/** The first strand reads left to right. The other is shown opposite it, in the same screen order. */
export function dna(values: DnaSize, seed: number) {
	const bases = genome(values, seed);
	const {
		radius = 0.3,
		span = (bases.length - 1) * radius * 0.34,
		pairsPerTurn = 10.5,
	} = values;
	counted("pairs", bases.length, 2, 512);
	positive("radius", radius);
	positive("span", span);
	within("pairsPerTurn", pairsPerTurn, 4, 100);
	function at({ angle = 0, twist = 1, open = 0 }: DnaPose = {}) {
		placed("angle", angle);
		within("twist", twist, 0, 1);
		within("open", open, 0, 1e9);
		return [0, 1].map((side) =>
			bases.map((base, i) => {
				const a =
					angle +
					side * Math.PI +
					(twist * (i - (bases.length - 1) / 2) * 2 * Math.PI) / pairsPerTurn;
				const x = span * (i / (bases.length - 1) - 0.5);
				const point = (part: number): Point => [
					x,
					(radius * part + open / 2) * Math.cos(a),
					(radius * part + open / 2) * Math.sin(a),
				];
				return {
					base: side ? mate[base] : base,
					rail: point(1),
					bead: point(0.43),
					tip: point(0),
				};
			}),
		);
	}
	return { bases, radius, span, at };
}
