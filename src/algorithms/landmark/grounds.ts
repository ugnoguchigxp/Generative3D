/** Grounds for the two exterior studies. All layout work is in metres about the architectural centre. */
import {
	bar,
	board,
	built,
	frame,
	point,
	quad,
	toned,
	turned,
	within,
	type Built,
	type Frame,
	type Of,
	type Rgb,
} from "../house/pieces";
import { seeded } from "../limits";
import { randomOf } from "../random";
import { understood, type Values } from "../values";
import type { V } from "../vector";
import { HOME } from "./kit";
import {
	buildingValues,
	halfAngle,
	lawnLevel,
	pentagonPlan as plan,
	residence,
} from "./washington";

const values = {
	building: {
		means: "Exterior and grounds",
		usual: "white-house",
		of: ["white-house", "pentagon"],
	},
	...buildingValues,
	garden: {
		means: "Depth of the surrounding lawns",
		usual: 1,
		least: 0.8,
		most: 1.3,
	},
	trees: {
		means: "Relative density of planting",
		usual: 1,
		least: 0,
		most: 1.5,
	},
} as const satisfies Values;
const chalk: Of = { stuff: "paint", tint: [0.91, 0.904, 0.86] },
	stone: Of = { stuff: "concrete", tint: [0.76, 0.736, 0.67] };
const iron: Of = { stuff: "iron", tint: [0.144, 0.169, 0.169] };
const water: Of = { stuff: "water", tint: [0.59, 0.752, 0.786] };
const tau = 2 * Math.PI;

function flag(out: Built, f: Frame, height: number, size: number) {
	turned(
		out,
		f,
		[0, 0, 0],
		[
			[0.13, 0],
			[0.13, 0.37],
			[0.076, 0.46],
			[0.047, height],
			[0.109, height + 0.1],
			[0, height + 0.225],
		],
		stone,
	);
	const cloth = (tint: Rgb): Of => ({ stuff: "cloth", tint });
	const blue = cloth([0.207, 0.27, 0.44]),
		red = cloth([0.69, 0.214, 0.243]),
		white = cloth([0.959, 0.937, 0.864]);
	const fold = (u: number, v: number, d = 0): V => [
		u * size,
		height - 0.16 - size * (v + 0.072 * u + 0.035 * Math.sin(u * 3)),
		d + size * (0.082 * Math.sin(u * 9 - v * 1.1) * u + 0.078 * u),
	];
	for (let j = 0; j < 13; j++)
		for (let i = 0; i < 30; i++) {
			const x = i / 30,
				r = (i + 1) / 30,
				y = j / 24.7,
				t = (j + 1) / 24.7;
			quad(
				out,
				f,
				[fold(x, t), fold(r, t), fold(r, y), fold(x, y)],
				j < 7 && i < 12 ? blue : j % 2 ? white : red,
			);
		}
	for (let j = 0; j < 9; j++)
		for (let i = j % 2; i < 11; i += 2) {
			const u = (1 + i) / 30,
				v = (1 + j) * 0.028,
				r = 0.009;
			for (const d of [-0.012, 0.012])
				quad(
					out,
					f,
					[
						fold(u - r, v, d),
						fold(u, v + r, d),
						fold(u + r, v, d),
						fold(u, v - r, d),
					],
					white,
				);
		}
}

function fountain(out: Built, f: Frame) {
	turned(
		out,
		f,
		[0, 0, 0],
		[
			[4.57, -0.02],
			[4.57, 0.207],
			[4.47, 0.26],
			[4.47, 0.397],
			[4.55, 0.42],
			[4.55, 0.49],
			[4.19, 0.49],
			[4.19, 0.22],
		],
		stone,
		80,
	);
	turned(
		out,
		f,
		[0, 0.352, 0],
		[
			[4.21, 0],
			[0, 0],
		],
		water,
		80,
	);
	const stream: Of = { stuff: "water", tint: [0.86, 0.943, 0.97] };
	for (let j = 0; j < 82; j++) {
		const g = within(f, [0, 0.35, 0], (j * tau) / 82);
		const r =
			j % 2 ? 2.42 + 0.56 * Math.sin(j * 13) : 0.63 + 0.31 * Math.cos(j * 19);
		const path = (t: number): V => [
			0,
			4 *
				t *
				(1 - t) *
				(j % 2 ? 0.93 + 0.22 * Math.sin(j * 3) : 2.12 + 0.57 * Math.sin(8 * j)),
			0.23 + t * r,
		];
		for (let k = 0; k < 12; k++)
			bar(out, g, path(k / 12), path((k + 1) / 12), 0.028, 0.024, stream);
	}
}

function fence(out: Built, z: number, high: number) {
	const f = frame([0, high, z]);
	board(out, f, [-61, 0, -0.18], [61, 0.28, 0.18], stone);
	for (const y of [0.44, 1.68, 1.86])
		board(out, f, [-61, y, -0.059], [61, y + 0.053, 0.059], iron);
	for (let i = -300; i <= 300; i++) {
		const x = i * 0.2;
		if (i % 15 === 0)
			turned(
				out,
				f,
				[x, 0.28, 0],
				[
					[0.113, 0],
					[0.083, 0.31],
					[0.083, 1.66],
					[0.133, 1.7],
					[0.168, 1.8],
					[0, 2],
				],
				iron,
				8,
			);
		else {
			board(out, f, [x - 0.021, 0.274, -0.02], [x + 0.021, 1.98, 0.02], iron);
			turned(
				out,
				f,
				[x, 1.96, 0],
				[
					[0.049, 0],
					[0, 0.178],
				],
				iron,
				5,
			);
		}
	}
}

/** Short garden lanterns on the paths beside the house. */
function lantern(out: Built, f: Frame) {
	turned(
		out,
		f,
		[0, 0, 0],
		[
			[0.238, 0],
			[0.238, 0.13],
			[0.178, 0.17],
			[0.178, 0.48],
			[0.128, 0.62],
			[0.097, 0.75],
			[0.068, 2.35],
			[0.147, 2.41],
			[0.14, 2.49],
			[0.26, 2.61],
			[0.264, 2.66],
		],
		iron,
	);
	turned(
		out,
		f,
		[0, 2.65, 0],
		[
			[0.233, 0],
			[0.319, 0.612],
		],
		{ stuff: "lamp", tint: [0.934, 0.878, 0.729] },
		6,
	);
	for (let i = 0; i < 6; i++) {
		const side = within(f, [0, 2.65, 0], Math.PI / 2 + (i * Math.PI) / 3);
		bar(out, side, [0, 0, 0.234], [0, 0.617, 0.318], 0.036, 0.037, iron);
	}
	turned(
		out,
		f,
		[0, 3.24, 0],
		[
			[0.365, 0],
			[0.365, 0.077],
			[0.12, 0.221],
			[0.051, 0.284],
			[0.075, 0.336],
			[0, 0.434],
		],
		iron,
		6,
	);
}

function wings(out: Built) {
	for (const sign of [-1, 1]) {
		const f = frame([sign * (residence.wide / 2 + 19), 0, 1]);
		board(out, f, [-19.04, 0, -3.2], [19.04, 3.25, 3.2], stone);
		board(out, f, [-19, 3.25, -0.96], [19, 7.36, 0.96], chalk);
		for (let j = 0; j < 15; j++) {
			const x = (j - 7) * 2.64;
			for (const z of [-2.61, 2.61]) {
				turned(
					out,
					f,
					[x, 3.25, z],
					[
						[0.391, 0],
						[0.395, 0.18],
						[0.317, 0.32],
						[0.269, 3.72],
						[0.387, 3.82],
						[0.392, 4.05],
					],
					chalk,
				);
				board(
					out,
					f,
					[x - 0.69, 3.72, Math.sign(z) * 0.928],
					[x + 0.69, 6.83, Math.sign(z) * 0.928 + 0.066],
					iron,
				);
			}
		}
		board(out, f, [-19, 7.27, -3.12], [19, 7.84, 3.12], stone);
		board(out, f, [-19, 7.84, -3.35], [19, 8.05, 3.35], chalk);
	}
}

type Plant = {
	x: number;
	y: number;
	z: number;
	tall: number;
	turn: number;
	seed: number;
};
type Fitting = { at: V; turn: number };
export function grounds(
	changes: Readonly<Record<string, unknown>>,
	seed: number,
) {
	seeded(seed);
	const { building, trees, scale, garden } = understood(values, changes);
	const pentagon = building === "pentagon";
	const out = built(),
		ground = built();
	const random = randomOf(seed, 19);
	const lamps: Fitting[] = [],
		planters: Fitting[] = [],
		grove: Plant[] = [];
	const level = (z: number) => (pentagon ? 0 : lawnLevel(z));
	const groundAt = (_x: number, z: number) => level(z / scale) * scale;
	const place = (x: number, z: number, turn = 0, y = level(z)): Fitting => ({
		at: [x * scale, y * scale, z * scale],
		turn,
	});
	const plant = (x: number, z: number, tall: number) => {
		if (!trees) return;
		grove.push({
			x: x * scale,
			y: level(z) * scale,
			z: z * scale,
			tall: tall * scale,
			seed: random(),
			turn: random() * tau,
		});
	};
	const shrub = (
		x: number,
		z: number,
		r: number,
		tint: Rgb = [0.267, 0.374, 0.18],
		h = r * 1.64,
	) => {
		const of: Of = {
			stuff: "leaves",
			tint: toned(tint, 0.761 + 0.45 * random()),
		};
		turned(
			out,
			HOME,
			[x, level(z) - 0.023, z],
			[
				[r * 0.65, 0],
				[r, h * 0.39],
				[r * 0.77, h * 0.84],
				[0, h],
			],
			of,
			7,
		);
	};
	const flowers = (x: number, z: number, r: number) => {
		shrub(x, z, r, [0.238, 0.355, 0.146], r * 0.6);
		for (let j = 0; j < 9; j++) {
			const a = random() * tau,
				d = random() * 0.8 * r;
			shrub(
				x + d * Math.cos(a),
				z + d * Math.sin(a),
				r * 0.234,
				j % 3 ? [0.79, 0.24, 0.29] : [0.95, 0.82, 0.675],
				r * (0.56 + 0.21 * random()),
			);
		}
	};
	// A stepped grid samples the same curved transition used for the trees and the two lawns.
	const limit = 2600;
	const edges = pentagon
		? [-limit, limit]
		: [-limit, ...Array.from({ length: 45 }, (_, i) => i / 2 - 11), limit];
	for (let i = 1; i < edges.length; i++) {
		const z = edges[i]!,
			b = edges[i - 1]!;
		quad(
			ground,
			HOME,
			[
				[-limit, level(z), z],
				[limit, level(z), z],
				[limit, level(b), b],
				[-limit, level(b), b],
			],
			stone,
		);
	}
	if (!pentagon) {
		wings(out);
		flag(out, frame([0, 20, 0], -0.16), 9.15, 4.36);
		const basin = 26 + 16 * garden;
		fountain(out, frame([0, residence.north, basin]));
		fence(out, 57 + 14 * garden, residence.north);
		for (let i = 0; i < 58; i++) {
			const a = (tau * i) / 58;
			flowers(Math.sin(a) * 5.34, basin + Math.cos(a) * 5.34, 0.357);
		}
		for (const sign of [-1, 1]) {
			for (const z of [-16, 15.37]) {
				for (let u = 10; u < 26; u += 0.82) {
					shrub(u * sign, z, 0.64 + random() * 0.332);
					if (z > 0 || u > 15) flowers(u * sign, z + Math.sign(z) * 1.18, 0.49);
				}
			}
			for (const z of [21.7, 32, basin + 7, -23.5]) {
				const x = sign * (z === 21.7 ? 11.2 : z === 32 ? 21 : 19);
				lamps.push(place(x, z, (sign * Math.PI) / 2));
				lantern(out, frame([x, level(z), z]));
			}
			planters.push(
				place(sign * 7.61, 21.39, 0, residence.porch),
				place(sign * 10.56, 17.07),
				place(sign * 17, -22.4),
			);
			for (let i = 0; i < 27 * trees; i++) {
				const side = i % 2 ? 1 : -1;
				const z = side * (17 + random() * 64 * garden);
				const x = sign * (31 + random() * 39);
				if (Math.abs(z) < 22 && Math.abs(x) < 39) continue;
				plant(x, z, 9 + random() * 13);
			}
			for (let j = 0; j < 19 * trees; j++)
				plant(
					sign * (70 + random() * 21),
					-40 + random() * 82,
					14 + random() * 10,
				);
			for (let j = 0; j < 21 * trees; j++)
				plant(
					sign * (8 + random() * 76),
					-70 - random() * 15,
					12 + random() * 11,
				);
			for (const z of [-36, 35, 56])
				plant(sign * (28 + random() * 3), z, 13 + random() * 6);
		}
	} else {
		const d = plan.apothem;
		for (let i = 0; i < 5; i++) {
			const angle = i * 2 * halfAngle,
				f = frame([0, 0, 0], angle);
			const at = (x: number, z: number) => {
				const [u, , v] = point(f, [x, 0, z]);
				return [u, v] as const;
			};
			for (const sign of [-1, 1]) {
				for (const u of [25, 52, 89, 127])
					lamps.push(place(...at(sign * u, d + 14), angle));
				for (const u of [12, 23, 30])
					planters.push(place(...at(sign * u, d + 11.9), angle));
				for (let j = 0; j < 87; j++) {
					const u = 24 + j * 1.29;
					if (j % 24 > 20) continue;
					shrub(
						...at(sign * u, d + 5.13 + random() * 0.37),
						0.715 + random() * 0.45,
						[0.258, 0.341, 0.164],
						0.76 + random() * 0.56,
					);
					if (i < 2 && j % 2 === 1) flowers(...at(sign * u, d + 6.2), 0.43);
				}
				for (let j = 0; j < 10 * trees; j++) {
					const t = (j + 0.46) / (10 * trees + 0.5);
					plant(
						...at(sign * (34 + t * 99), d + 19.5 * garden),
						7 + random() * 5,
					);
				}
				for (let j = 0; j < 4 * trees; j++) {
					const t = (j + 0.42) / (4 * trees + 0.5);
					plant(
						...at(sign * (5 + t * 23), 43 + random() * 5),
						6 + random() * 5,
					);
				}
				for (let j = 0; j < 10 * trees; j++) {
					const offset = (160 + random() * 93) * garden;
					plant(
						...at(
							sign * ((d + offset) * Math.tan(halfAngle) - random() * 16),
							d + offset,
						),
						11 + random() * 8,
					);
				}
				for (let j = 0; j < 61 * trees; j++) {
					const offset = (58 + random() * 193) * garden;
					if ((i === 0 || i === 3) && offset < 149 * garden) continue;
					const u =
						sign * (21 + random() * ((d + offset) * Math.tan(halfAngle) - 24));
					plant(...at(u, d + offset), 8 + random() * 12);
				}
			}
			// A few low buildings beyond the tree belt keep a continuous horizon.
			for (let j = -5; j <= 5; j++) {
				if (!j) continue;
				const z = d + 465 + garden * (17 + random() * 110),
					x = j * 87;
				const h = 12 + random() * 41;
				const tint: Rgb = [0.419, 0.435, 0.438];
				board(out, f, [x - 18, h, z - 12], [x + 17, h + 1.36, z + 10], iron);
				board(
					out,
					f,
					[x - 14, h + 1.35, z - 5],
					[x - 2, h + 4.34, z + 4],
					stone,
				);
				board(out, f, [x - 22, 0, z - 16], [x + 22, h, z + 16], {
					stuff: "facade",
					tint,
					seed: Math.floor(random() * 256),
				});
				board(
					out,
					f,
					[x - 22.4, h, z - 16.4],
					[x + 22.4, h + 0.53, z + 16.4],
					stone,
				);
			}
			if (i < 2) flag(out, within(f, [0, 15.6, d + 5.8]), 11.21, 5.47);
		}
	}
	return {
		building,
		scale,
		garden,
		ground,
		groundAt,
		out,
		lamps,
		planters,
		grove,
	};
}
