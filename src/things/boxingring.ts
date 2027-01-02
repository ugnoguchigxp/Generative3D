import { block, meshOf, post, solid } from "../algorithms/solid";
import { thing } from "./kit/thing";

/** The four ropes, by how high they are over the canvas. */
const ROPES = [0.4, 0.7, 1, 1.3] as const;

export const boxingring = thing({
	means:
		"A ring for boxing: a square canvas on a platform with a skirt round it, four ropes, a post with a pad at each corner, and steps up to two of them",
	values: {
		wide: {
			means: "how wide it is within the ropes",
			usual: 6.1,
			least: 4.9,
			most: 7.3,
		},
		up: {
			means: "how high the canvas is",
			usual: 1,
			least: 0.2,
			most: 1.2,
		},
		canvas: {
			means: "what colour the canvas is",
			usual: "sign-azure",
			of: ["sign-azure", "canvas", "paint-blue", "grey-body"],
		},
	},
	make({ wide, up, canvas }) {
		const half = wide / 2;
		const far = half + 0.85;
		const parts = {
			floor: solid(),
			skirt: solid(),
			steel: solid(),
			ropes: solid(),
			red: solid(),
			blue: solid(),
			white: solid(),
		};
		block(parts.floor, [-far, up - 0.03, -far], [far, up, far], 0.01);
		block(
			parts.skirt,
			[-far + 0.02, 0, -far + 0.02],
			[far - 0.02, up - 0.03, far - 0.02],
			0,
			["+y", "-y"],
		);
		const out = half + 0.35;
		for (const [x, z, pad] of [
			[-1, 1, "red"],
			[1, -1, "blue"],
			[1, 1, "white"],
			[-1, -1, "white"],
		] as const) {
			post(
				parts.steel,
				[x * out, up, z * out],
				[x * out, up + 1.5, z * out],
				[0.1, 0.1],
				{ sides: 8, bevel: 0 },
			);
			// (The pad lies across the corner, before what holds the ropes.)
			const at = half - 0.02;
			post(
				parts[pad],
				[x * (at + 0.04), up + 0.25, z * (at + 0.04)],
				[x * (at + 0.04), up + 1.38, z * (at + 0.04)],
				[0.26, 0.26],
				{ sides: 6, bevel: 0.02 },
			);
			for (const y of [ROPES[0], ROPES[3]])
				post(
					parts.steel,
					[x * out, up + y, z * out],
					[x * (half + 0.02), up + y, z * (half + 0.02)],
					[0.03, 0.03],
					{ sides: 5, bevel: 0 },
				);
		}
		for (const y of ROPES)
			for (const s of [-1, 1]) {
				const thick = [0.045, 0.045] as const;
				const how = { sides: 6, bevel: 0 };
				post(
					parts.ropes,
					[-half, up + y, s * half],
					[half, up + y, s * half],
					thick,
					how,
				);
				post(
					parts.ropes,
					[s * half, up + y, -half],
					[s * half, up + y, half],
					thick,
					how,
				);
			}
		// The steps.
		const many = Math.max(0, Math.round(up / 0.25) - 1);
		for (const s of [-1, 1])
			for (let k = 1; k <= many; k++) {
				const from = far + (many - k) * 0.28;
				block(
					parts.steel,
					[s * from, 0, -s * (half - 1)],
					[s * (from + 0.28), (up * k) / (many + 1), -s * half],
					0,
				);
			}
		return {
			parts: [
				{ name: "floor", stuff: canvas, shape: meshOf(parts.floor) },
				{ name: "skirt", stuff: "print-dark", shape: meshOf(parts.skirt) },
				{ name: "steel", stuff: "grey-body", shape: meshOf(parts.steel) },
				{ name: "ropes", stuff: "white-plastic", shape: meshOf(parts.ropes) },
				{ name: "red", stuff: "sign-red", shape: meshOf(parts.red) },
				{ name: "blue", stuff: "sign-blue", shape: meshOf(parts.blue) },
				{ name: "white", stuff: "sheet", shape: meshOf(parts.white) },
			],
		};
	},
});
