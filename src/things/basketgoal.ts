import { block, line, meshOf, post, solid, swept } from "../algorithms/solid";
import type { V } from "../algorithms/vector";
import { thing } from "./kit/thing";

/** The board of the game's rules: so wide, so high and so thick; its lower edge is so far under the ring. */
const [WIDE, TALL, THICK, UNDER] = [1.8, 1.05, 0.03, 0.15] as const;
/** The ring: how far inside it is half across, and its middle before the board's face. */
const [RING, BEFORE] = [0.225, 0.376] as const;
/** The net hangs so far down, and the ring of one that stands is so high. */
const [NET, HIGH] = [0.45, 3.05] as const;

export const basketgoal = thing({
	means:
		"A basket for basketball in a hall, its board's face over the middle and the ring before it: on a frame that is rolled in, hung from the roof, or on arms from the wall. One that stands has its ring at 3.05 m; of one that hangs, the foot of the net is its foot, 0.45 m under the ring",
	values: {
		kind: {
			means:
				"what holds it: a heavy foot with a mast, a frame that hangs from the roof, or arms that go to the wall behind it",
			usual: "stand",
			of: ["stand", "hung", "wall"],
		},
		reach: {
			means:
				"how far behind the board's face the wall is, or the far end of the foot",
			usual: 5,
			least: 0.6,
			most: 6,
		},
		rise: {
			means: "how far over the ring is what it hangs from",
			usual: 5,
			least: 1.2,
			most: 12,
		},
		board: {
			means: "what the board is of: clear, or painted white",
			usual: "clear",
			of: ["clear", "white"],
		},
		pads: {
			means: "what the pads are covered with",
			usual: "paint-blue",
			of: ["paint-blue", "dark-plastic", "sign-red", "sign-green"],
		},
	},
	make({ kind, reach, rise, board, pads }) {
		const ring = kind === "stand" ? HIGH : NET;
		const low = ring - UNDER;
		const [pane, lines, hoop] = [solid(), solid(), solid()];
		const [net, steel, soft] = [solid(), solid(), solid()];
		const half = WIDE / 2;
		block(pane, [-half, low, -THICK], [half, low + TALL, 0], 0);
		/** A frame of lines on the board's face. */
		const framed = (w: number, from: number, to: number) => {
			const t = 0.05;
			for (const [a, b] of [
				[
					[-w, from],
					[w, from + t],
				],
				[
					[-w, to - t],
					[w, to],
				],
				[
					[-w, from + t],
					[-w + t, to - t],
				],
				[
					[w - t, from + t],
					[w, to - t],
				],
			] as const)
				block(lines, [a[0], a[1], -0.001], [b[0], b[1], 0.003], 0, ["-z"]);
		};
		framed(half, low, low + TALL);
		framed(0.295, ring, ring + 0.45);
		// The ring, and what it is fixed with.
		const round = (r: number, y: number) =>
			line(
				Array.from({ length: 17 }, (_, k): V => {
					const turn = (k / 16) * Math.PI * 2;
					return [Math.sin(turn) * r, y, BEFORE - Math.cos(turn) * r];
				}),
			);
		swept(hoop, round(RING + 0.009, ring), [0.018, 0.018], {
			rows: 16,
			sides: 5,
			even: 1,
		});
		block(hoop, [-0.08, ring - 0.11, 0], [0.08, ring + 0.01, 0.13], 0);
		// The net is drawn in, and wider again at its end.
		const rows = [
			[RING, 0],
			[0.16, -0.24],
			[0.175, -NET],
		] as const;
		const sides = 10;
		for (const [far, down] of rows)
			for (let k = 0; k < sides; k++) {
				const turn = (k / sides) * Math.PI * 2;
				net.position.push(
					Math.sin(turn) * far,
					ring + down,
					BEFORE + Math.cos(turn) * far,
				);
				net.normal.push(Math.sin(turn), 0, Math.cos(turn));
			}
		for (let i = 0; i + 1 < rows.length; i++)
			for (let k = 0; k < sides; k++) {
				const [a, b] = [i * sides + k, i * sides + ((k + 1) % sides)];
				net.index.push(a + sides, b + sides, b, a + sides, b, a);
			}
		// The soft edge under the board.
		block(
			soft,
			[-half - 0.02, low - 0.05, -THICK - 0.03],
			[half + 0.02, low + 0.03, 0.02],
			0.01,
		);
		const beam = (a: V, b: V, thick: number) =>
			post(steel, a, b, [thick, thick], { sides: 6, bevel: 0 });
		const back = -THICK - 0.02;
		for (const s of [-1, 1])
			beam([s * 0.4, low + 0.05, back], [s * 0.4, low + TALL, back], 0.06);
		if (kind === "stand") {
			const deep = Math.min(2.2, Math.max(0.5, reach * 0.44));
			const front = -Math.max(reach, 0.9) + deep;
			block(steel, [-0.5, 0.08, front - deep], [0.5, 0.42, front], 0.02);
			for (const s of [-1, 1])
				for (const z of [front - 0.2, front - deep + 0.2])
					block(
						steel,
						[s * 0.42 - 0.03, 0, z - 0.06],
						[s * 0.42 + 0.03, 0.1, z + 0.06],
						0,
					);
			block(
				soft,
				[-0.53, 0.05, front - 0.02],
				[0.53, 1.05, front + 0.14],
				0.03,
			);
			const foot: V = [0, 0.4, front - deep * 0.55];
			const top: V = [0, HIGH - 0.35, Math.min(front - 0.1, back - 0.3)];
			for (const s of [-1, 1])
				beam([s * 0.3, foot[1], foot[2]], [s * 0.3, top[1], top[2]], 0.12);
			beam([-0.36, top[1], top[2]], [0.36, top[1], top[2]], 0.1);
			for (const s of [-1, 1]) {
				beam([s * 0.24, top[1], top[2]], [s * 0.24, low + 0.15, back], 0.1);
				beam(
					[s * 0.24, top[1] - 0.45, top[2] - 0.12],
					[s * 0.24, low + 0.6, back],
					0.06,
				);
			}
		} else if (kind === "hung") {
			const top = ring + rise;
			for (const s of [-1, 1]) {
				beam([s * 0.4, low + 0.1, back], [s * 0.7, top, back - 0.02], 0.08);
				beam(
					[s * 0.4, low + 0.5, back],
					[s * 0.7, top, back - 0.45 * rise],
					0.06,
				);
			}
			beam([-0.9, top, back], [0.9, top, back], 0.09);
			for (let y = low + TALL + 0.9; y < top - 0.6; y += 1.9) {
				const x = 0.4 + (0.3 * (y - low)) / (top - low);
				beam([-x, y, back - 0.01], [x, y, back - 0.01], 0.05);
			}
		} else {
			const wall = -Math.max(reach, 0.25);
			for (const s of [-1, 1]) {
				beam([s * 0.4, low + 0.2, back], [s * 0.6, low + 0.2, wall], 0.06);
				beam([s * 0.4, low + 0.85, back], [s * 0.6, low + 0.85, wall], 0.06);
				beam([s * 0.4, low + 0.2, back], [s * 0.6, low + 0.85, wall], 0.04);
				block(
					steel,
					[s * 0.6 - 0.05, low + 0.05, wall],
					[s * 0.6 + 0.05, low + 1, wall + 0.04],
					0,
				);
			}
		}
		const clear = board === "clear";
		return {
			parts: [
				{
					name: "board",
					stuff: clear ? "pane" : "white-paint",
					shape: meshOf(pane),
				},
				{
					name: "lines",
					stuff: clear ? "white-paint" : "ink-black",
					shape: meshOf(lines),
				},
				{ name: "ring", stuff: "sign-tomato", shape: meshOf(hoop) },
				{ name: "net", stuff: "mesh", shape: meshOf(net) },
				{ name: "frame", stuff: "grey-body", shape: meshOf(steel) },
				{ name: "pads", stuff: pads, shape: meshOf(soft) },
			],
		};
	},
});
