import type { gaff } from "../../algorithms/boat/gaff";
import { net, rimAt, sideAt } from "../../algorithms/boat/hull";
import {
	block,
	line,
	post,
	swept,
	type Solid,
	type V,
} from "../../algorithms/solid";
import type { StuffName } from "../../parts/household/kinds";

type Stitch = (u: number, v: number) => V;
export function rigged(
	plan: ReturnType<typeof gaff>,
	add: (stuff: StuffName) => Solid,
	furled: boolean,
) {
	const {
		own,
		head,
		mast,
		floor,
		boom,
		peak,
		tack,
		main,
		jib,
		seats,
		z,
		foot,
	} = plan;
	const oak = add("oak"),
		pine = add("beech"),
		spar = add("walnut"),
		bronze = add("brass"),
		iron = add("black-steel"),
		cord = add("rush"),
		cloth = add("canvas");
	const stick = (part: Solid, a: V, b: V, d: number, end = d, sides = 6) =>
		post(part, a, b, [d, end], { sides, bevel: 0 });
	const path = (out: Solid, points: V[], d: number) =>
		swept(out, line(points), [d, d], { rows: points.length - 1, sides: 5 });
	const run = (n: number, f: (t: number) => V) =>
		Array.from({ length: n + 1 }, (_, i) => f(i / n));
	// A stripe follows the waterway up the bow.
	for (const s of [-1, 1]) {
		const rail = (u: number, h: number): V => {
			const [x, y, at] = rimAt(own, 0.075 + u * 0.82, s);
			return [x * 0.978, y + h, at];
		};
		for (let i = 0; i <= 10; i++) {
			const u = i / 10;
			stick(spar, rail(u, -0.03), rail(u, 0.49), 0.059);
			stick(bronze, rail(u, 0.419), rail(u, 0.463), 0.072);
		}
		path(
			cord,
			run(16, (u) => rail(u, 0.234)),
			0.027,
		);
		path(
			oak,
			run(16, (u) => rail(u, 0.49)),
			0.073,
		);
		for (const up of [0.948, 0.82])
			path(
				up > 0.9 ? pine : bronze,
				run(21, (u) => sideAt(own, u, s * up)),
				up > 0.9 ? 0.092 : 0.047,
			);
		// Stay and shroud land outboard, leaving the centre free for crew.
		for (const t of [0.63, 0.724]) {
			const [x, y, at] = rimAt(own, t, s);
			stick(iron, [x, y - 0.18, at], [x, y + 0.19, at], 0.058);
			stick(bronze, [x, y + 0.1, at], [x, y + 0.22, at], 0.09);
			stick(iron, [x, y + 0.22, at], [0, head - 0.67, mast], 0.028);
		}
		// Lead the runners outboard and forward of the boom, clear of the peak.
		stick(iron, [0, head - 0.2, mast], rail(0.59, 0.03), 0.024);
		stick(cord, tack, rail(1, 0.02), 0.024);
	}
	for (const [x, y, at] of seats) {
		block(
			spar,
			[x - 0.27, floor, at - 0.215],
			[x + 0.27, y - 0.05, at + 0.215],
			0.015,
		);
		block(
			oak,
			[x - 0.29, y - 0.058, at - 0.235],
			[x + 0.29, y, at + 0.235],
			0.009,
		);
		stick(bronze, [x, y - 0.14, at + 0.206], [x, y - 0.14, at + 0.239], 0.083);
	}
	// Tiller between the two lockers. Companion hatch forward of the mast.
	stick(spar, [0, floor, z(0.062)], [0, floor + 0.65, z(0.062)], 0.114);
	stick(
		oak,
		[0, floor + 0.62, z(0.062)],
		[0, floor + 0.71, z(0.274)],
		0.085,
		0.042,
	);
	block(
		spar,
		[-0.4, floor - 0.02, z(0.767)],
		[0.4, floor + 0.26, z(0.849)],
		0.022,
	);
	for (let i = -2; i <= 2; i++)
		block(
			oak,
			[i * 0.16 - 0.075, floor + 0.26, z(0.765)],
			[i * 0.16 + 0.075, floor + 0.31, z(0.851)],
			0.008,
		);
	stick(oak, [0, floor, z(0.814)], tack, 0.154, 0.065, 9);
	stick(spar, [0, floor, mast], [0, head, mast], 0.202, 0.085, 12);
	for (const y of [floor + 0.1, floor + 0.88, foot, head - 0.65, head - 0.2])
		stick(
			bronze,
			[0, y - 0.038, mast],
			[0, y + 0.038, mast],
			y > foot ? 0.144 : 0.236,
		);
	stick(oak, [0, foot, mast], boom, 0.145, 0.087, 9);
	stick(iron, tack, [0, head - 0.38, mast], 0.034);
	stick(iron, boom, [0, floor + 0.71, z(0.062)], 0.033);
	const yard: V = furled ? [boom[0], boom[1] + 0.31, boom[2] + 0.33] : peak;
	stick(
		oak,
		[0, furled ? foot + 0.32 : main(0, 1)[1], mast],
		yard,
		0.119,
		0.082,
	);
	stick(iron, [0, head - 0.16, mast], yard, 0.029);
	// Two cloth faces share the same seams, visible from either side.
	function sail(at: Stitch, count: number) {
		const grid = Array.from({ length: 2 * count + 1 }, (_, i) =>
			run(8, (v) => at(i / (2 * count), v * 0.991)),
		);
		net(cloth, grid, 1);
		net(cloth, grid, -1);
		for (let i = 0; i <= count; i++)
			path(cord, grid[i * 2]!, i % count === 0 ? 0.036 : 0.016);
		for (const v of [0, 0.99])
			path(
				cord,
				run(2 * count, (u) => at(u, v)),
				0.031,
			);
	}
	if (furled) {
		path(
			cloth,
			run(9, (u) => [
				boom[0] * u,
				foot + 0.16 + 0.24 * u,
				mast - 0.15 + (boom[2] - mast + 0.34) * u,
			]),
			0.28,
		);
		for (let i = 1; i < 8; i++) {
			const u = i / 8;
			const at = mast - 0.15 + (boom[2] - mast + 0.34) * u;
			stick(
				cord,
				[boom[0] * u, foot + 0.24 * u, at],
				[boom[0] * u, foot + 0.34 + 0.24 * u, at],
				0.056,
			);
		}
	} else {
		sail(main, 9);
		sail(jib, 6);
		for (let i = 0; i < 8; i++) {
			const [, y] = main(0, (i + 0.35) / 8);
			path(
				cord,
				run(10, (t) => [
					0.112 * Math.sin(2 * Math.PI * t),
					y,
					mast - 0.139 * Math.cos(2 * Math.PI * t),
				]),
				0.021,
			);
		}
		stick(cord, jib(1, 0), rimAt(own, 0.62, -1), 0.024);
	}
	const flag = add("clay-red");
	const pennant = run(8, (u) => [
		0.11 * Math.sin(u * 8),
		head - 0.055 - u * 0.16,
		mast - u * 1.25,
	]);
	const rows = pennant.map(([x, y, at], i): V[] => [
		[x, y, at],
		[x, y - 0.285 + i * 0.033, at],
	]);
	net(flag, rows, 1);
	net(flag, rows, -1);
}
