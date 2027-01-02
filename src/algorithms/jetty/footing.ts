/** What a jetty stands on: piles with a beam let on to each row, or boxes of logs filled with stones. */
import { counted } from "../limits";
import { mix, type V } from "../vector";
import { beam, block, frameAt, rope, tube, type Works } from "../works";
import type { Plan, Row } from "./index";

const place = (row: Row, aside: number, y: number, out = 0): V => {
	const [ax, az] = row.across;
	return [
		row.middle[0] + ax * aside + az * out,
		y,
		row.middle[1] + az * aside - ax * out,
	];
};
/** How far under the boards the beams' middles lie, and how thick they are. */
export const BEAM = { under: 0.24, tall: 0.2, wide: 0.17 } as const;

export function footing(out: Works, plan: Plan) {
	for (const [i, row] of plan.rows.entries())
		if (plan.style === "crib") crib(out, plan, row, i);
		else piles(out, plan, row, i);
}

function piles(out: Works, plan: Plan, row: Row, i: number) {
	const { deck, water, style, chance } = plan;
	const top = deck - BEAM.under;
	for (const [j, p] of row.piles.entries()) {
		const k = i * 50 + j;
		if (p.foot > p.head - 0.25) continue;
		// (Six sides do: what stands upright shows two straight edges however many it has.)
		// It goes down to a point, and up into the beam: never past the boards, where a ship would catch on it.
		const lean = 0.05 * plan.worn;
		const dx = lean * (chance(k, 11) - 0.5) * 2;
		const dz = lean * (chance(k, 12) - 0.5) * 2;
		const at = (y: number): V => [
			p.x + dx * (top - y),
			y,
			p.z + dz * (top - y),
		];
		tube(
			out,
			[
				[at(p.foot), p.radius * 0.25],
				[at(Math.min(p.foot + 0.45, top - 0.2)), p.radius * 1.04],
				[at(top), p.radius * 0.9],
			],
			{
				stuff: "bark",
				seed: (k * 37) % 251,
				shade: (0.8 + 0.25 * chance(k, 13)) * (p.foot < water ? 0.9 : 1),
				sides: 6,
				lump: 0.1,
				ends: [false, false],
			},
		);
		// A band where the water goes up and down: dark, and green.
		if (row.wet)
			tube(
				out,
				[
					[at(Math.max(p.foot + 0.3, water - 0.7)), p.radius * 1.09],
					[at(water + 0.05 + 0.12 * chance(k, 14)), p.radius * 1.07],
				],
				{
					stuff: "bark",
					seed: (k * 53) % 251,
					shade: 0.42,
					sides: 6,
					lump: 0.12,
					ends: [false, false],
				},
			);
	}
	const reach = row.wide / 2 + 0.02;
	const shade = 0.82 + 0.2 * chance(i, 15);
	if (style === "norse" || style === "plank")
		tube(
			out,
			[
				[place(row, -reach, top), 0.105],
				[place(row, reach, top), 0.1],
			],
			{ stuff: "bark", seed: (i * 71) % 251, shade, sides: 8, lump: 0.1 },
		);
	else
		for (const side of [-1, 1])
			beam(
				out,
				place(row, -reach, top, side * 0.11),
				place(row, reach, top, side * 0.11),
				[BEAM.tall, 0.06],
				{ stuff: "plank", seed: i * 2 + side + 3, shade: 0.85 },
			);
}

/** Logs laid crosswise into a box, stones within: it holds by its weight. */
function crib(out: Works, plan: Plan, row: Row, i: number) {
	const { deck, chance, water } = plan;
	const half = row.wide / 2 - 0.05;
	const deep = Math.min(0.95, 0.42 * row.wide + 0.3);
	const top = deck - BEAM.under + 0.1;
	const beds = [-half, half].flatMap((a) =>
		[-deep, deep].map((o) => {
			const [x, , z] = place(row, a, 0, o);
			return plan.ground(x, z);
		}),
	);
	const foot = Math.min(...beds) - 0.25;
	const thick = 0.2;
	const many = Math.max(1, Math.round((top - foot) / thick));
	counted("a crib's courses of logs", many, 1, 60);
	for (let n = 0; n < many; n++) {
		const y = top - (n + 0.5) * thick;
		const k = i * 100 + n;
		const of = {
			stuff: "bark" as const,
			seed: (k * 41) % 251,
			shade: (y < water + 0.1 ? 0.5 : 0.85) + 0.15 * chance(k, 21),
			sides: 8,
			lump: 0.1,
		};
		for (const side of [-1, 1])
			if (n % 2)
				tube(
					out,
					[
						[place(row, side * half, y, -deep - 0.16), 0.105],
						[place(row, side * half, y, deep + 0.16), 0.11],
					],
					of,
				);
			else
				tube(
					out,
					[
						[place(row, -half - 0.16, y, side * deep), 0.11],
						[place(row, half + 0.16, y, side * deep), 0.105],
					],
					of,
				);
	}
	// (Only those behind the gaps are seen.)
	const [ax, az] = row.across;
	const stones = Math.max(2, Math.round((2 * half) / 0.42));
	const each = (2 * half - 0.4) / stones;
	for (let n = 0; n * 0.36 < top - foot - 0.3; n++)
		for (let j = 0; j < stones; j++)
			for (const side of [-1, 1]) {
				const k = i * 1000 + n * 40 + j * 2 + side;
				const aside = mix(-half + 0.2, half - 0.2, (j + 0.5) / stones);
				const at = place(
					row,
					aside + 0.06 * (chance(k, 22) - 0.5),
					foot + 0.2 + n * 0.36,
					side * (deep - 0.3),
				);
				block(
					out,
					frameAt(at, Math.atan2(az, ax)),
					[0, 0, 0],
					[
						each + 0.04 + 0.08 * chance(k, 23),
						0.36 + 0.06 * chance(k, 24),
						0.3,
					],
					{ stuff: "stone", seed: k % 251, shade: 0.62 + 0.25 * chance(k, 25) },
				);
			}
	// Withes round the corners keep the box from coming apart.
	for (const side of [-1, 1])
		rope(
			out,
			place(row, side * (half + 0.12), top - 0.05, deep + 0.05),
			place(
				row,
				side * (half + 0.12),
				Math.max(foot + 0.3, top - 0.9),
				deep + 0.05,
			),
			0,
			0.02,
			{ stuff: "rope", seed: i },
			2,
		);
}
