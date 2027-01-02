/** Rows that are pulled out of a wall like drawers, and the same folded up against it. */
import type { V } from "../vector";
import { type Of, toned, type Writer } from "../venue/writer";
import { across, strip, type Span } from "../stadium/strips";
import type { Hall } from "./hall";
import { coal, iron } from "./looks";
import type { GymAsked } from "./values";

export function drawBanks(out: Writer, asked: GymAsked, { banks }: Hall) {
	if (!banks) return;
	const wood = asked.bench === "benches";
	const step: Of = wood
		? ["wood", [0.7, 0.55, 0.38]]
		: ["cloth", [0.36, 0.38, 0.42]];
	const front: Of = wood
		? ["wood", [0.64, 0.49, 0.33]]
		: ["plaster", [0.52, 0.53, 0.55]];
	const { ring, deep, folded, high } = banks;
	for (const { from, to, decks } of banks.regions) {
		const { rows } = decks[0]!;
		const span: Span = [from, to];
		if (!banks.out) {
			// Folded up it is a box as high as its last row, each row's front over the one below.
			const d = deep - folded;
			for (const [i, { y }] of rows.entries()) {
				const low = i ? rows[i - 1]!.y : 0.03;
				strip(
					out,
					ring,
					span,
					[d, low + 0.012],
					[d, y - 0.012],
					"in",
					i % 2 ? front : toned(front, 0.93),
				);
				strip(
					out,
					ring,
					span,
					[d + 0.02, low - 0.014],
					[d + 0.02, low + 0.014],
					"in",
					coal,
				);
			}
			strip(out, ring, span, [d, high - 0.48], [deep, high - 0.48], "up", step);
			for (const [u, s] of [
				[from, -1],
				[to, 1],
			] as const)
				across(
					out,
					ring,
					u,
					s,
					[
						[d, 0],
						[deep, 0],
						[deep, high - 0.48],
						[d, high - 0.48],
					],
					front,
				);
			continue;
		}
		for (const [i, { d, deep: own, y }] of rows.entries()) {
			strip(out, ring, span, [d, y], [d + own, y], "up", step);
			strip(
				out,
				ring,
				span,
				[d, i ? rows[i - 1]!.y : 0],
				[d, y - 0.03],
				"in",
				toned(front, 0.86),
			);
			strip(
				out,
				ring,
				span,
				[d - 0.015, y - 0.045],
				[d - 0.015, y + 0.004],
				"in",
				iron,
			);
			for (const [u, s] of [
				[from, -1],
				[to, 1],
			] as const) {
				// From the side one sees the plates that it runs on, and the dark behind them.
				across(
					out,
					ring,
					u,
					s,
					[
						[d, 0],
						[d + own, 0],
						[d + own, y],
						[d, y],
					],
					i % 2 ? coal : toned(coal, 1.25),
				);
				if (i < 2) continue;
				const at = (off: number, h: number): V => {
					const p = ring.at(u, off).at;
					return [p[0], h, p[1]];
				};
				out.rod(at(d + 0.05, y), at(d + 0.05, y + 1), 0.018, iron, 5, false);
				if (i > 2) {
					const before = rows[i - 1]!;
					for (const h of [0.55, 1])
						out.rod(
							at(before.d + 0.05, before.y + h),
							at(d + 0.05, y + h),
							0.018,
							iron,
							5,
							false,
						);
				}
			}
		}
	}
}
