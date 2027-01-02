import { terraceSide, cafe } from "./terrace";
import { squareUse } from "./square";
import {
	bar,
	frame,
	point,
	turned,
	type Frame,
	type Of,
} from "../house/pieces";
import type { V } from "../vector";
import { iron, stone, tools, type Drawing } from "./details";
import type { Site } from "./index";

const gilt: Of = { stuff: "iron", tint: [0.618, 0.444, 0.211] };
const wood: Of = { stuff: "old-wood", tint: [0.442, 0.267, 0.117] };

function seat(draw: Drawing, f: Frame, late: boolean) {
	const out = draw.shape;
	const { box } = tools(out, f);
	for (const sign of [-1, 1]) {
		const x = sign * 0.735;
		if (late) {
			for (const side of [-1, 1])
				bar(
					out,
					f,
					[x, -0.055, side * 0.27],
					[x, 0.414, side * 0.135],
					0.055,
					0.067,
					iron,
				);
			box(x, 0.35, 0.28, 0.057, 0.064, 0.58, iron);
			bar(out, f, [x, 0.366, -0.234], [x, 0.92, -0.349], 0.054, 0.055, iron);
			bar(out, f, [x, 0.395, 0.17], [x, 0.663, 0.233], 0.042, 0.042, iron);
			box(x, 0.631, 0.265, 0.065, 0.055, 0.578, iron);
		} else box(x, -0.05, 0.24, 0.227, 0.464, 0.492, stone);
	}
	if (!late) {
		box(0, 0.414, 0.302, 1.94, 0.134, 0.592, stone);
		return;
	}
	for (let j = 0; j < 5; j++)
		box(0, 0.411, 0.28 - j * 0.11, 1.913, 0.05, 0.094, wood);
	for (let j = 0; j < 3; j++)
		box(0, 0.549 + 0.128 * j, -0.205 - 0.027 * j, 1.913, 0.106, 0.047, wood);
	box(0, 0.18, 0.021, 1.49, 0.048, 0.051, iron);
}

function post(draw: Drawing, f: Frame) {
	const out = draw.shape;
	const foot: V = [0, 0, 0];
	turned(
		out,
		f,
		foot,
		[
			[0.261, -0.106],
			[0.261, 0.178],
			[0.208, 0.231],
			[0.198, 0.353],
			[0.128, 0.438],
			[0.117, 0.878],
			[0.136, 0.931],
			[0.088, 1.061],
			[0.056, 2.94],
			[0.125, 3.093],
			[0.068, 3.218],
			[0.293, 3.312],
		],
		iron,
		10,
	);
	for (const y of [0.297, 0.92, 2.875])
		turned(
			out,
			f,
			[0, y, 0],
			[
				[0.205 - y * 0.041, 0],
				[0.208 - y * 0.041, 0.033],
			],
			gilt,
			10,
		);
	const { box } = tools(out, f);
	box(0, 2.82, 0.024, 0.79, 0.04, 0.048, iron);
	turned(
		out,
		f,
		foot,
		[
			[0.236, 3.314],
			[0.327, 3.885],
		],
		{ stuff: "lamp", tint: [0.939, 0.784, 0.518], seed: 253 },
		6,
	);
	for (let j = 0; j < 6; j++) {
		const a = (Math.PI * j) / 3;
		const at = (r: number, y: number): V => [
			Math.cos(a) * r,
			y,
			Math.sin(a) * r,
		];
		bar(out, f, at(0.236, 3.3), at(0.327, 3.888), 0.029, 0.03, iron);
	}
	turned(
		out,
		f,
		foot,
		[
			[0.326, 3.876],
			[0.41, 3.913],
			[0.402, 3.963],
			[0.14, 4.145],
			[0.098, 4.232],
			[0.12, 4.299],
			[0, 4.365],
		],
		iron,
		6,
	);
	draw.lamps.push(point(f, [0, 3.59, 0]));
}

// A gap at the fountain and at each end, so that the transverse walks remain open.
export function promenade(
	draw: Drawing,
	site: Site,
	pointAt: (s: number, z: number) => V,
) {
	const { district, seen, left, right, from, to, region } = site;
	if (
		district !== "avenue" &&
		district !== "garden" &&
		district !== "edge" &&
		district !== "square"
	)
		return;
	if (region === "madrid" && district === "square") return;
	cafe(draw, site, pointAt);
	for (const side of [-1, 1]) {
		if (squareUse(site)?.side === side) continue;
		const width = side < 0 ? left : right;
		if (width < 7) continue;
		if (terraceSide(site) === side) {
			for (const x of [6.48, to - from - 6.48])
				post(draw, frame(pointAt(x, side * 3.61)));
			continue;
		}
		const inner = width > 16 ? 5 : width - Math.min(width * 0.45, 4.2);
		const z = side * (inner - 1.316);
		const late = seen >= 1800;
		const n = Math.floor((to - from - 12) / 14);
		for (let i = 0; i < n; i++) {
			const s = 6 + ((to - from - 12) * (i + 0.5)) / n;
			if (district !== "avenue" && Math.abs(s - (to - from) / 2) < 4) continue;
			if (late && (district === "avenue" || district === "square"))
				post(draw, frame(pointAt(s + 1.73, z)));
			if (district !== "avenue" || i % 2 === 0)
				seat(draw, frame(pointAt(s, z), side < 0 ? 0 : Math.PI), late);
		}
	}
}
