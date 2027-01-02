import { block, meshOf, solid } from "../algorithms/solid";
import { thing } from "./kit/thing";

/** The table of the game's rules: half as wide and half as long, and how high; its net goes so far out, and up. */
const [WIDE, LONG, HIGH] = [1.525 / 2, 2.74 / 2, 0.76] as const;
const [OUT, NET] = [0.1525, 0.1525] as const;

export const tabletennis = thing({
	means:
		"A table for table tennis with its net: 2.74 m long, along its front's way, 1.525 m wide and 0.76 m high",
	values: {
		top: {
			means: "what colour its top is painted",
			usual: "sign-azure",
			of: ["sign-azure", "slate-green", "ink-blue", "paint-blue"],
		},
	},
	make({ top }) {
		const [face, lines, legs, net] = [solid(), solid(), solid(), solid()];
		// Two halves, that are folded up to be put away.
		for (const s of [-1, 1]) {
			const ends = [s * 0.003, s * LONG] as const;
			block(face, [-WIDE, HIGH - 0.025, ends[0]], [WIDE, HIGH, ends[1]], 0);
			block(
				legs,
				[-WIDE + 0.03, HIGH - 0.075, s * 0.05],
				[WIDE - 0.03, HIGH - 0.025, s * (LONG - 0.04)],
				0,
				["+y"],
			);
			for (const x of [-1, 1])
				for (const z of [0.28, LONG - 0.28])
					block(
						legs,
						[x * (WIDE - 0.16) - 0.025, 0.1, s * z - 0.025],
						[x * (WIDE - 0.16) + 0.025, HIGH - 0.07, s * z + 0.025],
						0,
						["+y"],
					);
			for (const x of [-1, 1]) {
				const at = x * (WIDE - 0.16);
				block(
					legs,
					[at - 0.025, 0.1, s * 0.15],
					[at + 0.025, 0.15, s * (LONG - 0.15)],
					0,
				);
				for (const z of [0.2, LONG - 0.2])
					block(
						legs,
						[at - 0.02, 0, s * z - 0.05],
						[at + 0.02, 0.1, s * z + 0.05],
						0.015,
					);
			}
			const up = [HIGH - 0.001, HIGH + 0.0015] as const;
			const t = 0.02;
			for (const x of [-1, 1])
				block(
					lines,
					[x * WIDE, up[0], ends[0]],
					[x * (WIDE - t), up[1], ends[1]],
					0,
					["-y"],
				);
			block(
				lines,
				[-WIDE + t, up[0], s * LONG],
				[WIDE - t, up[1], s * (LONG - t)],
				0,
				["-y"],
			);
			block(
				lines,
				[-0.0015, up[0], ends[0]],
				[0.0015, up[1], s * (LONG - t)],
				0,
				["-y"],
			);
			block(
				legs,
				[s * (WIDE + OUT) - 0.012, HIGH - 0.04, -0.012],
				[s * (WIDE + OUT) + 0.012, HIGH + NET, 0.012],
				0,
			);
			block(
				legs,
				[s * (WIDE - 0.05), HIGH - 0.05, -0.02],
				[s * (WIDE + OUT), HIGH - 0.026, 0.02],
				0,
			);
		}
		const half = WIDE + OUT;
		for (const at of [
			[-half, HIGH + 0.002, 0],
			[half, HIGH + 0.002, 0],
			[half, HIGH + NET - 0.01, 0],
			[-half, HIGH + NET - 0.01, 0],
		]) {
			net.position.push(...at);
			net.normal.push(0, 0, 1);
		}
		net.index.push(0, 1, 2, 0, 2, 3);
		block(
			lines,
			[-half, HIGH + NET - 0.015, -0.004],
			[half, HIGH + NET, 0.004],
			0,
		);
		return {
			parts: [
				{ name: "top", stuff: top, shape: meshOf(face) },
				{ name: "lines", stuff: "white-paint", shape: meshOf(lines) },
				{ name: "legs", stuff: "black-steel", shape: meshOf(legs) },
				{ name: "net", stuff: "mesh-black", shape: meshOf(net) },
			],
			spots: {
				top: { at: [0, HIGH, LONG / 2], wide: WIDE * 1.6, deep: LONG * 0.7 },
			},
		};
	},
});
