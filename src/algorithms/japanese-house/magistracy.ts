import { plant } from "./planting";
import {
	cedar,
	iron,
	lime,
	roof,
	slope,
	soot,
	tiles,
	wood,
	type Builder,
} from "../edo/build";
import { fence } from "../edo/castle-grounds";
import { brass } from "../edo/palace";
import { pine } from "../edo/garden";
import { rounded, swept } from "../house/swept";
import { toned, turned, type Of } from "../house/pieces";
import { randomOf } from "../random";
import { desk, papers } from "./life";
import { deck, mats } from "./joinery";
import { ink, rod, painting, paperWindow } from "./fittings";
import { compound, entrance, steps, timberCeiling } from "./compound";
import type { Site, View } from "./plan";

const straw: Of = { stuff: "straw", tint: [0.776, 0.662, 0.433], seed: 229 };
const navy: Of = { stuff: "cloth", tint: [0.196, 0.269, 0.31], seed: 202 };
const vermilion: Of = { stuff: "paint", tint: [0.574, 0.139, 0.078] };

function jitte(b: Builder) {
	rod(b, [-0.232, 0.018, 0], [0.23, 0.018, 0], 0.014, iron, 0.009);
	for (let k = 0; k < 21; k++)
		rod(
			b,
			[-0.217 + k * 0.008, 0.018, 0],
			[-0.209 + k * 0.008, 0.018, 0],
			0.018,
			k % 2 ? ink : navy,
		);
	rod(b, [-0.031, 0.018, 0], [-0.031, 0.018, -0.049], 0.008, iron);
	rod(b, [-0.031, 0.018, -0.049], [0.047, 0.018, -0.049], 0.008, iron);
	for (const x of [-0.222, -0.051])
		rod(b, [x, 0.018, 0], [x + 0.01, 0.018, 0], 0.02, brass);
	// The silk cord loops through the ring before fanning out over the desk.
	const loop = Array.from({ length: 19 }, (_, j): [number, number, number] => [
		-0.246 + 0.016 * Math.cos((j * Math.PI) / 9),
		0.016,
		0.017 * Math.sin((j * Math.PI) / 9),
	]);
	swept(b.out, b.f, loop, rounded(0.006, 6), brass, { smooth: true });
	for (const dir of [-1, 1]) {
		swept(
			b.out,
			b.f,
			[
				[-0.256, 0.018, 0],
				[-0.269 - dir * 0.006, 0.012, -0.021],
				[-0.272 - dir * 0.008, 0.008, -0.044],
				[-0.26 - dir * 0.007, 0.009, -0.067],
				[-0.236, 0.01, -0.081],
			],
			rounded(0.008, 6),
			vermilion,
			{ smooth: true },
		);
	}
	rod(
		b,
		[-0.246, 0.011, -0.077],
		[-0.218, 0.011, -0.087],
		0.012,
		vermilion,
		0.008,
	);
	rod(b, [-0.233, 0.011, -0.082], [-0.226, 0.011, -0.085], 0.011, brass);
	for (let j = 0; j < 24; j++) {
		const t = j / 23 - 0.5;
		swept(
			b.out,
			b.f,
			[
				[-0.22, 0.009, -0.086],
				[-0.181, 0.006, -0.095 + t * 0.026],
				[-0.143, 0.005, -0.111 + 0.036 * t],
				[
					-0.099 + 0.009 * Math.sin(j * 6.753),
					0.004,
					-0.123 + 0.048 * t + 0.003 * Math.cos(j),
				],
			],
			rounded(0.0037, 5),
			{
				...vermilion,
				tint: toned(vermilion.tint, 0.781 + 0.19 * Math.sin(j * 8.235)),
			},
			{ smooth: true, taper: (t) => [1, 1 - 0.59 * t] },
		);
	}
}

function register(b: Builder, i: number) {
	const cover = i % 2 ? navy : wood;
	b.box(-0.198, 0.198, 0.003, 0.058, -0.126, 0.126, lime);
	for (const h of [0, 0.058])
		b.box(-0.202, 0.202, h, h + 0.004, -0.128, 0.128, cover);
	for (const x of [-0.114, 0.114])
		b.box(x - 0.009, x + 0.009, -0.002, 0.066, -0.13, 0.13, soot);
	b.box(-0.069, 0.069, 0.009, 0.051, 0.125, 0.13, lime);
	painting(b.here([-0.068, 0.01, 0.131]), 0.136, 0.04, 239 + (i % 6));
	for (let k = 1; k < 8; k++) {
		const h = 0.004 + k * 0.0065;
		b.box(-0.197, 0.197, h, h + 0.0009, 0.126, 0.1265, {
			...lime,
			tint: [0.591, 0.52, 0.402],
		});
	}
	for (const x of [-0.114, 0.114]) {
		for (const sign of [-1, 1]) {
			rod(
				b,
				[x, 0.062, -0.077],
				[x + sign * 0.028, 0.064, -0.046],
				0.003,
				soot,
			);
			rod(
				b,
				[x + sign * 0.028, 0.064, -0.046],
				[x, 0.064, -0.052],
				0.003,
				soot,
			);
			rod(
				b,
				[x, 0.064, -0.052],
				[x + sign * 0.023, 0.064, 0.006],
				0.003,
				soot,
				0.0018,
			);
		}
	}
}

function shelves(b: Builder, n: number) {
	const w = n * 0.53;
	b.box(0, w, 0, 1.77, -0.36, -0.33, soot);
	for (let j = 0; j < 5; j++)
		b.box(0, w, j * 0.427, j * 0.427 + 0.041, -0.34, 0.033, wood);
	for (let i = 0; i <= n; i++) {
		const x = i * 0.53;
		b.box(x - 0.023, x + 0.023, 0, 1.76, -0.33, 0.03, wood);
		if (i === n) break;
		for (let j = 0; j < 4; j++) {
			const shelf = b.here([x + 0.265, j * 0.427 + 0.043, -0.144]);
			if ((j + i) % 4 === 2) {
				for (let k = 0; k < 7; k++) {
					const u = k * 0.058 - 0.179;
					const len = 0.158 + 0.017 * Math.cos(k * 12.85 + i * 5.1);
					rod(
						shelf,
						[u, 0.028, -0.14],
						[u, 0.028, len],
						0.027,
						lime,
						0.027,
						16,
					);
					for (let n = 1; n <= 3; n++) {
						const r = 0.027 - n * 0.006;
						rod(
							shelf,
							[u, 0.028, len + n * 0.0008],
							[u, 0.028, len + n * 0.0008 + 0.0009],
							r,
							{
								...lime,
								tint: toned(lime.tint, n === 3 ? 0.43 : n % 2 ? 0.79 : 0.96),
							},
							r,
							14,
						);
					}
					rod(shelf, [u, 0.028, 0.086], [u, 0.028, 0.097], 0.028, navy);
				}
			} else if ((i + j) % 4 === 1) {
				shelf.box(-0.235, 0.235, 0, 0.315, -0.14, 0.141, wood);
				const face = shelf.here([0, 0.166, 0.142]);
				for (const s of [-1, 1]) {
					const x = s * 0.084;
					rod(face, [x, 0, 0], [x, 0, 0.01], 0.044, iron, 0.041, 16);
					rod(face, [x, 0, 0.008], [x, 0, 0.038], 0.014, brass, 0.017);
					for (const side of [-1, 1]) {
						const y = side * 0.123;
						face.box(
							s * 0.181 - 0.038,
							s * 0.181 + 0.038,
							y - 0.015,
							y + 0.015,
							0,
							0.007,
							iron,
						);
						rod(
							face,
							[s * 0.179, y, 0.006],
							[s * 0.179, y, 0.012],
							0.007,
							brass,
							0.005,
						);
					}
				}
				swept(
					b.out,
					face.f,
					Array.from({ length: 13 }, (_, i) => {
						const a = (Math.PI * i) / 12;
						return [
							0.084 * Math.cos(a),
							-0.067 * Math.sin(a),
							0.026 + 0.019 * Math.sin(a),
						] as const;
					}),
					rounded(0.014, 7),
					brass,
					{ smooth: true, ends: true, right: [0, 0, 1] },
				);
			} else
				for (let k = 0; k < 2 + ((i + j) % 3); k++)
					register(
						shelf.here([0, 0.068 * k, 0], 0.03 * Math.cos(i + j + k)),
						k + i,
					);
		}
	}
}

function writing(
	b: Builder,
	site: Site,
	x: number,
	z: number,
	y: number,
	yaw = 0,
	chief = false,
) {
	const table = b.here([x, y, z], yaw),
		a = chief ? 0.93 : 0.71;
	desk(table, a, 0.341, chief ? soot : wood);
	papers(table.here([-0.016, 0.341, -0.038], Math.PI), false, true);
	register(table.here([a - 0.228, 0.341, 0.024], 0.051), 2);
	if (chief) {
		const seal = table.here([-0.55, 0.341, 0.074]);
		seal.box(-0.041, 0.041, 0, 0.071, -0.041, 0.041, vermilion);
		turned(
			b.out,
			seal.f,
			[0, 0.068, 0],
			[
				[0.038, 0],
				[0.019, 0.019],
				[0.033, 0.055],
				[0.002, 0.061],
			],
			brass,
			12,
		);
	} else jitte(table.here([-0.382, 0.342, 0.218], 0.053));
	table.box(-0.388, 0.388, 0.002, 0.029, -1.061, -0.431, navy);
	table.box(-0.36, 0.36, 0.029, 0.041, -1.036, -0.458, { ...navy, seed: 203 });
	const [dx, dz] =
		Math.abs(yaw) > 1 && Math.abs(yaw) < 2 ? [0.304, a] : [a, 0.304];
	site.blocks.push([x - dx, x + dx, z - dz, z + dz]);
}

function administration(b: Builder, site: Site) {
	const { p, blocks, items } = site,
		{ w, r, u, y, d, seed, top } = p,
		center = 5.5 * u;
	const v = b.here([center, 0, 0]);
	const panels = entrance(b, site, center, 0, 2.045);
	for (const s of [-1, 1]) {
		const x = s * 1.074 * u;
		v.box(x - 0.087, x + 0.087, 0, top, -0.11, 0.135, soot);
		v.box(
			s < 0 ? -1.5 * u : u,
			s < 0 ? -u : 1.5 * u,
			y,
			top,
			-0.089,
			0.023,
			lime,
		);
		blocks.push([s < 0 ? w : center + u, s < 0 ? center - u : r, -0.1, 0.116]);
		v.box(x - 0.086, x + 0.086, 0, 2.843, 1.078, 1.253, wood);
		v.box(x - 0.128, x + 0.128, 0, 0.133, 1.043, 1.284, iron);
		blocks.push([center + x - 0.117, center + x + 0.117, 1.041, 1.286]);
		v.box(x - 0.073, x + 0.073, 2.623, 2.822, -0.05, 1.442, soot);
		v.box(
			s * 0.93 * u - 0.021,
			s * 0.93 * u + 0.021,
			2.33,
			2.7,
			0.684,
			0.728,
			iron,
		);
		items.push({
			name: "edo-lantern",
			at: [center + s * 0.93 * u, 1.976, 0.71],
		});
	}
	v.box(-u, u, y + 2.045, top, -0.076, 0.071, lime);
	v.box(-u - 0.19, u + 0.19, 2.646, 2.837, 1.036, 1.301, wood);
	roof(v.here([0, 0, 1.34]), 2.68 * u, 1.41, 2.889, 0.41, 0.44, tiles, lime);
	steps(b, site, center, 0.0, 1.68 * u, y / 2, 1, 0.851, wood);
	site.ornaments.push(
		{
			name: "sandals",
			at: [center + 0.64 * u, y / 2, 0.571],
			turn: Math.PI + 0.105,
		},
		{
			name: "sandals",
			at: [center + 0.412 * u, y / 2, 0.548],
			turn: Math.PI - 0.112,
		},
	);
	deck(b.here([w, y, 0]), 3 * u, u, seed);
	mats(b.here([w, y, -u]), 6, Math.round(2 * (d / u - 1)), u / 2, seed + 1);
	shelves(b.here([w + 0.11, y, -d + 0.429]), Math.floor((3 * u - 0.22) / 0.53));
	blocks.push([w, r, -d, -d + 0.47]);
	for (let i = 0; i < 2 + p.values.extra; i++) {
		const z = -(1.34 + i * 0.856) * u;
		writing(b, site, center + 0.696 * u, z, y);
		if (i > 0) writing(b, site, center - 0.67 * u, z, y);
	}
	items.push({ name: "edo-paper", at: [center - 0.93 * u, y, -1.375 * u] });
	for (const s of [-1, 1]) {
		const x = s * u * 1.074;
		for (const h of [0.214, 2.328, 2.592]) {
			v.box(x - 0.104, x + 0.104, h, h + 0.122, 1.039, 1.277, iron);
			for (const offset of [-0.054, 0.054])
				rod(
					v,
					[x + offset, h + 0.06, 1.275],
					[x + offset, h + 0.06, 1.293],
					0.016,
					brass,
					0.012,
					8,
				);
		}
		for (let j = 0; j < 6; j++) {
			const t = (s * (0.19 + j * 0.281) * u) / 1.82;
			v.box(t - 0.037, t + 0.037, 2.663, 2.81, 1.277, 1.408, soot);
			v.box(t - 0.026, t + 0.026, 2.695, 2.775, 1.407, 1.415, brass);
		}
	}
	v.box(-u - 0.18, -u + 0.18, 0.61, 1.87, 0.14, 0.198, cedar);
	painting(v.here([-u - 0.145, 0.649, 0.2]), 0.29, 1.18, 223);
	return panels;
}

function shirasu(b: Builder, g: Builder, site: Site) {
	const { p, blocks, floors } = site,
		{ u, w, y, f, seed } = p,
		sand = 2.25 * u,
		end = 4.5 * u;
	const rand = randomOf(seed, 74);
	// Three adjoining bays of rooms, then the two open ledges above the gravel.
	const panels = entrance(b, site, 0, -f, 2.081);
	// Reed transoms above the ink screens, with small iron nail covers.
	for (let i = -4; i < 4; i++) {
		const x = i * u;
		const rail = b.here([x, y + 2.258, -f + 0.093]);
		rail.box(0.074, u - 0.074, 0, 0.541, 0, 0.042, soot);
		rail.box(0.111, u - 0.111, 0.04, 0.506, 0.042, 0.059, ink);
		for (let j = 0; j < 43; j++) {
			const a = 0.127 + ((u - 0.254) * j) / 42;
			rail.box(a - 0.008, a + 0.008, 0.043, 0.505, 0.058, 0.078, cedar);
		}
		for (const h of [0.146, 0.346])
			rail.box(0.099, u - 0.099, h, h + 0.023, 0.077, 0.092, wood);
		rod(
			b,
			[x, y + 2.119, -f + 0.102],
			[x, y + 2.119, -f + 0.134],
			0.053,
			iron,
			0.054,
			8,
		);
		rod(
			b,
			[x, y + 2.119, -f + 0.131],
			[x, y + 2.119, -f + 0.151],
			0.023,
			brass,
			0.012,
			8,
		);
	}
	for (let i = -3; i <= 3; i++) {
		const x = i * u;
		rod(b, [x, y + 2.144, 0.106], [x, y + 2.144, 0.134], 0.067, iron, 0.061, 8);
		rod(b, [x, y + 2.144, 0.134], [x, y + 2.144, 0.149], 0.03, brass, 0.019, 8);
	}
	b.box(-w, w, y + 2.081, y + 3.1, -f - 0.061, -f + 0.072, lime);
	b.box(-w, w, y + 2.046, y + 2.181, -f - 0.112, -f + 0.106, wood);
	for (const s of [-1, 1]) {
		const left = s < 0 ? -w : 1.5 * u;
		mats(b.here([left, y, 0]), 5, 3, u / 2, seed + s);
		b.box(
			s < 0 ? -w : u,
			s < 0 ? -u : w,
			y,
			y + 2.11,
			-f - 0.063,
			-f + 0.053,
			lime,
		);
		blocks.push([s < 0 ? -w : u, s < 0 ? -u : w, -f - 0.08, -f + 0.081]);
		for (let i = 0; i <= 3; i++) {
			const x = s * (1 + i) * u;
			b.box(x - 0.064, x + 0.064, y, y + 3.09, -f - 0.085, -f + 0.092, wood);
		}
		writing(b, site, s * 2.055 * u, -0.642 * u, y, (-s * Math.PI) / 2);
		for (const x of [s * u * 1.5, s * w]) {
			b.box(x - 0.082, x + 0.082, y, y + 3.11, -0.082, 0.082, wood);
			blocks.push([x - 0.086, x + 0.086, -0.083, 0.083]);
		}
	}
	mats(b.here([-1.5 * u, y, 0]), 6, 3, u / 2, seed);
	mats(
		b.here([-w, y, -f]),
		16,
		Math.round((2 * (p.d - f)) / u),
		u / 2,
		seed + 2,
	);
	writing(b, site, 0, -u * 0.574, y, 0, true);
	const z = 0.5 * u;
	mats(b.here([-w, y, z]), 16, 1, 0.5 * u, seed);
	deck(b.here([-w, y / 2, u]), 2 * w, z, seed);
	b.box(-w, w, 0, y - 0.05, -0.03, z, soot);
	b.box(-w, w, 0, y / 2 - 0.056, z, u, wood);
	b.box(-w, w, y - 0.071, y, z, z + 0.028, wood);
	b.box(-w, w, y / 2 - 0.081, y / 2, u, u + 0.037, soot);
	floors.push(
		{ area: [-w, w, 0, z], height: y },
		{ area: [-w, w, z, u], height: y / 2 },
	);
	b.box(-w, w, y + 2.12, y + 3.109, -0.071, 0.047, lime);
	b.box(-w, w, y + 2.061, y + 2.233, -0.105, 0.106, soot);
	b.box(-w, w, y + 2.251, y + 2.336, -0.08, 0.082, wood);
	g.box(-sand, sand, -0.031, 0.004, u, end, {
		stuff: "ballast",
		tint: [0.806, 0.783, 0.722],
		seed: 228,
	});
	for (const s of [-1, 1]) {
		const x = s * sand;
		for (let i = 0; i <= 4; i++) {
			const t = u + ((end - u) * i) / 4;
			b.box(x - 0.077, x + 0.077, 0, 2.938, t - 0.076, t + 0.076, wood);
			b.box(x - 0.104, x + 0.104, 0, 0.201, t - 0.104, t + 0.104, iron);
			blocks.push([x - 0.093, x + 0.093, t - 0.09, t + 0.09]);
		}
		b.box(x - 0.109, x + 0.109, 2.53, 2.79, 0.073, end + 0.14, soot);
		b.box(x - 0.089, x + 0.089, 0.139, 0.211, u, end, wood);
		b.box(x - 0.065, x + 0.065, 0.476, 0.537, u, end, wood);
		blocks.push([x - 0.081, x + 0.081, u, end]);
		for (const k of [0, 1]) {
			const a = b.here([s * 0.72 * u, 0, (2.07 + k * 1.427) * u], s * 0.063);
			a.box(-0.532, 0.532, 0.004, 0.018, -0.769, 0.769, straw);
			for (const x of [-0.51, 0.51])
				a.box(x - 0.018, x + 0.018, 0.01, 0.023, -0.77, 0.77, soot);
			for (let j = 0; j < 50; j++)
				a.box(
					-0.5 + j * 0.02,
					-0.491 + j * 0.02,
					0.009,
					0.016,
					0.766,
					0.795 + rand() * 0.023,
					straw,
				);
		}
		for (let k = 0; k < 6; k++)
			plant(
				site.bushes,
				g.here([s * (sand + 0.78 + rand() * 0.49), 0, 2.4 + k * 1.06]),
				0.52 + rand() * 0.26,
				rand,
				k === 2,
			);
	}
	for (let j = 0; j < 780; j++) {
		const x = (rand() - 0.5) * (2 * sand - 0.11),
			z = u + 0.05 + rand() * (end - u - 0.07);
		const r = 0.009 + rand() * 0.017;
		turned(
			b.out,
			b.f,
			[x, 0.002, z],
			[
				[r, 0],
				[0.81 * r, 0.006],
				[0.001, 0.011],
			],
			{ ...lime, tint: toned(lime.tint, 0.635 + rand() * 0.471) },
			6,
		);
	}
	timberCeiling(b, -sand - 0.18, sand + 0.18, end + 0.24, end + 0.24, 2.854);
	slope(b, sand + 0.451, 3.016, end + 0.49, end + 0.49, 0.065, tiles);
	for (let i = 0; i <= 4; i++) {
		const t = (i * end) / 4;
		b.box(-sand - 0.33, sand + 0.33, 2.687, 2.863, t - 0.079, t + 0.079, wood);
	}
	for (const s of [-1, 1]) {
		const x = s * (sand + 0.398);
		b.bar([x, 2.85, end + 0.414], [x, 2.85, 0], 0.1, 0.182, wood);
	}
	// The enclosure leaves the court open to the sky at the sides.
	fence(g.here([0, 0, end + 1.91]), 2 * w, 2.25);
	blocks.push([-w, w, end + 1.3, end + 2.011]);
	pine(g.here([-1.56 * u, 0, end + 1.16]), seed + 42, 2.47, 0.39);
	site.ornaments.push({ name: "lantern-tall", at: [1.47 * u, 0, end + 1.04] });
	blocks.push(
		[-1.56 * u - 0.631, -1.56 * u + 0.631, end + 0.65, end + 1.48],
		[1.47 * u - 0.31, 1.47 * u + 0.31, end + 0.71, end + 1.31],
	);
	return panels;
}

export function magistracy(site: Site, b: Builder, g: Builder) {
	const { p, blocks, floors } = site,
		{ l, r, w, d, y, top, u, f } = p,
		x = 5.5 * u;
	compound(g, site);
	b.box(l, r, 0.039, y - 0.062, -d, 0, soot);
	floors.push({ area: [l, r, -d, 0], height: y });
	timberCeiling(b, l, r, 0, d, top);
	roof(
		b.here([(l + r) / 2, 0, 0]),
		r - l + 0.87,
		d,
		top + 0.161,
		0.376,
		0.569,
		tiles,
		lime,
	);
	b.box(l, r, y, top, -d - 0.098, -d, lime);
	blocks.push([l, r, -d - 0.098, -d + 0.072]);
	for (let i = 0; i <= 11; i++) {
		const t = l + i * u;
		b.box(t - 0.071, t + 0.071, y, top, -d - 0.103, -d + 0.063, wood);
	}
	for (const s of [-1, 1]) {
		const x = s < 0 ? l : r,
			side = b.here([x, y, -d / 2], (-s * Math.PI) / 2);
		side.box(-d / 2, d / 2, 2.17, top - y, -0.073, 0.032, lime);
		side.box(-d / 2, d / 2, 2.108, 2.255, -0.101, 0.091, wood);
		for (let i = 0; i < p.front + p.back; i++)
			paperWindow(side.here([-d / 2 + i * u, 0, 0]), u, 2.126, 9, 9);
		blocks.push([x - 0.076, x + 0.076, -d, 0]);
	}
	// Passage at the front links the record room and the court.
	b.box(w - 0.071, w + 0.071, y, top, -d, -u, lime);
	blocks.push([w - 0.071, w + 0.071, -d, -u]);
	// Plank kick boards protect the light plaster from shoes and the corners of boxes.
	for (const s of [-1, 1]) {
		const x = s * w;
		for (let k = 0; k < 3; k++) {
			const h = y + 0.035 + k * 0.143;
			b.box(x - 0.088, x + 0.088, h, h + 0.139, -d, -u, wood);
			b.box(
				s < 0 ? -w : u,
				s < 0 ? -u : w,
				h,
				h + 0.139,
				-f + 0.053,
				-f + 0.082,
				wood,
			);
		}
	}
	for (let j = 1; j <= d / u; j++)
		b.box(w - 0.098, w + 0.098, y, top, -j * u - 0.071, -j * u + 0.071, wood);
	const panels = [...administration(b, site), ...shirasu(b, g, site)];
	const end = 4.5 * u;
	const overhead: View = {
		name: "俯瞰",
		eye: [x + 4, 18, 18],
		aim: [1.5 * u, 1.4, (end - d) / 2],
		fov: 54,
	};
	const views: View[] = p.court
		? [
				{
					name: "お白洲",
					eye: [0.265, 0.862, 3.775 * u],
					aim: [0, y + 0.932, -0.46 * u],
					fov: 37,
				},
				{
					name: "砂利敷と縁",
					eye: [-1.878 * u, 1.428, 3.68 * u],
					aim: [0.42, 0.835, 0.28 * u],
					fov: 55,
				},
				{
					name: "奉行の座",
					eye: [0, y + 0.87, -1.141 * u],
					aim: [0, 0.75, 2.94 * u],
					fov: 61,
				},
				{
					name: "訴人の席",
					eye: [-0.72 * u, 0.748, 2.07 * u],
					aim: [0, y + 0.924, -u],
					fov: 45,
				},
				{
					name: "書役の脇",
					eye: [1.64 * u, y + 0.985, -1.151 * u],
					aim: [0.1, y + 0.521, -0.41 * u],
					fov: 58,
				},
				{
					name: "裁許の机",
					eye: [0.615, y + 0.935, -0.027 * u],
					aim: [0.097, y + 0.336, -0.55 * u],
					fov: 42,
				},
				{
					name: "上縁と落縁",
					eye: [-2.72 * u, y + 0.85, 0.217 * u],
					aim: [0.58, y * 0.69, 0.759 * u],
					fov: 57,
				},
				{
					name: "御次",
					eye: [-0.132, y + 1.029, -d + 0.563],
					aim: [0.27, y + 0.887, -0.148 * u],
					fov: 60,
				},
				{
					name: "筵と板天井",
					eye: [1.14 * u, 0.713, 4.186 * u],
					aim: [-0.69 * u, 1.45, 1.01 * u],
					fov: 66,
				},
				overhead,
			]
		: [
				{
					name: "玄関と式台",
					eye: [x - 1.263, 1.51, 4.812 * u],
					aim: [x, 1.53, -0.713],
					fov: 47,
				},
				{
					name: "表門",
					eye: [x + 0.419, 1.524, 6.5 * u + 3.98],
					aim: [x, 1.701, 6.5 * u],
					fov: 64,
				},
				{
					name: "詰所",
					eye: [x + 0.13, y + 1.367, -0.33 * u],
					aim: [x + 0.06, y + 0.812, -d + 0.239],
					fov: 61,
				},
				{
					name: "文書棚",
					eye: [x + 0.02 * u, y + 1.012, -d + 1.233],
					aim: [x + 0.41, y + 0.872, -d],
					fov: 59,
				},
				{
					name: "同心の十手",
					eye: [x + 0.614 * u, y + 0.832, -1.34 * u + 0.667],
					aim: [x + 0.696 * u - 0.352, y + 0.359, -1.34 * u + 0.054],
					fov: 36,
				},
				{
					name: "筆と硯",
					eye: [x + 0.71 * u, y + 0.868, -1.34 * u + 0.582],
					aim: [x + 0.694 * u, y + 0.354, -1.34 * u],
					fov: 39,
				},
				{
					name: "入側",
					eye: [x - 0.73 * u, y + 1.463, -0.376 * u],
					aim: [0, y + 1.028, -0.32 * u],
					fov: 55,
				},
				{
					name: "裁許所",
					eye: [-0.92 * u, y + 1.234, -1.102 * u],
					aim: [0.412, y + 0.51, 0.275 * u],
					fov: 59,
				},
				{
					name: "公事場へ",
					eye: [0, 0.976, 4.931 * u],
					aim: [0, 1.229, -0.91 * u],
					fov: 51,
				},
				overhead,
			];
	return { panels, views };
}
