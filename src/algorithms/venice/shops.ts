import {
	bar,
	board,
	quad,
	turned,
	within,
	type Frame,
	type Of,
} from "../house/pieces";
import { pierced, oblongOf } from "../landmark/kit";
import {
	bronze,
	iron,
	lamp,
	light,
	limestone,
	oak,
	prop,
	timber,
	type Batch,
} from "./kit";

/** A real recess behind the shutters with ledges just deep enough for two rows of wares. */
export function bottega(
	b: Batch,
	f: Frame,
	wall: Of,
	glass: boolean,
	rng: () => number,
) {
	const out = b.shape;
	const shade: Of = {
		stuff: "cloth",
		tint: glass ? [0.16, 0.386, 0.39] : [0.67, 0.24, 0.17],
	};
	const ecru: Of = { stuff: "cloth", tint: [0.88, 0.8, 0.64] };
	pierced(
		{ out, chance: rng, detail: 1 },
		f,
		oblongOf(-3.5, 3.5, 0, 3.8),
		[
			{
				x: -0.69,
				y: 0,
				wide: 4.2,
				high: 2.88,
				head: "flat",
				deep: 1.62,
				fill: "none",
				round: { ...limestone, wide: 0.135, out: 0.075 },
			},
			{
				x: 2.41,
				y: 0,
				wide: 1.18,
				high: 2.74,
				head: "bent",
				deep: 0.21,
				fill: "door",
				leaf: timber,
				round: { ...limestone, wide: 0.094, out: 0.07 },
			},
		],
		wall,
	);
	board(out, f, [-2.8, 0, -1.76], [1.42, 2.9, -1.61], timber);
	board(out, f, [-2.77, 0.01, -0.53], [1.4, 0.91, 0.45], oak);
	board(out, f, [-2.85, 0.885, -0.55], [1.48, 0.98, 0.52], timber);
	for (let j = 0; j < 7; j++) {
		const x = -2.71 + 0.58 * j;
		board(out, f, [x, 0.18, 0.45], [x + 0.535, 0.8, 0.494], timber);
		board(out, f, [x + 0.04, 0.22, 0.494], [x + 0.495, 0.75, 0.504], oak);
		board(out, f, [x + 0.2, 0.657, 0.5], [x + 0.334, 0.69, 0.54], bronze);
	}
	for (let j = 0; j < 3; j++) {
		const y = 1.14 + j * 0.51;
		board(out, f, [-2.77, y - 0.07, -1.61], [1.41, y, -1.11], oak);
		for (let i = 0; i < 13; i++) {
			const x = -2.58 + i * 0.312 + (rng() - 0.5) * 0.038;
			if (rng() < 0.17) continue;
			if (!glass && j < 2 && (i + 2 * j) % 4 !== 0) {
				prop(b, f, "basket", [x, y, -1.33], 0.515);
				for (let k = 0; k < 6; k++)
					prop(
						b,
						f,
						["lemon", "apple", "orange"][(i + j) % 3] as
							"lemon" | "apple" | "orange",
						[
							x + 0.068 * Math.sin(k * 1.047),
							y + 0.047,
							-1.33 + 0.068 * Math.cos(k * 1.047),
						],
						0.72,
						rng() * 6,
					);
				continue;
			}
			prop(
				b,
				f,
				glass
					? (j + i) % 3
						? "bottle"
						: "goblet"
					: i % 4 === 0
						? "basket"
						: "jug",
				[x, y, -1.33],
				!glass && i % 4 === 0 ? 0.53 : 0.72 + 0.36 * rng(),
				rng() * 3,
			);
		}
	}
	for (let j = 0; j < 5; j++) {
		const x = -2.3 + j * 0.8;
		board(out, f, [x - 0.182, 0.747, 0.453], [x + 0.182, 0.895, 0.547], bronze);
		if (glass) {
			for (let k = 0; k < 3; k++)
				prop(
					b,
					f,
					j % 2 ? "bottle" : "goblet",
					[x - 0.204 + k * 0.206, 0.98, 0.239],
					0.92 + rng() * 0.23,
				);
			prop(b, f, "jug", [x, 0.98, -0.12], 1.5);
		} else {
			prop(b, f, "basket", [x, 0.98, 0.166], 1.11);
			for (let layer = 0; layer < (j === 3 ? 2 : 3); layer++) {
				const many = layer === 0 ? 12 : layer === 1 ? 8 : 4;
				for (let i = 0; i < many; i++) {
					const a = (i * Math.PI * 2) / many + layer + 0.09 * rng();
					prop(
						b,
						f,
						j === 2 ? "lemon" : j % 2 ? "apple" : "orange",
						[
							x + 0.032 * many * 0.5 * Math.cos(a),
							1.075 + layer * 0.079,
							0.166 + 0.032 * many * 0.5 * Math.sin(a),
						],
						1 + rng() * 0.15,
						rng() * 6,
					);
				}
			}
		}
	}
	for (const x of [-2.66, -0.71, 1.31]) {
		board(out, f, [x - 0.044, 0.92, -1.13], [x + 0.044, 2.84, -1.03], timber);
		turned(
			out,
			f,
			[x, 2.52, -0.79],
			[
				[0.046, 0],
				[0.094, 0.084],
				[0.063, 0.142],
				[0, 0.165],
			],
			light,
			12,
		);
		turned(
			out,
			f,
			[x, 2.592, -0.79],
			[
				[0.188, 0],
				[0.19, 0.028],
				[0.065, 0.151],
				[0.019, 0.153],
				[0.019, 0.305],
			],
			bronze,
			16,
		);
	}
	// Striped canvas with a scalloped hem and iron stays.
	for (let j = 0; j < 19; j++) {
		const x = -3.04 + j * 0.25,
			cloth = j % 2 ? ecru : shade;
		quad(
			out,
			f,
			[
				[x, 2.47, 1.49],
				[x + 0.25, 2.47, 1.49],
				[x + 0.25, 3.19, 0],
				[x, 3.19, 0],
			],
			cloth,
		);
		quad(
			out,
			f,
			[
				[x, 3.18, 0],
				[x + 0.25, 3.18, 0],
				[x + 0.25, 2.46, 1.49],
				[x, 2.46, 1.49],
			],
			cloth,
		);
		for (let k = 0; k < 5; k++) {
			const y = (a: number) => 2.36 - 0.063 * Math.sin((a * Math.PI) / 5);
			const a = x + k * 0.05;
			quad(
				out,
				f,
				[
					[a, y(k), 1.49],
					[a + 0.05, y(k + 1), 1.49],
					[a + 0.05, 2.47, 1.49],
					[a, 2.47, 1.49],
				],
				cloth,
			);
		}
	}
	for (const x of [-2.91, 1.56])
		bar(out, f, [x, 2.08, 0], [x, 2.46, 1.47], 0.034, 0.034, iron);
	board(out, f, [-2.37, 3.197, 0.006], [0.99, 3.65, 0.056], timber);
	for (const x of [-2.93, 1.58]) {
		board(out, f, [x - 0.03, 2.505, 0], [x + 0.03, 2.572, 1.379], iron);
		board(out, f, [x - 0.023, 2.08, 1.03], [x + 0.023, 2.52, 1.076], iron);
		prop(b, f, "lantern", [x, 1.586, 1.051], 0.864);
		turned(
			out,
			f,
			[x, 1.694, 1.051],
			[
				[0.069, 0],
				[0.097, 0.275],
				[0.062, 0.304],
			],
			light,
			6,
		);
	}
	lamp(b, f, 2.46, 3.46);
	const stand = within(f, [2.96, 0, 0.53]);
	turned(
		out,
		stand,
		[0, 0, 0],
		[
			[0.34, 0],
			[0.38, 0.4],
			[0.33, 0.82],
			[0, 0.82],
		],
		oak,
		14,
	);
	for (const y of [0.09, 0.7])
		turned(
			out,
			stand,
			[0, y, 0],
			[
				[0.355, 0],
				[0.368, 0.053],
			],
			iron,
		);
	prop(b, stand, "pot", [0, 0.82, 0], 1.52);
}
