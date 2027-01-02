import {
	lime,
	roof,
	soot,
	tiles,
	wood,
	stone,
	iron,
	type Builder,
} from "../edo/build";
import { randomOf } from "../random";
import { gable, hipAndGable, sag } from "../landmark/eaves";
import { plant } from "./planting";
import { swept, rounded } from "../house/swept";
import type { V } from "../vector";
import { quad, turned, type Of } from "../house/pieces";
import { portico, shoe, singingBowl } from "./temple-joinery";
import { bell, sanctuary } from "./altar";
import { compound, entrance, gilt, steps, vermilion } from "./compound";
import { paperWindow, rod, painting } from "./fittings";
import { deck, mats } from "./joinery";

import type { Site, View } from "./plan";

const blue: Of = { stuff: "paint", tint: [0.14, 0.28, 0.277] };

function bracket(b: Builder, x: number, y: number, z: number) {
	const head = b.here([x, y, z]);
	for (let j = 0; j < 3; j++) {
		const w = 0.218 + j * 0.151,
			t = j * 0.171;
		for (const a of [head, head.here([0, 0, 0], Math.PI / 2)]) {
			a.box(-w, w, t, t + 0.098, -0.081, 0.081, j === 1 ? vermilion : wood);
			for (const s of [-1, 1]) {
				const x = s * (w - 0.064);
				a.box(
					x - 0.086,
					x + 0.086,
					t + 0.087,
					t + 0.176,
					-0.091,
					0.091,
					j === 1 ? blue : soot,
				);
				a.box(x - 0.062, x + 0.062, t + 0.108, t + 0.138, 0.09, 0.096, gilt);
				a.bar([s * 0.065, t - 0.069, 0], [x, t + 0.035, 0], 0.121, 0.06, wood);
			}
		}
	}
}

/** A gilded flower between two curling stems, raised from the face of the transom. */
function transom(b: Builder, half: number) {
	b.box(-half, half, -0.28, 0.28, -0.091, 0.09, blue);
	for (const h of [-0.248, 0.248])
		b.box(-half, half, h - 0.009, h + 0.009, 0.089, 0.107, gilt);
	for (const s of [-1, 1]) {
		const x = half * s;
		b.box(x - 0.018, x + 0.018, -0.288, 0.288, 0.088, 0.117, soot);
		const curve: V[] = [];
		for (let i = 0; i <= 26; i++) {
			const t = i / 26,
				a = 8.1 * t - 2.84,
				r = 0.23 * (1 - 0.86 * t);
			curve.push([
				s * half * (0.528 + Math.cos(a) * r * 2.29),
				Math.sin(a) * r,
				0.098,
			]);
		}
		swept(b.out, b.f, curve, rounded(0.026, 5), gilt, {
			right: [0, 0, 1],
			smooth: true,
			taper: (t) => [1 - t * 0.71, 1 - t * 0.71],
		});
		for (const i of [3, 6, 10]) {
			const [x, y, z] = curve[i]!;
			rod(
				b,
				[x, y, z],
				[x + s * half * 0.166, y + (i === 3 ? 0.078 : -0.067), 0.111],
				0.025,
				gilt,
				0.002,
				6,
			);
		}
	}
	for (let i = 0; i < 10; i++) {
		const a = i * 0.2 * Math.PI;
		rod(
			b,
			[0, 0, 0.109],
			[Math.cos(a) * 0.139, Math.sin(a) * 0.139, 0.13],
			0.037,
			i % 2 ? vermilion : gilt,
			0.006,
			7,
		);
	}
	rod(b, [0, 0, 0.121], [0, 0, 0.156], 0.049, gilt, 0.036);
}

function tower(g: Builder, site: Site) {
	const b = g.here([4.09, 0, 7.859], -0.227);
	b.box(-1.48, 1.48, 0, 0.293, -1.47, 1.47, stone);
	for (const s of [-1, 1]) {
		const x = s * 1.051;
		b.box(-1.401, 1.401, 2.961, 3.173, x - 0.112, x + 0.112, soot);
		b.box(x - 0.113, x + 0.113, 2.844, 3.008, -1.264, 1.264, wood);
		for (const z of [-1.05, 1.05]) {
			b.box(x - 0.137, x + 0.137, 0.283, 3.074, z - 0.137, z + 0.137, wood);
			bracket(b, x, 2.67, z);
		}
	}
	b.box(-1.232, 1.232, 2.669, 2.872, -0.114, 0.114, soot);
	roof(b.here([0, 0, 1.18]), 3.695, 2.36, 3.386, 0.571, 0.538, tiles, lime);
	bell(b.here([0, 1.059, 0]));
	rod(b, [-1.898, 1.542, 0], [-0.58, 1.542, 0], 0.108, wood, 0.108, 16);
	for (const x of [-1.658, -0.781]) {
		rod(b, [x, 1.548, 0], [x + 0.432, 2.732, 0], 0.016, iron);
		rod(b, [x - 0.041, 1.542, 0], [x + 0.041, 1.542, 0], 0.113, iron);
	}
	b.box(-1.938, 1.386, 2.712, 2.893, -0.084, 0.084, soot);
	site.blocks.push([2.241, 5.891, 6.061, 9.633]);
}

function cover(b: Builder, site: Site) {
	const { p, blocks } = site,
		{ u, w, d, top } = p;
	const work = { out: b.out, chance: randomOf(p.seed, 5), detail: 2 };
	const tiling = {
		tile: { ...tiles, seed: 238 },
		under: soot,
		ridge: tiles,
		fittings: gilt,
	};
	hipAndGable(
		work,
		b.here([0, 0, -d / 2]).f,
		{
			out: [w + 2.12, d / 2 + 2.12],
			eaves: top - 0.053,
			rise: sag(0.592, d / 2 + 2.12),
			lift: 0.679,
			over: 2.12,
		},
		tiling,
		lime,
		wood,
	);
	for (const s of [-1, 1]) {
		const x = s * u * 0.735;
		rod(b, [x, 0, 2.484], [x, 3.352, 2.484], 0.125, wood, 0.122, 16);
		blocks.push([x - 0.126, x + 0.126, 2.352, 2.616]);
		bracket(b, x, 3.06, 2.484);
		b.box(x - 0.081, x + 0.081, 3.483, 3.638, -0.21, 2.929, wood);
	}
	portico(b, u);
	b.box(-u, u, 3.526, 3.683, 2.293, 2.636, soot);
	gable(
		work,
		b.here([0, 3.692, 3.155]).f,
		{
			wide: 2 * u + 0.56,
			high: 1.137,
			back: 3.322,
			kind: "rolling",
			over: 0.332,
		},
		tiling,
		wood,
		soot,
	);
}

function hall(b: Builder, site: Site) {
	const { p, blocks, floors } = site,
		{ u, w, d, top, seed, f, y } = p;
	const step = 0.156;
	b.box(-w - 1.19, w + 1.19, 0.011, y - 0.087, -d, 1.21, soot);
	deck(b.here([-w - 1.19, y, 1.21]), 2 * w + 2.38, 1.21, seed);
	mats(b.here([-w, y, 0]), 10, 4, u / 2, seed);
	b.box(-w, w, y - 0.071, y + step - 0.062, -d, -f, wood);
	mats(b.here([-w, y + step, -f]), 10, 2 * p.back, u / 2, seed + 1);
	b.box(-w, w, y, y + step, -f - 0.048, -f + 0.019, wood);
	floors.push(
		{ area: [-w - 1.19, w + 1.19, -d, 1.21], height: y },
		{ area: [-w, w, -d, -f], height: y + step },
	);
	steps(b, site, 0, 1.21, 2.21, (2 * y) / 3, 2, 0.344);
	const panels = entrance(b, site, 0, 0, 2.487);
	for (const s of [-1, 1]) {
		const x = s * w;
		deck(b.here([s < 0 ? -w - 1.19 : w, y, 0]), 1.19, d, seed);
		const side = b.here([x, y, -d / 2], (-s * Math.PI) / 2);
		for (let j = 0; j < p.back + 2; j++) {
			const at = -d / 2 + j * u;
			paperWindow(side.here([at, 0, 0]), u, 2.456, 8, 9, wood);
			side.box(at, at + u, 0, 0.511, -0.07, 0.081, soot);
			side.box(at - 0.075, at + 0.075, 0, 4.128, -0.093, 0.091, wood);
		}
		side.box(-d / 2, d / 2, 2.459, 4.109, -0.046, 0.06, lime);
		for (const h of [2.396, 3.341, 3.957])
			side.box(-d / 2, d / 2, h, h + 0.179, -0.109, 0.108, soot);
		blocks.push([x - 0.064, x + 0.064, -d, 0]);
		const face = b.here([s < 0 ? -w : u, y, 0]);
		for (let i = 0; i < 3; i++) {
			const a = face.here([i * u * 0.5, 0, 0]);
			paperWindow(a, u * 0.5, 2.49, 5, 9, soot);
			a.box(0, u * 0.5, 0.004, 0.684, -0.051, 0.069, wood);
			a.box(0, u * 0.5, 0.655, 0.725, -0.069, 0.082, soot);
		}
		blocks.push([s < 0 ? -w : u, s < 0 ? -u : w, -0.112, 0.112]);
		for (const z of [-d, -f, 0]) {
			for (const x of [s * w, s * 1.5 * u, s * (z === 0 ? 1 : 0.72) * u]) {
				rod(
					b,
					[x, 0, z],
					[x, top, z],
					0.145,
					z === -f ? vermilion : wood,
					0.14,
					16,
				);
				bracket(b, x, top - 0.522, z);
				shoe(b.here([x, y + (z === -f ? step : 0), z]), 0.145, false);
				for (const h of [y + 0.024, top - 0.903])
					rod(
						b,
						[x, h, z],
						[x, h + 0.098, z],
						0.154,
						z === -f ? gilt : soot,
						0.154,
						16,
					);
				blocks.push([x - 0.14, x + 0.14, z - 0.14, z + 0.14]);
			}
		}
		// Low partitions keep the aisle to the left and right of the offering table open.
		for (const sign of [-1, 1]) {
			const room = b.here([s * 2 * u, 0, -f - 1.34]);
			const x = sign * 0.352;
			room.box(x - 0.149, x + 0.149, y + step, y + 1.174, -0.59, -0.302, soot);
			room.box(x - 0.21, x + 0.21, y + 1.16, y + 1.212, -0.65, -0.241, wood);
		}
		blocks.push([s * 2 * u - 0.57, s * 2 * u + 0.57, -f - 1.98, -f - 1.559]);
		const post = s * (w + 1.098);
		const points = Array.from(
			{ length: 6 },
			(_, i) => [post, 1.086 - (i * (d + 0.976)) / 5] as const,
		);
		for (let j = 0; j < 3; j++)
			points.push([s * 1.349 + ((post - s * 1.349) * j) / 3, 1.086]);
		for (const [x, z] of points) {
			b.box(
				x - 0.065,
				x + 0.065,
				y + 0.051,
				y + 0.145,
				z - 0.065,
				z + 0.065,
				soot,
			);
			b.box(
				x - 0.065,
				x + 0.065,
				y + 0.759,
				y + 0.83,
				z - 0.065,
				z + 0.065,
				soot,
			);
			b.box(x - 0.056, x + 0.056, y, y + 0.848, z - 0.056, z + 0.056, wood);
			turned(
				b.out,
				b.f,
				[x, y + 0.828, z],
				[
					[0.084, 0],
					[0.074, 0.067],
					[0.087, 0.119],
					[0.012, 0.24],
				],
				gilt,
				10,
			);
		}

		for (const h of [0.184, 0.386, 0.671]) {
			b.box(post - 0.039, post + 0.039, y + h, y + h + 0.066, -d, 1.118, wood);
			b.box(
				s < 0 ? post : 1.34,
				s < 0 ? -1.34 : post,
				y + h,
				y + h + 0.066,
				1.054,
				1.128,
				wood,
			);
		}
		blocks.push(
			[post - 0.061, post + 0.061, -d, 1.14],
			[s < 0 ? post : 1.34, s < 0 ? -1.34 : post, 1.04, 1.146],
		);
	}
	b.box(-w, w, y, top, -d - 0.084, -d + 0.061, lime);
	blocks.push([-w, w, -d - 0.081, -d + 0.064]);
	for (const z of [0, -f]) {
		b.box(-w, w, y + 2.493, top, -0.079 + z, 0.079 + z, soot);
		for (let j = -5; j < 5; j++) {
			const x = ((j + 0.5) * u) / 2;
			for (const side of [0, Math.PI])
				transom(b.here([x, y + 3.011, z], side), 0.233 * u);
		}
		for (const h of [2.516, 3.324, 3.91])
			b.box(-w, w, y + h, y + h + 0.137, z - 0.156, z + 0.156, vermilion);
	}
	b.box(-0.788, 0.788, y + 2.661, y + 3.372, 0.116, 0.181, gilt);
	painting(b.here([-0.746, y + 2.697, 0.183]), 1.492, 0.629, 224);
	const n = 2 * (2 + p.back);
	b.box(-w, w, top, top + 0.162, -d, 0, wood);
	for (let j = 0; j < n; j++)
		for (let i = 0; i < 10; i++) {
			const x = -w + (i * u) / 2,
				z = (-j * u) / 2,
				a = u / 2;
			quad(
				b.out,
				b.f,
				[
					[x, top - 0.01, z],
					[x + a, top - 0.01, z],
					[x + a, top - 0.01, z - a],
					[x, top - 0.01, z - a],
				],
				{ stuff: "paint", seed: 232, tint: blue.tint },
			);
			b.box(x - 0.034, x + 0.034, top - 0.102, top, z - a, z, wood);
			b.box(x, x + a, top - 0.094, top, z - 0.032, z + 0.032, wood);
		}
	const at = -f - 2.322;
	site.statue = [0, y + step + 1.084, at + 0.017];
	sanctuary(b.here([0, y + step, at]));
	blocks.push(
		[-2.14, 2.14, at - 0.71, at + 0.724],
		[-1.603, 1.603, at + 1.13, at + 1.72],
	);
	for (const s of [-1, 1]) {
		const x = s * 1.27 * u;
		const a = b.here([x, y + step, -f - 0.442]);
		singingBowl(a);
		blocks.push([x - 0.407, x + 0.407, -f - 0.819, -f - 0.073]);
	}
	cover(b, site);
	return panels;
}

export function temple(site: Site, b: Builder, g: Builder) {
	const { p, items, blocks } = site,
		{ u, f, d, w, y, top } = p;
	compound(g, site);
	tower(g, site);
	const panels = hall(b, site);
	for (const s of [-1, 1]) {
		for (const z of [3.31, 7.17, 10.74]) {
			const x = s * 1.965;
			site.ornaments.push({
				name: "lantern-tall",
				at: [x, 0.088, z],
				turn: (-s * Math.PI) / 2,
				scale: 1.065,
			});
			g.box(x - 0.353, x + 0.353, -0.018, 0.088, z - 0.353, z + 0.353, stone);
			blocks.push([x - 0.256, x + 0.256, z - 0.252, z + 0.252]);
		}
		const x = s * 1.021 * u;
		site.ornaments.push({
			name: "lantern-hanging",
			at: [x, 2.156, 0.505],
			scale: 1.606,
		});
		rod(b, [x, 2.683, 0.506], [x, 3.755, 0.506], 0.012, iron);
	}
	items.push({ name: "edo-bucket", at: [-3.63, 0, 2.244] });
	site.ornaments.push(
		{ name: "sandals", at: [0.646, y / 3, 1.756], turn: Math.PI },
		{ name: "basin-rough", at: [-2.91, 0, 2.395] },
	);
	blocks.push([-3.882, -2.513, 1.997, 2.779]);
	const rand = randomOf(p.seed, 100);
	for (const s of [-1, 1]) {
		for (let j = 0; j < 7; j++) {
			const z = 3.854 + j * 1.126;
			if (s > 0 && z > 5.39 && z < 11.05) continue;
			const x = s * (3.052 + rand() * 0.821);
			plant(
				site.bushes,
				g.here([x, 0, z]),
				0.39 + rand() * 0.464,
				rand,
				j === 3,
			);
			if (j % 2 === 0)
				site.ornaments.push({
					name: j === 0 ? "stone-flat-b" : "stone-low-c",
					at: [x - s * 0.519, -0.083, z + 0.394],
					scale: 0.542,
					turn: z,
				});
			blocks.push([x - 0.513, x + 0.513, z - 0.504, z + 0.498]);
		}
	}
	const views: View[] = [
		{
			name: "内陣と須弥壇",
			eye: [0.074, y + 1.127, -0.384 * u],
			aim: [0, y + 1.494, -f - 1.854],
			fov: 48,
		},
		{
			name: "山門",
			eye: [0.162, 1.562, 17.52],
			aim: [0, 1.873, 13.59],
			fov: 65,
		},
		{
			name: "参道と向拝",
			eye: [-0.628, 1.324, 11.735],
			aim: [0, 2.971, -0.442],
			fov: 49,
		},
		{
			name: "鐘楼",
			eye: [3.049, 1.462, 10.174],
			aim: [3.824, 1.859, 7.848],
			fov: 61,
		},
		{
			name: "格子戸",
			eye: [0.04, 1.461, 4.025],
			aim: [0, 1.974, -0.963],
			fov: 56,
		},
		{
			name: "香炉と燭台",
			eye: [0.713, y + 1.231, -f + 0.417],
			aim: [0.053, y + 0.977, -f - 0.938],
			fov: 48,
		},
		{
			name: "本尊と光背",
			eye: [-0.308, y + 1.986, -f + 0.38],
			aim: [0, y + 2.045, -f - 2.28],
			fov: 47,
		},
		{
			name: "花の格天井",
			eye: [w - 1.089, y + 0.89, -0.762 * u],
			aim: [0.081, top, -f - 0.577],
			fov: 68,
		},
		{
			name: "外陣から境内",
			eye: [-0.426, y + 1.42, -f + 0.437],
			aim: [0.02, y + 1.218, 1.84],
			fov: 54,
		},
		{
			name: "俯瞰",
			eye: [8.36, 15.3, 16.631],
			aim: [0.15, 1.91, 1.74 - d * 0.087],
			fov: 56,
		},
	];
	return { panels, views };
}
