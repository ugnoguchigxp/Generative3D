import { bar, type Built, type P } from "../house/pieces";
import { HALF, type Deck } from "./deck";
import { band, places, own } from "./pieces";
import { block, iron, member, steel, timber, sides, rivet } from "./hardware";
import { planks } from "./timber";
import { RAIL } from "./rails";

/** Deck datum is also the actor's sole height. Nothing added underneath reduces the published headroom. */
export function flooring(
	out: Built,
	deck: Deck,
	[a, b]: P,
	wood: boolean,
	seed: number,
) {
	const xs = places(a, b, 0.225);
	const below = (h: number) => (x: number) => deck.at(x) - h;
	const stock = wood ? timber : steel;
	const lip = wood ? 0.065 : 0.077;
	const height = wood ? 0.292 : 0.33;
	if (wood) planks(out, deck, a, b, seed);
	else {
		band(out, xs, below(0.078), below(0.03), [-HALF, HALF], iron);
		band(
			out,
			xs,
			below(0.03),
			deck.at,
			[-HALF, HALF],
			{ stuff: "asphalt", tint: [0.34, 0.344, 0.34], seed: seed % 256 },
			"d",
		);
	}
	for (const d of sides) {
		for (const z of [d * 0.52, d * 1.29, d * (HALF - 0.03)]) {
			const w = wood ? 0.06 : 0.014;
			band(
				out,
				xs,
				below(height - 0.069),
				below(lip),
				[z - w, z + w],
				stock,
				"t",
			);
			if (!wood)
				band(
					out,
					xs,
					below(height - 0.069),
					below(height - 0.05),
					[z - 0.057, z + 0.057],
					steel,
				);
		}
		const z = d * (HALF - 0.15);
		band(out, xs, below(0.021), below(-0.09), [z - 0.078, z + 0.078], stock);
	}
	const n = Math.max(2, Math.round((b - a) / 1.15));
	const pitch = (b - a - 0.144) / n;
	for (let i = 0; i <= n; i++) {
		const x = a + 0.072 + i * pitch,
			y = deck.at(x);
		block(out, stock, x, y - height + 0.095, 0, 0.095, 0.19, 2 * HALF + 0.29);
		if (!wood)
			block(out, iron, x, y - height + 0.009, 0, 0.135, 0.019, 2 * HALF + 0.31);
		for (const d of sides) {
			if (wood) {
				const z = d * (HALF + 0.035);
				block(out, iron, x, y - 0.141, z, 0.078, 0.227, 0.099);
				rivet(out, steel, x, y - 0.138, z + d * 0.05);
			}
			if (i < n) {
				const h = height - 0.038;
				bar(
					out,
					own,
					[x, y - h, d * 1.57],
					[x + pitch, deck.at(x + pitch) - h, -d * 1.57],
					0.045,
					0.014,
					iron,
				);
			}
		}
	}
	// Cover the ends of the pavement with recessed steel nosings.
	for (const x of [a + 0.016, b - 0.016])
		block(out, iron, x, deck.at(x) - 0.019, 0, 0.03, 0.043, 2 * HALF);
}

export function handrail(out: Built, deck: Deck, [a, b]: P, offset = 0) {
	const n = Math.max(1, Math.ceil((b - a) / 1.38));
	const step = (b - a) / n;
	const cap = RAIL["iron-bars"] - 0.024;
	for (const d of sides) {
		const z = d * (HALF - 0.15 + offset);
		for (let i = 0; i <= n; i++) {
			const x = a + step * i,
				y = deck.at(x);
			block(out, iron, x, y + (cap + 0.08) / 2, z, 0.047, cap - 0.08, 0.048);
			block(out, steel, x, y + 0.132, z, 0.078, 0.103, 0.074);
			if (i === n) continue;
			for (const h of [0.27, 0.49, 0.712, cap]) {
				const r = h === cap ? 0.048 : 0.022;
				member(
					out,
					iron,
					[x, y + h],
					[x + step, deck.at(x + step) + h],
					z,
					r,
					r * 1.25,
				);
			}
		}
	}
}
/** Cover the recess behind the pin. A solid slab here would cut through the heel as it rotates. */
export function expansion(out: Built, deck: Deck, d: number, joint: number) {
	const end = deck.bank + 0.33;
	const x = d * (joint + 0.018);
	const y = deck.at(x);
	const at = d * end;
	const xs = places(Math.min(x, at), Math.max(x, at), 0.04);
	band(
		out,
		xs,
		(u) => deck.at(u) + 0.003,
		(u) => deck.at(u) + 0.014,
		[-1.459, 1.459],
		steel,
	);
	// The walk narrows at the heel so the kerbs and railing posts have room to swing.
	for (const z of [-1.31, -0.78, -0.25, 0.25, 0.78, 1.31]) {
		const u = x + d * 0.019;
		block(out, iron, u, deck.at(u) + 0.015, z, 0.02, 0.004, 0.02);
	}
	block(out, iron, d * (deck.bank + 0.163), y - 0.403, 0, 0.332, 0.114, 3.426);
}
