import { rod } from "./fittings";
import { pond, stoneWalk } from "./garden";
import { plant } from "./planting";
import { edoStreet } from "../edo";
import {
	cedar,
	iron,
	roof,
	soot,
	stone,
	tiles,
	wood,
	type Builder,
} from "../edo/build";
import { fence, grass, soil } from "../edo/castle-grounds";
import { bamboo, pine } from "../edo/garden";
import { storehouse } from "../edo/palace";
import { shapeOfLot } from "../edo/shape";
import { frame, joined, quad, turned, toned, type Of } from "../house/pieces";
import type { V } from "../vector";
import { randomOf } from "../random";
import { estate } from "./estate";
import { harbor } from "./harbor";
import type { Site } from "./plan";

export function tree(b: Builder, h: number, seed: number, red: boolean) {
	const pick = randomOf(seed, 4);
	const bark: Of = { ...soot, tint: [0.29, 0.221, 0.172] };
	const a: V = [0.17, h * 0.32, 0.095];
	rod(b, [0, -0.026, 0], a, 0.139, bark, 0.079, 9);
	for (let k = 0; k < 6; k++) {
		const t = 2.4 * k;
		rod(
			b,
			[0.02, 0.28, 0.014],
			[0.283 * Math.cos(t), -0.034, 0.283 * Math.sin(t)],
			0.071,
			bark,
			0.024,
			5,
		);
	}
	for (let j = 0; j < 13; j++) {
		const branch = b.here(a, j * 2.4);
		const y = h * (0.16 + (0.47 * j) / 13),
			x = h * (0.464 - (0.341 * j) / 13);
		const joint: V = [x * 0.52, y * 0.76, 0.08];
		rod(branch, [0, 0, 0], joint, 0.048, bark, 0.026, 6);
		for (let k = 0; k < 6; k++) {
			const off: V = [
				x * (0.72 + 0.47 * pick()),
				y + h * 0.148 * pick(),
				(pick() - 0.5) * 1.47,
			];
			rod(branch, joint, off, 0.018, bark, 0.009, 4);
			const bunch = branch.here(off, pick() * 6.28);
			// The leaves of each spray alternate along a twig.
			for (let n = 0; n < 7; n++) {
				const twig = bunch.here([0, 0, 0], n * 2.4);
				const reach = (0.056 + pick() * 0.104) * h;
				const rise = pick() * 0.495 - reach * 0.227;
				quad(
					b.out,
					twig.f,
					[
						[0, -0.009, 0],
						[reach, rise - 0.003, 0],
						[reach, rise + 0.003, 0],
						[0, 0.009, 0],
					],
					bark,
				);
				for (let i = 0; i < 8; i++) {
					const t = 0.139 + 0.123 * i;
					const site = twig.here(
						[reach * t, rise * t, 0],
						(i % 2 ? -1 : 1) * (0.49 + pick() * 1.078),
					);
					const shade = 0.604 + 0.362 * t + 0.233 * pick();
					const leaf: Of = {
						stuff: "leaves",
						tint: toned(
							red
								? [0.723, 0.225 + 0.255 * pick(), 0.127]
								: [0.231 + 0.165 * pick(), 0.42 + 0.072 * pick(), 0.201],
							shade,
						),
					};
					const len = 0.161 + 0.181 * pick(),
						width = len * (0.27 + 0.063 * pick());
					const bias = pick() * 0.132 - 0.041;
					quad(
						b.out,
						site.f,
						[
							[0, 0, 0],
							[len * 0.362, bias * 0.511 + 0.015, width],
							[len, bias, 0],
							[len * 0.555, bias * 0.472 + 0.032, -width],
						],
						leaf,
						{ open: [0.41, 0.826, 1, 0.893] },
					);
				}
			}
		}
	}
}

function street(b: Builder, site: Site) {
	const { seed, l, r } = site.p;
	const center = (l + r) / 2;
	const plan = edoStreet(
		{ long: 36, frontage: Math.min(12, Math.max(8, r - l + 2.4)) },
		seed,
	);
	for (const lot of plan.lots) {
		if (lot !== plan.focus)
			joined(b.out, frame([center, 0, 4]), shapeOfLot(lot, false));
	}
}
function gate(b: Builder, site: Site) {
	const {
		p: { door, formal, grand },
		blocks,
	} = site;
	const z = 6.6,
		w = grand ? 1.64 : 1.09;
	for (const sign of [-1, 1]) {
		const x = door + sign * w;
		fence(b.here([x + sign * 6, 0, z]), 12, formal ? 1.81 : 1.33);
		blocks.push([
			sign < 0 ? x - 12 : x - 0.116,
			sign < 0 ? x + 0.116 : x + 12,
			z - 0.61,
			z + 0.16,
		]);
		b.box(x - 0.13, x + 0.13, 0, 2.765, z - 0.134, z + 0.134, soot);
		const gate = b.here([x, 0, z - 0.11], -Math.PI / 2);
		for (let i = 0; i < 7; i++)
			gate.box(
				(-w * (i + 1)) / 7,
				(-w * i) / 7 - 0.004,
				0.061,
				2.24,
				-0.05,
				0.05,
				wood,
			);
		for (const y of [0.262, 1.09, 2.01])
			gate.box(-w, 0, y, y + 0.142, -0.072, 0.072, iron);
		blocks.push([x - 0.09, x + 0.09, z - w - 0.11, z]);
	}
	b.box(
		door - w - 0.24,
		door + w + 0.24,
		2.32,
		2.79,
		z - 0.147,
		z + 0.147,
		wood,
	);
	roof(
		b.here([door, 0, z + 0.31]),
		2 * w + 1.32,
		0.62,
		2.87,
		0.51,
		0.61,
		tiles,
		wood,
	);
	stoneWalk(b, site, door, 0.126, 6.976, 0.63);
}

export function landscape(site: Site, b: Builder) {
	const { p, blocks } = site;
	const { d, l, w, r, port, farm, merchant, store, formal, seed, walk } = p;
	const roll = randomOf(seed, 65);
	hills(b, roll, port);
	if (port) {
		harbor(b, site);
		for (const x of [l - 3, r + 3])
			tree(b.here([x, 0, -d - 11]), 6.19, seed, false);
		return;
	}
	b.box(-54, 54, -0.923, -0.006, -53, 55, { ...soil, seed: 235 });
	const end = -d - walk;
	b.box(l - 13, r + 10, -0.024, -0.001, end - 19, end - 1.1, grass);
	if (p.headman) {
		estate(b, site);
		for (const s of [-1, 1])
			for (let i = 0; i < 7; i++)
				tree(
					b.here([s * (15.89 + roll() * 1.86), 0, 12 - 5 * i]),
					5.2 + roll() * 2.83,
					seed + i,
					false,
				);
		for (let i = 0; i < 6; i++)
			tree(
				b.here([l - 2.6 + 2.21 * i, 0, end - 7 - roll() * 1.44]),
				5 + roll() * 2.03,
				seed + i,
				i === 3,
			);
		return;
	}
	if (merchant) street(b, site);
	if (p.warrior) gate(b, site);
	if (!merchant) {
		tree(b.here([l - 0.285, 0, 3.55]), 5.2, seed, false);
		blocks.push([l - 0.55, l + 0.03, 3.37, 3.88]);
		for (let j = 0; j < 6; j++) {
			const x = l - 0.496 + j * 0.48;
			plant(
				site.bushes,
				b.here([x, 0, 4.53 + roll()]),
				0.38 + roll() * 0.54,
				roll,
			);
		}
		blocks.push([l - 0.85, l + 2.65, 3.65, 6.4]);
		if (farm) {
			for (const x of [l - 2.6, r + 2.6])
				for (let j = 0; j < 15; j++) {
					const v = b.here([x, 0, j * 0.61]);
					v.box(-1.4, 1.4, 0, 0.177, -0.21, 0.21, soil);
					for (let k = 0; k < 6; k++)
						plant(
							site.bushes,
							v.here([-1.23 + 0.468 * k, 0.115, 0]),
							0.172,
							roll,
						);
				}
		} else pine(b.here([r + 1.9, 0, 4.22]), seed, 5.32, 0.71);
	}
	// A short view across the back garden. Keep the stepping stone clear.
	if (formal) pond(b.here([-0.35, 0, end - 4.96]), site, 3.57, 2.107, roll);
	else if (!farm)
		site.ornaments.push({ name: "lantern-tall", at: [-1.175, 0, end - 2.39] });
	if (store) storehouse(b.here([(w + r) / 2, 0, end - 6.23]), 4.79, 4.87);
	if (!farm) fence(b.here([0, 0, end - 9.245]), 29, 2.34);
	for (const x of [l - 2.66, r + 2.66]) {
		if (!merchant) {
			const boundary = b.here([x, 0, -d / 2], Math.PI / 2);
			if (farm) {
				for (let j = -13; j <= 13; j++)
					boundary.box(j - 0.041, j + 0.041, 0, 1.06, -0.056, 0.056, wood);
				for (const y of [0.35, 0.78])
					boundary.box(-13, 13, y, y + 0.091, -0.047, 0.038, wood);
				storehouse(b.here([x + Math.sign(x) * 5.26, 0, -6]), 5.74, 6.42);
			} else fence(boundary, d + 14, 1.79);
		}
		for (let j = 0; j < 4; j++)
			tree(
				b.here([x + Math.sign(x) * 1.42, 0, end - 1.75 - j * 2.85]),
				3.96 + j * 0.61,
				seed + j + 5,
				false,
			);
	}
	const trees = [
		[-2.47, 2.94, 4.362],
		[1.29, 6.754, 5.64],
		[-5.725, 5.9, 6.91],
		[4.38, 3.879, 4.73],
	] as const;
	for (const [i, [x, z, h]] of trees.entries()) {
		if (store && i === 3) continue;
		tree(b.here([x, 0, end - z]), h, seed + i + 23, i === 0 && !farm);
	}
	for (let i = 0; i < 16; i++) {
		const x = roll() * 13 - 7;
		const z = end - 1.86 - roll() * 4;
		if (
			(formal && Math.abs(x) < 3.7) ||
			(store && x > w - 0.75) ||
			Math.abs(x) < 1.61
		)
			continue;
		plant(
			site.bushes,
			b.here([x, 0, z]),
			roll() * 0.64 + 0.29,
			roll,
			i % 6 === 0,
		);
	}
	for (let i = 0; i < 6; i++)
		bamboo(
			b.here([l - 1.6 + roll() * 0.8, 0, end - 0.92 - i * 0.648]),
			seed + i,
			3.7 + 1.4 * roll(),
		);
}
export function hills(b: Builder, roll: () => number, port: boolean) {
	for (let j = 0; j < 39; j++) {
		const v = b.here([0, 0, 0], j * 2.4);
		const r = 10 + roll() * 17;
		turned(
			b.out,
			v.f,
			[0, -1, (port ? 74 : 55) + roll() * 24],
			[
				[r, 0],
				[0.55 * r, r * 0.41],
				[0.24 * r, 0.507 * r],
				[0.01, 0.54 * r],
			],
			{
				stuff: "leaves",
				tint: toned([0.319, 0.418, 0.359], 0.77 + 0.44 * roll()),
			},
			11,
		);
	}
}

export function yard(site: Site, b: Builder) {
	const { p, blocks } = site;
	const { l, r, w, d, farm, merchant, seed } = p;
	const x = r - 0.425,
		z = -d - 1.38;
	const well = b.here([x, 0, z]);
	turned(
		well.out,
		well.f,
		[0, 0, 0],
		[
			[0.52, 0],
			[0.52, 0.47],
			[0.53, 0.51],
			[0.53, 0.61],
			[0.404, 0.61],
			[0.404, 0.124],
		],
		stone,
		14,
	);
	roundWater(well);
	for (const k of [-1, 1])
		well.box(
			k * 0.46 - 0.041,
			k * 0.46 + 0.041,
			0.61,
			2.181,
			-0.046,
			0.046,
			wood,
		);
	well.box(-0.66, 0.66, 2.053, 2.191, -0.052, 0.052, soot);
	well.box(0.183, 0.201, 0.739, 2.059, -0.01, 0.01, cedar);
	site.items.push({ name: "edo-bucket", at: [x + 0.19, 0.321, z] });
	blocks.push([x - 0.553, x + 0.553, z - 0.535, z + 0.535]);
	if (!merchant) {
		const pos = p.headman ? r - 1.09 : l + 0.66;
		const stack = b.here([pos, 0, 1.029], 0.06);
		if (farm) {
			for (let i = 0; i < 5; i++) {
				const f = stack.here([
					(i % 3) * 0.49 + (i >= 3 ? 0.245 : 0),
					i > 2 ? 0.671 : 0.224,
					0,
				]).f;
				const sideways = { ...f, y: f.z, z: [0, -1, 0] as const };
				turned(
					b.out,
					sideways,
					[0, -0.36, 0],
					[
						[0.002, 0],
						[0.187, 0],
						[0.231, 0.079],
						[0.237, 0.65],
						[0.193, 0.72],
						[0.003, 0.72],
					],
					{ stuff: "straw", tint: [0.69, 0.564, 0.308] },
					24,
				);
				for (let j = 0; j < 4; j++)
					turned(
						b.out,
						sideways,
						[0, j * 0.164 - 0.259, 0],
						[
							[0.239, 0],
							[0.243, 0.023],
						],
						wood,
						24,
					);
			}
		} else
			for (let i = 0; i < 4; i++)
				bamboo(stack.here([0.19 * i, 0, 0]), seed + i, 2.281);
		blocks.push([pos - 0.29, pos + 1.31, 0.578, 1.507]);
	}
	if (p.store)
		for (let i = 0; i < 4; i++) {
			const a = w + 0.45;
			const t = -d - 1.03 - i * 0.756;
			b.box(a - 0.38, a + 0.38, 0, 0.021, t - 0.361, t + 0.362, stone);
			site.floors.push({
				area: [a - 0.38, a + 0.38, t - 0.361, t + 0.362],
				height: 0.021,
			});
		}
}
function roundWater(b: Builder) {
	turned(
		b.out,
		b.f,
		[0, 0, 0],
		[
			[0.405, 0.136],
			[0.001, 0.136],
		],
		{ stuff: "water", tint: [0.083, 0.154, 0.153] },
	);
}
