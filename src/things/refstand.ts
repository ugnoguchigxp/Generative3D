import { block, meshOf, post, solid } from "../algorithms/solid";
import type { V } from "../algorithms/vector";
import { thing } from "./kit/thing";

export const refstand = thing({
	means:
		"The stand of whoever keeps the rules at a net: a few steps up to a place to stand, or to sit if it is high, looking to the front",
	values: {
		up: {
			means: "how high the place to stand or the seat is",
			usual: 1.2,
			least: 0.8,
			most: 2.1,
		},
		pads: {
			means: "what the pads before it are covered with",
			usual: "paint-blue",
			of: ["paint-blue", "dark-plastic", "sign-red", "sign-green"],
		},
	},
	make({ up, pads }) {
		const sits = up > 1.45;
		const [steel, boards, soft] = [solid(), solid(), solid()];
		const bar = (a: V, b: V) =>
			post(steel, a, b, [0.04, 0.04], { sides: 6, bevel: 0 });
		const deep = 0.3;
		const wide = 0.3;
		const foot = 0.25 + up * 0.22;
		const rail = up + (sits ? 0.65 : 1);
		for (const s of [-1, 1]) {
			bar([s * (wide + 0.12), 0.015, foot], [s * wide, up, deep - 0.1]);
			bar([s * (wide + 0.12), 0.015, -foot - 0.2], [s * wide, up, -deep]);
			bar(
				[s * (wide + 0.1), 0.1, foot - 0.02],
				[s * (wide + 0.1), 0.1, -foot - 0.16],
			);
			for (const z of [foot, -foot - 0.2])
				block(
					steel,
					[s * (wide + 0.12) - 0.04, 0, z - 0.05],
					[s * (wide + 0.12) + 0.04, 0.03, z + 0.05],
					0,
				);
			// The rails one holds on to.
			bar([s * wide, up, -deep], [s * wide, rail, -deep]);
			bar([s * wide, rail, -deep], [s * wide, rail, deep]);
			bar([s * wide, rail, deep], [s * wide, up, deep - 0.1]);
		}
		if (!sits) bar([-wide, rail, deep], [wide, rail, deep]);
		block(boards, [-wide, up - 0.04, -deep], [wide, up, deep], 0.005);
		if (sits) {
			block(
				boards,
				[-wide + 0.03, up + 0.25, -deep - 0.02],
				[wide - 0.03, up + 0.6, -deep + 0.02],
				0.005,
			);
			block(
				boards,
				[-wide, up - 0.5, deep - 0.1],
				[wide, up - 0.46, deep + 0.14],
				0,
			);
		}
		// One goes up at the back.
		const many = Math.max(2, Math.round(up / 0.3) - 1);
		for (let k = 1; k <= many; k++) {
			const t = k / (many + 1);
			const z = -foot - 0.2 + (foot + 0.2 - deep) * t;
			const x = wide + 0.12 * (1 - t);
			block(boards, [-x, up * t - 0.03, z - 0.1], [x, up * t, z + 0.06], 0);
		}
		block(
			soft,
			[-wide - 0.1, 0.05, foot * 0.75 + 0.02],
			[wide + 0.1, Math.min(up - 0.08, 1.3), foot * 0.75 + 0.14],
			0.02,
		);
		return {
			parts: [
				{ name: "frame", stuff: "white-metal", shape: meshOf(steel) },
				{ name: "boards", stuff: "grey-body", shape: meshOf(boards) },
				{ name: "pads", stuff: pads, shape: meshOf(soft) },
			],
		};
	},
});
