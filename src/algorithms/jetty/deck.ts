/** What one walks on: poles or beams from row to row, boards across them, and what holds the boards down. */
import { mix, type V } from "../vector";
import { beam, corner, tube, type Works } from "../works";
import { BEAM } from "./footing";
import type { Plan, Row } from "./index";
import { jettyStyles } from "./styles";

/** The top of the beams, on which all of this lies. */
const lies = (deck: number, thick: number) => deck - thick;

export function boarding(out: Works, plan: Plan) {
	const { style, deck, long, rows, at, wideAt, chance, worn } = plan;
	const [narrow, broad, thick] = jettyStyles[style].board;
	const place = (s: number, aside: number, y: number): V => {
		const [x, z] = at(Math.min(long, Math.max(0, s)), aside);
		return [x, y, z];
	};
	const under = lies(deck, thick);
	bearers(out, plan, under);

	// The boards, each as broad as its tree was, a finger apart.
	let s = 0.02;
	for (let k = 0; s < long - 0.05 && k < 20_000; k++) {
		const own = Math.min(mix(narrow, broad, chance(k, 31) ** 0.8), long - s);
		const wide = wideAt(s + own / 2);
		const gap =
			0.012 + 0.02 * chance(k, 32) + (style === "plain" ? 0 : 0.012 * worn);
		// One in many has gone soft, and been taken away, on a jetty nobody mends.
		const gone = worn > 0.75 && chance(k, 33) < 0.12 * (worn - 0.5) && s > 1;
		const middle = s + own / 2;
		if (!gone && own > 0.07) {
			const over = style === "plain" ? 0.015 : 0.09;
			const pieces: [number, number][] =
				wide > 5.2
					? [
							[-wide / 2 - over * chance(k, 34), mix(-0.4, 0.4, chance(k, 35))],
							[0, wide / 2 + over * chance(k, 36)],
						]
					: [
							[
								-wide / 2 - over * chance(k, 34),
								wide / 2 + over * chance(k, 36),
							],
						];
			if (pieces.length > 1) pieces[1]![0] = pieces[0]![1] + 0.02;
			for (const [n, [a, b]] of pieces.entries()) {
				const lift = (0.006 + 0.012 * worn) * (chance(k * 2 + n, 37) - 0.5) * 2;
				const askew = 0.03 * worn * (chance(k * 2 + n, 38) - 0.5);
				beam(
					out,
					place(middle - askew, a, deck - thick / 2 - lift * 0.4),
					place(middle + askew, b, deck - thick / 2 + lift * 0.4),
					[thick, own - gap],
					{
						stuff: "plank",
						seed: (k * 29 + n * 7) % 251,
						shade: 0.8 + 0.34 * chance(k * 2 + n, 39),
						rough: style === "plain" ? 0.002 : 0.008,
					},
				);
			}
		}
		s += own;
	}

	if (style !== "norse" && style !== "crib") return;
	// A lath along either edge, pegged through each board: what keeps them down when a sea lifts them.
	// (Two bays long, where it grows no broader in between.)
	for (const side of [-1, 1])
		for (let i = 1, next = 1; i < rows.length; i = next) {
			const a = rows[i - 1]!;
			const narrow = (k: number) => Math.min(rows[k - 1]!.wide, rows[k]!.wide);
			next = i + 1;
			if (next < rows.length && narrow(next) === narrow(i)) next++;
			const from = i === 1 ? 0.05 : a.along;
			const to = next === rows.length ? long - 0.05 : rows[next - 1]!.along;
			const off = narrow(i) / 2 - 0.17;
			beam(
				out,
				place(from, side * off, deck + 0.02),
				place(to, side * off, deck + 0.02),
				[0.045, 0.085],
				{ stuff: "plank", seed: i * 3 + side + 2, shade: 0.78, rough: 0.004 },
			);
			for (let t = from + 0.2; t < to; t += 0.6)
				peg(out, (dAlong, dAside) =>
					place(t + dAlong, side * off + dAside, deck + 0.046),
				);
		}
}

/** The head of a peg, cut off level with what it holds. */
function peg(out: Works, at: (along: number, aside: number) => V) {
	const half = 0.017;
	const own = [
		[-half, -half],
		[half, -half],
		[half, half],
		[-half, half],
	].map(([along, aside]) =>
		corner(
			out,
			at(along!, aside!),
			[0, 1, 0],
			{ stuff: "plank", seed: 3, shade: 0.35 },
			[along!, aside!],
		),
	) as [number, number, number, number];
	const [a, b, c, d] = own;
	out.index.push(a, c, b, a, d, c);
}

function bearers(out: Works, plan: Plan, under: number) {
	const { style, long, rows, at, chance, deck } = plan;
	const place = (s: number, aside: number, y: number): V => {
		const [x, z] = at(Math.min(long, Math.max(0, s)), aside);
		return [x, y, z];
	};
	const beamTop = deck - BEAM.under + 0.1;
	const room = under - beamTop;
	if (style === "norse" || style === "crib") {
		// Thin trunks as they grew, two bays long, the joints of one beside the middle of the next.
		const radius = Math.max(0.032, room / 2);
		const trunks = (own: readonly Row[], asides: readonly number[]) => {
			for (const [j, aside] of asides.entries())
				for (let i = j % 2; i < own.length - 1 + (j % 2); i += 2) {
					const from = Math.max(
						0.02,
						(own[Math.max(0, i - (j % 2 && i === 1 ? 1 : 0))]?.along ?? 0) -
							0.18,
					);
					const to = Math.min(long - 0.02, (own[i + 2]?.along ?? long) + 0.18);
					if (to - from < 0.3) continue;
					const k = j * 100 + i;
					const off = 0.05 * (chance(k, 41) - 0.5);
					tube(
						out,
						[
							[place(from, aside + off, beamTop + radius), radius * 1.1],
							[place(to, aside - off, beamTop + radius), radius * 0.86],
						],
						{
							stuff: "bark",
							seed: (k * 17) % 251,
							shade: 0.85,
							sides: 5,
							lump: 0.12,
							// (Between the two ends of a line each lies along the next.)
							ends: [i < 2, i + 2 >= own.length - 1],
						},
					);
				}
		};
		const least = Math.min(...rows.map((r) => r.wide));
		const many = Math.max(3, Math.round(least / 0.55) + 1);
		const reach = least / 2 - 0.16;
		trunks(
			rows,
			Array.from({ length: many }, (_, j) =>
				mix(-reach, reach, j / (many - 1)),
			),
		);
		// Under a broader head there are more of them, on either side.
		const head = rows.filter((r) => r.wide > least + 0.1);
		const further = (head[0]?.wide ?? least) / 2 - 0.16 - reach;
		const more = Math.ceil(further / 0.6);
		trunks(
			head,
			[-1, 1].flatMap((side) =>
				Array.from(
					{ length: more },
					(_, j) => side * (reach + (further * (j + 1)) / more),
				),
			),
		);
		return;
	}
	const tall = Math.max(0.05, room);
	for (let i = 1; i < rows.length; i++) {
		const [a, b] = [rows[i - 1]!, rows[i]!];
		const least = Math.min(a.wide, b.wide);
		const count =
			style === "plank" ? 2 : Math.max(3, Math.round(least / 1.6) + 1);
		for (let j = 0; j < count; j++) {
			const aside = mix(-least / 2 + 0.2, least / 2 - 0.2, j / (count - 1));
			beam(
				out,
				place(i === 1 ? 0.03 : a.along, aside, beamTop + tall / 2),
				place(
					i === rows.length - 1 ? long - 0.03 : b.along,
					aside,
					beamTop + tall / 2,
				),
				[tall, 0.07],
				{ stuff: "plank", seed: i * 5 + j, shade: 0.78 },
			);
		}
	}
}
