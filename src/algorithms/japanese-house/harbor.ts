import {
	wood,
	cedar,
	stone,
	lattice,
	shadow,
	lime,
	soot,
	iron,
	boards,
	type Builder,
} from "../edo/build";
import { soil } from "../edo/castle-grounds";
import { quad, turned, toned } from "../house/pieces";
import type { V } from "../vector";
import { randomOf } from "../random";
import { plankRoof } from "./roofs";
import { quay, quayY, stair, type Site } from "./plan";
import { bale } from "./trade";
function ship(b: Builder) {
	// Planks follow the sheer of the deck and narrow below the waterline.
	for (const sign of [-1, 1]) {
		const at = (i: number, t: number): V => {
			const u = i / 16,
				up = 0.68 * u * u + (u < 0 ? 0.61 : 0.29) * u ** 6;
			return [
				u * (5.18 + t * 1.52),
				-0.39 + t * (2.35 + up),
				sign * (1.69 * (1 - u ** 4) * (0.62 + 0.39 * Math.sin(t * 2.27))),
			];
		};
		for (let i = -16; i < 16; i++) {
			for (let n = 0; n < 10; n++) {
				const a = n / 10,
					c = (n + 1) / 10;
				quad(
					b.out,
					b.f,
					[at(i, a), at(i + 1, a), at(i + 1, c), at(i, c)],
					n === 7 || n === 9 ? wood : soot,
				);
			}
			const top = at(i, 1),
				next = at(i + 1, 1);
			quad(
				b.out,
				b.f,
				[top, next, [next[0], next[1], 0], [top[0], top[1], 0]],
				wood,
			);
			b.bar(top, next, 0.073, 0.084, cedar);
			for (const t of [0.31, 0.67, 0.87])
				b.bar(at(i, t), at(i + 1, t), 0.056, 0.061, cedar);
			b.bar(
				[top[0], top[1] + 0.307, top[2]],
				[next[0], next[1] + 0.307, next[2]],
				0.061,
				0.067,
				wood,
			);
			b.box(
				top[0] - 0.027,
				top[0] + 0.027,
				top[1],
				top[1] + 0.31,
				top[2] - 0.028,
				top[2] + 0.028,
				cedar,
			);
			if (i % 2 === 0) {
				const [x, y, z] = at(i, 0.49);
				b.box(
					x - 0.126,
					x + 0.126,
					y - 0.124,
					y + 0.112,
					z - 0.072,
					z + 0.072,
					iron,
				);
			}
		}
	}
	b.bar([4.21, 1.91, 0], [9, 4.182, 0], 0.099, 0.128, wood);
	b.box(-5.35, -3.6, 2.19, 3.26, -0.913, 0.913, wood);
	b.box(-5.56, -3.49, 3.21, 3.399, -1.05, 1.05, soot);
	for (let i = 0; i < 5; i++)
		b.box(-5.24 + 0.31 * i, -5.06 + 0.31 * i, 2.68, 3.06, -0.924, 0.924, iron);
	for (const x of [-3.56, 0.24, 3.64]) {
		const h = x === 0.24 ? 12 : 9;
		b.box(x - 0.07, x + 0.07, 1.62, h, -0.075, 0.075, wood);
		for (const s of [-1, 1]) {
			b.bar([x, h - 0.52, 0], [s * 5.98, 2.32, 0], 0.032, 0.032, soot);
			for (let i = -2; i <= 2; i++)
				b.bar(
					[x, h - 1.53, 0],
					[x + i * 0.511, 1.92, s * 1.16],
					0.021,
					0.021,
					soot,
				);
		}
		for (let j = 0; j < 14; j++) {
			const t = j / 15;
			const y = 1.95 + (h - 3.51) * t,
				z = -1.17 * (1 - t);
			b.bar(
				[x - 1.03 * (1 - t), y, z],
				[x + 1.03 * (1 - t), y, z],
				0.019,
				0.019,
				soot,
			);
		}
		b.box(x - 0.37, x + 0.37, h - 0.97, h - 0.641, -0.34, 0.34, soot);
		for (let i = 0; i < 2; i++) {
			const top = h - 1.24 - i * 3.11,
				w = i ? 1.684 : 1.227;
			b.bar([x - w - 0.24, top, 0], [x + w + 0.24, top, 0], 0.074, 0.074, soot);
			// The canvas hangs in scallops between the gaskets.
			for (let j = 0; j < 32; j++) {
				const t = j / 16 - 1,
					tip = (j + 1) / 16 - 1;
				const shape = (t: number, k: number): V => {
					const a = (k * Math.PI) / 4,
						l = 0.76 + 0.26 * Math.cos(t * Math.PI * 8);
					return [
						x + t * w,
						top - 0.14 * l + 0.175 * l * Math.cos(a),
						0.164 * l * Math.sin(a),
					];
				};
				for (let k = 0; k < 8; k++)
					quad(
						b.out,
						b.f,
						[shape(t, k), shape(tip, k), shape(tip, k + 1), shape(t, k + 1)],
						{ stuff: "cloth", tint: [0.86, 0.789, 0.633] },
					);
				if (j % 4 === 2)
					b.bar(
						[x + t * w, top + 0.053, -0.05],
						[x + t * w + 0.019, top - 0.184, -0.057],
						0.039,
						0.057,
						soot,
					);
			}
			for (const s of [-1, 1]) {
				b.bar(
					[x + s * (w + 0.19), top, 0],
					[x, h - 0.51, 0.03],
					0.019,
					0.019,
					wood,
				);
				b.bar(
					[x + s * (w + 0.19), top, 0],
					[x - s * 0.88, 2.16, -1.17],
					0.013,
					0.013,
					wood,
				);
			}
		}
		quad(
			b.out,
			b.f,
			[
				[x, h, 0],
				[x + 1.57, h + 0.104, 0],
				[x + 1.23, h - 0.226, 0],
				[x, h - 0.35, 0],
			],
			{ stuff: "cloth", tint: [0.517, 0.151, 0.102] },
		);
	}
}

function skiff(b: Builder) {
	for (const s of [-1, 1]) {
		const at = (i: number, level: number): V => {
			const u = i / 9;
			return [
				u * (2.63 + 0.31 * level),
				-0.15 + 0.64 * level + 0.32 * u ** 4,
				s * (0.49 + 0.32 * level) * (1 - u ** 4),
			];
		};
		for (let i = -9; i < 9; i++) {
			quad(b.out, b.f, [at(i, 0), at(i + 1, 0), at(i + 1, 1), at(i, 1)], wood);
			b.bar(at(i, 1), at(i + 1, 1), 0.071, 0.077, soot);
			const a = at(i, 0.51),
				c = at(i + 1, 0.51);
			quad(b.out, b.f, [a, c, [c[0], c[1], 0], [a[0], a[1], 0]], cedar);
		}
	}
	for (const x of [-1.68, -0.54, 0.54, 1.68])
		b.box(x - 0.132, x + 0.132, 0.39, 0.46, -0.687, 0.687, wood);
	b.bar([-2.31, 0.63, 0.24], [1.55, 0.52, 0.54], 0.064, 0.064, cedar);
}

function adjoining(
	b: Builder,
	width: number,
	d: number,
	top: number,
	seed: number,
	store = false,
) {
	const w = width / 2;
	b.box(-w, w, 0.12, top, -d, -0.042, boards);
	b.box(-w - 0.04, w + 0.04, 0, 0.39, -d - 0.056, 0.037, stone);
	const n = Math.round(width / 1.72),
		dx = width / n;
	for (let i = 0; i < n; i++) {
		const x = -w + i * dx,
			bay = b.here([x + dx / 2, 0, 0]);
		b.box(x - 0.06, x + 0.06, 0.38, top, -0.128, 0.062, soot);
		bay.box(
			-dx / 2 + 0.069,
			dx / 2 - 0.069,
			1.87,
			top - 0.11,
			-0.07,
			0.027,
			lime,
		);
		if (i === 1 || (i === 2 && store)) {
			for (let j = 0; j < 9; j++)
				bay.box(
					dx * (j / 9 - 0.5),
					dx * ((j + 1) / 9 - 0.5) - 0.008,
					0.056,
					2.17,
					0.039,
					0.074,
					wood,
				);
			for (const k of [0.33, 1.23, 1.94])
				bay.box(
					-dx / 2,
					dx / 2,
					k,
					k + 0.079,
					0.073,
					0.118,
					store ? iron : soot,
				);
		} else
			lattice(
				bay,
				dx * 0.42,
				store ? 1.844 : 0.717,
				2.224,
				0.082,
				0.101,
				soot,
				shadow,
			);
	}
	b.box(-w, w, 2.19, 2.306, -0.09, 0.091, wood);
	for (const s of [-1, 1])
		for (let i = 0; i < 4; i++) {
			const side = b.here(
				[s * w, 0, -d * (0.125 + i * 0.25)],
				(s * Math.PI) / 2,
			);
			side.box(-d / 8, -d / 8 + 0.097, 0.297, top, -0.06, 0.074, soot);
			side.box(-d / 8 + 0.117, d / 8 - 0.028, 1.81, top - 0.1, 0, 0.026, lime);
			if (i === 1 || i === 2)
				lattice(side, d * 0.097, 1.18, 2.22, 0.11, 0.097, wood, shadow);
		}
	plankRoof(b, width + 0.47, d, top, 0.71, seed);
}

function courtyard(b: Builder, { p, blocks }: Site) {
	const { l, r, d, walk, w, seed } = p,
		end = -d - walk;
	adjoining(
		b.here([l + 2.11, 0, end - 3.96], Math.PI / 2),
		6.31,
		2.11,
		2.65,
		seed + 4,
		true,
	);
	blocks.push([l - 0.04, l + 2.24, end - 7.19, end - 0.76]);
	adjoining(
		b.here([(r + l) / 2, 0, end - 6.77]),
		r - l,
		4.37,
		3.57,
		seed + 5,
		true,
	);
	for (const x of [l - 0.3, r + 0.29]) {
		b.box(x - 0.049, x + 0.049, 0, 2.06, end - 11.12, -0.1, boards);
		for (let z = -0.21; z > end - 11; z -= 1.46)
			b.box(x - 0.084, x + 0.084, 0, 2.183, z - 0.072, z + 0.072, wood);
	}
	for (let j = 0; j < 4; j++) {
		const x = l + 3.16 + 0.467 * (j % 2),
			z = end - 4.21 - 1.03 * Math.floor(j / 2);
		bale(b.here([x, 0, z], -0.17));
	}
	blocks.push([l + 2.55, l + 4.24, end - 5.65, end - 3.81]);
	for (let j = 0; j < 9; j++) {
		const z = end - 0.34 - j * 0.724;
		for (const x of [w - 1.53, w - 1.21])
			b.box(x - 0.073, x + 0.073, -0.022, 0.052, z - 0.352, z + 0.354, stone);
		b.box(w - 1.45, w - 1.28, 0, 0.01, z - 0.362, z + 0.362, shadow);
	}
	for (let i = 0; i < 4; i++)
		b.box(
			w - 0.04,
			w + 0.95,
			0,
			0.022,
			end - 3.07 - i * 0.81,
			end - 2.29 - i * 0.81,
			stone,
		);
}

function carryingPole(b: Builder) {
	for (const x of [-0.946, 0.946]) {
		bale(b.here([x, 0, 0], Math.PI / 2));
		for (const k of [-1, 1])
			for (const s of [-1, 1])
				b.bar(
					[x + k * 0.288, 0.309, s * 0.26],
					[x, 0.894, s * 0.026],
					0.019,
					0.019,
					wood,
				);
	}
	b.box(-1.19, 1.19, 0.864, 0.917, -0.034, 0.034, cedar);
}

export function harbor(b: Builder, site: Site) {
	const { p, blocks, floors } = site;
	const { l, r, door, seed } = p,
		rand = randomOf(seed, 15);
	const { half, run, start, count, drop } = stair;
	b.box(-61, 61, -3.46, -0.006, -56, start, soil);
	b.box(-61, 61, -3.46, quayY - 0.007, start, quay + 3.24, soil);
	courtyard(b, site);
	for (const s of [-1, 1]) {
		const x = s < 0 ? l - 0.92 : r + 0.92;
		for (let j = 0; j < 3; j++)
			adjoining(
				b.here([x + s * (3.61 + 8.08 * j), 0, -0.05]),
				7.21,
				p.d + 5,
				2.69 + rand() * 0.96,
				seed + j,
			);
		const edge = door + s * half;
		b.box(
			s < 0 ? -61 : edge,
			s < 0 ? edge : 61,
			quayY - 0.1,
			0,
			start,
			quay - 0.012,
			soil,
		);
		for (let i = 0; i < 4; i++) {
			const a = edge + s * (4.42 + 8.53 * i);
			adjoining(
				b.here([a, 0, start + 0.31], Math.PI),
				7.76,
				4.49,
				2.61 + rand() * 0.82,
				seed + i,
			);
		}
		for (let i = 0; i < 7; i++) {
			const y = quayY + i * 0.32;
			for (let j = 0; j < 9; j++) {
				const z = quay - j * 0.67;
				b.box(edge - 0.056, edge + 0.056, y, y + 0.316, z - 0.666, z, {
					...stone,
					tint: toned(stone.tint, 0.76 + 0.41 * rand()),
				});
			}
			for (let j = 0; j < 37; j++) {
				const x = edge + s * (j * 0.912 + 0.456);
				b.box(x - 0.452, x + 0.452, y, y + 0.316, quay - 0.18, quay + 0.043, {
					...stone,
					tint: toned(stone.tint, 0.8 + 0.34 * rand()),
				});
			}
		}
	}
	for (let i = 0; i < count; i++) {
		const z = start + i * run,
			height = -(i + 1) * drop;
		const a = door - half,
			c = door + half;
		b.box(a, c, quayY - 0.033, height, z, z + run, stone);
		for (let j = 0; j < 4; j++) {
			const x = a + ((c - a) * j) / 4;
			b.box(x, x + 0.957, height - 0.072, height + 0.004, z, z + run + 0.012, {
				...stone,
				tint: toned(stone.tint, 0.84 + 0.294 * rand()),
			});
		}
		floors.push({ area: [a, c, z, start + (i + 1) * run], height });
	}
	const water = quayY - 0.77;
	b.box(-112, 112, water - 0.28, water, quay + 3.121, 113, {
		stuff: "water",
		tint: [0.217, 0.394, 0.439],
	});
	for (let j = -31; j <= 31; j++) {
		const x = door + j * 1.11;
		b.box(
			x - 0.55,
			x + 0.55,
			water - 0.12,
			quayY + 0.039,
			quay + 2.99,
			quay + 3.38,
			stone,
		);
		if (j % 3 === 1 || j % 3 === -1) {
			turned(
				b.out,
				b.f,
				[x, quayY, quay + 3.11],
				[
					[0.12, 0],
					[0.12, 0.55],
					[0.132, 0.595],
					[0.002, 0.619],
				],
				soot,
			);
			for (let i = 0; i < 3; i++)
				turned(
					b.out,
					b.f,
					[x, quayY + 0.29 + i * 0.047, quay + 3.11],
					[
						[0.126, 0],
						[0.145, 0.026],
						[0.126, 0.052],
					],
					cedar,
				);
		}
	}
	carryingPole(b.here([door - 1.57, quayY, quay + 2.04], -0.102));
	blocks.push([door - 3.03, door - 0.21, quay + 1.38, quay + 2.72]);
	const vessel = b.here([door - 2.34, water, 31.91], -0.541);
	const first = b.out.position.length;
	ship(vessel);
	for (const s of [-1, 1]) {
		for (let i = 0; i < 8; i++) {
			const x = -5.41 + i * 0.247;
			vessel.box(
				x,
				x + 0.047,
				2.63,
				3.364,
				s * 1.026 - 0.053,
				s * 1.026 + 0.053,
				cedar,
			);
		}
		for (let j = 0; j < 3; j++)
			vessel.box(
				-5.53,
				-3.47,
				2.66 + j * 0.34,
				2.71 + j * 0.34,
				s * 1.023 - 0.064,
				s * 1.023 + 0.064,
				wood,
			);
	}
	for (let i = first; i < b.out.position.length; i++) {
		const center = vessel.f.at[i % 3]!;
		b.out.position[i] = center + (b.out.position[i]! - center) * 1.63;
	}
	skiff(b.here([door + 1.32, water, quay + 4.91], 0.039));
	skiff(b.here([door - 9.3, water, 22.46], 0.647));
	for (const x of [door - 8, door + 6]) {
		const dock = b.here([x, quayY, quay + 3.39]);
		for (let i = 0; i < 32; i++)
			dock.box(-0.864, 0.864, -0.146, 0.033, i * 0.21, i * 0.21 + 0.207, wood);
		for (let i = 0; i < 6; i++)
			for (const k of [-0.81, 0.81])
				dock.box(
					k - 0.071,
					k + 0.071,
					-0.95,
					0.373,
					i * 1.31,
					i * 1.31 + 0.15,
					soot,
				);
		for (let i = 0; i < 3; i++) bale(dock.here([0.22, 0.033, 1.21 + i * 0.74]));
	}
}
