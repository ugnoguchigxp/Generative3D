import { plant } from "./planting";
import { stone, wood, soot, type Builder } from "../edo/build";
import { grass, soil } from "../edo/castle-grounds";
import { bamboo } from "../edo/garden";
import { turned, toned, quad, type Of } from "../house/pieces";
import { randomOf } from "../random";
import { rod, reed } from "./fittings";
import { tree } from "./outside";
import type { Site } from "./plan";
import { dipper } from "./utensils";

function basin(b: Builder) {
	const rock: Of = { ...stone, tint: [0.326, 0.335, 0.296] };
	turned(
		b.out,
		b.f,
		[0, 0, 0],
		[
			[0.267, 0],
			[0.309, 0.17],
			[0.284, 0.391],
			[0.242, 0.427],
			[0.19, 0.421],
			[0.178, 0.395],
			[0.169, 0.213],
			[0.008, 0.182],
		],
		rock,
		21,
	);
	turned(
		b.out,
		b.f,
		[0, 0.388, 0],
		[
			[0.178, 0],
			[0.001, 0.001],
		],
		{ stuff: "water", tint: [0.112, 0.256, 0.221] },
		40,
	);
	for (const x of [-0.114, 0.114])
		rod(b, [x, 0.427, -0.273], [x, 0.427, 0.283], 0.011, reed);
	dipper(b.here([-0.121, 0.439, -0.012], -0.248));
	rod(b, [0, 0, -0.428], [0, 0.728, -0.428], 0.032, wood);
	rod(b, [0, 0.74, -0.519], [0, 0.647, -0.078], 0.027, reed);
	for (let i = 0; i < 4; i++)
		rod(
			b,
			[-0.039, 0.681 + i * 0.013, -0.463],
			[0.041, 0.735 + i * 0.006, -0.392],
			0.006,
			soot,
		);
	rod(b, [0, 0.624, -0.092], [0, 0.387, -0.092], 0.002, {
		stuff: "water",
		tint: [0.55, 0.66, 0.65],
	});
}

function fence(b: Builder, n: number) {
	for (let i = 0; i < n; i++) {
		const x = i * 0.099,
			h = 1.482 + 0.045 * Math.sin(i);
		rod(b, [x, 0, 0], [x, h, 0], 0.044, reed, 0.04, 8);
		for (let j = 1; j < 5; j++)
			rod(
				b,
				[x, j * 0.273 - 0.008, 0],
				[x, j * 0.273 + 0.007, 0],
				0.046,
				wood,
				0.046,
				8,
			);
		if (i % 3 === 0)
			for (const y of [0.33, 1.147])
				for (const s of [-1, 1])
					b.bar(
						[x - 0.043, y + s * 0.067, 0.068],
						[x + 0.043, y - s * 0.067, 0.072],
						0.01,
						0.012,
						soot,
					);
	}
	for (const y of [0.33, 1.147])
		rod(b, [-0.072, y, 0.043], [n * 0.099, y, 0.043], 0.028, wood);
}

export function roji(
	b: Builder,
	{ p, ornaments, bushes, blocks, floors }: Site,
) {
	const { door: x, seed, y, l, w, d } = p;
	const rand = randomOf(seed, 109);
	b.box(-28, 28, -0.23, -0.004, -28, 28, grass);
	b.box(l - 0.42, w + 0.445, -0.011, 0.006, -d - 0.435, 1.506, soil);
	for (let i = 0; i < 12; i++) {
		const a = x + Math.sin(i * 0.704) * Math.min(0.732, i * 0.089),
			z = 0.29 + i * 0.552,
			h = i === 0 ? y / 2 : 0.072 + rand() * 0.046;
		const r = i === 0 ? 0.443 : 0.269 + rand() * 0.058;
		const slab = b.here([a, 0, z], rand() * 3);
		turned(
			b.out,
			slab.f,
			[0, 0, 0],
			[
				[r * 0.89, -0.029],
				[r, h - 0.04],
				[r * 0.93, h],
				[0.002, h],
			],
			{ ...stone, tint: toned(stone.tint, 0.76 + rand() * 0.32) },
			9,
		);
		floors.push({
			area: [
				a - r * 0.88,
				a + r * 0.88,
				i === 0 ? 0 : z - 0.218,
				z + (i === 0 ? 0.393 : 0.218),
			],
			height: h,
		});
	}
	basin(b.here([1.919, 0, 2.34], -0.29));
	blocks.push([1.559, 2.294, 1.861, 2.697]);
	ornaments.push({ name: "lantern-planted", at: [2.56, 0, 1.37] });
	blocks.push([2.33, 2.801, 1.09, 1.61]);
	const rear = -d - 2.67;
	for (const x of [-3.819, 3.828])
		fence(
			b.here([x, 0, 7.71], Math.PI / 2),
			Math.ceil((7.71 - rear) / 0.099) + 1,
		);
	fence(b.here([-3.82, 0, 7.62]), 79);
	fence(b.here([-3.82, 0, rear]), 79);
	for (let j = 0; j < 5; j++)
		tree(
			b.here([-4.6 + 2.29 * j, 0, -d - 3.85]),
			4.34 + rand() * 1.29,
			seed + j + 13,
			j === 1,
		);
	for (const s of [-1, 1]) {
		for (let j = 0; j < 6 + p.values.extra; j++) {
			const x = s * ((s < 0 ? 5.45 : 4.65) + rand() * 0.431),
				z = 6.427 - j * 2.081;
			tree(
				b.here([x, 0, z]),
				3.33 + rand() * 0.92,
				seed + j + s,
				j === (s < 0 ? 1 : 3),
			);
			bamboo(b.here([s * 3.46, 0, z + 0.632]), seed + j, 3.313);
		}
		for (let j = 0; j < 28; j++) {
			const x = s * (2.826 + rand() * 0.878),
				z = rand() * (8.11 + d) - d - 1.27;
			plant(
				bushes,
				b.here([x, 0, z]),
				0.31 + 0.411 * rand(),
				rand,
				j % 11 === 0,
			);
		}
	}
	for (const [x, z] of [
		[-1.77, 2.56],
		[-1.12, 4.32],
		[2.38, 4.16],
		[1.919, 2.34],
		[-2.26, 1.62],
	] as const) {
		const v = b.here([x, 0, z]);
		if (x < 0) blocks.push([x - 0.43, x + 0.43, z - 0.446, z + 0.446]);
		for (let i = 0; i < 10; i++) {
			const t = i * 2.4,
				a = Math.sin(t) * 0.519,
				c = Math.cos(t) * 0.531,
				r = 0.121 + rand() * 0.172;
			if (i % 3 === 0)
				ornaments.push({
					name: i % 2 ? "stone-low-c" : "stone-flat-b",
					at: [x + a, -0.032, z + c],
					turn: t,
					scale: r * 2.48,
				});
			for (let k = 0; k < 16; k++) {
				const leaf = v.here([a * 0.73, 0.01, c * 0.73], k * 2.4),
					h = 0.145 + rand() * 0.181;
				quad(
					b.out,
					leaf.f,
					[
						[0, 0, 0],
						[0.058, h * 0.74, 0.014],
						[0.161, h, 0],
						[0.089, h * 0.66, -0.014],
					],
					{
						stuff: "leaves",
						tint: toned([0.337, 0.431, 0.163], 0.63 + 0.672 * rand()),
					},
				);
			}
		}
	}
	for (let i = 0; i < 415; i++) {
		const leaf = b.here(
			[rand() * 5 - 2.44, 0.011, rand() * 5.886 + 0.574],
			rand() * 6.28,
		);
		quad(
			b.out,
			leaf.f,
			[
				[0, 0, 0],
				[0.023, 0.003, 0.011],
				[0.061, 0.006, 0],
				[0.031, 0.001, -0.014],
			],
			{
				stuff: "leaves",
				tint: toned([0.609, 0.296, 0.11], 0.54 + 0.541 * rand()),
			},
		);
	}
}
