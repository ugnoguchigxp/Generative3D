import {
	bar,
	frame,
	point,
	quad,
	turned,
	within,
	type Frame,
	type Of,
	type Rgb,
} from "../house/pieces";
import { randomOf } from "../random";
import type { V } from "../vector";
import { iron, stone, chalk, oak, tools, type Drawing } from "./details";
import type { Site } from "./index";
import type { Lot } from "./lots";
import { goods } from "./shops";
import { windowGarden } from "./growth";

const copper: Of = { stuff: "iron", tint: [0.216, 0.394, 0.354] };
const gilt: Of = { stuff: "iron", tint: [0.766, 0.547, 0.214] };
const hedge: Of = { stuff: "leaves", tint: [0.205, 0.321, 0.14] };
type Ground = (s: number, t: number) => V;

export function forecourt(
	draw: Drawing,
	site: Site,
	lot: Lot,
	f: Frame,
	door: number,
	near: boolean,
) {
	const { box } = tools(draw.shape, f);
	const side = door < 0 ? 1 : -1;
	const x = side * lot.width * 0.21;
	const w = Math.min(3.5, lot.width * 0.48);
	box(x, -0.19, 3.72, w, 0.54, 1.64, stone);
	box(x, 0.35, 3.78, w + 0.12, 0.1, 1.76, chalk);
	box(x, 0.45, 3.6, w - 0.26, 0.052, 1.4, {
		stuff: "earth",
		tint: [0.328, 0.264, 0.2],
	});
	const sort = site.region === "madrid" ? "olive" : "ash";
	draw.trees.push({
		at: point(f, [x, 0.467, 2.91]),
		sort,
		tall: Math.min(sort === "olive" ? 4.2 : 5.9, lot.width * 0.72),
		turn: lot.key % 6,
		seed: lot.key % 950,
		shade: 0.95,
	});
	if (!near) return;
	windowGarden(draw, f, x, 0.49, 3.58, w - 0.31, lot.key);
	if (lot.width > 5.4) {
		const at = -side * lot.width * 0.285;
		box(at, 0.37, 3.11, 1.63, 0.12, 0.54, oak);
		for (const d of [-1, 1])
			box(at + 0.61 * d, -0.14, 3.04, 0.21, 0.53, 0.42, stone);
	}
}

function stall(
	draw: Drawing,
	f: Frame,
	key: number,
	books: boolean,
	turn: number,
) {
	const g = draw.shape;
	const { box } = tools(g, f);
	const tint: Rgb = books
		? [0.214, 0.334, 0.354]
		: key % 2
			? [0.655, 0.292, 0.189]
			: [0.39, 0.468, 0.255];
	const cloth: Of = { stuff: "cloth", tint };
	const canvas: Of = { stuff: "cloth", tint: [0.916, 0.812, 0.607] };
	for (const side of [-1, 1]) {
		const x = side * 1.61;
		for (const z of [-0.9, 0.9]) {
			box(x, -0.15, z + 0.057, 0.114, 2.32, 0.114, oak);
			bar(g, f, [x, 1.68, z], [x - side * 0.46, 2.18, z], 0.063, 0.077, oak);
		}
		for (const d of [-1, 1])
			bar(g, f, [x, 2.76, 0], [x, 2.08, d * 1.19], 0.1, 0.12, oak);
		box(0, 2.12, side * 0.97 + 0.062, 3.45, 0.109, 0.124, oak);
		box(x, 2.12, 1.06, 0.099, 0.107, 2.12, oak);
		box(x, 2.16, 0.053, 0.104, 0.64, 0.106, oak);
		for (let j = 0; j < 11; j++) {
			const a = (j - 5.5) * 0.346,
				b = a + 0.347,
				z = side * 1.25,
				face = j % 2 ? canvas : cloth;
			quad(
				g,
				f,
				[
					[a, 2.082, z],
					[b, 2.082, z],
					[b, 2.83, 0],
					[a, 2.83, 0],
				],
				face,
			);
			box((a + b) * 0.5, 1.883, z + 0.014, 0.346, 0.206, 0.028, face);
			box((a + b) * 0.5, 1.899, z + 0.02, 0.346, 0.027, 0.04, canvas);
		}
	}
	box(0, 2.734, 0.061, 3.71, 0.099, 0.122, oak);
	box(0, 0.092, 0.67, 3.17, 0.705, 0.89, {
		stuff: "planks",
		tint: [0.457, 0.307, 0.174],
	});
	box(0, 0.797, 0.76, 3.39, 0.094, 1.08, oak);
	for (const x of [-1.49, 0, 1.49])
		box(x, -0.16, 0.695, 0.086, 0.96, 0.086, oak);
	if (books) {
		// Hang two prints from a cord, above the rear shelf.
		bar(g, f, [-1.61, 2.077, -0.36], [1.61, 2.077, -0.36], 0.019, 0.019, oak);
		for (const s of [-1, 1]) {
			const print = within(f, [s * 0.834, 1.494, -0.347], s * 0.106);
			const { box } = tools(g, print);
			const ink: Of = { stuff: "paint", tint: [0.281, 0.252, 0.198] };
			box(0, 0, 0, 0.431, 0.552, 0.011, {
				stuff: "paint",
				tint: [0.858, 0.774, 0.601],
			});
			for (const sign of [-1, 1]) {
				box(sign * 0.157, 0.504, 0.028, 0.028, 0.094, 0.042, oak);
				box(sign * 0.179, 0.049, 0.004, 0.008, 0.437, 0.005, ink);
			}
			for (const y of [0.05, 0.478, 0.127, 0.403])
				box(0, y, 0.005, 0.36, 0.009, 0.006, ink);
			for (let j = -3; j <= 3; j++) {
				const h = 0.05 + ((j * j + key + j * s) % 5) * 0.034;
				box(j * 0.045, 0.143, 0.005, 0.044, h, 0.008, ink);
				box(j * 0.045, 0.167, 0.008, 0.015, 0.025, 0.005, chalk);
			}
			box(0, 0.084, 0.004, 0.151, 0.012, 0.005, ink);
			box(0, 0.433, 0.004, 0.213, 0.018, 0.005, ink);
		}
		box(0, 0.891, 0.132, 3.13, 0.22, 0.44, oak);
		goods(draw, f, key, 3, 0, 1.111, -0.02, 2.84);
		goods(draw, f, key + 1, 3, 0, 0.891, 0.46, 2.77);
	} else {
		for (let i = -2; i <= 2; i++)
			draw.fittings.push({
				name: "produce",
				turn: turn + i * 0.37,
				at: point(f, [i * 0.6, 0.891, 0.325]),
			});
		goods(draw, f, key, 2, 0, 0.891, -0.181, 2.94);
	}
	draw.fittings.push({
		name: books ? "potted" : "cask",
		at: point(f, [1.97, 0, 0.44]),
		turn,
	});
}

function pavilion(draw: Drawing, f: Frame) {
	const g = draw.shape;
	turned(
		g,
		f,
		[0, 0, 0],
		[
			[3.53, -0.2],
			[3.53, 0.14],
			[3.15, 0.14],
			[3.15, 0.29],
			[2.91, 0.29],
			[2.91, 0.46],
			[0, 0.46],
		],
		stone,
		8,
	);
	for (let i = 0; i < 8; i++) {
		const face = within(f, [0, 0, 0], (Math.PI * i) / 4);
		const { box, rail } = tools(g, face);
		const r = 2.46,
			x = r * Math.tan(Math.PI / 8);
		box(-x, 0.45, r + 0.075, 0.15, 3.06, 0.15, iron);
		box(-x, 0.46, r + 0.164, 0.324, 0.36, 0.328, copper);
		box(-x, 3.22, r + 0.157, 0.314, 0.23, 0.314, gilt);
		if (i % 4) rail(0, 0.46, r + 0.036, 2 * x - 0.11);
		for (const side of [-1, 1])
			bar(
				g,
				face,
				[side * x, 2.64, r],
				[side * 0.25, 3.42, r],
				0.065,
				0.065,
				iron,
			);
	}
	const roof = within(f, [0, 0, 0], Math.PI / 8);
	turned(
		g,
		roof,
		[0, 0, 0],
		[
			[0, 3.41],
			[3.43, 3.41],
			[3.43, 3.61],
			[3.06, 3.68],
			[1.15, 4.53],
			[0.69, 5.06],
			[0.68, 5.25],
			[0, 5.28],
		],
		copper,
		8,
	);
	turned(
		g,
		roof,
		[0, 0, 0],
		[
			[3.46, 3.51],
			[3.46, 3.57],
		],
		gilt,
		8,
	);
	turned(
		g,
		roof,
		[0, 5.21, 0],
		[
			[0.44, 0],
			[0.09, 0.34],
			[0.17, 0.49],
			[0.034, 0.72],
			[0, 1.07],
		],
		gilt,
	);
}

function enclosure(draw: Drawing, f: Frame, w: number) {
	const { box, rail } = tools(draw.shape, f);
	const span = 2.68;
	box(0, -0.24, span, w, 0.38, span * 2, stone);
	box(0, 0.14, span - 0.12, w - 0.24, 0.068, span * 2 - 0.24, {
		stuff: "earth",
		tint: [0.291, 0.36, 0.174],
	});
	for (const side of [-1, 1]) {
		const front = side * (span - 0.07);
		rail(0, 0.14, front, w, 1.24);
		box(0, 0.314, front + 0.021, w, 0.056, 0.094, iron);
		const count = Math.ceil(w / 0.19);
		for (let j = 2; j < count; j += 3) {
			const x = w * (j / count - 0.5);
			box(x, 0.14, front + 0.017, 0.062, 1.313, 0.069, iron);
			turned(
				draw.shape,
				f,
				[x, 1.429, front - 0.017],
				[
					[0.049, 0],
					[0.039, 0.033],
					[0.061, 0.067],
					[0, 0.189],
				],
				iron,
				5,
			);
		}
		box(0, 0.202, side * (span - 0.63) + 0.23, w - 0.74, 0.64, 0.46, hedge);
		const end = tools(
			draw.shape,
			within(f, [side * w * 0.5, 0, 0], (side * Math.PI) / 2),
		);
		end.rail(0, 0.14, 0, span * 2, 1.24);
		end.box(0, 0.202, -0.3, 4.11, 0.64, 0.46, hedge);
		for (const d of [-1, 1]) {
			box(side * w * 0.5, 0, span * d + 0.167, 0.34, 1.51, 0.34, stone);
			box(side * w * 0.5, 1.51, span * d + 0.21, 0.42, 0.11, 0.42, chalk);
			turned(
				draw.shape,
				f,
				[side * w * 0.5, 1.62, span * d],
				[
					[0.149, 0],
					[0.096, 0.058],
					[0.15, 0.138],
					[0.104, 0.252],
					[0, 0.294],
				],
				stone,
				8,
			);
		}
	}
}

// Reserve the occupied side before distributing trees, benches and lamps.
export function squareUse(site: Site) {
	const { region, district, open, seen, quarter } = site;
	const square = district === "square" && region !== "madrid";
	if (square && quarter === "shops" && region !== "london")
		return { kind: "market", side: -open } as const;
	if (square && quarter === "homes" && region === "budapest" && seen === 1890)
		return { kind: "railings", side: open } as const;
	if (region === "london" && (district === "garden" || district === "square"))
		return { kind: "railings", side: open } as const;
	if (
		region === "vienna" &&
		seen === 1890 &&
		((square && quarter === "civic") || district === "avenue")
	)
		return { kind: "pavilion", side: -open } as const;
	if (
		(region === "paris" && district === "square") ||
		(region === "madrid" && district === "edge")
	)
		return {
			kind: "market",
			side: district === "edge" ? open : -open,
		} as const;
}
export function furnish(
	draw: Drawing,
	site: Site,
	at: Ground,
	tree: (s: number, z: number) => void,
) {
	const use = squareUse(site);
	if (!use) return;
	const length = site.to - site.from,
		mid = length / 2;
	const { side, kind } = use;
	const random = randomOf(site.key, 25);
	const turn = side > 0 ? Math.PI : 0;
	if (kind === "market") {
		for (const end of [-1, 1]) {
			const n = Math.min(4, Math.floor((mid - 8) / 4.95));
			for (let i = 0; i < n; i++) {
				const x = mid + end * (4.8 + i * 4.95);
				const angle = turn + (random() - 0.5) * 0.14;
				stall(
					draw,
					frame(at(x, side * (3.75 + 0.43 * random())), angle),
					site.key + i + end,
					site.region === "paris" && (i + (end > 0 ? 1 : 0)) % 2 === 0,
					angle,
				);
			}
		}
	} else if (kind === "pavilion") {
		pavilion(draw, frame(at(mid, side * 6.94), Math.PI / 8));
	} else {
		for (const d of [-1, 1]) {
			const w = mid - 9,
				x = mid + d * (w / 2 + 2.32);
			enclosure(draw, frame(at(x, side * 6.47)), w);
			const n = Math.max(1, Math.floor(w / 6.54));
			for (let j = 0; j < n; j++)
				tree(x + w * ((j + 0.5) / n - 0.5), side * 6.47);
		}
	}
}
