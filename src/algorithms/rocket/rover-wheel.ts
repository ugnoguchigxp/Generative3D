/**
 * The wheel of Curiosity: a drum of aluminium as thin as a card, nineteen ribs round it, and rows of square holes that
 * print dots and dashes on the ground. The axle lies along x; an angle of 0 is up, and it grows toward +z, so that a
 * wheel that rolls toward +z turns by more. In metres.
 */
import type { Flat, Solid, V } from "../solid";
import { quad, tau, type Kit } from "./kit";

export const wheelForm = {
	/** Out to the tops of the ribs, and to the skin. */
	round: 0.25,
	skin: 0.2425,
	wide: 0.4,
	ribs: 19,
} as const;
const half = wheelForm.wide / 2;
/** The last four ribs are straight: between them are the rows of holes. */
const straight = 15;

export const onWheel = (x: number, angle: number, r: number): V => [
	x,
	r * Math.cos(angle),
	r * Math.sin(angle),
];
/** Where the middle of a rib is. The first one is at the foot of a wheel that stands still. */
export const ribAngle = (rib: number) => Math.PI + (tau * rib) / wheelForm.ribs;

const zigzag: readonly Flat[] = [
	[-1, 0.012],
	[-0.6, 0.095],
	[-0.42, -0.085],
	[0.12, 0.085],
	[0.3, -0.09],
	[0.78, 0.07],
	[1, -0.02],
];
/** A rib from edge to edge: metres along the axle, and radians round the wheel. */
export const ribLine = (rib: number): Flat[] => {
	const middle = ribAngle(rib);
	return rib >= straight
		? [-1, -0.33, 0.33, 1].map((x) => [x * half, middle])
		: zigzag.map(([x, off]) => [x * half, middle + off]);
};

/** The letters that it prints in Morse code: the maker's. */
const letters = [".---", ".--.", ".-.."] as const;
const [dot, dash, between] = [0.022, 0.055, 0.03];
/** The holes that are there from the first, each from x to x and from angle to angle. */
export const marks = letters.flatMap((letter, row) => {
	const signs = Array.from(letter, (sign) => (sign === "." ? dot : dash));
	const long =
		signs.reduce((sum, it) => sum + it) + between * (signs.length - 1);
	const middle = ribAngle(straight + row) + tau / wheelForm.ribs / 2;
	const high = 0.027 / wheelForm.skin / 2;
	let x = -long / 2;
	return signs.map((wide) => {
		const mark = {
			x: [x, x + wide] as const,
			angle: [middle - high, middle + high] as const,
		};
		x += wide + between;
		return mark;
	});
});

/** A rib along a line of its own, standing on the skin. */
export function putRib(
	out: Solid,
	line: readonly Flat[],
	{ wide = 0.0095, top = 0.0055, low = 0, tall = 0 } = {},
) {
	const [r0, r1] = [wheelForm.skin - 0.002 - low, wheelForm.round - low + tall];
	const cut = line.map(([x, angle]) => {
		const side = (r: number, w: number) =>
			onWheel(x, angle + w / wheelForm.skin / 2, r);
		return [side(r0, -wide), side(r1, -top), side(r1, top), side(r0, wide)];
	});
	for (let i = 1; i < cut.length; i++)
		for (let j = 0; j < 3; j++)
			quad(
				out,
				cut[i - 1]![j]!,
				cut[i - 1]![j + 1]!,
				cut[i]![j + 1]!,
				cut[i]![j]!,
			);
	const [first, last] = [cut[0]!, cut.at(-1)!];
	quad(out, first[3]!, first[2]!, first[1]!, first[0]!);
	quad(out, last[0]!, last[1]!, last[2]!, last[3]!);
}

/** The drum with its holes, seen from outside and from inside. */
export function putDrum(outside: Solid, inside: Solid, steps: number) {
	const xs = [
		...new Set([-half, half, ...marks.flatMap(({ x }) => [...x])]),
	].toSorted((a, b) => a - b);
	const rows = [...new Set(marks.map(({ angle }) => angle))];
	const edges = [
		...Array.from({ length: steps }, (_, i) => (tau * i) / steps + Math.PI),
		...marks.flatMap(({ angle }) => [...angle]),
	];
	const angles = [...new Set(edges)].toSorted((a, b) => a - b);
	angles.push(angles[0]! + tau);
	for (let i = 1; i < angles.length; i++) {
		const [a, b] = [angles[i - 1]!, angles[i]!];
		if (b - a < 1e-9) continue;
		const middle = (a + b) / 2;
		const holed = rows.some(([from, to]) => middle > from && middle < to);
		const cuts = holed ? xs : [-half, half];
		for (let j = 1; j < cuts.length; j++) {
			const [x0, x1] = [cuts[j - 1]!, cuts[j]!];
			const at = (x0 + x1) / 2;
			if (
				marks.some(
					({ x, angle }) =>
						at > x[0] && at < x[1] && middle > angle[0] && middle < angle[1],
				)
			)
				continue;
			for (const [out, r, turned] of [
				[outside, wheelForm.skin, false],
				[inside, wheelForm.skin - 0.003, true],
			] as const) {
				const p = [
					onWheel(x0, a, r),
					onWheel(x0, b, r),
					onWheel(x1, b, r),
					onWheel(x1, a, r),
				] as const;
				if (turned) quad(out, p[3], p[2], p[1], p[0]);
				else quad(out, p[0], p[1], p[2], p[3]);
			}
		}
	}
	// A rim at either edge closes the gap between the two.
	const [low, high] = [wheelForm.skin - 0.012, wheelForm.skin + 0.0035];
	for (const x of [-half, half])
		for (let i = 0; i < steps; i++) {
			const [a, b] = [(tau * i) / steps, (tau * (i + 1)) / steps];
			const [p, q] = x > 0 ? [a, b] : [b, a];
			quad(
				outside,
				onWheel(x, p, low),
				onWheel(x, p, high),
				onWheel(x, q, high),
				onWheel(x, q, low),
			);
		}
}

/** Motor and springs, that hold the drum from the middle. The motor sticks out on the side of -x. */
export function putHub(
	k: Kit,
	pipe: (k: Kit, points: V[], width: number) => void,
) {
	for (let i = 0; i < 6; i++) {
		const a = (tau * i) / 6;
		pipe(
			k,
			[
				onWheel(0.055, a, 0.055),
				onWheel(0.075, a + 0.3, 0.1),
				onWheel(0.078, a + 0.52, 0.165),
				onWheel(0.05, a + 0.5, 0.239),
			],
			0.021,
		);
		if (k.detail)
			k.rod(
				"bright",
				onWheel(0.092, a, 0.046),
				onWheel(0.102, a, 0.046),
				0.012,
			);
	}
	k.rod("dark", [-0.17, 0, 0], [0.075, 0, 0], 0.15);
	k.rod("alloy", [0.065, 0, 0], [0.095, 0, 0], 0.125);
	k.rod("tile", [0.094, 0, 0], [0.106, 0, 0], 0.068);
}
