/** Two walls lean over and stay so, neither down nor upright, while the water at their feet runs the wrong way. */
import type { Flat } from "../../../algorithms/solid";
import { smooth } from "../../../algorithms/vector";
import { band, box, CREAM, type Moves, sized, stock, towards } from "../kit";
import { grounds } from "../plan";

const [ROWS, HIGH, WIDE] = [9, 0.158, 0.34];

export const leaning: Moves = ({ on, colour }) => {
	const own = stock();
	const { wide, high } = grounds[on];
	const stone = [0.66, 0.59, 0.48] as const;
	const walls = [-1, 1].map((side) => {
		const wall = own.group();
		wall.position.set(side * (wide - 0.02), -high + 0.16, 0);
		for (const tone of [0, 1, 2]) {
			const blocks: Flat[][] = [];
			for (let k = 0; k < ROWS; k++) {
				const cut = k % 2 ? 0.36 : 0.62;
				const parts = [
					[0, cut],
					[cut, 1],
				] as const;
				for (const [i, [a, b]] of parts.entries())
					if ((k * 2 + i) % 3 === tone)
						blocks.push(
							box(
								[-side * a * WIDE, k * HIGH],
								[-side * b * WIDE - side * -0.012, (k + 1) * HIGH - 0.012],
							),
						);
			}
			own.made(
				[
					{
						of: blocks.map((it) => [it]),
						z: [0.01, 0.045 + tone * 0.006],
						colour: towards(stone, colour, 0.1 + tone * 0.13),
						bevel: 0.008,
					},
				],
				wall,
			);
		}
		return { wall, side };
	});
	/** Light that comes down from above. */
	const rays = [-0.5, 0, 0.5].map((x) =>
		own.made([
			{
				of: [
					[
						[
							[x * 0.5 - 0.05, high - 0.02],
							[x * 0.5 + 0.05, high - 0.02],
							[x * 1.5 + 0.2, -high * 0.5],
							[x * 1.5 - 0.2, -high * 0.5],
						],
					],
				],
				z: [0, 0.004],
				colour: towards(colour, CREAM, 0.13),
				quiet: true,
			},
		]),
	);
	const water = Array.from({ length: 16 }, (_, i) => {
		const it = own.made([
			{
				of: [
					[
						band(
							[
								[-0.1, 0],
								[-0.05, 0.014],
								[0, 0],
								[0.05, -0.014],
								[0.1, 0],
							],
							(t) => 0.02 * Math.sin(Math.PI * (0.08 + 0.84 * t)) + 0.003,
						),
					],
				],
				z: [0, 0.01],
				colour: towards(colour, [0.62, 0.74, 0.74], 0.6),
				quiet: true,
			},
		]);
		return { it, at: i / 16, y: -high + 0.05 + 0.035 * (i % 3) };
	});
	return {
		...own,
		set(second) {
			// (They fall, are told to stop, and shake.)
			const lean = 0.2 * smooth(0.15, 0.9, second) ** 1.6;
			const shakes =
				second > 0.85
					? 0.03 *
						Math.exp(-(second - 0.85) * 3.5) *
						Math.sin((second - 0.85) * 26)
					: 0;
			for (const { wall, side } of walls)
				wall.rotation.z = side * (lean + shakes);
			for (const [i, it] of rays.entries())
				sized(it, smooth(0.9 + i * 0.12, 1.5 + i * 0.12, second), 1);
			for (const { it, at, y } of water) {
				const t = (((at - second * 0.16) % 1) + 1) % 1;
				it.position.set((t * 2 - 1) * (wide - 0.14), y, 0);
				sized(it, Math.min(1, 9 * Math.min(t, 1 - t)));
			}
		},
	};
};
