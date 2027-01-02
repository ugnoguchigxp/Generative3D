/**
 * A prop that is several shapes that there are already (./pieces.ts), asked for by what it is or holds. Nobody moves it: it
 * is there for a place to be known by, as a shop is by its shelves. Numbers alone; ./made-drawn.ts draws it.
 */
import { randomOf } from "../algorithms/random";
import { mended, understood, type WordedValues } from "../algorithms/values";
import { clamp, type V } from "../algorithms/vector";
import type { Face, Making, Spot } from "../things/kit/thing";
import { thing } from "../things/kit/thing";
import { onStage, type Staged } from "./made";
import { type Piece, roomIn, sizeOf } from "./pieces";

type Asked = Readonly<Record<string, unknown>>;
/** What is made of them: `top`: where something may be laid on it; `faces`: what is to be read on it. */
export type Gathered = {
	pieces: readonly Piece[];
	top?: Spot;
	faces?: readonly Face[];
};

/** `hung`: metres from the floor to the foot of what hangs on a wall, as it is asked for. */
export function gathered<const T extends WordedValues>({
	means,
	values,
	make,
	hung,
}: {
	means: string;
	values: T;
	make(asked: Record<keyof T, never>, chance: () => number): Gathered;
	hung?: (asked: Record<keyof T, never>) => number;
}): Staged {
	const askedFor = (asked: Asked = {}) =>
		understood(values, mended(values, asked) as never) as Record<
			keyof T,
			never
		>;
	// (The same is asked for to be measured and to be drawn: it is put together as often as that.)
	const of = (asked: Asked = {}) => {
		const own = askedFor(asked);
		return make(own, randomOf(seedOf(JSON.stringify(own))));
	};
	const all: Making = Object.assign(
		(asked: Asked = {}) => {
			const { pieces, top, faces } = of(asked);
			return thing({
				means,
				values: {},
				make: () => ({
					parts: roomIn(pieces),
					...(top && { spots: { top } }),
					...(faces && { faces }),
				}),
			})();
		},
		{ means, values },
	);
	return Object.assign(onStage(all, { stands: true }), {
		pieces: (asked?: Asked) => of(asked).pieces,
		...(hung && { hung: (asked?: Asked) => hung(askedFor(asked)) }),
	});
}
/** What is asked for the same way is the same each time, and what is asked for otherwise is filled otherwise. */
const seedOf = (words: string) =>
	[...words].reduce((sum, it) => (sum * 31 + it.charCodeAt(0)) % 1e9, 7);

/** One of several that lie in a row: `many`: so many alike beside each other, at the most. */
export type Ware = Omit<Piece, "at"> & { many?: number };
/** Metres between two things in a row, and how far one is turned away from straight, in degrees. */
const APART = 0.012;
const ASKEW = 5;
/** Things side by side from one place to another, as high as there is room for; what stands at the back wall of it is straight, and `full` is how much of it is taken. */
export function along(
	wares: readonly Ware[],
	{
		from,
		to,
		foot,
		front,
		clear,
		deep,
	}: Record<"from" | "to" | "foot" | "front" | "clear" | "deep", number>,
	chance: () => number,
	full = 0.9,
): Piece[] {
	const fit = wares
		.map((ware) => ({ ware, size: sizeOf(ware) }))
		.filter(({ size: [, high, far] }) => high < clear - 0.01 && far <= deep);
	const out: Piece[] = [];
	let x = from;
	let last: Ware | undefined;
	while (fit.length) {
		const some = fit.filter(
			({ ware, size }) =>
				x + size[0] <= to && (fit.length < 2 || ware !== last),
		);
		if (!some.length) break;
		const { ware, size } = some[Math.floor(chance() * some.length)]!;
		last = ware;
		const { many = 1, ...piece } = ware;
		if (chance() > full) {
			x += size[0] * (0.6 + chance());
			continue;
		}
		const room = Math.floor((to - x) / (size[0] + APART));
		const here = clamp(Math.ceil(many * (0.5 + chance() * 0.5)), 1, room || 1);
		for (let i = 0; i < here; i++) {
			const at: V = [x + size[0] / 2, foot, front - size[2] / 2 - 0.02];
			const turn =
				(piece.turn ?? 0) + (piece.up ? 0 : (chance() - 0.5) * ASKEW);
			out.push({ ...piece, at, turn });
			x += size[0] + (piece.up ? 0.003 : APART);
		}
		x += 0.02 * chance();
	}
	return out;
}
