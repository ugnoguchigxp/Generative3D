/** A paved terrace, trees and a quay for the scale studies. */
import { board, built, frame, turned, type Of } from "../house/pieces";
import { randomOf } from "../random";
import { polar, tau } from "./water";
import { origin, ivory, bronze } from "./stone";
export const shore = -405;
export function court(seed: number, radius: number, pier?: number) {
	const out = built(),
		random = randomOf(seed, 572);
	const floor: Of = { stuff: "paving", tint: [0.543, 0.522, 0.493] };
	const base: Of = { stuff: "ashlar", tint: [0.549, 0.505, 0.434] };
	board(out, origin, [-1500, -1, -1800], [1500, -0.003, 1100], floor);
	// Stone piers mark four entrances to the terrace.
	for (let j = 0; j < 60; j++) {
		if (j % 15 <= 2 || j % 15 >= 13) continue;
		const a = (j * tau) / 60,
			span = radius * Math.tan(tau / 120);
		const f = frame(polar(radius, 0, a), a);
		board(out, f, [-span, 0, -0.3], [span, 0.226, 0.32], base);
		board(out, f, [-span, 0.844, -0.28], [span, 0.961, 0.28], ivory);
		board(out, f, [-span, 0.961, -0.33], [span, 1.018, 0.33], base);
		if (j % 3 === 0)
			board(out, f, [-0.24, 0, -0.24], [0.24, 0.93, 0.24], ivory);
		for (let k = 0; k < 10; k++) {
			const x = span * (k / 5 - 0.9);
			turned(
				out,
				f,
				[x, 0.22, 0],
				[
					[0.093, 0],
					[0.094, 0.082],
					[0.05, 0.1],
					[0.108, 0.269],
					[0.044, 0.482],
					[0.096, 0.56],
					[0.094, 0.63],
				],
				ivory,
				8,
			);
		}
		if (j % 3 === 0) {
			board(out, f, [-0.33, 1.018, -0.33], [0.33, 1.1, 0.33], ivory);
			turned(
				out,
				f,
				[0, 1.1, 0],
				[
					[0.3, 0],
					[0.28, 0.11],
					[0.16, 0.21],
					[0.37, 0.41],
					[0.36, 0.524],
					[0.42, 0.562],
					[0.43, 0.6],
					[0, 0.6],
				],
				bronze,
				24,
			);
		}
	}
	const trees = Array.from({ length: 157 }, (_, i) => {
		const a = (tau * (i + 0.17 * random())) / 49;
		const [x, , z] = polar(radius + 3 + (i % 3) * 9 + random() * 5, 0, a);
		return {
			x,
			z: z > 12 && Math.abs(x) < 26 ? z + 46 : z,
			y: -0.14,
			model: i % 3 === 0 ? 1 : 17,
			shade: 0.68 + 0.28 * random(),
			turn: random() * tau,
			tall: 7.2 + 12 * random(),
			seed: random(),
		};
	});
	if (pier !== undefined && pier < 294)
		board(
			out,
			origin,
			[-0.97, -0.7, shore - 295],
			[0.97, 0.21, shore - pier + 0.03],
			ivory,
		);
	// The opposite bank and town houses recede behind the spray.
	for (let i = 0; i < 86; i++) {
		const x = (i - 43) * 15,
			d = shore - 300 - random() * 32,
			storeys = 3 + Math.floor(random() * 6);
		const f = frame([x, 0, d], 0);
		const facade: Of = {
			stuff: "ashlar",
			tint: [
				0.473 + random() * 0.28,
				0.439 + random() * 0.22,
				0.402 + random() * 0.154,
			],
		};
		board(out, f, [-7.48, 0, -16], [7.48, storeys * 3.8, 0], facade);
		for (let k = 0; k < storeys; k++) {
			const y = k * 3.8;
			board(out, f, [-7.5, y + 3.7, -16], [7.5, y + 4.1, 0.48], ivory);
			for (let j = -2; j <= 2; j++) {
				const u = j * 2.8;
				board(out, f, [u - 0.8, y + 0.94, 0], [u + 0.8, y + 3, 0.21], {
					stuff: "iron",
					tint: [0.144, 0.192, 0.219],
					seed: random() < 0.44 ? 1 : 0,
				});
			}
		}
		board(
			out,
			f,
			[-6.87, storeys * 3.8, -15],
			[6.87, storeys * 3.8 + 2.17, -0.84],
			bronze,
		);
	}
	return { out, trees };
}
