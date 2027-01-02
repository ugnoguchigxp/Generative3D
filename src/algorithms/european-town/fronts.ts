import {
	bar,
	point,
	quad,
	sheet,
	turned,
	within,
	type Frame,
	type Of,
	type P,
} from "../house/pieces";
import { chalk, iron, oak, stone, tools, type Drawing } from "./details";
import { windowGarden } from "./growth";
import { lantern } from "./shops";
import type { Lot } from "./lots";

const patina: Of = { stuff: "iron", tint: [0.255, 0.412, 0.354] };
const brass: Of = { stuff: "iron", tint: [0.741, 0.536, 0.232] };

export function courtyardFront(
	draw: Drawing,
	f: Frame,
	lot: Lot,
	opening: number,
	near: boolean,
) {
	const { box } = tools(draw.shape, f);
	const length = (lot.width - opening) * 0.5;
	const n = Math.max(1, Math.round(length / 3.31)),
		step = length / n;
	for (const side of [-1, 1]) {
		const centre = side * (opening + length) * 0.5;
		box(centre, -0.31, 0.184, length, 0.72, 0.193, stone);
		box(centre, 0.41, 0.244, length, 0.09, 0.251, chalk);
		box(centre, 3.22, 0.131, length, 0.16, 0.15, stone);
		for (let j = 0; j < n; j++) {
			const x = side * (opening * 0.5 + step * (j + 0.5));
			const bay = within(f, [x, 0, 0]);
			const { box } = tools(draw.shape, bay);
			const radius = Math.min(0.686, step * 0.218);
			const arch = (j: number): P => [
				radius * Math.cos((j * Math.PI) / 12),
				2.24 + radius * Math.sin((j * Math.PI) / 12),
			];
			sheet(
				draw.shape,
				bay,
				[
					[-radius, 0.866],
					[radius, 0.866],
					...Array.from({ length: 13 }, (_, i) => arch(i)),
				],
				[],
				0.031,
				{
					stuff: "glass",
					tint: [0.18, 0.235, 0.217],
					seed: (j + lot.key) % 245,
				},
			);
			box(0, 0.773, 0.218, 2 * radius + 0.5, 0.13, 0.226, stone);
			if (!near) continue;
			for (const d of [-1, 1])
				box(d * (radius + 0.065), 0.88, 0.133, 0.14, 1.36, 0.147, stone);
			for (let k = 0; k < 12; k++)
				bar(
					draw.shape,
					bay,
					[...arch(k), 0.062],
					[...arch(k + 1), 0.062],
					0.14,
					0.142,
					k === 5 || k === 6 ? chalk : stone,
					[0, 0, 1],
				);
			for (const y of [1.02, 2.13])
				box(0, y, 0.141, radius * 2, 0.053, 0.066, iron);
			for (let k = -2; k <= 2; k++)
				box(k * radius * 0.382, 0.885, 0.112, 0.042, 1.36, 0.05, iron);
			box(side * (step / 2 - 0.212), 0.498, 0.152, 0.341, 2.72, 0.163, stone);
			if ((lot.key + j) % 3 === 0) {
				box(0, 0.725, 0.445, radius * 1.98, 0.224, 0.333, iron);
				windowGarden(draw, bay, 0, 0.969, 0.381, radius * 1.91, j + lot.key);
			}
		}
	}
}

export function galleryBase(
	draw: Drawing,
	f: Frame,
	lot: Lot,
	bays: number,
	near: boolean,
) {
	const { box, arch } = tools(draw.shape, f);
	const span = (lot.width - 0.19) / bays;
	const top = lot.level - 0.22;
	const rise = Math.min(0.91, span * 0.37);
	for (let j = 0; j < bays; j++) {
		const x = (j + 0.5 - bays / 2) * span;
		box(x - span / 2, -0.16, 1.09, 0.201, top + 0.16, 0.25, stone);
		box(x - span / 2, -0.09, 1.179, 0.346, 0.441, 0.431, stone);
		box(x - span / 2, top - rise - 0.316, 1.174, 0.347, 0.207, 0.401, chalk);
		arch(x, top - rise - 0.11, 1.09, span - 0.19, rise, 0.266, stone);
		if (near && j % 4 === 1) lantern(draw, f, x - span / 2, 1.817, 1.08);
	}
	box(lot.width * 0.5 - 0.094, -0.16, 1.09, 0.19, top + 0.16, 0.25, stone);
}

export function courtBeds(draw: Drawing, f: Frame, lot: Lot, near: boolean) {
	const { box } = tools(draw.shape, f);
	for (const sign of [-1, 1]) {
		const w = Math.min(5.3, lot.width * 0.28);
		const x = sign * lot.width * 0.256;
		box(x, -0.13, 2.8, w, 0.48, 1.74, stone);
		box(x, 0.35, 2.862, w + 0.13, 0.09, 1.86, chalk);
		box(x, 0.44, 2.654, w - 0.29, 0.09, 1.44, {
			stuff: "earth",
			tint: [0.296, 0.231, 0.162],
		});
		draw.trees.push({
			at: point(f, [x, 0.5, 1.94]),
			sort: "ash",
			tall: 5.2,
			seed: (lot.key + sign) % 950,
			turn: sign * 1.26,
			shade: 0.95,
		});
		if (near) windowGarden(draw, f, x, 0.55, 2.58, w - 0.34, lot.key + sign);
	}
}

export function cupola(
	draw: Drawing,
	tower: Frame,
	level: number,
	span: number,
) {
	const g = draw.shape;
	const dome = within(tower, [0, level, 0]);
	const r = span * 0.55;
	const profile: P[] = [
		[r, 0],
		[r, 0.22],
		[r * 0.89, 0.44],
		[r * 0.92, 0.81],
		[r, 1.23],
		[r * 0.96, 1.67],
		[r * 0.77, 2.27],
		[r * 0.41, 2.94],
		[r * 0.27, 3.43],
		[r * 0.28, 3.81],
		[r * 0.39, 3.96],
		[r * 0.36, 4.21],
		[0, 4.27],
	];
	turned(g, dome, [0, 0, 0], profile, patina, 24);
	for (let j = 0; j < 8; j++) {
		const fin = within(dome, [0, 0, 0], (j * Math.PI) / 4);
		for (let k = 1; k < profile.length - 1; k++)
			bar(
				g,
				fin,
				[...profile[k - 1]!, 0],
				[...profile[k]!, 0],
				0.067,
				0.08,
				brass,
				[0, 0, 1],
			);
		tools(g, fin).box(0, 4.08, 0.754, 0.109, 1.38, 0.122, iron);
	}
	turned(
		g,
		dome,
		[0, 4.21, 0],
		[
			[0.778, 1.03],
			[1.03, 1.12],
			[0.926, 1.39],
			[0.38, 1.94],
			[0.142, 2.37],
			[0.074, 3.33],
			[0, 3.5],
		],
		patina,
		12,
	);
	turned(
		g,
		dome,
		[0, 6.57, 0],
		[
			[0.09, 0],
			[0.23, 0.18],
			[0.09, 0.38],
		],
		brass,
		12,
	);
}

// The dial stays legible across the square. Individual hour marks
// are only needed when passing under the tower.
export function clockFace(draw: Drawing, f: Frame, near: boolean) {
	const out = draw.shape;
	for (const [r, d, of] of [
		[1.386, 0.017, iron],
		[1.284, 0.036, brass],
		[1.201, 0.049, chalk],
	] as const) {
		const ring = Array.from({ length: 32 }, (_, i): P => [
			r * Math.cos((i * Math.PI) / 16),
			r * Math.sin((i * Math.PI) / 16),
		]);
		sheet(out, f, ring, [], d, of);
	}
	if (near)
		for (let i = 0; i < 12; i++) {
			const pointAt = (r: number): [number, number, number] => [
				Math.sin((i * Math.PI) / 6) * r,
				Math.cos((i * Math.PI) / 6) * r,
				0.064,
			];
			bar(
				out,
				f,
				pointAt(i % 3 === 0 ? 0.846 : 0.988),
				pointAt(1.14),
				i % 3 === 0 ? 0.102 : 0.058,
				0.034,
				iron,
				[0, 0, 1],
			);
		}
	bar(
		out,
		f,
		[0.119, -0.094, 0.082],
		[-0.599, 0.437, 0.082],
		0.104,
		0.045,
		iron,
		[0, 0, 1],
	);
	bar(
		out,
		f,
		[-0.127, -0.074, 0.119],
		[0.814, 0.471, 0.119],
		0.069,
		0.04,
		iron,
		[0, 0, 1],
	);
}

// A span of linen between the blocks, alongside the covered arcade.
// The hems and ropes follow the same sag as the centre of the cloth.
export function streetShade(draw: Drawing, f: Frame, lot: Lot, span: number) {
	const g = draw.shape;
	const half = lot.width * 0.445;
	const drop = 0.195 + 0.042 * (lot.key % 4);
	const at = (x: number, t: number): [number, number, number] => [
		x,
		lot.level - 0.135 - drop * 4 * t * (1 - t),
		span * t,
	];
	const canvas: Of = { stuff: "paint", tint: [0.871, 0.747, 0.542] };
	const stripe: Of = {
		stuff: "paint",
		tint: lot.key % 2 ? [0.599, 0.247, 0.165] : [0.234, 0.379, 0.318],
	};
	const cuts = [
		-half,
		-half + 0.132,
		-half + 0.203,
		-half + 0.263,
		half - 0.263,
		half - 0.203,
		half - 0.132,
		half,
	];
	for (let i = 0; i < 8; i++) {
		const a = i / 8,
			b = (i + 1) / 8;
		for (let j = 1; j < cuts.length; j++) {
			const x = cuts[j - 1]!,
				y = cuts[j]!;
			quad(
				g,
				f,
				[at(x, a), at(y, a), at(y, b), at(x, b)],
				j % 2 ? stripe : canvas,
			);
		}
		for (const x of [-half, half])
			bar(g, f, at(x, a), at(x, b), 0.031, 0.04, oak);
	}
	for (const t of [0, 1])
		bar(g, f, at(-half, t), at(half, t), 0.085, 0.096, oak);
}

export function pilasters(
	draw: Drawing,
	f: Frame,
	lot: Lot,
	bays: number,
	rim: Of,
) {
	const { box } = tools(draw.shape, f);
	const bay = lot.width / bays;
	const y = lot.level + 0.103,
		top = lot.level * lot.floors - 0.394;
	for (let j = 0; j <= bays; j++) {
		if (j !== 0 && j !== bays && (bays <= 4 || (j !== 1 && j !== bays - 1)))
			continue;
		const x =
			(j - bays / 2) * bay + (j === 0 ? 0.267 : j === bays ? -0.267 : 0);
		box(x, y, 0.155, 0.335, top - y, 0.166, rim, "b");
		for (const side of [-1, 1])
			box(
				x + side * 0.119,
				y + 0.298,
				0.179,
				0.049,
				top - y - 0.744,
				0.048,
				chalk,
				"b",
			);
		for (const a of [y, top - 0.263]) {
			box(x, a, 0.219, 0.424, 0.254, 0.224, rim, "b");
			box(x, a + 0.16, 0.263, 0.493, 0.079, 0.268, chalk, "b");
		}
	}
}
