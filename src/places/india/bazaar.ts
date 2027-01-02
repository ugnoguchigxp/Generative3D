import type { Build, XYZ } from "./builder";

const brass = 0xc1914e,
	iron = 0x302e27,
	teak = 0x65412b;
const ink = [
	0x924332, 0x234a49, 0xa56830, 0x774334, 0x244952, 0x4d5b34, 0x5e3844,
];
const trades = [
	["BENGAL  •  TEA", "চা"],
	["PAPER  &  INK", "কাগজ"],
	["COTTON MERCHANTS", "কাপড়"],
	["BOOKSELLERS", "বই"],
	["SPICES", "মশলা"],
	["CALCUTTA  PRESS", "ছাপাখানা"],
	["TEA  &  COFFEE", "চা"],
] as const;
export function lamp(b: Build, [x, y, z]: XYZ, top: number) {
	b.pole(iron, x, (top + y) / 2, z, 0.012, top - y);
	b.piece("column", iron, [x, y + 0.098, z], [0.16, 0.11, 0.31], [0, 0, 0]);
	b.use("light", () =>
		b.piece("ball", 0xffe3b2, [x, y - 0.065, z], [0.21, 0.274, 0.21]),
	);
	for (const h of [-0.19, 0.04]) b.pole(brass, x, y + h, z, 0.087, 0.039);
}
function shade(b: Build, trade: number, label: string) {
	const cloth = b.pick([0x9e4a33, 0x366157, 0xab6b2d, 0x834230]);
	const w = 5.13;
	// Batten at the wall, seam on each fold and a timber fascia at the street.
	for (let i = 0; i < 15; i++) {
		const x = ((i - 7) * w) / 15;
		b.box(
			i % 2 ? 0xe6d2ab : cloth,
			x,
			2.99,
			0.83,
			w / 15,
			0.047,
			1.826,
			[0.212, 0, 0],
		);
		b.box(
			0xccb78b,
			x - w / 30,
			3.015,
			0.83,
			0.015,
			0.018,
			1.826,
			[0.212, 0, 0],
		);
		b.box(i % 2 ? 0xe6d2ab : cloth, x, 2.41, 1.714, w / 15, 0.119, 0.049);
	}
	const bg = ink[trade]!;
	b.sign(bg, "#ffdda1", label, 0, 2.627, 1.723, w, 0.368);
	for (const h of [2.436, 2.821])
		b.box(teak, 0, h, 1.722, w + 0.09, 0.046, 0.126);
	for (const s of [-1, 1]) {
		b.between(iron, [s * 2.52, 1.86, 0.08], [s * 2.52, 2.79, 1.67], 0.028);
		lamp(b, [s * 2.162, 2.146, 1.126], 2.99);
	}
	// Projecting sign, lettered on both faces.
	const x = 2.85;
	b.box(iron, x, 3.118, 1.29, 0.068, 0.061, 2.58);
	b.between(iron, [x, 2.66, 0.05], [x, 3.09, 1.18], 0.027);
	for (const d of [1.51, 2.32]) b.pole(iron, x, 2.99, d, 0.015, 0.22);
	for (const side of [-1, 1])
		b.at(x + side * 0.034, 2.568, 1.915, (side * Math.PI) / 2, () =>
			b.sign(bg, "#ffe1a5", trades[trade]![1], 0, 0, 0, 1.18, 0.672),
		);
	for (const y of [2.213, 2.931]) b.box(brass, x, y, 1.915, 0.177, 0.054, 1.24);
}
function counter(b: Build, trade: number) {
	b.box(teak, 0, 0.536, 0.623, 4.85, 0.998, 0.82);
	b.box(0x9c663c, 0, 1.037, 0.667, 5.01, 0.1, 0.98);
	// Storage under the counter follows the trade. Tea and spices sit behind panelled fronts.
	if (trade === 0 || trade === 4 || trade === 6 || trade === 2) {
		const paint = ink[trade]!;
		for (let j = -2; j <= 2; j++) {
			b.box(paint, j * 0.944, 0.516, 1.058, 0.914, 0.822, 0.065);
			b.box(0xba9058, j * 0.944, 0.516, 1.093, 0.817, 0.721, 0.026);
			b.box(paint, j * 0.944, 0.516, 1.112, 0.789, 0.69, 0.025);
			b.piece("link", brass, [j * 0.944, 0.522, 1.147], [0.341, 0.341, 0.237]);
			for (let k = 0; k < 8; k++) {
				const a = (k * Math.PI) / 4;
				b.piece(
					"ball",
					brass,
					[j * 0.944 + 0.081 * Math.cos(a), 0.522 + 0.081 * Math.sin(a), 1.136],
					[0.137, 0.054, 0.036],
					[0, 0, a],
				);
			}
		}
		b.box(teak, 0, 0.099, 1.062, 4.88, 0.15, 0.142);
		return;
	}
	for (let i = -4; i <= 4; i++) {
		b.box(0x513223, i * 0.526, 0.51, 1.041, 0.489, 0.816, 0.044);
		for (let k = 0; k < 3; k++) {
			const y = 0.258 + k * 0.255;
			b.box(0x8f5636, i * 0.526, y, 1.074, 0.469, 0.235, 0.053);
			b.box(0x754327, i * 0.526, y, 1.102, 0.397, 0.176, 0.016);
			b.box(brass, i * 0.526, y, 1.116, 0.142, 0.069, 0.014);
			b.box(0x40372e, i * 0.526, y, 1.125, 0.117, 0.045, 0.009);
			b.box(0xdab882, i * 0.526, y + 0.006, 1.133, 0.101, 0.027, 0.006);
			b.between(
				brass,
				[i * 0.526 - 0.055, y - 0.034, 1.144],
				[i * 0.526 + 0.055, y - 0.034, 1.144],
				0.01,
			);
		}
	}
	for (const y of [0.101, 0.952]) b.box(teak, 0, y, 1.067, 4.91, 0.098, 0.125);
}
function books(b: Build, trade: number) {
	for (let k = 0; k < 4; k++) {
		const y = 0.813 + k * 0.434;
		b.box(teak, 0, y, -0.62, 4.86, 0.047, 0.498);
		for (let j = -19; j <= 19; j++) {
			const x = j * 0.122,
				h = 0.222 + 0.151 * b.random(),
				w = 0.071 + 0.05 * b.random();
			if (trade !== 3) {
				const size = 1 + Math.floor(b.random() * 6);
				if (j % 4) continue;
				for (let i = 0; i < size; i++) {
					const t = y + 0.048 + i * 0.047;
					b.use("paper", () =>
						b.box(0xe3cfaa, x, t, -0.595, 0.418, 0.046, 0.371),
					);
					for (const s of [-1, 1])
						b.box(0x704129, x + 0.143 * s, t, -0.403, 0.011, 0.047, 0.012);
				}
			} else {
				b.box(b.pick(ink), x, y + 0.023 + h * 0.5, -0.565, w, h, 0.324);
				for (const lift of [0.046, 0.061, h - 0.017, h - 0.031])
					b.box(brass, x, y + 0.023 + lift, -0.401, w * 0.94, 0.006, 0.006);
				b.box(0xd3ab75, x, y + h * 0.644, -0.4, w * 0.64, 0.031, 0.005);
			}
		}
	}
	for (const x of [-2.44, -1.22, 0, 1.22, 2.44])
		b.box(0x533522, x, 1.567, -0.365, 0.073, 1.779, 0.105);
	for (let j = -4; j <= 4; j++) {
		const x = j * 0.49;
		const n = 2 + Math.floor(b.random() * 5);
		for (let k = 0; k < n; k++) {
			const cover = b.pick(ink);
			b.at(x, 1.087 + k * 0.059, 0.794, b.random() * 0.26 - 0.13, () => {
				b.use("paper", () => b.box(0xddc49c, 0, 0.03, 0, 0.349, 0.045, 0.387));
				for (const y of [0.004, 0.055])
					b.box(cover, 0, y, 0, 0.365, 0.008, 0.4);
				b.box(cover, -0.176, 0.03, 0, 0.016, 0.05, 0.4);
				b.box(brass, 0, 0.0595, 0, 0.114, 0.002, 0.069);
			});
		}
		if (trade !== 3)
			for (let p = 0; p < 2; p++) {
				b.pole(0x2f3733, x + p * 0.124 - 0.062, 1.153, 0.389, 0.055, 0.133);
				b.pole(brass, x + p * 0.124 - 0.062, 1.231, 0.389, 0.035, 0.043);
			}
	}
}
function tea(b: Build) {
	for (let k = 0; k < 3; k++) {
		const y = 1.025 + k * 0.466;
		b.box(teak, 0, y, -0.45, 4.68, 0.062, 0.482);
		for (let j = -6; j <= 6; j++) {
			const x = j * 0.336;
			b.pole(
				ink[(k + 2) % ink.length]!,
				x,
				y + 0.211,
				-0.43,
				0.145,
				0.36,
				true,
			);
			for (const r of [0.053, 0.378])
				b.pole(brass, x, y + r, -0.43, 0.149, 0.035);
			b.pole(0xd6b674, x, y + 0.205, -0.43, 0.148, 0.129);
		}
	}
	for (let i = -3; i <= 3; i++) {
		const x = i * 0.608;
		b.pole(b.pick(ink), x, 1.314, 0.69, 0.205, 0.448, true);
		b.pole(0xd5b579, x, 1.328, 0.69, 0.206, 0.183, true);
		b.use("brass", () => {
			for (const y of [1.107, 1.554])
				b.pole(brass, x, y, 0.69, 0.219, 0.041, true);
			b.pole(brass, x, 1.594, 0.69, 0.051, 0.048);
		});
		b.sign(0xd6b478, "#432a20", "TEA", x, 1.327, 0.884, 0.22, 0.102);
	}
}
export function shopfront(b: Build, shop: number, w: number, timber: number) {
	const trade = shop % trades.length;
	const lamps: XYZ[] = [
		[-2.16, 2.12, 1.12],
		[2.16, 2.12, 1.12],
		[0, 2.33, -0.36],
	];
	b.lit(lamps, () =>
		b.use("wood", () => {
			const open = shop !== 8 && shop !== 13;
			b.box(0x3c2a21, 0, 1.55, -1.59, w - 0.31, 3.1, 0.148);
			b.box(0x503827, 0, 0.05, -0.684, w - 0.37, 0.1, 1.74);
			for (const s of [-1, 1]) {
				const x = s * 2.62;
				b.box(timber, x, 1.55, -0.71, 0.18, 3.1, 1.64);
				b.box(teak, x, 1.535, 0.124, 0.21, 3.07, 0.242);
				for (const h of [0.21, 0.31, 2.49, 2.72])
					b.box(brass, x, h, 0.114, 0.265, 0.066, 0.304);
				for (let j = 0; j < 6; j++)
					b.box(
						timber,
						s * (2.786 + j * 0.082),
						1.59,
						0.156,
						0.072,
						3.09,
						0.11,
					);
			}
			if (!open) {
				for (let i = -9; i <= 9; i++) {
					b.box(timber, i * 0.263, 1.49, 0.156, 0.252, 2.87, 0.143);
					for (const h of [0.28, 1.15, 2.34])
						b.box(iron, i * 0.263, h, 0.263, 0.263, 0.08, 0.068);
				}
				b.sign(
					timber,
					"#fadca7",
					trades[trade]![0],
					0,
					2.89,
					0.366,
					w - 0.9,
					0.446,
				);
				b.put("seat", 0, 0.036, 0.625);
				return;
			}
			shade(b, trade, trades[trade]![0]);
			counter(b, trade);
			lamp(b, [0, 2.51, -0.26], 3.14);
			if (trade === 0 || trade === 6) tea(b);
			else if (trade === 2) {
				for (let j = -4; j <= 4; j++) {
					const x = j * 0.496;
					for (let k = 0; k < 3 + (j & 1); k++)
						b.put("folded", x, 1.089 + k * 0.117, 0.834, 0.03, b.pick(ink));
					b.use("dyed", () =>
						b.piece(
							"fabric",
							b.pick(ink),
							[x, 1.806, -0.255],
							[0.456, 1.327, 1],
						),
					);
				}
				b.box(brass, 0, 2.49, -0.267, 5, 0.058, 0.072);
			} else if (trade === 4) {
				for (let j = -3; j <= 3; j++) {
					const x = j * 0.65;
					b.put("wicker", x, 1.087, 0.69);
					const c = [0xb34523, 0xcc8a26, 0x7a863e, 0x9a5128][(j + 3) % 4]!;
					b.piece("ball", c, [x, 1.281, 0.69], [0.529, 0.257, 0.529]);
					for (let i = 0; i < 52; i++) {
						const r = 0.033 * Math.sqrt(i);
						b.piece(
							"rock",
							c,
							[
								x + r * Math.sin(i * 2.4),
								1.409 - r * r * 1.26,
								0.69 + r * Math.cos(i * 2.4),
							],
							[0.05, 0.031, 0.054],
						);
					}
					b.put("fruit", x, 1.014, -0.494);
				}
				b.box(0x785032, 0, 0.976, -0.48, 4.82, 0.076, 0.66);
			} else books(b, trade);
			b.put("flowers", 2.946, 0.036, 0.678);
			b.put(trade === 0 ? "cask" : "box", -2.884, 0.036, 0.602, 0.132);
			if (trade !== 0) b.put("fruit", -2.884, 0.486, 0.602);
		}),
	);
}
