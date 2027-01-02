/** What is left of walls when nobody has mended them: open to the sky, their tops broken off. */
import { type Frame, type P, quad, sheet, within } from "../house/pieces";
import { filled, lid, type Opening, type Work } from "../landmark/kit";
import { cut } from "../landmark/kit";
import { noise2 } from "../value-noise";
import { smooth } from "../vector";
import type { Look } from "./looks";

/** How high it still stands at a place along it, of so high: whole here, a gap there. */
function leftOf(high: number, seed: number) {
	return (x: number) => {
		const broad = noise2(x * 0.071 + 40, 3.5, seed);
		const fine = noise2(x * 0.62 + 90, 7.5, seed);
		return Math.max(
			1.1,
			high * (0.2 + 0.8 * smooth(0.18, 0.62, broad)) - fine * high * 0.13,
		);
	};
}
/** A wall along x with its outer face at z = 0. */
export function brokenWall(
	work: Work,
	f: Frame,
	[x0, x1]: P,
	high: number,
	thick: number,
	deep: number,
	seed: number,
	{ wall, plain }: Look,
	openings: readonly Opening[] = [],
) {
	const { out, detail } = work;
	if (x1 - x0 < 0.5) return;
	const many = Math.max(2, Math.round((x1 - x0) / 1.3));
	const left = leftOf(high, seed);
	const top = Array.from({ length: many + 1 }, (_, k): P => {
		const x = x0 + ((x1 - x0) * k) / many;
		return [x, left(x)];
	});
	const under = (it: Opening) =>
		top.every(
			([x, y]) =>
				Math.abs(x - it.x) > it.wide / 2 + 1.5 ||
				y > it.y + it.high + it.wide * 0.6,
		);
	const own = openings
		.filter(under)
		.map((it): Opening => ({ ...it, deep: thick, fill: "none" }));
	const face = [[x0, -deep], [x1, -deep], ...top.toReversed()] as P[];
	sheet(out, f, ...cut(face, own, detail), 0, wall);
	for (const it of own) filled(work, f, it, wall);
	// (Seen from the yard, left is right.)
	const back = within(f, [0, 0, -thick], Math.PI);
	const mirrored = face.map(([x, y]): P => [-x, y]).reverse();
	sheet(
		out,
		back,
		...cut(
			mirrored,
			own.map((it) => ({ ...it, x: -it.x })),
			detail,
		),
		0,
		wall,
	);
	top.forEach(([a, y], k) => {
		const next = top[k + 1];
		if (next)
			quad(
				out,
				f,
				[
					[a, y, 0],
					[next[0], next[1], 0],
					[next[0], next[1], -thick],
					[a, y, -thick],
				],
				plain,
			);
	});
	for (const [x, y, s] of [
		[...top[0]!, -1],
		[...top.at(-1)!, 1],
	] as const)
		quad(
			out,
			f,
			s > 0
				? [
						[x, -deep, 0],
						[x, -deep, -thick],
						[x, y, -thick],
						[x, y, 0],
					]
				: [
						[x, -deep, -thick],
						[x, -deep, 0],
						[x, y, 0],
						[x, y, -thick],
					],
			wall,
		);
}
/** A tower with nothing in it: `sides` of it, standing as high as each still does. */
export function brokenTower(
	{ out }: Work,
	f: Frame,
	{
		r,
		high,
		deep,
		round,
		lean,
	}: { r: number; high: number; deep: number; round: boolean; lean: number },
	seed: number,
	{ wall, plain }: Look,
) {
	const each = round ? 1 : 6;
	const sides = round ? 22 : 4 * each;
	const thick = Math.min(1.7, r * 0.38);
	const ring = (by: number) =>
		Array.from({ length: sides }, (_, k): P => {
			if (round) {
				const a = (k / sides) * Math.PI * 2;
				return [Math.sin(a) * by, Math.cos(a) * by];
			}
			const corner = [
				[-by, by],
				[by, by],
				[by, -by],
				[-by, -by],
			] as const;
			const [a, b] = [
				corner[Math.floor(k / each)]!,
				corner[(Math.floor(k / each) + 1) % 4]!,
			];
			const t = (k % each) / each;
			return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
		});
	const left = leftOf(high, seed);
	// (Once round, it comes back to where it began.)
	const tops = Array.from({ length: sides }, (_, k) => {
		const t = k / sides;
		const blend = smooth(0.7, 1, t);
		return left(t * 40) * (1 - blend) + left((t - 1) * 40) * blend;
	});
	const [foot, outer, inner] = [ring(r * (1 + lean)), ring(r), ring(r - thick)];
	const low = Math.min(2.4, high * 0.2);
	for (let k = 0; k < sides; k++) {
		const n = (k + 1) % sides;
		const at = ([x, z]: P, y: number) => [x, y, z] as const;
		const [y0, y1] = [Math.max(low, tops[k]!), Math.max(low, tops[n]!)];
		const from: P = [(k * 2 * Math.PI * r) / sides, 0];
		quad(
			out,
			f,
			[
				at(foot[k]!, -deep),
				at(foot[n]!, -deep),
				at(foot[n]!, 0),
				at(foot[k]!, 0),
			],
			wall,
			{ from },
		);
		quad(
			out,
			f,
			[
				at(foot[k]!, 0),
				at(foot[n]!, 0),
				at(outer[n]!, low),
				at(outer[k]!, low),
			],
			wall,
			{ from },
		);
		quad(
			out,
			f,
			[
				at(outer[k]!, low),
				at(outer[n]!, low),
				at(outer[n]!, y1),
				at(outer[k]!, y0),
			],
			wall,
			{ from: [from[0], low] },
		);
		quad(
			out,
			f,
			[
				at(inner[n]!, 0),
				at(inner[k]!, 0),
				at(inner[k]!, y0),
				at(inner[n]!, y1),
			],
			wall,
			{ from, open: [0.55, 0.55, 1, 1] },
		);
		quad(
			out,
			f,
			[
				at(outer[k]!, y0),
				at(outer[n]!, y1),
				at(inner[n]!, y1),
				at(inner[k]!, y0),
			],
			plain,
		);
	}
	lid(
		out,
		f,
		inner,
		0.15,
		{ stuff: "earth", tint: [0.4, 0.38, 0.29] },
		true,
		0.6,
	);
}
