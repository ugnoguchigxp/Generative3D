import { scrollWidth } from "../algorithms/japan-tools";
import { carried, bothSides, colour, opening, workshop } from "./kit/japan";
import { thing } from "./kit/thing";

/** The marks indicate handwriting; no historical text or signature is reproduced. */
export const courtpage = thing({
	means:
		"Japanese manuscripts, wood slips, a folded court letter, cut paper talisman, illustrated scroll and annotated calendar",
	values: {
		kind: {
			means: "shape and use of the document",
			usual: "branch",
			of: [
				"branch",
				"folded",
				"poem",
				"mokkan",
				"hitogata",
				"charm",
				"order",
				"oath",
				"sutra",
				"emaki",
				"calendar",
			],
		},
		trim: colour,
		open: opening,
		read: {
			means: "portion of a scroll already read",
			usual: 0.22,
			least: 0,
			most: 1,
		},
	},
	make({ kind, trim, open, read }, rand) {
		const { lay, box, rod, face, dot, crest, finish } = workshop();
		const column = (x: number, y: number, z: number, length: number) => {
			for (let i = 0; i < 7; i++) {
				const a = x + 0.005 * (rand() - 0.5),
					b = y + 0.005 - (length * i) / 7;
				rod(
					"ink",
					[a, b, z],
					[a + 0.006 * (rand() - 0.5), b - length * (0.06 + rand() * 0.064), z],
					0.0027,
					0.0012,
					5,
				);
			}
		};
		if (kind === "sutra" || kind === "emaki" || kind === "calendar") {
			const { spread, left, right, offset } = scrollWidth(open, read);
			box("paper", [0, 0, 0], [spread, 0.237, 0.002]);
			for (const side of bothSides) {
				const r = side < 0 ? left : right,
					x = side * (spread / 2 + r - 0.002);
				rod("lacquer", [x, -0.15, -r], [x, 0.15, -r], 0.02, 0.02, 12);
				rod("cotton", [x, -0.119, -r], [x, 0.119, -r], 2 * r, 2 * r, 22);
				for (const s of bothSides)
					rod(trim, [x, 0.103 * s, -r], [x, 0.12 * s, -r], 2 * r + 0.002);
				box(trim, [0, 0.106 * side, 0.0015], [spread, 0.011, 0.001]);
			}
			const step = kind === "emaki" ? 0.073 : 0.025;
			for (
				let k = Math.ceil((offset + 0.5 * step) / step);
				k * step < offset + spread - 0.5 * step;
				k++
			) {
				const x = spread / 2 - (k * step - offset);
				if (kind === "emaki") {
					const y = 0.023 * Math.sin(k * 1.72);
					face(
						k % 2 ? "wool-green" : "cotton-blue",
						[
							[x - 0.036, -0.074],
							[x - 0.01, 0.018 + y],
							[x + 0.036, -0.074],
						],
						0.001,
					);
					dot("lacquer-red", x + 0.012, 0.062 - y * 0.3, 0.002, 0.011);
				} else {
					if (kind === "calendar") {
						box(trim, [x + 0.011, 0, 0.002], [0.001, 0.191, 0.001]);
						dot("lacquer-red", x, 0.079, 0.002, 0.006, 8);
					}
					column(
						x,
						kind === "calendar" ? 0.053 : 0.088,
						0.003,
						kind === "calendar" ? 0.104 : 0.167,
					);
				}
			}
		} else if (kind === "branch" || kind === "folded") {
			box("paper", [0, 0, 0], [0.23, 0.068, 0.006]);
			for (const s of bothSides)
				face(
					"cotton",
					[
						[s * 0.114, 0.034],
						[s * 0.114, -0.034],
						[0, -0.023],
					],
					0.003,
					0.001,
				);
			box(trim, [0, 0, 0.003], [0.011, 0.078, 0.009]);
			if (kind === "branch") {
				rod(
					"walnut",
					[-0.168, -0.049, 0.007],
					[0.194, 0.084, 0.008],
					0.006,
					0.003,
				);
				for (let i = 0; i < 4; i++) {
					const x = 0.044 + i * 0.043,
						y = 0.028 + i * 0.015;
					const y2 = y + (i % 2 ? 0.034 : -0.027);
					rod("walnut", [x, y, 0.008], [x + 0.01, y2, 0.009], 0.003, 0.002);
					crest(i % 2 ? "plush-pink" : trim, x + 0.01, y2, 0.012, 0.021);
				}
			}
		} else if (kind === "hitogata") {
			face(
				"paper",
				[
					[-0.024, 0.104],
					[0.024, 0.104],
					[0.026, 0.064],
					[0.013, 0.05],
					[0.078, 0.04],
					[0.093, -0.016],
					[0.035, 0.009],
					[0.044, -0.106],
					[0.006, -0.106],
					[0, -0.054],
					[-0.006, -0.106],
					[-0.044, -0.106],
					[-0.035, 0.009],
					[-0.093, -0.016],
					[-0.078, 0.04],
					[-0.013, 0.05],
					[-0.026, 0.064],
				],
				0,
				0.002,
			);
			column(0, 0.036, 0.003, 0.064);
		} else if (kind === "mokkan") {
			const points = [
				[-0.024, -0.165],
				[0.024, -0.165],
				[0.024, 0.094],
				[0.014, 0.11],
				[0.024, 0.124],
				[0.024, 0.165],
				[-0.024, 0.165],
				[-0.024, 0.124],
				[-0.014, 0.11],
				[-0.024, 0.094],
			] as const;
			face("beech", points, 0, 0.009);
			column(0, 0.081, 0.01, 0.209);
		} else if (kind === "poem" || kind === "charm") {
			box(
				kind === "poem" ? "cotton" : "paper",
				[0, 0, 0],
				[0.074, 0.254, 0.002],
			);
			for (const x of [-0.031, 0.031])
				box(trim, [x, 0, 0.002], [0.002, 0.246, 0.001]);
			column(0, 0.103, 0.003, 0.166);
			if (kind === "charm")
				box("ink-red", [0, -0.088, 0.003], [0.023, 0.024, 0.002]);
		} else {
			box("paper", [0, 0, 0], [0.358, 0.246, 0.002]);
			for (let i = 0; i < 10; i++)
				column(
					0.151 - i * 0.028,
					0.095 - (i % 3) * 0.01,
					0.002,
					i === 9 ? 0.088 : 0.17,
				);
			if (kind === "oath")
				for (let i = 0; i < 3; i++)
					dot("ink-red", -0.141 + i * 0.042, -0.083, 0.003, 0.011, 8);
			else
				for (const s of bothSides)
					rod(
						"ink",
						[-0.145, -0.068 + s * 0.018, 0.004],
						[-0.082, -0.054 - s * 0.018, 0.004],
						0.005,
						0.002,
					);
		}
		// Written face up on a table. Hold along the near edge.
		lay();
		return carried(finish(), 0.112, 0.85);
	},
});
