import { fanlight, gallery, washing } from "./veranda";
import { colonnade, podium, posts, stairs, lane } from "../../algorithms/india";
import { shopfront, lamp } from "./bazaar";
import { Build } from "./builder";

const ivory = 0xe0ceb2,
	stone = 0xbba98e,
	pale = 0xeddcbb,
	iron = 0x393f39,
	recess = 0x2d3030;
const rails = 0x68655a;
function shutters(b: Build, x: number, y: number, z: number, wood: number) {
	b.box(recess, x, y, z, 1.22, 2, 0.09);
	const open = b.random() > 0.535 && z > 0;
	const bright = b.random() > 0.57;
	if (open) {
		b.box(bright ? 0xcc9a5e : 0x677675, x, y, z + 0.052, 1.13, 1.82, 0.021);
		for (let i = -1; i <= 1; i++)
			b.box(wood, x + 0.296 * i, y, z + 0.088, 0.048, 1.84, 0.071);
		for (let i = -2; i <= 2; i++)
			b.box(wood, x, y + 0.319 * i, z + 0.085, 1.16, 0.043, 0.065);
	}
	for (const s of [-1, 1]) {
		b.box(stone, x + s * 0.66, y, z, 0.085, 2.01, 0.17);
		b.at(x + s * 0.612, y, z + 0.132, open ? s * 2.03 : 0, () => {
			b.box(wood, -s * 0.297, 0, 0, 0.59, 1.865, 0.081);
			for (let i = 0; i < 13; i++)
				b.box(
					wood,
					-s * 0.297,
					-0.81 + 0.126 * i,
					0.071,
					0.513,
					0.081,
					0.074,
					[0.36, 0, 0],
				);
			for (const h of [-0.883, 0.895])
				b.box(wood, -s * 0.29, h, 0.059, 0.581, 0.083, 0.108);
			b.box(0x4e5756, -s * 0.289, 0.803, 0.062, 0.48, 0.107, 0.022);
		});
	}
	b.box(ivory, x, y - 1, z + 0.05, 1.51, 0.106, 0.285);
	b.box(ivory, x, y + 1, z + 0.05, 1.51, 0.146, 0.285);
}
function association(b: Build) {
	const h = podium;
	const top = stairs.front - stairs.run * stairs.count;
	b.box(stone, 0, h / 2, (top - 17) / 2, 19, h, top + 17);
	for (let i = 0; i < stairs.count; i++) {
		const rise = stairs.rise * (i + 1);
		b.box(
			0xada193,
			0,
			rise * 0.5,
			stairs.front - stairs.run * (i + 0.5),
			stairs.half * 2,
			rise,
			stairs.run,
		);
	}
	for (const s of [-1, 1]) {
		b.box(ivory, 5.51 * s, h + 2.98, -14.84, 8.04, 5.96, 5.62);
		b.box(stone, 2.1 * s, h + 1.89, -11.998, 0.18, 3.78, 0.2);
		b.box(iron, 1.64 * s, h + 1.68, -11.84, 0.14, 3.36, 0.37);
		b.box(0x685038, 1.41 * s, h + 1.63, -12.79, 0.11, 3.26, 1.8);
		b.box(stone, 9 * s, h + 2.33, -11.97, 0.72, 4.66, 0.42);
		shutters(b, 7.45 * s, h + 1.48, -11.99, 0x434f42);
		for (let j = 0; j < 4; j++) {
			b.box(pale, (2.84 + j * 1.7) * s, h - 0.11, -9.46, 1.7, 0.22, 0.21);
		}
		b.use("stone", () => b.box(ivory, 6.11 * s, 0.54, -5.48, 8.7, 1.08, 0.43));
		b.put("flowers", 3.23 * s, 0, -6.33);
		b.put("flowers", 5.6 * s, 0, -6.72);
		b.put("seat", 6.65 * s, 0, -8.87);
		for (let j = 0; j < 17; j++) {
			const x = s * (2.5 + j * 0.447);
			b.pole(iron, x, 1.526, -5.46, 0.021, 0.662);
			b.piece("column", iron, [x, 1.885, -5.46], [0.05, 0.131, 0.069]);
		}
		for (const y of [1.285, 1.77])
			b.box(iron, s * 6.058, y, -5.46, 7.36, 0.046, 0.045);
		b.box(stone, 6.11 * s, 1.12, -5.48, 8.79, 0.145, 0.57);
		for (const px of [1.91, 10.25]) {
			b.box(stone, px * s, 0.64, -5.46, 0.6, 1.28, 0.64);
			b.box(ivory, px * s, 1.34, -5.46, 0.78, 0.19, 0.82);
			b.piece("ball", pale, [px * s, 1.51, -5.46], [0.44, 0.32, 0.44]);
		}
	}
	b.box(0x382e26, 0, h + 1.8, -13.63, 3.4, 3.6, 0.25);
	b.box(0x826545, 0, h + 1.73, -13.46, 0.031, 3.45, 0.082);
	b.box(0x927448, 0.12, h + 1.16, -13.34, 0.05, 0.29, 0.12);
	b.box(stone, 0, h + 4.64, -14.88, 4, 2.6, 5.7);
	b.box(iron, 0, h + 3.31, -12.01, 3.6, 0.24, 0.1);
	for (let i = -5; i <= 5; i++)
		b.box(iron, 0.29 * i, h + 3.63, -12.12, 0.056, 0.39, 0.05);
	b.sign(iron, "#f3e7ce", "210", -3.27, h + 1.32, -11.96, 0.59, 0.38);
	for (const x of colonnade) {
		b.piece("column", ivory, [x, h + 2.11, -10], [0.85, 4.22, 0.85]);
		for (let i = 0; i < 20; i++)
			b.at(x, h + 2.08, -10, (Math.PI * i) / 10, () => {
				b.piece(
					"column",
					0xcfba9b,
					[0, 0, 0.394],
					[0.061, 3.95, 0.061],
					[-0.008, 0, 0],
				);
			});
		for (const [y, r, d] of [
			[0.11, 0.56, 0.22],
			[0.28, 0.49, 0.12],
			[3.99, 0.46, 0.13],
			[4.14, 0.54, 0.16],
			[4.24, 0.62, 0.08],
		] as const)
			b.pole(pale, x, h + y, -10, r, d, true);
		b.box(ivory, x, h + 4.34, -10, 1.33, 0.16, 1.33);
	}
	b.box(ivory, 0, h + 5.12, -10.88, 10.38, 1.5, 3.57);
	for (const [y, w, t, z] of [
		[4.44, 10.49, 0.15, -9.07],
		[5.12, 10.6, 0.14, -9.04],
		[5.7, 10.77, 0.15, -8.99],
		[5.92, 10.97, 0.2, -8.92],
		[5.26, 19.5, 0.22, -11.87],
	] as const)
		b.box(pale, 0, h + y, z, w, t, 0.35);
	for (let i = -10; i <= 10; i++)
		b.box(ivory, i * 0.492, h + 4.79, -9.027, 0.464, 0.44, 0.15);
	for (let i = -13; i <= 13; i++) {
		b.box(ivory, i * 0.382, h + 6.19, -9.32, 0.293, 0.47, 0.35);
		b.pole(stone, i * 0.382, h + 6.454, -9.32, 0.135, 0.085);
	}
	b.sign(
		0x383f39,
		"#f7ecd0",
		"THE INDIAN ASSOCIATION FOR THE CULTIVATION OF SCIENCE",
		0,
		h + 6.28,
		-9.079,
		5.54,
		0.47,
	);
}
function house(
	b: Build,
	w: number,
	floors: number,
	shop: number,
	depth: number,
) {
	const paint = b.pick([
		0xbd865f, 0xcbb781, 0xbab694, 0x99aca0, 0xb47560, 0xad9a87, 0xceac8f,
	]);
	const timber = b.pick([0x365b50, 0x45554a, 0x4b625d, 0x6a4137, 0x405057]);
	const ht = 3.41 * floors;
	const shopBase = shop >= 0 ? 3.05 : 0;
	const bearing = () =>
		b.box(paint, 0, (ht + shopBase) / 2, -depth / 2, w, ht - shopBase, depth);
	if (shop < 0 && b.random() < 0.27) b.use("brick", bearing);
	else bearing();
	if (shop >= 0) {
		b.box(paint, 0, 1.533, -(depth + 1.63) / 2, w, 3.066, depth - 1.63);
		for (const side of [-1, 1])
			b.box(paint, side * (w / 2 - 0.125), 1.54, -0.81, 0.25, 3.08, 1.62);
	} else b.use("stone", () => b.box(0x8b7965, 0, 0.26, 0.024, w, 0.52, 0.145));
	const n = Math.max(3, Math.floor(w / 2.19));
	const balcony = b.random() > 0.31;
	const form = b.pick([0, 1, 2]);
	const ledge = balcony ? 1.1 : 0.31;
	for (let f = 0; f < floors; f++) {
		const y = f * 3.41;
		for (let i = 0; i < n; i++) {
			const x = ((i - (n - 1) * 0.5) * (w - 0.58)) / n;
			if (f > 0 || (shop < 0 && Math.abs(x) > 0.97))
				b.use("wood", () => shutters(b, x, y + 1.65, 0.032, timber));
			if (form !== 1 && (f > 0 || (shop < 0 && Math.abs(x) > 0.97)))
				fanlight(b, x, y + 2.697, 0.122, 1.347, 0.395, ivory);
			if (f > 0 && balcony) {
				b.box(timber, x, y + 1.57, 0.99, 0.105, 3.14, 0.105);
				for (const s of [-1, 1])
					b.between(
						timber,
						[x, y + 2.6, 0.99],
						[x + s * 0.55, y + 3.18, 0.99],
						0.055,
					);
			}
		}
		for (const s of [-1, 1])
			b.box(ivory, s * (w / 2 - 0.13), y + 1.62, 0.03, 0.227, 3.18, 0.24);
		if (f > 0 && balcony) b.use("wood", () => gallery(b, w, y, timber, form));
		b.box(stone, 0, y + 3.21, ledge * 0.45, w, 0.18, ledge + 0.12);
		b.box(ivory, 0, y + 3.36, ledge * 0.45, w, 0.13, ledge + 0.27);
	}
	if (form === 0)
		for (let j = -4; j <= 4; j++)
			b.box(pale, j * w * 0.11, ht + 0.734, -0.112, 0.39, 0.179, 0.35);
	b.box(paint, 0, ht + 0.28, -0.1, w, 0.57, 0.3);
	b.box(ivory, 0, ht + 0.61, -0.1, w, 0.105, 0.42);
	if (shop >= 0) shopfront(b, shop, w, timber);
	else {
		const home = b.random();
		if (home < 0.46) fanlight(b, 0, 2.552, 0.34, 1.51, 0.516, ivory);
		const lights = [[-0.93, 2.041, 0.391] as const];
		b.lit(lights, () =>
			b.use("wood", () => {
				b.box(timber, 0, 1.19, 0.21, 1.46, 2.38, 0.28);
				b.box(stone, 0, 2.51, 0.25, 1.72, 0.18, 0.37);
				for (const side of [-1, 1]) {
					for (let i = 0; i < 3; i++) {
						b.box(
							0x644933,
							side * 0.346,
							0.425 + i * 0.73,
							0.364,
							0.584,
							0.626,
							0.035,
						);
						b.box(
							timber,
							side * 0.346,
							0.425 + i * 0.73,
							0.381,
							0.531,
							0.561,
							0.038,
						);
					}
					b.pole(0xb48950, side * 0.113, 1.086, 0.422, 0.024, 0.171);
				}
				if (home >= 0.46) {
					b.box(iron, 0, 2.746, 0.183, 1.43, 0.37, 0.165);
					for (let k = -5; k <= 5; k++)
						b.box(timber, k * 0.131, 2.746, 0.281, 0.043, 0.36, 0.06);
					b.box(timber, 0, 2.969, 0.194, 1.836, 0.116, 0.357);
				}
				b.box(iron, -0.935, 2.294, 0.216, 0.08, 0.067, 0.468);
				lamp(b, lights[0]!, 2.294);
			}),
		);
		b.box(stone, 0, 0.064, 0.439, 1.83, 0.128, 0.69);
		if (home < 0.26) {
			b.put("seat", 1.936, 0, 0.496);
			b.put("flowers", -1.569, 0, 0.546);
		} else if (home < 0.59) {
			b.put("cask", 1.751, 0, 0.513);
			b.put("box", 2.343, 0, 0.519, 0.043);
			b.put("wicker", 2.31, 0.451, 0.522);
		} else {
			for (const x of [-2.2, -1.63, 1.44]) b.put("flowers", x, 0, 0.51, 0.11);
		}
		if (home > 0.46) {
			b.box(0x9c593c, 0, 2.976, 0.481, 2.093, 0.114, 1.03, [0.163, 0, 0]);
			for (let i = -6; i <= 6; i++)
				b.between(
					0x914528,
					[i * 0.159, 3.128, 0.044],
					[i * 0.159, 2.961, 0.974],
					0.047,
				);
		}
		b.pole(0x5a4c3f, w * 0.5 - 0.33, ht * 0.5, 0.189, 0.063, ht);
		for (let k = 1; k < ht; k += 1.7)
			b.pole(iron, w * 0.5 - 0.33, k, 0.189, 0.083, 0.071);
	}
}
export function calcutta(b: Build) {
	b.box(0x927e63, 0, -0.33, 6, 150, 0.44, 77);
	// Surface joins are shared across the two junctions, with no overlapping faces.
	b.path([-68, 0], [68, 0], {
		width: 6.16,
		paving: "stones",
		tram: { gauge: 1.44, spacing: 3.06, pavement: 2.35 },
		tint: 0xffead6,
		scale: 1.68,
		wet: 0.91,
	});
	b.path([-11, -8.6], [11, -8.6], {
		width: 5.6,
		paving: "stones",
		tint: 0xffeddf,
		scale: 0.78,
		wet: 0.43,
	});
	b.path([-30, 21], [30, 21], {
		width: 5.8,
		paving: "earth",
		tint: 0xffdec2,
		wet: 0.84,
	});
	for (const s of [-1, 1]) {
		b.path([s * lane.x, 5.8], [s * lane.x, 18.1], {
			width: 6.4,
			paving: "tiles",
			tint: 0xf9b791,
			scale: 0.57,
			wet: 0.78,
		});
		for (const x of posts) {
			b.pole(iron, x, 3.16, s * 4.1, 0.086, 6.32);
			b.pole(iron, x, 0.43, s * 4.1, 0.155, 0.86);
			for (const y of [0.22, 0.85, 5.35, 6.11])
				b.pole(rails, x, y, s * 4.1, 0.14, 0.1);
			b.between(iron, [x, 4.63, s * 4.1], [x, 5.42, s * 3.14], 0.035);
			b.box(iron, x, 5.39, s * 3.6, 0.065, 0.08, 1.29);
			b.use("light", () => b.pole(0xffe2a0, x, 5.19, s * 3.14, 0.146, 0.32));
			for (const h of [0.077, 0.136, 0.996, 1.051, 5.032])
				b.pole(rails, x, h, s * 4.1, 0.173, 0.054);
			for (const a of [-1, 1])
				b.pole(iron, x + a * 0.123, 5.187, s * 3.14, 0.014, 0.34);
			b.pole(iron, x, 5.024, s * 3.14, 0.172, 0.055);
			b.pole(iron, x, 5.36, s * 3.14, 0.29, 0.08);
			if (s === 1) b.box(0x493f38, x, 6, 0, 0.017, 0.017, 8.2);
		}
		b.box(iron, 0, 5.99, s * 1.53, 91, 0.021, 0.022);
		for (let k = 0; k < 4; k++)
			b.at(s * (14.25 + k * 7.45), 0, -5.65, 0, () =>
				house(
					b,
					7.45,
					2 + Math.floor(b.random() * 2),
					k + 7 + (s > 0 ? 4 : 0),
					9,
				),
			);
		for (let k = 0; k < 3; k++)
			b.at(s * (30.7 + 7.5 * k), 0, 5.95, Math.PI, () =>
				house(b, 7.5, 3, k + 2, 6),
			);
		for (let k = 0; k < 2; k++) {
			b.at(s * (lane.x + 3.3), 0, 15.5 + 6.4 * k, (-s * Math.PI) / 2, () =>
				house(b, 6.34, 2 + k, -1, 6),
			);
			b.at(s * (lane.x - 3), 0, 9 + 6 * k, (s * Math.PI) / 2, () =>
				house(b, 5.95, 3, -1, 0.16),
			);
		}
		// Beyond the walking limit the road continues, with a break in the roofs.
		for (let j = 0; j < 3; j++) {
			b.at(s * (43.8 + j * 7.44), 0, -5.64, 0, () =>
				house(b, 7.42, 2 + (j % 2), -1, 8),
			);
			b.at(s * (53.18 + j * 7.47), 0, 5.91, Math.PI, () =>
				house(b, 7.43, 2, -1, 8),
			);
		}
		b.at(s * 68, 0, 0.12, (-s * Math.PI) / 2, () => house(b, 18, 2, -1, 7));
		b.plant("shade", s * 38, -4.14, 11.9);
		b.plant("shade", s * 46, 4.2, 9.8);
		b.at(s * 26.93, 0, 8.95, (-s * Math.PI) / 2, () => {
			for (const y of [1.56, 4.87, 8.41]) {
				for (const x of [-1.43, 1.43]) shutters(b, x, y, 0.04, 0x495c52);
				b.box(ivory, 0, y + 1.43, 0.061, 5.92, 0.12, 0.26);
			}
			b.sign(
				0x304641,
				"#f8e6c7",
				"BOW BAZAR   ST.",
				0,
				2.924,
				0.245,
				2.27,
				0.337,
			);
		});
		washing(b, s * lane.x, 13.82, 0);
		washing(b, s * 11.89, 21, Math.PI / 2);
		b.plant("shade", s * 8, -7.6, 9.75);
		b.plant("shade", s * 26.78, 22, 8.7);
		b.plant("coconut", s * 9.95, -10.9, 11.2);
	}
	for (let k = 0; k < 6; k++) {
		const x = -17.5 + 7 * k;
		b.at(x, 0, 6, Math.PI, () => house(b, 6.99, 3, k, 6));
		b.at(x, 0, lane.z - 3, 0, () => house(b, 6.99, 2 + (k % 2), -1, 5.99));
	}
	for (let k = -4; k <= 4; k++)
		b.at(k * 6.5, 0, lane.z + 2.91, Math.PI, () =>
			house(b, 6.49, 2 + (k % 2 === 0 ? 1 : 0), -1, 6),
		);
	for (let k = -3; k <= 3; k++)
		b.plant("coconut", k * 7.8, 30, 8 + b.random() * 5);
	association(b);
}
