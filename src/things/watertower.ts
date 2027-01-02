import { block, meshOf, post, solid, spun, type V } from "../algorithms/solid";
import { thing } from "./kit/thing";
import { grains, woods } from "./kit/woods";

export const watertower = thing({
	means:
		"A water tower: a tank of upright boards with iron hoops under a pointed roof, on four legs, as by the railway of a frontier town",
	values: {
		high: {
			means: "how high all of it is, up to the point of its roof",
			usual: 10,
			least: 5,
			most: 14,
		},
		wide: {
			means: "how wide the tank is",
			usual: 3.4,
			least: 1.8,
			most: 5,
		},
		legs: {
			means: "how much of its height is legs",
			usual: 0.58,
			least: 0.3,
			most: 0.72,
		},
		spout: {
			means: "whether a pipe hangs at its front that engines are filled from",
			usual: "none",
			of: ["none", "spout"],
		},
		wood: { means: "what wood it is of", usual: "oak", of: woods },
	},
	make({ high, wide, legs, spout, wood }) {
		const [frame, floor, tank, roof, iron] = [
			solid(),
			solid(),
			solid(),
			solid(),
			solid(),
		];
		const most = wide / 2;
		const foot = high * legs;
		const top = high - most * 0.72;
		const [low, up] = [most * 1.08, most * 0.78];
		const at = (x: number, z: number, h: number): V => {
			const out = low + ((up - low) * h) / foot;
			return [x * out, h, z * out];
		};
		const beam = 0.045 * wide + 0.05;
		const four = [
			[-1, -1],
			[1, -1],
			[1, 1],
			[-1, 1],
		] as const;
		const storeys = Math.max(1, Math.round(foot / 2.9));
		for (const [k, [x, z]] of four.entries()) {
			const [nx, nz] = four[(k + 1) % 4]!;
			post(frame, at(x, z, 0), at(x, z, foot), [beam, beam], {
				sides: 4,
				bevel: 0,
			});
			for (let n = 0; n < storeys; n++) {
				const [a, b] = [n, n + 1].map((i) => (i / storeys) * (foot - 0.1));
				const thin = beam * 0.55;
				for (const [from, to] of [
					[at(x, z, a!), at(nx, nz, b!)],
					[at(nx, nz, a!), at(x, z, b!)],
				] as const)
					post(frame, from, to, [thin * 0.6, thin * 0.6], {
						sides: 4,
						bevel: 0,
					});
				post(frame, at(x, z, b!), at(nx, nz, b!), [thin, thin], {
					sides: 4,
					bevel: 0,
				});
			}
		}
		// (The legs lean, and their ends are flat on the ground all the same.)
		for (let i = 1; i < frame.position.length; i += 3)
			frame.position[i] = Math.max(0, frame.position[i]!);
		// Joists over the legs, and the floor that the tank stands on.
		for (let k = -2; k <= 2; k++) {
			const x = (k / 2) * most * 0.86;
			block(
				frame,
				[x - 0.06, foot, -most * 1.06],
				[x + 0.06, foot + 0.18, most * 1.06],
				0,
			);
		}
		const lies = foot + 0.18;
		spun(
			floor,
			[
				[0, lies, 0, -1],
				[most * 1.1, lies, 0, -1],
				[most * 1.1, lies, 1, 0],
				[most * 1.1, lies + 0.07, 1, 0],
				[most * 1.1, lies + 0.07, 0, 1],
				[most * 0.9, lies + 0.07, 0, 1],
			],
			20,
		);
		spun(
			tank,
			[
				[most, lies + 0.07, 1, 0.03],
				[most * 0.965, top + 0.05, 1, 0.03],
			],
			24,
		);
		const tall = top - lies;
		const hoops = Math.max(3, Math.round(tall / 0.55));
		for (let k = 0; k < hoops; k++) {
			// (The water presses most at the foot: there they are closer together.)
			const h = lies + 0.14 + (tall - 0.3) * (k / (hoops - 1)) ** 1.25;
			const far = most * (1 - (0.035 * (h - lies)) / tall) + 0.012;
			spun(
				iron,
				[
					[far, h, 1, 0],
					[far, h + 0.05, 1, 0],
				],
				24,
			);
		}
		spun(
			roof,
			[
				[most * 0.9, top + 0.02, 0, -1],
				[most * 1.12, top + 0.02, 0, -1],
				[most * 1.12, top + 0.02, 0.55, 0.83],
				[0.02, high, 0.55, 0.83],
			],
			20,
		);
		if (spout === "spout") {
			post(
				iron,
				[0, lies + 0.5, most - 0.05],
				[0, lies + 0.5, most + 0.5],
				[0.2, 0.2],
				{ sides: 10, bevel: 0 },
			);
			post(
				iron,
				[0, lies + 0.55, most + 0.42],
				[0, lies - foot * 0.28, most + 1],
				[0.2, 0.26],
				{ sides: 10, bevel: 0 },
			);
		}
		return {
			parts: [
				{ name: "frame", stuff: grains[wood].up, shape: meshOf(frame) },
				{ name: "floor", stuff: wood, shape: meshOf(floor) },
				{ name: "tank", stuff: grains[wood].up, shape: meshOf(tank) },
				{ name: "roof", stuff: grains[wood].up, shape: meshOf(roof) },
				{ name: "iron", stuff: "iron", shape: meshOf(iron) },
			],
		};
	},
});
