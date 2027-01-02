import {
	bar,
	frame,
	point,
	quad,
	turned,
	within,
	type Built,
	type Frame,
	type Of,
} from "../house/pieces";
import type { V } from "../vector";
import {
	base,
	blue,
	brass,
	clay,
	cream,
	dark,
	red,
	stone,
	surface,
	wood,
	workshop,
	type Yard,
} from "./build";
import {
	coil,
	dishes,
	fabric,
	flax,
	hanging,
	indigo,
	jar,
	lamp,
	madder,
	ochre,
	potHerbs,
	sling,
	tub,
} from "./craft";
import { face } from "./ornament";
import { fitting, type GreekTown } from "./plan";
import { baths } from "./south";
const green = surface("paint", [0.174, 0.384, 0.376]);
const copper = surface("iron", [0.685, 0.394, 0.211]);
const water = surface("water", [0.132, 0.416, 0.397]);
const tau = 2 * Math.PI;

/** Shallow seat bath with a raised back towards the wall, a rolled lip and a foot well. */
export function hipBath(shape: Built, f: Frame) {
	const rows: readonly [number, number, number, Of][] = [
		[0.472, 0.721, 0.006, ochre],
		[0.519, 0.784, 0.085, ochre],
		[0.528, 0.804, 0.14, ochre],
		[0.532, 0.81, 0.174, copper],
		[0.566, 0.837, 0.389, ochre],
		[0.574, 0.845, 0.408, green],
		[0.574, 0.845, 0.428, cream],
		[0.58, 0.85, 0.466, ochre],
		[0.629, 0.879, 0.492, ochre],
		[0.633, 0.893, 0.539, ochre],
		[0.608, 0.883, 0.573, cream],
		[0.533, 0.815, 0.571, cream],
		[0.486, 0.779, 0.536, ochre],
		[0.474, 0.757, 0.468, ochre],
		[0.442, 0.727, 0.302, green],
		[0.392, 0.661, 0.122, green],
		[0.001, 0.002, 0.122, green],
	];
	const rim = (j: number, i: number): V => {
		const [w, d, h] = rows[j]!,
			a = (tau * i) / 28;
		const lift = j >= 6 && j <= 13 ? 0.263 * Math.max(0, -Math.cos(a)) ** 2 : 0;
		return [w * Math.sin(a), h + lift, d * Math.cos(a)];
	};
	for (let j = 1; j < rows.length; j++)
		for (let i = 0; i < 28; i++) {
			quad(
				shape,
				f,
				[rim(j - 1, i), rim(j - 1, i + 1), rim(j, i + 1), rim(j, i)],
				rows[j]![3],
			);
		}
	for (let i = 0; i < 28; i++) {
		const edge = (a: number, r: number): V => [
			r * 0.454 * Math.sin(a),
			0.332,
			r * 0.747 * Math.cos(a),
		];
		const a = (tau * i) / 28,
			b = (tau * (i + 1)) / 28;
		quad(
			shape,
			f,
			[edge(a, 0.001), edge(a, 1), edge(b, 1), edge(b, 0.001)],
			water,
		);
	}
	const { block, disc } = face(shape, f);
	block(stone, -0.326, 0.298, -0.621, 0.652, 0.083, 0.367);
	block(ochre, -0.324, 0.381, -0.607, 0.648, 0.028, 0.324);
	disc(brass, 0, 0.267, 0.813, 0.068, 0.049);
	for (const dx of [-0.037, 0, 0.037])
		disc(dark, dx, 0.267, 0.862, 0.009, 0.004);
	for (const s of [-1, 1]) {
		block(stone, s * 0.468 - 0.068, 0, -0.537, 0.136, 0.105, 0.99);
		bar(
			shape,
			f,
			[s * 0.574, 0.479, -0.207],
			[s * 0.704, 0.659, -0.15],
			0.054,
			0.061,
			copper,
		);
		bar(
			shape,
			f,
			[s * 0.704, 0.659, -0.151],
			[s * 0.704, 0.659, 0.151],
			0.054,
			0.061,
			copper,
		);
		bar(
			shape,
			f,
			[s * 0.704, 0.659, 0.15],
			[s * 0.574, 0.479, 0.207],
			0.054,
			0.061,
			copper,
		);
	}
}

function portico({ box, shape, pave, slope, details }: Yard) {
	const { x, steps: z, rise, tread, level, passage } = baths;
	for (let k = 0; k < 2; k++)
		box(
			stone,
			x - 5.862 + 0.127 * k,
			k * rise,
			z + tread * k,
			11.724 - 0.254 * k,
			rise,
			3.31 - tread * k,
		);
	box(
		stone,
		x - 5.604,
		rise * 2,
		z + 2 * tread,
		11.208,
		rise - 0.018,
		passage - z - 2 * tread,
	);
	pave(
		"portico",
		x - 5.604,
		level,
		z + 2 * tread,
		11.208,
		passage - z - 2 * tread,
		0.021,
	);
	const f = frame([x, level, z], Math.PI);
	const { block, disc, palm } = face(shape, f);
	for (const side of [-1, 1]) {
		const start = side < 0 ? -5.58 : 1.312;
		block(cream, start, 0, -3.63, 4.268, 3.44, 0.357);
		block(green, start, 0, -3.29, 4.268, 0.954, 0.066);
		block(red, start, 0.962, -3.279, 4.268, 0.071, 0.079);
		block(cream, side * 5.361 - 0.21, 0, -7.73, 0.42, 3.466, 4.146);
		block(wood, side * 1.244 - 0.114, 0, -3.748, 0.228, 2.795, 0.546);
		block(blue, side * 1.244 - 0.033, 0.24, -3.209, 0.066, 2.263, 0.032);
		block(wood, side * 2.996 - 0.964, 0.438, -3.251, 1.93, 0.116, 0.483);
		for (const a of [-0.748, 0.748])
			block(stone, side * 2.996 + a - 0.093, 0, -3.226, 0.186, 0.438, 0.372);
		potHerbs(shape, within(f, [side * 4.839, 0, -2.828]));
		for (const dx of [1.88, 4.26]) {
			const a = dx * side;
			block(stone, a - 0.34, 0, -2.08, 0.68, 0.215, 0.68);
			turned(
				shape,
				f,
				[a, 0.215, -1.74],
				[
					[0.322, 0],
					[0.301, 0.118],
					[0.239, 0.165],
					[0.209, 2.643],
					[0.247, 2.719],
					[0.32, 2.817],
					[0.328, 2.886],
				],
				stone,
				22,
			);
			for (const y of [0.366, 2.864])
				turned(
					shape,
					f,
					[a, y, -1.74],
					[
						[0.266, 0],
						[0.283, 0.037],
						[0.269, 0.089],
					],
					green,
					20,
				);
			block(cream, a - 0.374, 3.096, -2.113, 0.748, 0.155, 0.746);
		}
		for (const u of [2.327, 3.674]) {
			details.push({
				piece: "shutter",
				x: x + side * u,
				y: level + 1.676,
				z: z + 3.268,
				turn: Math.PI,
				colour: "blue",
			});
		}
	}
	block(cream, -1.312, 2.71, -3.63, 2.624, 0.737, 0.36);
	block(dark, -1.498, 2.592, -3.784, 2.996, 0.234, 0.635);
	block(stone, -5.63, 3.244, -2.131, 11.26, 0.391, 0.791);
	block(green, -5.671, 3.384, -1.348, 11.342, 0.254, 0.05);
	for (let i = -11; i <= 11; i++) {
		const a = i * 0.479;
		palm(a, 3.453, -1.291, 0.162, cream, brass);
	}
	block(red, -5.79, 3.642, -2.331, 11.58, 0.146, 1.109);
	block(wood, -5.64, 3.418, -6.087, 11.28, 0.197, 4.016);
	for (let j = -7; j <= 7; j++)
		block(wood, j * 0.763 - 0.052, 3.316, -5.985, 0.104, 0.121, 4.173);
	// A bowl and three streams above the open doorway.
	disc(green, 0, 3.067, -3.222, 0.371, 0.063);
	for (const a of [-0.153, 0, 0.153])
		bar(
			shape,
			f,
			[a, 3.26, -3.143],
			[a - 0.051, 3.043, -3.143],
			0.039,
			0.041,
			cream,
		);
	for (let j = -5; j < 5; j++)
		bar(
			shape,
			f,
			[j * 0.049, 2.932 + 0.0039 * j * j, -3.14],
			[(j + 1) * 0.049, 2.932 + 0.0039 * (j + 1) ** 2, -3.14],
			0.042,
			0.036,
			brass,
		);
	slope(clay, x - 5.848, z + 1.051, 11.696, 4.649, 4.281, 4.824);
}

function boiler(shape: Built, f: Frame) {
	const { block } = face(shape, f);
	block(base, -0.95, 0, -0.036, 1.9, 0.774, 0.998);
	block(dark, -0.474, 0.065, 0.967, 0.948, 0.544, 0.02);
	// A bed of embers, partly covered by split logs, sits behind the grate.
	const coal = surface("planks", [0.148, 0.096, 0.076]);
	for (let row = 0; row < 3; row++)
		for (let j = 0; j < 11; j++) {
			const xpos = (j - 5) * 0.074 + 0.021 * Math.sin(row * 57 + j * 3.74);
			const fuel = { ...surface("lamp", [0.882, 0.232, 0.069]), seed: 1 };
			const h = 0.035 + 0.019 * Math.cos(j * 1.3 + row);
			turned(
				shape,
				f,
				[xpos, 0.097 + 0.047 * row, 1 + 0.014 * Math.sin(3 * j + row)],
				[
					[0.028, 0],
					[0.046, h],
					[0.022, h + 0.017],
					[0.001, h + 0.028],
				],
				j % 4 === row ? coal : fuel,
				7,
			);
		}
	for (let j = 0; j < 4; j++)
		bar(
			shape,
			f,
			[-0.436 + j * 0.163, 0.162 + j * 0.027, 1.052],
			[0.012 + j * 0.131, 0.231 - j * 0.026, 1.063],
			0.05,
			0.051,
			coal,
		);
	for (let i = -3; i <= 3; i++)
		block(brass, 0.125 * i - 0.014, 0.081, 1.093, 0.028, 0.525, 0.041);
	block(ochre, -1.012, 0.731, -0.061, 2.024, 0.138, 1.036);
	turned(
		shape,
		f,
		[0, 0.869, 0.548],
		[
			[0.346, 0],
			[0.591, 0.306],
			[0.602, 0.54],
			[0.478, 0.706],
			[0.592, 0.724],
			[0.589, 0.808],
			[0.527, 0.822],
			[0.464, 0.735],
		],
		copper,
		28,
	);
	turned(
		shape,
		f,
		[0, 1.596, 0.548],
		[
			[0.49, 0],
			[0.001, 0],
		],
		water,
		28,
	);
	for (const s of [-1, 1]) {
		block(brass, s * 0.596 - 0.138, 1.466, 0.506, 0.276, 0.081, 0.079);
		block(stone, s * 0.864 - 0.071, 0.852, 0.044, 0.142, 0.347, 0.342);
		lamp(shape, within(f, [s * 0.868, 1.199, 0.226], s * 0.68));
	}
}

export function bathhouse({ commercial }: GreekTown) {
	const yard = workshop();
	const { shape, pave, details, props } = yard;
	const { x, z, level, radius, segments } = baths;
	for (const s of [-1, 1]) {
		const corner = s < 0 ? x - 13 : x + 5.58;
		yard.box(cream, corner, 0, z - 8.4, 7.42, 2.627, 0.363);
		yard.box(green, corner, 1.915, z - 8.46, 7.42, 0.137, 0.142);
		yard.box(clay, corner - 0.07, 2.482, z - 8.579, 7.57, 0.224, 0.697);
		yard.box(base, corner, 0, z - 8.44, 7.42, 0.488, 0.509);
	}
	portico(yard);
	pave("mosaic", x - radius, level, z - radius, 2 * radius, 2 * radius);
	const centre = frame([x, level, z]);
	const half = radius * Math.tan(Math.PI / segments);
	for (let i = 0; i < segments; i++) {
		const spoke = within(centre, [0, 0, 0], (i * tau) / segments);
		const f = within(spoke, [0, 0, -radius]);
		const { block, palm, disc } = face(shape, f);
		const sill = i === 0 ? 2.853 : 0;
		block(
			cream,
			-half - 0.058,
			sill,
			-0.318,
			2 * half + 0.116,
			3.886 - sill,
			0.318,
		);
		if (i === 0) {
			for (const s of [-1, 1])
				block(wood, s * 1.131 - 0.113, 0, -0.374, 0.226, 2.866, 0.459);
			block(wood, -1.262, 2.686, -0.374, 2.524, 0.201, 0.459);
		} else {
			block(green, -half, 0, 0.002, 2 * half, 1.009, 0.048);
			block(stone, -half, 0, 0.049, 2 * half, 0.221, 0.057);
			block(red, -half, 1.029, 0.002, 2 * half, 0.101, 0.044);
			block(wood, -half, 1.206, 0, 2 * half, 0.094, 0.211);
			if (i === segments / 2) boiler(shape, f);
			else {
				const shade = i % 2 ? indigo : madder;
				const side = i % 2 ? 1 : -1;
				const a = side * 0.679;
				block(wood, a - 0.339, 2.148, 0.021, 0.678, 0.059, 0.17);
				hanging(
					shape,
					within(f, [a, 1.37, 0.19]),
					i % 3 ? shade : flax,
					0.532,
					0.821,
					1 + (i % 3),
				);
				for (const dx of [-0.251, 0.251])
					disc(brass, a + dx, 2.18, 0.18, 0.039, 0.024);
				if (i % 2) jar(shape, within(f, [-a, 1.3, 0.116]), 0.343, 1 + (i % 3));
				else dishes(shape, within(f, [-a, 1.3, 0.113]), 3, 0.103, brass);
				if (i % 3 === 0) {
					const [u, , v] = point(f, [-side * 0.927, 0, 1.112]);
					props.push(fitting("hydria", u, level, v, i * 0.37));
				} else if (i % 3 === 1)
					tub(shape, within(f, [-side * 0.905, 0, 1.436], i * 0.33));
				else coil(shape, within(f, [-side * 0.923, 0, 1.434]), 0.159);
				if (i % 3 === 2)
					fabric(
						shape,
						f,
						i % 2 ? indigo : flax,
						3,
						(u, v) => {
							const drape = 0.019 * Math.sin(14 * u);
							return [
								(u - 0.5) * 0.442,
								0.591 - Math.max(0, 0.5 - v) * 0.713 + drape,
								2.156 -
									(u - 0.5) ** 2 * 0.149 -
									Math.max(0, v - 0.5) * 0.367 +
									drape,
							];
						},
						16,
						6,
					);
				if (i % 3 === 0) {
					const tool = within(f, [side * 0.863, 0.002, 1.414], i);
					dishes(shape, tool, 1, 0.133, brass);
					bar(
						shape,
						tool,
						[0, 0.054, 0.076],
						[0.085, 0.458, 0.068],
						0.022,
						0.027,
						wood,
					);
				}
			}
		}
		block(blue, -half, 2.947, 0.004, 2 * half, 0.39, 0.045);
		for (const y of [2.917, 3.341])
			block(ochre, -half, y, 0, 2 * half, 0.049, 0.078);
		for (let k = -2; k <= 2; k++)
			palm(k * 0.454, 3.062, 0.059, 0.217, cream, brass);
		block(dark, -half, 3.645, -0.005, 2 * half, 0.229, 0.244);
		const pier = within(f, [-half, 0, 0.116], -Math.PI / segments);
		const side = face(shape, pier);
		side.block(stone, -0.151, 0, -0.175, 0.302, 3.694, 0.372);
		for (const y of [0.06, 1.15, 3.434])
			side.block(red, -0.191, y, -0.208, 0.382, 0.089, 0.449);
		side.block(cream, -0.223, 3.539, -0.222, 0.446, 0.119, 0.478);
		if (i % 2 === 1) {
			side.block(dark, -0.049, 3.532, 0.113, 0.098, 0.083, 0.488);
			sling(shape, within(pier, [0, 2.81, 0.526]));
		}
		// The roof is a faceted ring with an open light well. Each pair of opposing rafters meets the inner ring.
		const edge = (r: number, y: number, s: number): V => [
			s * r * Math.tan(Math.PI / segments),
			y,
			-r,
		];
		const roof = (offset: number) =>
			[
				edge(5.917, 3.896 + offset, -1),
				edge(5.917, 3.896 + offset, 1),
				edge(2.431, 5.236 + offset, 1),
				edge(2.431, 5.236 + offset, -1),
			] as const;
		const [a, b, c, d] = roof(0),
			[e, g, h, j] = roof(0.159);
		quad(shape, spoke, [a, b, c, d], wood);
		quad(shape, spoke, [j, h, g, e], clay);
		quad(shape, spoke, [a, e, g, b], red);
		quad(shape, spoke, [d, c, h, j], wood);
		bar(shape, spoke, a, d, 0.168, 0.222, dark);
		bar(
			shape,
			spoke,
			[-0.01, 3.849, -5.476],
			[0, 5.189, -2.426],
			0.117,
			0.155,
			wood,
		);
		bar(shape, spoke, d, c, 0.183, 0.236, green);
	}
	for (const place of commercial.tubs)
		details.push({ ...place, piece: "hipBath", colour: "red", y: level });
	return yard.result;
}
