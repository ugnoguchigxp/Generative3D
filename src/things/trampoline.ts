import { block, meshOf, post, solid } from "../algorithms/solid";
import { thing } from "./kit/thing";

/** How high the bed is, and half of what it takes up, and of the bed itself: the greatest that meets are held on. */
const HIGH = 1.155;
const FRAME = [2.91 / 2, 5.05 / 2] as const;
const BED = [2.14 / 2, 4.28 / 2] as const;

export const trampoline = thing({
	means:
		"A trampoline for meets, its bed 4.28 by 2.14 m and 1.155 m up, long along its front's way, with a deck with mats at each end",
	values: {
		decks: {
			means: "how long the deck at each end is; 0 is one without them",
			usual: 2.95,
			least: 0,
			most: 3.2,
		},
		pads: {
			means: "what the pads over its springs are covered with",
			usual: "sign-azure",
			of: ["sign-azure", "paint-blue", "sign-red", "sign-green"],
		},
	},
	make({ decks, pads }) {
		const [legs, bed, lines, soft, mats] = [
			solid(),
			solid(),
			solid(),
			solid(),
			solid(),
		];
		const [w, l] = FRAME;
		const [x, z] = BED;
		block(bed, [-x, HIGH - 0.02, -z], [x, HIGH - 0.01, z], 0);
		for (const s of [-1, 1]) {
			block(soft, [s * x, HIGH - 0.03, -l], [s * w, HIGH, l], 0.008);
			block(soft, [-x, HIGH - 0.03, s * z], [x, HIGH, s * l], 0.008);
			for (const t of [-1, 1]) {
				post(
					legs,
					[s * (w - 0.1), 0.03, t * 1.1],
					[s * (w - 0.06), HIGH - 0.03, t * 1.9],
					[0.07, 0.07],
					{ sides: 6, bevel: 0 },
				);
				block(
					legs,
					[s * (w - 0.14), 0, t * 0.6],
					[s * (w - 0.06), 0.06, t * 2.2],
					0,
				);
			}
			block(
				legs,
				[s * (w - 0.1), HIGH - 0.09, -l + 0.03],
				[s * (w - 0.03), HIGH - 0.03, l - 0.03],
				0,
			);
			block(
				legs,
				[-w + 0.1, HIGH - 0.09, s * (l - 0.1)],
				[w - 0.1, HIGH - 0.03, s * (l - 0.03)],
				0,
			);
			block(legs, [-w + 0.14, 0, s * 1.4], [w - 0.14, 0.05, s * 1.47], 0);
		}
		// The lines that the jumps are judged by.
		const up = [HIGH - 0.011, HIGH - 0.006] as const;
		const t = 0.02;
		const along = (at: number, far: number) =>
			block(lines, [at - t, up[0], -far], [at + t, up[1], far], 0, ["-y"]);
		const over = (at: number, far: number) =>
			block(lines, [-far, up[0], at - t], [far, up[1], at + t], 0, ["-y"]);
		for (const s of [-1, 1]) {
			along(s * 0.54, z);
			over(s * 1.075, x);
			over(s * 0.54, 0.54);
		}
		over(0, 0.35);
		along(0, 0.35);
		if (decks > 0.3)
			for (const s of [-1, 1]) {
				const [a, b] = [s * (l + 0.02), s * (l + 0.02 + decks)];
				block(mats, [-1.5, HIGH - 0.22, a], [1.5, HIGH, b], 0.02);
				block(
					legs,
					[-1.45, HIGH - 0.28, a + s * 0.03],
					[1.45, HIGH - 0.22, b - s * 0.03],
					0,
				);
				for (const x of [-1.35, 1.35])
					for (const at of [a + s * 0.1, b - s * 0.1])
						post(legs, [x, 0, at], [x, HIGH - 0.28, at], [0.06, 0.06], {
							sides: 6,
							bevel: 0,
						});
			}
		return {
			parts: [
				{ name: "frame", stuff: "grey-body", shape: meshOf(legs) },
				{ name: "bed", stuff: "sheet", shape: meshOf(bed) },
				{ name: "lines", stuff: "sign-red", shape: meshOf(lines) },
				{ name: "pads", stuff: pads, shape: meshOf(soft) },
				...(decks > 0.3
					? [{ name: "mats", stuff: pads, shape: meshOf(mats) }]
					: []),
			],
		};
	},
});
