import {
	bent,
	block,
	boxed,
	cornered,
	type Flat,
	line,
	meshOf,
	rounds,
	plate,
	solid,
	type Solid,
	swept,
} from "../algorithms/solid";
import { gently, type V } from "../algorithms/vector";
import { thing } from "./kit/thing";

/** How high its handle stands over it, and how thick that is. */
const OVER = 0.05;
const HANDLE = 0.02;

export const briefcase = thing({
	means:
		"A leather case for papers and books with a flap, two straps and a handle: carried at the end of one arm",
	values: {
		wide: { means: "how wide it is", usual: 0.4, least: 0.28, most: 0.5 },
		body: {
			means: "how high it is without its handle",
			usual: 0.29,
			least: 0.2,
			most: 0.36,
		},
		deep: {
			means: "how thick it is, by what is in it",
			usual: 0.1,
			least: 0.05,
			most: 0.18,
		},
		stuff: {
			means: "what leather it is of",
			usual: "brown-leather",
			of: ["brown-leather", "tan", "suede"],
		},
	},
	make({ wide, body, deep, stuff }) {
		const [bag, flap, straps, metal, handle] = [
			solid(),
			solid(),
			solid(),
			solid(),
			solid(),
		];
		/** It is slimmer at its top, and bulges a little in the middle. */
		const slim = (y: number) =>
			1 -
			0.42 * gently((y / body - 0.45) / 0.55) +
			0.05 * Math.sin(Math.PI * Math.min(1, y / body));
		const shaped = ([x, y, z]: V): V => [x, y, z * slim(y)];
		boxed(
			bag,
			cornered(wide, deep, Math.min(0.02, deep * 0.3), 4),
			rounds([
				[-0.008, 0],
				[0, 0.008, 0.007],
				[0, body * 0.25],
				[0, body * 0.45],
				[0, body * 0.6],
				[0, body * 0.72],
				[0, body * 0.84],
				[0, body - 0.012, 0.01],
				[-0.012, body, 0.01],
			]),
		);
		bent(bag, shaped);
		/** Leather `thick` that lies on it from its back over its top and down its front, as far as `down`; `off`: so far over it. */
		const over = (
			out: Solid,
			[x0, x1]: Flat,
			[back, down]: Flat,
			off: number,
			thick: number,
		) => {
			const crest = body + off;
			const way = line([
				[-(deep / 2) * slim(back) - off, back, 0],
				[-(deep / 2) * slim(body * 0.93) - off, body * 0.93, 0],
				[-(deep / 2) * slim(body) * 0.72, crest - 0.001, 0],
				[0, crest + 0.001, 0],
				[(deep / 2) * slim(body) * 0.72, crest - 0.001, 0],
				...[0.93, 0.8, 0.66, 0.5, 0.36]
					.filter((t) => t * body > down + 0.01)
					.map((t): V => [(deep / 2) * slim(t * body) + off, t * body, 0]),
				[(deep / 2) * slim(down) + off, down, 0],
			]);
			const steps = 22;
			const side = (by: number) =>
				Array.from({ length: steps + 1 }, (_, i): Flat => {
					const t = i / steps;
					const [z, y] = way(t);
					const [p, q] = [
						way(Math.max(0, t - 0.01)),
						way(Math.min(1, t + 0.01)),
					];
					const far = Math.hypot(q[0] - p[0], q[1] - p[1]);
					return [
						z - ((q[1] - p[1]) / far) * by,
						y + ((q[0] - p[0]) / far) * by,
					];
				});
			plate(out, [...side(0), ...side(thick).reverse()], "x", [x0, x1]);
		};
		over(
			flap,
			[-wide * 0.485, wide * 0.485],
			[body * 0.8, body * 0.48],
			0.0012,
			0.003,
		);
		for (const s of [-1, 1]) {
			const x = s * wide * 0.27;
			over(
				straps,
				[x - 0.013, x + 0.013],
				[body * 0.84, body * 0.26],
				0.0044,
				0.0026,
			);
			const front = (y: number) => (deep / 2) * slim(y) + 0.007;
			const at = body * 0.42;
			const z = front(at) + 0.002;
			for (const [a, b, c, d] of [
				[-0.018, -0.014, -0.014, 0.014],
				[0.014, 0.018, -0.014, 0.014],
				[-0.018, 0.018, -0.017, -0.013],
				[-0.018, 0.018, 0.013, 0.017],
			] as const)
				block(
					metal,
					[x + a, at + c, z - 0.002],
					[x + b, at + d, z + 0.0025],
					0.0008,
				);
			// (What the handle turns on.)
			const root = s * Math.min(0.07, wide * 0.19);
			block(
				metal,
				[root - 0.009, body - 0.002, -0.009],
				[root + 0.009, body + 0.013, 0.009],
				0.002,
			);
		}
		const reach = Math.min(0.07, wide * 0.19);
		const top = body + OVER - HANDLE / 2;
		swept(
			handle,
			line([
				[-reach, body + 0.007, 0],
				[-reach * 0.94, body + 0.026, 0],
				[-reach * 0.62, top - 0.001, 0],
				[0, top, 0],
				[reach * 0.62, top - 0.001, 0],
				[reach * 0.94, body + 0.026, 0],
				[reach, body + 0.007, 0],
			]),
			[
				(t) => HANDLE * (0.55 + 0.45 * gently(Math.min(t, 1 - t) * 4)),
				(t) => HANDLE * (0.55 + 0.45 * gently(Math.min(t, 1 - t) * 4)),
			],
			{ up: [0, 0, 1], rows: 22, sides: 9 },
		);
		return {
			parts: [
				{ name: "bag", stuff, shape: meshOf(bag) },
				{ name: "flap", stuff, shape: meshOf(flap) },
				{ name: "straps", stuff: "brown-edge", shape: meshOf(straps) },
				{ name: "buckles", stuff: "brass", shape: meshOf(metal) },
				{ name: "handle", stuff: "brown-edge", shape: meshOf(handle) },
			],
			grips: {
				one: {
					palm: [0, top, HANDLE / 2],
					into: [0, 0, -1],
					along: [0, -1, 0],
					about: HANDLE,
					hangs: true,
				},
			},
		};
	},
});
