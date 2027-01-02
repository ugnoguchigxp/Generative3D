/** Cells of wax, and a bee that the letters come after; it dances an eight before the plate. */
import { randomOf } from "../../../algorithms/random";
import type { Flat } from "../../../algorithms/solid";
import { smooth } from "../../../algorithms/vector";
import {
	ahead,
	BRASS,
	CREAM,
	type Moves,
	moved,
	round,
	sized,
	stock,
	towards,
	WOOD,
} from "../kit";
import { grounds } from "../plan";

const [CELL, LONG] = [0.13, 0.2];

export const bee: Moves = ({ laid, on, colour, front }) => {
	const own = stock();
	const chance = randomOf(1927, 3);
	const { wide, high } = grounds[on];
	const cell = (by: number): Flat[] =>
		Array.from({ length: 6 }, (_, i): Flat => {
			const a = ((i + 0.5) / 6) * 2 * Math.PI;
			return [Math.cos(a) * by, Math.sin(a) * by];
		});
	const cells: { x: number; y: number }[] = [];
	const [dx, dy] = [CELL * Math.sqrt(3), CELL * 1.5];
	for (let k = -9; k <= 9; k++)
		for (let i = -12; i <= 12; i++) {
			const [x, y] = [(i + (k % 2 ? 0.5 : 0)) * dx, k * dy];
			const far =
				on === "round"
					? Math.hypot(x, y) / wide
					: Math.max(Math.abs(x) / wide, Math.abs(y) / high);
			if (far < 1 - CELL / high) cells.push({ x, y });
		}
	const wax = towards(colour, BRASS, 0.34);
	own.made([
		{
			of: cells.map(({ x, y }) => [
				moved(cell(CELL * 0.98), [x, y]),
				moved(cell(CELL * 0.86), [x, y]),
			]),
			z: [0, 0.01],
			colour: wax,
			quiet: true,
		},
	]);
	const honey = cells
		.filter(() => chance() < 0.3)
		.map(({ x, y }) => {
			const it = own.made([
				{
					of: [[cell(CELL * 0.86)]],
					z: [0, 0.006],
					colour: towards(colour, BRASS, 0.55),
					quiet: true,
				},
			]);
			it.position.set(x, y, 0);
			return { it, when: 0.1 + 2 * chance() };
		});
	const body = own.made([
		{
			of: [[round(LONG * 0.5, [0, 0], 26, LONG * 0.27)]],
			z: [front, front + 0.03],
			colour: BRASS,
		},
		{
			of: [-0.24, -0.02, 0.18].map((x) => [
				[
					[LONG * (x - 0.05), -LONG * 0.235],
					[LONG * (x + 0.05), -LONG * 0.235],
					[LONG * (x + 0.05), LONG * 0.235],
					[LONG * (x - 0.05), LONG * 0.235],
				],
			]),
			z: [front + 0.028, front + 0.034],
			colour: WOOD,
			quiet: true,
		},
		{
			of: [[round(LONG * 0.17, [LONG * 0.52, 0])]],
			z: [front, front + 0.036],
			colour: WOOD,
		},
	]);
	const wings = [1, -1].map((side) => {
		const wing = own.made(
			[
				{
					of: [
						[
							round(
								LONG * 0.3,
								[-LONG * 0.1, side * LONG * 0.32],
								22,
								LONG * 0.17,
							),
						],
					],
					z: [front + 0.036, front + 0.042],
					colour: CREAM,
				},
			],
			body,
		);
		return { wing, side };
	});
	const way = ahead(laid, on, LONG);
	return {
		...own,
		set(second) {
			for (const { it, when } of honey)
				sized(it, smooth(when, when + 0.25, second));
			const now = way(second);
			if (!now) return;
			// (It runs and shakes as they do who tell where they have been.)
			const dances = smooth(2.5, 2.8, second);
			const a = (second - 2.5) * 3.1;
			body.position.set(
				now.x + dances * 0.13 * Math.sin(a),
				now.y + dances * 0.045 * Math.sin(2 * a),
				0,
			);
			const eight = Math.atan2(0.09 * Math.cos(2 * a), 0.13 * Math.cos(a));
			body.rotation.z =
				(dances > 0.5 ? eight : (now.turn ?? 0)) + 0.16 * Math.sin(second * 46);
			for (const { wing, side } of wings)
				wing.rotation.z = side * 0.28 * Math.sin(second * 70);
		},
	};
};
