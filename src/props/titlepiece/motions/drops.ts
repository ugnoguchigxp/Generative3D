/** Drops of water fall, and each stops in the air where its letter comes: the eye falls along with them, and what stands still goes up behind. */
import { smooth } from "../../../algorithms/vector";
import {
	box,
	CREAM,
	type Moves,
	round,
	signsIn,
	sized,
	stock,
	towards,
} from "../kit";
import { grounds } from "../plan";

/** Seconds that a drop falls, and that it swells before. */
const [FALLS, SWELLS] = [0.34, 0.3];
/** Metres from one mark at the edge to the next, and how fast they go by at last. */
const [APART, PACE] = [0.2, 0.42];
/** Those that stay afloat: where, by how far out they are and how far round; and how large. */
const STAY = [
	[0.8, 0.62, 0.062],
	[0.86, 2.62, 0.044],
	[0.84, 3.5, 0.034],
	[0.8, 0.1, 0.03],
	[0.84, 1.98, 0.036],
	[0.86, 5.98, 0.042],
] as const;
const WATER = [0.6, 0.82, 0.86] as const;

export const drops: Moves = ({ laid, on, colour, front }) => {
	const own = stock();
	const { wide, high } = grounds[on];
	/** How far the ground goes to the side so high up. */
	const edge = (y: number) =>
		on === "round" ? Math.sqrt(Math.max(0, wide ** 2 - y ** 2)) : wide;
	const drop = (r: number) =>
		own.made([
			{ of: [[round(r)]], z: [front + 0.004, front + 0.03], colour: WATER },
			{
				of: [[round(r * 0.24, [-r * 0.36, r * 0.38], 12)]],
				z: [front + 0.03, front + 0.034],
				colour: CREAM,
				quiet: true,
			},
		]);
	const falling = signsIn(laid).map((sign) => ({
		...sign,
		it: drop(laid.high * 0.2),
		from: high * 0.94 * (edge(0) ? edge(sign.x) / edge(0) : 1) - 0.1,
	}));
	const staying = STAY.map(([far, a, r], i) => ({
		it: drop(r),
		x: Math.cos(a) * far * wide,
		y: Math.sin(a) * far * high,
		when: 0.9 + 0.16 * i,
		sways: i * 1.7,
	}));
	const marks = [-1, 1].flatMap((side) =>
		Array.from({ length: Math.floor((2 * high) / APART) }, (_, i) => ({
			it: own.made([
				{
					of: [[box([0, -0.007], [-side * (i % 2 ? 0.1 : 0.17), 0.007])]],
					z: [0.006, 0.014],
					colour: towards(colour, CREAM, 0.42),
					quiet: true,
				},
			]),
			side,
			i,
		})),
	);
	const loop = Math.floor((2 * high) / APART) * APART;
	return {
		...own,
		set(second) {
			for (const { it, x, y, when, from } of falling) {
				const t = second - (when - FALLS);
				const u = Math.min(1, Math.max(0, t / FALLS));
				const swells = smooth(-SWELLS, 0, t);
				const gone = 1 - smooth(when, when + 0.14, second);
				// (It gets long as it falls.)
				sized(
					it,
					swells * gone * (1 - 0.18 * u),
					swells * gone * (1 + 0.3 * u),
				);
				it.position.set(x, from + (y - from) * u * u, 0);
			}
			for (const { it, x, y, when, sways } of staying) {
				sized(it, smooth(when, when + 0.4, second));
				it.position.set(
					x + 0.012 * Math.sin(second * 0.9 + sways),
					y + 0.014 * Math.sin(second * 1.1 + sways * 2),
					0,
				);
			}
			const gone =
				PACE * Math.max(0, second - 0.15 - 0.5 * smooth(0.1, 1.4, second));
			for (const { it, side, i } of marks) {
				const y = ((i * APART + gone) % loop) - loop / 2;
				it.position.set(side * (edge(y) - 0.012), y, 0);
				it.visible = Math.abs(y) < high * 0.9;
			}
		},
	};
};
