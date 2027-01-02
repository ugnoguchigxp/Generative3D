import {
	bar,
	corner,
	quad,
	sheet,
	toned,
	within,
	type Frame,
	type Of,
	type P,
} from "../house/pieces";
import type { V } from "../vector";
import { chalk, iron, oak, stone, tools, type Drawing } from "./details";
import type { Architecture } from "./architecture";
import type { Lot } from "./lots";

const shadow: Of = { stuff: "dark", tint: [0.129, 0.097, 0.078] };
const cream: Of = { stuff: "paint", tint: [0.899, 0.857, 0.744] };

// A glass opening with normalised coordinates for reflected sky and curtains.
// The pane, the frame and the wall are on three different planes.
function pane(
	draw: Drawing,
	f: Frame,
	w: number,
	h: number,
	depth: number,
	seed: number,
) {
	const g = draw.trim;
	const first = g.position.length / 3;
	for (const [u, v] of [
		[0, 0],
		[1, 0],
		[1, 1],
		[0, 1],
	] as const)
		corner(
			g,
			f,
			[(u - 0.5) * w, h * v, depth],
			[0, 0, 1],
			{ stuff: "glass", tint: [0.22, 0.235, 0.241], seed },
			[u, v],
		);
	g.index.push(first, first + 1, first + 2, first, first + 2, first + 3);
}

type Opening = {
	x: number;
	bottom: number;
	z: number;
	w: number;
	h: number;
	bay: number;
	l: number;
	j: number;
	balcony: boolean;
	arch: boolean;
	gallery: boolean;
};
export function windowBay(
	draw: Drawing,
	base: Frame,
	style: Architecture,
	lot: Lot,
	opening: Opening,
	near: boolean,
) {
	const { region, seen, wall, rim, paint, pest, ring } = style;
	const { x, bottom, z, w, h, bay, l, j, balcony, arch, gallery } = opening;
	const g = draw.shape;
	const f = within(base, [x, bottom, z]);
	const { box } = tools(g, f);
	const english = region === "london",
		dutch = region === "amsterdam",
		paris = region === "paris",
		vienna = region === "vienna",
		madrid = region === "madrid";
	const seed = (lot.key + 13 * j + 17 * l) % 256;
	const half = w / 2;
	const inset = english
		? 0.147
		: paris
			? 0.198
			: madrid
				? 0.139
				: dutch
					? 0.093
					: 0.16;
	const depth = -inset;
	const colour: Of =
		english || dutch
			? cream
			: madrid
				? oak
				: paris && seen === 1600
					? paint
					: pest
						? paint
						: cream;
	const rise = arch ? Math.min(0.59, half * 0.79) : 0;
	const spring = h - rise;
	const low = (lot.role === "gate" && l === 1 ? 3.96 : l * lot.level) - bottom;
	const high = (l + 1) * lot.level - bottom;
	const cladding = l === 0 && (ring || pest) ? stone : wall;
	// Board coordinates remain in the frame of the building, so courses of
	// brick and stone meet on either side of the cut.
	const face = tools(g, base);
	for (const side of [-1, 1])
		face.box(
			x + (side * (bay + w)) / 4,
			bottom + low,
			z,
			(bay - w) / 2,
			high - low,
			0.001,
			cladding,
			"blrtd",
		);
	face.box(x, bottom + low, z, w, -low, 0.001, cladding, "blrtd");
	face.box(x, bottom + h, z, w, high - h, 0.001, cladding, "blrtd");
	for (const s of [-1, 1]) {
		const edge = s * half;
		quad(
			g,
			f,
			[
				[edge, 0, 0],
				[edge, spring, 0],
				[edge, spring, depth],
				[edge, 0, depth],
			],
			cladding,
			{ open: [0.87, 0.87, 0.49, 0.49] },
		);
	}
	quad(
		g,
		f,
		[
			[-half, 0, depth],
			[-half, 0, 0],
			[half, 0, 0],
			[half, 0, depth],
		],
		rim,
	);
	if (!arch)
		quad(
			g,
			f,
			[
				[-half, h, 0],
				[-half, h, depth],
				[half, h, depth],
				[half, h, 0],
			],
			cladding,
			{ open: [0.7, 0.42, 0.42, 0.7] },
		);
	else {
		const path = (i: number): P => [
			-half * Math.cos((i * Math.PI) / 10),
			spring + rise * Math.sin((i * Math.PI) / 10),
		];
		sheet(
			g,
			f,
			Array.from({ length: 11 }, (_, i) => path(i)),
			[],
			depth,
			{ stuff: "glass", tint: paint.tint, seed },
		);
		for (let i = 0; i < 10; i++) {
			const a = path(i),
				b = path(i + 1);
			const p: V = [...a, 0],
				q: V = [...b, 0];
			quad(g, f, [p, q, [...b, depth], [...a, depth]], rim);
			// At the apex an edge of the outer spandrel collapses to a point.
			const top = h + 0.002;
			quad(g, f, [p, q, [b[0], top, 0], [a[0], top, 0]], wall);
			if (near)
				bar(g, f, [...a, 0.064], [...b, 0.064], 0.172, 0.169, rim, [0, 0, 1]);
		}
		if (near)
			for (let i = 2; i < 10; i += 2)
				bar(
					g,
					f,
					[0, spring, depth + 0.032],
					[...path(i), depth + 0.032],
					0.044,
					0.04,
					colour,
					[0, 0, 1],
				);
	}
	pane(draw, f, w, spring, depth, seed);
	// Full-height members sit ahead of the glass. Thin glazing bars only
	// need a front face, the meeting rail and sash have real returns.
	const proud = depth + 0.071;
	const sash = english || (dutch && seen === 1720);
	const cross = (paris && seen === 1600) || (dutch && !sash);
	const transom =
		spring * (sash ? 0.489 : cross ? 0.612 : madrid ? 0.787 : 0.701);
	const edge = english ? 0.064 : 0.078;
	for (const side of [-1, 1])
		box(
			side * (half - edge / 2),
			0,
			proud,
			edge,
			spring,
			0.082,
			colour,
			near ? "btd" : "blrtd",
		);
	for (const y of [0, transom, spring - 0.067])
		box(0, y, proud + 0.008, w, 0.068, 0.09, colour, near ? "blr" : "blrtd");
	if (!sash)
		box(
			0,
			0,
			proud + 0.014,
			cross ? 0.105 : 0.064,
			spring,
			0.079,
			colour,
			"btd",
		);
	if (!near) return;
	const divisions = sash ? (dutch ? 4 : 3) : paris && seen === 1750 ? 4 : 2;
	for (let i = 1; i < divisions; i++) {
		if (!sash && 2 * i === divisions) continue;
		box(
			w * (i / divisions - 0.5),
			0,
			depth + 0.029,
			0.026,
			spring,
			0.03,
			colour,
			"blrtd",
		);
	}
	for (const [a, b, count] of [
		[0, transom, sash ? 2 : madrid ? 3 : cross ? 2 : 3],
		[transom, spring, sash || cross ? 2 : 1],
	] as const)
		for (let k = 1; k < count; k++)
			box(
				0,
				a + ((b - a) * k) / count,
				depth + 0.025,
				w,
				0.026,
				0.03,
				colour,
				"blrtd",
			);
	if (!balcony) box(0, -0.105, 0.176, w + 0.269, 0.124, 0.189, rim, "b");
	if (english) {
		// Splayed brick heads; the joints fan towards the outside.
		const head: Of = { stuff: "brick", tint: toned(wall.tint, 0.75), seed };
		box(0, h, 0.024, w + 0.326, 0.216, 0.03, head, "blrtd");
		for (let i = -4; i <= 4; i++) {
			const a = (i * w) / 8,
				b = (i * (w + 0.296)) / 8;
			quad(
				g,
				f,
				[
					[a - 0.007, h, 0.026],
					[a + 0.007, h, 0.026],
					[b + 0.007, h + 0.218, 0.026],
					[b - 0.007, h + 0.218, 0.026],
				],
				stone,
			);
		}
		return;
	}
	if (dutch) {
		for (const side of [-1, 1]) {
			box(
				side * (half + 0.041),
				-0.01,
				0.076,
				0.098,
				h + 0.091,
				0.111,
				rim,
				"b",
			);
			if (seen === 1630 || (!l && lot.key % 3 === 0)) {
				const sw = (bay - w) * 0.44;
				box(
					side * (half + sw / 2 + 0.054),
					0.065,
					0.054,
					sw,
					transom - 0.059,
					0.065,
					{ ...paint, stuff: "planks" },
					"b",
				);
				for (const y of [0.13, transom - 0.094])
					box(
						side * (half + sw / 2 + 0.054),
						y,
						0.076,
						sw,
						0.042,
						0.031,
						iron,
						"blrtd",
					);
			}
		}
		box(0, h, 0.093, w + 0.216, 0.123, 0.125, rim, "b");
		box(0, h + 0.128, 0.036, 0.218, 0.162, 0.047, stone, "b");
		return;
	}
	const shutters =
		(madrid ||
			(paris && seen === 1750 && lot.key % 4 !== 1) ||
			(region === "budapest" && seen === 1750)) &&
		bay > 1.83 &&
		!gallery;
	for (const side of [-1, 1]) {
		const post = madrid ? 0.067 : pest ? 0.139 : 0.106;
		box(
			side * (half + post / 2),
			-0.026,
			0.092,
			post,
			spring + 0.061,
			0.111,
			madrid ? oak : rim,
			"b",
		);
		if (shutters) {
			const sw = Math.min(w * 0.488, (bay - w) * 0.5 - 0.126);
			if (sw < 0.17) continue;
			const hinge = within(
				f,
				[side * (half + 0.093), 0, 0.119],
				-side * (seed % 6 === 0 ? 0.409 : 0.077),
			);
			const panel = tools(g, hinge);
			panel.box(
				(side * sw) / 2,
				0,
				0,
				sw,
				h,
				0.071,
				{ ...paint, stuff: "slats" },
				"b",
			);
			for (const y of [0, h * 0.47, h - 0.085])
				panel.box((side * sw) / 2, y, 0.023, sw, 0.085, 0.04, paint, "blrtd");
			for (const k of [0.03, sw - 0.03])
				panel.box(side * k, 0, 0.031, 0.058, h, 0.055, paint, "blrtd");
		}
	}
	if (madrid) {
		box(0, h, 0.119, w + 0.251, 0.131, 0.159, oak, "b");
		if (!balcony && !l && !gallery) {
			box(0, h - 0.164, 0.258, w + 0.17, 0.064, 0.259, iron);
			for (let i = -3; i <= 3; i++)
				box((w * i) / 7, 0, 0.212, 0.032, h - 0.118, 0.039, iron, "btd");
		}
		return;
	}
	if (!arch) box(0, h, 0.112, w + 0.268, 0.148, 0.13, rim, "b");
	if (paris && l > 0 && !balcony && !gallery) {
		box(0, -0.045, 0.24, w + 0.152, 0.081, 0.28, iron);
		box(0, 0.439, 0.238, w + 0.14, 0.047, 0.244, iron);
		for (let i = -3; i <= 3; i++)
			box((w * i) / 6, 0, 0.223, 0.029, 0.449, 0.039, iron, "btd");
	}
	if ((vienna || pest) && !gallery && l > 0 && bay > 1.82) {
		const hat = Math.min(w + 0.504, bay - 0.08);
		box(0, h + 0.132, 0.207, hat, 0.083, 0.226, rim, "b");
		box(0, h + 0.218, 0.259, hat + 0.052, 0.061, 0.271, chalk, "b");
		if (l === 1 && high - h > 0.473 && !arch) {
			if (ring || pest || j % 2 === 1) {
				sheet(
					g,
					f,
					[
						[-hat / 2, h + 0.268],
						[hat / 2, h + 0.268],
						[0, h + 0.486],
					],
					[],
					0.147,
					rim,
				);
				for (const side of [-1, 1])
					bar(
						g,
						f,
						[(side * hat) / 2, h + 0.26, 0.152],
						[0, h + 0.49, 0.152],
						0.098,
						0.189,
						chalk,
						[0, 0, 1],
					);
			} else {
				for (let i = -4; i < 4; i++) {
					const pt = (k: number): V => [
						(hat * k) / 8,
						h + 0.46 - 0.013 * k * k,
						0.14,
					];
					bar(g, f, pt(i), pt(i + 1), 0.089, 0.164, rim, [0, 0, 1]);
				}
			}
		}
		for (const side of [-1, 1])
			box(side * half, h - 0.097, 0.157, 0.182, 0.241, 0.166, rim, "b");
		box(0, h - 0.083, 0.171, 0.17, 0.298, 0.19, rim, "b");
		if (!balcony)
			box(0, -0.367, 0.018, w * 0.811, 0.218, 0.024, shadow, "blrtd");
		if (!balcony) box(0, -0.344, 0.055, w * 0.764, 0.18, 0.066, rim, "b");
	}
}
