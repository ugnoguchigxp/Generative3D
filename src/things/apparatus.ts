import { block, line, meshOf, post, solid, swept } from "../algorithms/solid";
import type { V } from "../algorithms/vector";
import { thing } from "./kit/thing";

export const apparatus = thing({
	means:
		"One piece of apparatus for gymnastics, at the height and in the size that the world's federation has: what one swings on lies across, and what one goes along lies along its front's way",
	values: {
		kind: {
			means:
				"which one it is: the vaulting table, its springboard, the pommel horse, the rings in their frame, the parallel bars, the high bar, the uneven bars or the beam",
			usual: "pommel",
			of: [
				"vault",
				"board",
				"pommel",
				"rings",
				"parallel",
				"highbar",
				"uneven",
				"beam",
			],
		},
		pads: {
			means: "what colour it is covered with",
			usual: "tan",
			of: ["tan", "paint-blue", "sign-azure", "grey-body"],
		},
	},
	make({ kind, pads }) {
		const [steel, soft, wood, rope] = [solid(), solid(), solid(), solid()];
		const round = (a: V, b: V, t: number, out = steel, sides = 8) =>
			post(out, a, b, [t, t], { sides, bevel: 0 });
		/** A wire from high up to the floor, and the plate that it is fixed to. */
		const wire = (a: V, [x, z]: readonly [number, number]) => {
			round(a, [x, 0.03, z], 0.012, steel, 4);
			block(steel, [x - 0.08, 0, z - 0.08], [x + 0.08, 0.04, z + 0.08], 0);
		};
		switch (kind) {
			case "vault": {
				// The table slopes up away from whoever runs at it, who comes from the front.
				const high = 1.3;
				const first = soft.position.length;
				block(soft, [-0.475, high - 0.3, -0.6], [0.475, high, 0.6], 0.08);
				for (let i = first; i < soft.position.length; i += 3)
					soft.position[i + 1]! -= soft.position[i + 2]! * 0.08;
				block(steel, [-0.15, 0.1, -0.22], [0.15, high - 0.3, 0.16], 0.02);
				for (const s of [-1, 1])
					block(steel, [s * 0.1, 0, -0.7], [s * 0.42, 0.11, 0.55], 0.01);
				block(soft, [-0.24, 0.11, 0.17], [0.24, high - 0.33, 0.28], 0.03);
				break;
			}
			case "board": {
				// One comes from the front, steps on its far end, and is thrown up.
				const top = line([
					[0, 0.05, 0.6],
					[0, 0.15, 0.2],
					[0, 0.185, -0.25],
					[0, 0.19, -0.58],
				]);
				swept(wood, top, [0.02, 0.6], { rows: 5, sides: 4 });
				block(wood, [-0.3, 0, -0.6], [0.3, 0.02, 0.6], 0);
				for (const s of [-1, 1])
					for (const z of [-0.45, -0.2])
						round([s * 0.2, 0.02, z], [s * 0.2, 0.175, z], 0.07, steel, 6);
				block(wood, [-0.3, 0, 0.5], [0.3, 0.06, 0.6], 0);
				break;
			}
			case "pommel": {
				const high = 1.15;
				block(soft, [-0.8, high - 0.28, -0.175], [0.8, high, 0.175], 0.06);
				for (const s of [-1, 1]) {
					const at = s * 0.22;
					const grip = line([
						[at, high - 0.02, -0.13],
						[at, high + 0.09, -0.11],
						[at, high + 0.12, 0],
						[at, high + 0.09, 0.11],
						[at, high - 0.02, 0.13],
					]);
					swept(wood, grip, [0.034, 0.034], { rows: 8, sides: 6 });
					round([s * 0.5, high - 0.27, 0], [s * 0.5, 0.06, 0], 0.09);
					block(
						steel,
						[s * 0.5 - 0.06, 0, -0.42],
						[s * 0.5 + 0.06, 0.07, 0.42],
						0.01,
					);
				}
				block(steel, [-0.5, 0.2, -0.03], [0.5, 0.26, 0.03], 0);
				break;
			}
			case "rings": {
				const [top, ring] = [5.9, 2.9];
				for (const s of [-1, 1]) {
					round([s * 1.35, 0.02, 0], [s * 1.2, top, 0], 0.1);
					block(
						steel,
						[s * 1.35 - 0.12, 0, -0.3],
						[s * 1.35 + 0.12, 0.03, 0.3],
						0,
					);
					for (const z of [-2.6, 2.6])
						wire([s * 1.2, top - 0.05, 0], [s * 2.4, z]);
					round(
						[s * 0.25, top, 0],
						[s * 0.25, ring + 0.82, 0],
						0.014,
						steel,
						4,
					);
					block(
						rope,
						[s * 0.25 - 0.02, ring + 0.18, -0.004],
						[s * 0.25 + 0.02, ring + 0.84, 0.004],
						0,
					);
					swept(
						wood,
						line(
							Array.from({ length: 13 }, (_, k): V => {
								const turn = (k / 12) * Math.PI * 2;
								return [
									s * 0.25 + Math.sin(turn) * 0.104,
									ring + 0.09 + Math.cos(turn) * 0.104,
									0,
								];
							}),
						),
						[0.028, 0.028],
						{ rows: 12, sides: 5, even: 1 },
					);
				}
				round([-1.22, top, 0], [1.22, top, 0], 0.1);
				break;
			}
			case "parallel": {
				const high = 2;
				for (const s of [-1, 1]) {
					const x = s * 0.24;
					swept(
						wood,
						line([
							[x, high - 0.025, -1.75],
							[x, high - 0.025, 1.75],
						]),
						[0.05, 0.04],
						{ rows: 1, sides: 8 },
					);
					for (const t of [-1, 1]) {
						round([x, high - 0.05, t * 1.15], [x, 0.1, t * 1.15], 0.06);
						block(
							steel,
							[x - 0.05, 0.02, t * 1.15 - 0.08],
							[s * 0.62, 0.12, t * 1.15 + 0.08],
							0.01,
						);
					}
					block(steel, [s * 0.5, 0, -1.5], [s * 0.64, 0.08, 1.5], 0.01);
				}
				for (const t of [-1, 1])
					block(steel, [-0.6, 0, t * 1.4], [0.6, 0.07, t * 1.5], 0);
				break;
			}
			case "highbar":
			case "uneven": {
				// (The lower one of two stands before the higher, 1.8 m from it.)
				const bars =
					kind === "highbar"
						? ([[2.8, 0, 0.028]] as const)
						: ([
								[2.55, -0.9, 0.04],
								[1.75, 0.9, 0.04],
							] as const);
				for (const [high, z, thick] of bars) {
					round(
						[-1.2, high - thick / 2, z],
						[1.2, high - thick / 2, z],
						thick,
						kind === "highbar" ? steel : wood,
					);
					for (const s of [-1, 1]) {
						round([s * 1.24, 0, z], [s * 1.24, high + 0.03, z], 0.06);
						block(
							steel,
							[s * 1.24 - 0.12, 0, z - 0.12],
							[s * 1.24 + 0.12, 0.03, z + 0.12],
							0,
						);
						const out = kind === "highbar" ? [-2, 2] : [z * 3.1];
						for (const far of out) wire([s * 1.24, high, z], [s * 2.75, far]);
					}
				}
				break;
			}
			case "beam": {
				const high = 1.25;
				block(soft, [-0.05, high - 0.13, -2.5], [0.05, high, 2.5], 0.012);
				block(steel, [-0.04, high - 0.17, -2.45], [0.04, high - 0.13, 2.45], 0);
				for (const t of [-1, 1]) {
					for (const s of [-1, 1])
						round([0, high - 0.17, t * 1.95], [s * 0.5, 0.06, t * 1.95], 0.07);
					block(
						steel,
						[-0.62, 0, t * 1.95 - 0.05],
						[0.62, 0.07, t * 1.95 + 0.05],
						0.01,
					);
				}
				break;
			}
		}
		const all = [
			["frame", "grey-body", steel],
			["pads", pads, soft],
			["wood", "beech", wood],
			["straps", "sheet", rope],
		] as const;
		return {
			parts: all.flatMap(([name, stuff, own]) =>
				own.index.length ? [{ name, stuff, shape: meshOf(own) }] : [],
			),
		};
	},
});
