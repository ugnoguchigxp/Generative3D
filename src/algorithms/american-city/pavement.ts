/** Four sidewalks rise above the road, each cut down at both crosswalks. */
import {
	bar,
	board,
	frame,
	quad,
	turned,
	within,
	type Frame,
	type Of,
	type Built,
} from "../house/pieces";
import type { Worded } from "../station";
import { CROSS, DROP, HALF, pole, RAMP, subway } from "./street";
import { streetscape } from "./sidewalk";
import { type City, DEEP, LONG } from "./index";

const stone: Of = { stuff: "paving", seed: 145, tint: [0.64, 0.62, 0.58] };
const kerb: Of = { stuff: "concrete", tint: [0.58, 0.56, 0.54] };
const metal: Of = { stuff: "iron", tint: [0.28, 0.29, 0.28] };
const white: Of = { stuff: "paint", tint: [0.81, 0.8, 0.73] };
const world = frame([0, 0, 0]);
const H = -DROP;
export function pavement(
	out: Built,
	lines: Worded[],
	{ roads, trees, asked }: City,
) {
	const { walkX, walkZ } = roads;
	for (const b of roads.outer)
		board(
			out,
			world,
			[b.x - b.halfX, H, b.z - b.halfZ],
			[b.x + b.halfX, 0, b.z + b.halfZ],
			stone,
		);
	// In a frame looking into the intersection, x runs along the kerb and z ends at it.
	function edge(f: Frame, lo: number, hi: number, mid: number) {
		for (const [a, b] of [
			[lo, mid - HALF],
			[mid + HALF, hi],
		] as const) {
			board(out, f, [a, H, -RAMP], [b, 0, -0.17], stone);
			board(out, f, [a, H, -0.17], [b, 0, 0], kerb);
		}
		const l = mid - HALF,
			r = mid + HALF;
		quad(
			out,
			f,
			[
				[l, H, 0],
				[r, H, 0],
				[r, 0, -RAMP],
				[l, 0, -RAMP],
			],
			stone,
		);
		// A band of warning studs, following the slope.
		const y = (d: number) => H + (d * DROP) / RAMP + 0.004;
		quad(
			out,
			f,
			[
				[l, y(0.04), -0.04],
				[r, y(0.04), -0.04],
				[r, y(0.37), -0.37],
				[l, y(0.37), -0.37],
			],
			{ stuff: "tactile", tint: [0.67, 0.41, 0.21] },
		);
	}
	for (const c of roads.corners) {
		const { sx, sz, x, z } = c;
		const px = x + sx * walkX,
			pz = z + sz * walkZ;
		const box = (a: number, b: number, u: number, v: number) => {
			board(
				out,
				world,
				[x + Math.min(sx * a, sx * u), H, z + Math.min(sz * b, sz * v)],
				[x + Math.max(sx * a, sx * u), 0, z + Math.max(sz * b, sz * v)],
				stone,
			);
		};
		if (x === 0 && z === 0) {
			const stair = subway(roads);
			box(-LONG - walkX, -DEEP - walkZ, stair.x0, walkZ - RAMP);
			box(stair.x0, -DEEP - walkZ, stair.x1, stair.z0);
			box(stair.x0, stair.z1, stair.x1, walkZ - RAMP);
			streetscape(out, lines, roads, asked.streetName);
		} else box(-LONG - walkX, -DEEP - walkZ, walkX - RAMP, walkZ - RAMP);
		box(walkX - RAMP, walkZ - RAMP, walkX, walkZ);
		const sign = sx * sz;
		const ends = (d: number, w: number, s: number) =>
			s > 0 ? ([-d - w, w - RAMP] as const) : ([-w + RAMP, d + w] as const);
		edge(
			frame([x, 0, pz], sz > 0 ? 0 : Math.PI),
			...ends(LONG, walkX, sign),
			sign * CROSS,
		);
		edge(
			frame([px, 0, z], (sx * Math.PI) / 2),
			...ends(DEEP, walkZ, -sign),
			-sign * CROSS,
		);
		const p = pole(roads, c);
		const f = frame([p.x, 0, p.z], p.turn);
		turned(
			out,
			f,
			[0, 0, 0],
			[
				[0.185, 0],
				[0.185, 0.13],
				[0.125, 0.22],
				[0.085, 0.6],
				[0.07, 5.86],
				[0.09, 5.9],
				[0.015, 5.97],
			],
			metal,
		);
		bar(out, f, [0, 5.42, 0], [-p.arm - 0.16, 5.42, 0], 0.104, 0.104, metal);
		bar(out, f, [0, 5.85, 0], [-p.arm, 5.48, 0], 0.034, 0.034, metal);
		board(
			out,
			f,
			[-p.arm - 0.05, 5.19, -0.05],
			[-p.arm + 0.05, 5.44, 0.06],
			metal,
		);
		for (const [dx, dz] of [
			[0.11 * c.sx, -0.22 * c.sz],
			[-0.22 * c.sx, 0.11 * c.sz],
		] as const)
			bar(
				out,
				world,
				[p.x, 2.47, p.z],
				[p.x + dx, 2.47, p.z + dz],
				0.072,
				0.07,
				metal,
			);
		for (const [turn, words, y] of [
			[0, asked.streetName, 3.45],
			[Math.PI / 2, asked.avenueName, 3.89],
		] as const) {
			const at = within(frame([p.x, 0, p.z], turn), [0.918, 0, 0], 0);
			board(out, at, [-0.87, y - 0.18, -0.036], [0.87, y + 0.18, 0.036], white);
			board(out, at, [-0.852, y - 0.16, -0.043], [0.852, y + 0.16, 0.043], {
				stuff: "paint",
				tint: [0.12, 0.34, 0.26],
			});
			if (!words) continue;
			for (const side of [0, Math.PI])
				lines.push({
					in: within(at, [0, 0, side ? -0.045 : 0.045], side),
					at: [0, y],
					words,
					type: "heavy",
					high: 0.175,
					most: 1.57,
					down: false,
					ink: [0.95, 0.94, 0.85],
					seed: 0,
				});
		}
	}
	// A pair of sidewalk newspaper boxes, facing in from the kerb.
	for (const [i, name] of ["POST", "NEWS"].entries()) {
		const f = frame([-8.4 + 0.64 * i, 0, walkZ - 0.57], Math.PI);
		const enamel: Of = {
			stuff: "paint",
			tint: i ? [0.2, 0.33, 0.41] : [0.53, 0.21, 0.16],
		};
		const grey: Of = { stuff: "iron", tint: [0.28, 0.3, 0.29] };
		board(out, f, [-0.24, 0, -0.18], [0.24, 0.068, 0.18], grey);
		board(out, f, [-0.116, 0.066, -0.113], [0.116, 0.52, 0.113], enamel);
		board(out, f, [-0.284, 0.5, -0.204], [0.284, 1.21, 0.2], enamel);
		board(out, f, [-0.297, 1.2, -0.214], [0.297, 1.263, 0.232], enamel);
		board(out, f, [-0.244, 0.58, 0.2], [0.148, 1.024, 0.22], metal);
		board(out, f, [-0.213, 0.61, 0.22], [0.117, 0.994, 0.23], white);
		board(out, f, [-0.183, 0.81, 0.23], [0.087, 0.963, 0.236], grey);
		for (let j = 0; j < 4; j++)
			board(
				out,
				f,
				[-0.177, 0.65 + 0.043 * j, 0.23],
				[0.079, 0.666 + 0.043 * j, 0.235],
				metal,
			);
		board(out, f, [0.16, 0.84, 0.2], [0.253, 1.05, 0.242], grey);
		board(out, f, [-0.21, 1.03, 0.207], [0.12, 1.058, 0.265], metal);
		lines.push({
			in: within(f, [0, 0, 0.208]),
			at: [-0.036, 1.137],
			words: name,
			type: "heavy",
			high: 0.113,
			most: 0.38,
			down: false,
			ink: [0.94, 0.9, 0.81],
			seed: 0,
		});
	}
	for (const { x, z } of trees) {
		board(
			out,
			world,
			[x - 0.51, 0, z - 0.51],
			[x + 0.51, 0.013, z + 0.51],
			metal,
		);
		for (let i = -5; i <= 5; i++)
			board(
				out,
				world,
				[x + i * 0.084 - 0.01, 0.013, z - 0.43],
				[x + i * 0.084 + 0.01, 0.019, z + 0.43],
				{ stuff: "dark", tint: [0.1, 0.1, 0.1] },
			);
	}
}
