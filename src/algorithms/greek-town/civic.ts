import { joined, frame, quad, toned, type Of } from "../house/pieces";
import type { V } from "../vector";
import { randomOf } from "../random";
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
import { face, frieze, gable } from "./ornament";
import { theatre, assembly, bank, tierDepth, outer, angle } from "./precincts";

const sand = { ...surface("earth", [0.774, 0.64, 0.464]), seed: 1 };
const marble = surface("paint", [0.888, 0.816, 0.674]);
const shadow = surface("paint", [0.41, 0.338, 0.276]);
const circle = Math.PI * 2;
const world = frame([0, 0, 0]);

/** The stone courses, earthen bank and orchestra share a radial setting-out line. */
function masonry(yard: Yard, site: { x: number; z: number }) {
	const { shape } = yard;
	const point = (a: number, r: number, h: number): V => [
		site.x + Math.sin(a) * r,
		h,
		site.z - Math.cos(a) * r,
	];
	function course(
		a: number,
		b: number,
		r: number,
		s: number,
		low: number,
		high: number,
		m: Of,
		back = high,
	) {
		const p = point(a, r, high),
			q = point(b, r, high),
			u = point(b, s, back),
			v = point(a, s, back);
		quad(shape, world, [p, q, u, v], m, { from: [r * a, r] });
		if (low === high) return;
		const l = point(a, r, low),
			k = point(b, r, low),
			i = point(b, s, low),
			j = point(a, s, low);
		quad(shape, world, [l, k, q, p], m, {
			open: [0.59, 0.59, 1, 1],
			from: [r * a, low],
		});
		quad(shape, world, [i, j, v, u], m);
		quad(shape, world, [j, l, p, v], m);
		quad(shape, world, [k, i, u, q], m);
	}
	return course;
}

function orchestra(yard: Yard) {
	const { x, z, inner } = theatre;
	const course = masonry(yard, theatre);
	// The perimeter channel is flush with the side entrances. Alternate two colours of stone in the border.
	const inlay = [
		0.06,
		0.19,
		0.47,
		0.54,
		5.51,
		5.6,
		5.91,
		6.04,
		6.42,
		theatre.ring,
	];
	yard.box(red, x - 0.07, 0, z - 0.07, 0.14, 0.012, 0.14);
	for (let j = 0; j < 96; j++) {
		const a = (circle * j) / 96,
			b = (circle * (j + 1)) / 96;
		for (let k = 1; k < inlay.length; k++) {
			const m = [
				red,
				blue,
				marble,
				red,
				sand,
				blue,
				j % 2 ? red : marble,
				blue,
				stone,
				shadow,
			][k]!;
			course(a, b, inlay[k - 1]!, inlay[k]!, 0.012, 0.012, m);
		}
		if (j >= 24 && j < 72) continue;
		course(a, b, inner - 0.45, inner - 0.27, 0.009, 0.009, base);
		course(a, b, inner - 0.27, inner, 0.009, 0.009, stone);
	}
	// One continuous orchestra floor under the decorative bands.
	yard.box(sand, x - inner, -0.17, z - inner, inner * 2, 0.17, inner * 2);
	for (const sign of [-1, 1]) {
		yard.box(
			sand,
			x + (sign < 0 ? -outer : inner),
			-0.2,
			z,
			outer - inner,
			0.2,
			theatre.stage - theatre.steps * theatre.depth,
		);
	}
}

function auditorium(yard: Yard) {
	const t = theatre;
	const { inner, rows, tiers, sectors, rise, tread, aisle, landing, x, z } = t;
	const course = masonry(yard, t);
	const rand = randomOf(4551);
	const limestone = () =>
		surface("paint", toned(stone.tint, 0.89 + rand() * 0.169));
	const paving = (r: number, d: number, y: number) => {
		for (let i = -48; i < 48; i++)
			course(
				(i * Math.PI) / 96,
				((i + 1) * Math.PI) / 96,
				r,
				r + d,
				y - 0.69,
				y,
				stone,
			);
	};
	for (let tier = 0; tier < tiers; tier++) {
		const start = inner + tier * tierDepth;
		for (let row = 0; row < rows; row++) {
			const r = start + tread * row,
				y = (tier * rows + row + 1) * rise;
			const gap = Math.atan(aisle / 2 / (r + tread * 0.5));
			for (let i = -sectors / 2; i < sectors / 2; i++) {
				const left = angle * i + (i === -sectors / 2 ? 0 : gap);
				const right = angle * (i + 1) - (i + 1 === sectors / 2 ? 0 : gap);
				const blocks = Math.ceil(((right - left) * r) / 1.09);
				for (let j = 0; j < blocks; j++) {
					const a = left + ((right - left) * j) / blocks,
						b = a + (right - left) / blocks;
					const block = limestone();
					course(a, b, r, r + tread + 0.018, y - 0.96, y - 0.094, block);
					course(
						a + 0.004 / r,
						b - 0.004 / r,
						r - 0.039,
						r + tread,
						y - 0.095,
						y,
						block,
					);
				}
			}
			for (let i = 1 - sectors / 2; i < sectors / 2; i++) {
				const stair = face(yard.shape, frame([x, 0, z], -angle * i));
				for (let k = 0; k < 2; k++) {
					const h = y - ((1 - k) * rise) / 2;
					stair.block(
						stone,
						-aisle / 2 - 0.035,
						h - 0.84,
						-r - ((k + 1) * tread) / 2,
						aisle + 0.07,
						0.84,
						tread / 2,
					);
				}
			}
		}
		paving(start + rows * tread, landing, (tier + 1) * rows * rise);
	}
	// Capping stones above the retaining wall and the two sloping wings.
	const high = tiers * rows * rise;
	for (let j = -36; j < 36; j++) {
		const a = (j * Math.PI) / 72,
			b = ((j + 1) * Math.PI) / 72;
		course(a, b, outer, outer + 0.49, high - 1.3, high + 0.43, base);
		course(a, b, outer - 0.032, outer + 0.54, high + 0.43, high + 0.55, stone);
	}
	for (const side of [-1, 1]) {
		for (let i = 0; i < tiers; i++) {
			const r = inner + i * tierDepth;
			for (let j = 0; j <= rows; j++) {
				const w = j === rows ? landing : tread;
				const h = (i * rows + Math.min(j + 1, rows)) * rise;
				const a = x + side * (r + j * tread + w / 2) - w / 2;
				yard.box(base, a, -0.23, z - 0.21, w, h + 0.41, 0.55);
				yard.box(stone, a, h + 0.18, z - 0.25, w, 0.123, 0.63);
			}
		}
	}
}

function stageHouse(yard: Yard) {
	const { x, z, stage, steps, lift, depth } = theatre;
	const y = lift * steps,
		front = z + stage;
	const { box, slope, shape } = yard;
	for (let i = 0; i < steps; i++)
		box(
			stone,
			x - 7.26,
			i * lift,
			front - depth * (steps - i),
			14.52,
			lift,
			depth * (steps - i) + 0.08,
		);
	box(base, x - 9.4, -0.1, front, 18.8, y + 0.04, 4.95);
	for (let i = 0; i < 18; i++)
		box(wood, x - 7.28, y - 0.06, front + i * 0.108, 14.56, 0.06, 0.106);
	box(cream, x - 8.64, y - 0.06, front + 1.94, 17.28, 3.72, 3.01);
	const f = frame([x, y, front + 1.94], Math.PI);
	const { block, disc, palm } = face(shape, f);
	block(red, -8.6, 0, 0, 17.2, 0.77, 0.051);
	block(blue, -8.6, 0.77, 0, 17.2, 0.087, 0.064);
	for (const i of [-1, 0, 1]) {
		const u = i * 4.94,
			w = i ? 1.59 : 2.18;
		block(dark, u - w / 2, 0, 0, w, 2.88, 0.115);
		for (let j = 0; j < 8; j++)
			block(
				wood,
				u - w / 2 + (w * j) / 8 + 0.009,
				0,
				0.114,
				w / 8 - 0.018,
				2.82,
				0.037,
			);
		for (const sign of [-1, 1]) {
			block(red, u + sign * (w / 2 + 0.104) - 0.1, 0, 0, 0.2, 2.89, 0.24);
			for (const h of [0.33, 1.02, 2.38]) {
				block(
					dark,
					u + sign * w * 0.25 - w * 0.231,
					h,
					0.15,
					w * 0.462,
					0.108,
					0.061,
				);
				for (const j of [-1, 1])
					disc(
						brass,
						u + sign * w * 0.25 + j * w * 0.174,
						h + 0.055,
						0.21,
						0.033,
						0.023,
					);
			}
		}
		block(red, u - w / 2 - 0.29, 2.84, 0, w + 0.58, 0.22, 0.31);
		block(blue, u - w / 2 - 0.33, 3.06, 0, w + 0.66, 0.089, 0.36);
	}
	for (const i of [-1, 1]) {
		disc(brass, 2.54 * i, 2.07, 0, 0.685, 0.159);
		disc(blue, 2.54 * i, 2.07, 0.137, 0.556, 0.084);
		palm(2.54 * i, 1.77, 0.236, 0.7, marble, red);
	}
	frieze(shape, frame([x, y + 3.36, front + 1.41], Math.PI), 8, 2.08, 0, 0.6);
	slope(clay, x - 8.94, front + 0.91, 17.88, 2.54, y + 4.35, y + 5.23);
	slope(clay, x - 8.94, front + 3.45, 17.88, 2.07, y + 5.23, y + 4.35);
	box(red, x - 9, y + 5.18, front + 3.34, 18, 0.165, 0.22);
	// Projecting side buildings enclose the playing platform.
	for (const sign of [-1, 1]) {
		const mid = x + sign * 8.57;
		box(cream, mid - 1.42, 0, front - 0.72, 2.84, y + 4.75, 5.69);
		box(red, mid - 1.45, y, front - 0.756, 2.9, 0.97, 5.74);
		for (const s of [-1, 1]) {
			const a = mid + s * 1.2;
			box(red, a - 0.137, y, front - 0.92, 0.274, 3.47, 0.23);
			box(stone, a - 0.205, y + 3.47, front - 1.02, 0.41, 0.23, 0.313);
			box(stone, a - 0.225, y - 0.1, front - 1.02, 0.45, 0.3, 0.38);
		}
		const wing = frame([mid, y + 3.69, front - 1.04], Math.PI);
		frieze(shape, wing, 1, 2.46, 0, 0.58);
		gable(shape, frame([mid, y + 4.5, front - 1.05], Math.PI), 3.26, 0.83);
		const flag = face(shape, frame([mid, y, front - 0.765], Math.PI));
		flag.block(blue, -0.8, 0.784, 0, 1.6, 2.88, 0.054);
		for (const h of [1.07, 3.37])
			flag.block(brass, -0.8, h, 0.054, 1.6, 0.06, 0.032);
		flag.palm(0, 1.74, 0.073, 1.04, marble, red);
		for (const side of [-1, 1]) {
			const roof = workshop();
			roof.slope(clay, -3, 0, 6, 1.67, 0.83, 0);
			const end = frame([mid, y + 4.56, front + 1.95], (side * Math.PI) / 2);
			joined(shape, end, roof.shape);
		}
	}
}

// Low benches beside the speaker leave the gathering ground free of fixed seats.
function officials(yard: Yard, sign: number) {
	const { x, z, bench, marker, half } = assembly;
	const { box, shape } = yard;
	const shaft = x + sign * marker;
	const wall = x + sign * (half + 1.365) - 0.805;
	box(base, wall, -0.28, z + 1, 1.61, 1.35, 0.61);
	box(stone, wall, 1.07, z + 0.97, 1.61, 0.124, 0.67);
	const stele = frame([shaft, 0, z + 0.61], Math.PI);
	const { block, palm, disc } = face(shape, stele);
	block(stone, -0.519, -0.16, -0.354, 1.038, 0.4, 0.708);
	block(stone, -0.462, 0.24, -0.3, 0.924, 0.123, 0.6);
	block(cream, -0.389, 0.363, -0.203, 0.778, 2.406, 0.406);
	block(blue, -0.421, 2.359, -0.242, 0.842, 0.363, 0.484);
	block(red, -0.451, 2.722, -0.275, 0.902, 0.08, 0.55);
	block(stone, -0.503, 2.802, -0.328, 1.006, 0.148, 0.656);
	palm(0, 2.937, 0, 0.575, stone, brass);
	for (let i = -1; i <= 1; i++)
		palm(0.249 * i, 2.421, 0.248, 0.227, cream, brass);
	disc(brass, 0, 1.896, 0.209, 0.271, 0.044);
	disc(red, 0, 1.896, 0.247, 0.213, 0.031);
	palm(0, 1.757, 0.281, 0.283, cream, brass);
	// Rows of short cuts on the face of each stele.
	const rand = randomOf(257, sign + 1);
	for (let j = 0; j < 13; j++)
		for (let i = 0; i < 11; i++) {
			if (i === 5 && j % 3 === 0) continue;
			const u = -0.288 + i * 0.054,
				v = 0.721 + j * 0.058;
			block(shadow, u, v, 0.202, 0.009, 0.034, 0.005);
			block(
				shadow,
				u,
				v + 0.024 * rand(),
				0.202,
				0.014 + rand() * 0.025,
				0.009,
				0.005,
			);
		}
	const seat = x + sign * bench;
	for (const v of [1.15, 3.13]) {
		box(stone, seat - 0.295, 0, z - v - 0.131, 0.59, 0.1, 0.262);
		box(stone, seat - 0.193, 0.1, z - v - 0.078, 0.386, 0.323, 0.156);
	}
	box(wood, seat - 0.237, 0.423, z - 3.415, 0.474, 0.115, 2.55);
	box(red, seat - 0.241, 0.45, z - 3.414, 0.482, 0.033, 2.548);
}

function pnyx(yard: Yard) {
	const a = assembly;
	const { x, z, radius, flat, half, back, steps, lift, depth } = a;
	const { box } = yard;
	const course = masonry(yard, a);
	const rise = bank(radius);
	// A single inclined earthen gathering area. The only steps lead to the speaker.
	box(sand, x - flat, -0.29, z - flat, flat * 2, 0.29, flat);
	for (let i = -56; i < 56; i++) {
		const u = (i * Math.PI) / 112,
			v = ((i + 1) * Math.PI) / 112;
		course(u, v, flat, radius, 0, 0, sand, rise);
		course(u, v, radius - 0.17, radius + 0.43, rise - 0.89, rise + 0.32, base);
		course(
			u,
			v,
			radius - 0.21,
			radius + 0.47,
			rise + 0.32,
			rise + 0.447,
			stone,
		);
		if (i % 14 === 0 && i !== -56) {
			const mid = radius + 0.13;
			const pier = frame(
				[x + mid * Math.sin(u), rise + 0.447, z - mid * Math.cos(u)],
				-u,
			);
			const { block, palm } = face(yard.shape, pier);
			block(stone, -0.263, 0, -0.273, 0.526, 0.108, 0.546);
			block(cream, -0.19, 0.108, -0.188, 0.38, 0.745, 0.376);
			block(red, -0.208, 0.79, -0.201, 0.416, 0.078, 0.402);
			block(stone, -0.249, 0.868, -0.241, 0.498, 0.139, 0.482);
			palm(0, 0.369, 0.192, 0.23, blue, brass);
		}
	}
	for (const sign of [-1, 1]) {
		for (let i = 0; i < 8; i++) {
			const u = flat + ((radius - flat) * i) / 8;
			box(
				base,
				x + (u + (radius - flat) / 16) * sign - (radius - flat) / 16,
				-0.19,
				z - 0.08,
				(radius - flat) / 8,
				bank(u) + 0.43,
				0.5,
			);
			box(
				stone,
				x + (u + (radius - flat) / 16) * sign - (radius - flat) / 16,
				bank(u) + 0.24,
				z - 0.13,
				(radius - flat) / 8,
				0.115,
				0.6,
			);
		}
	}
	// The rock-cut bema has a broad level top and low flanking courses.
	for (let i = 0; i < steps; i++) {
		const h = i * lift;
		box(
			stone,
			x - half,
			h,
			z - (steps - i) * depth,
			half * 2,
			lift,
			(steps - i) * depth + back,
		);
	}
	const top = steps * lift;
	for (const sign of [-1, 1]) {
		const edge = x + sign * (half + 0.28);
		box(base, edge - 0.28, 0, z - 0.56, 0.56, top + 0.21, 2.24);
		box(stone, edge - 0.34, top + 0.21, z - 0.62, 0.68, 0.138, 2.36);
		officials(yard, sign);
	}
	yard.pole(
		brass,
		[x + 1.44, top, z + 0.52],
		[
			[0.28, 0],
			[0.28, 0.06],
			[0.106, 0.16],
			[0.072, 0.56],
			[0.124, 0.68],
			[0.33, 0.81],
			[0.35, 0.86],
			[0.3, 0.86],
			[0.1, 0.73],
			[0, 0.73],
		],
		24,
	);
}

export function civicBuildings() {
	const yard = workshop();
	for (const place of [theatre, assembly]) {
		const z =
			place.z +
			(place === theatre ? theatre.stage - theatre.steps * theatre.depth : 0);
		yard.pave("street", place.gate - 3, 0, z, 6, -5 - z);
	}
	orchestra(yard);
	auditorium(yard);
	stageHouse(yard);
	pnyx(yard);
	return yard.result;
}
