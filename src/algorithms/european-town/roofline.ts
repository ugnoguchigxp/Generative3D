import {
	bar,
	quad,
	sheet,
	turned,
	within,
	type Frame,
	type Built,
	type Of,
	type P,
} from "../house/pieces";
import type { V } from "../vector";
import { iron, oak, stone, chalk, tools } from "./details";
import type { Lot } from "./lots";
import type { Architecture } from "./architecture";

const slate: Of = { stuff: "slate", tint: [0.267, 0.304, 0.366] };
const tiles: Of = { stuff: "clay", tint: [0.618, 0.334, 0.222] };
const verdigris: Of = { stuff: "iron", tint: [0.217, 0.384, 0.373] };

// Conventional dormer. The cheeks run back into the slope; its feet sit on
// the cornice, the light above them has its own flashing and drip edge.
function dormer(
	out: Built,
	f: Frame,
	cap: Of,
	rim: Of,
	scale: number,
	near: boolean,
) {
	const { box } = tools(out, f);
	const a = scale * 0.662,
		high = scale * 1.64;
	box(0, 0, -0.038, a * 2, high, 1.27, cap, "bd");
	box(
		0,
		0.236,
		0.031,
		a * 1.52,
		high - 0.368,
		0.096,
		{ stuff: "glass", tint: iron.tint, seed: 74 },
		"blrtd",
	);
	for (const s of [-1, 1]) {
		box(s * (a - 0.064), 0.015, 0.067, 0.152, high, 0.121, rim, "b");
		const e = s * a * 1.2;
		quad(
			out,
			f,
			[
				[e, high, 0.14],
				[0, high + 0.47 * scale, 0.14],
				[0, high + 0.47 * scale, -1.34],
				[e, high, -1.34],
			],
			cap,
		);
		if (near)
			bar(
				out,
				f,
				[e, high, 0.132],
				[0, high + 0.47 * scale, 0.132],
				0.093,
				0.124,
				rim,
				[0, 0, 1],
			);
	}
	sheet(
		out,
		f,
		[
			[-a, high],
			[a, high],
			[0, high + 0.47 * scale],
		],
		[],
		0.056,
		rim,
	);
	box(0, high - 0.109, 0.141, 2.26 * a, 0.118, 0.214, rim);
	box(0, 0.091, 0.126, 2.2 * a, 0.152, 0.186, rim);
	if (near) {
		box(0, 0.22, 0.088, 0.048, high - 0.27, 0.06, chalk, "blrtd");
		box(0, high * 0.61, 0.087, 1.69 * a, 0.049, 0.068, chalk, "blrtd");
	}
}

function dutchRoof(
	out: Built,
	f: Frame,
	lot: Lot,
	style: Architecture,
	near: boolean,
) {
	const { rim, wall, roof } = style;
	const { width: w, depth: d } = lot;
	const half = w / 2,
		height = Math.min(w * 0.668, 4.51);
	const { box } = tools(out, f);
	const cap = lot.key % 4 === 0 ? slate : tiles;
	for (const side of [-1, 1]) {
		const x = side * half;
		quad(
			out,
			f,
			[
				[x, 0, 0],
				[x, 0, -d],
				[0, height, -d],
				[0, height, 0],
			],
			cap,
		);
	}
	sheet(
		out,
		within(f, [0, 0, -d], Math.PI),
		[
			[-half, 0],
			[half, 0],
			[0, height],
		],
		[],
		0,
		wall,
	);
	box(0, height - 0.066, 0, 0.17, 0.139, d, cap);
	if (roof === "steps") {
		const steps = height > 3.3 ? 6 : 5;
		for (let i = 0; i < steps; i++) {
			const width = w * (1 - (0.8 * i) / steps);
			box(
				0,
				(height * i) / steps,
				0.142,
				width,
				height / steps + 0.027,
				0.274,
				wall,
				"td",
			);
			box(
				0,
				(height * (i + 1)) / steps - 0.066,
				0.207,
				width + 0.103,
				0.127,
				0.394,
				rim,
			);
		}
	} else {
		const count = 14;
		const outline = (i: number): P => {
			const t = i / count;
			const width =
				roof === "neck"
					? 0.368 + 0.632 * Math.pow(Math.max(0, 1 - t / 0.729), 2.14)
					: 0.383 + 0.617 * (1 - t) * (1 - 0.26 * Math.sin(t * 6.283));
			return [half * width, height * t];
		};
		for (let i = 0; i < count; i++) {
			const [a, y] = outline(i),
				[b, top] = outline(i + 1);
			quad(
				out,
				f,
				[
					[-a, y, 0.161],
					[a, y, 0.161],
					[b, top, 0.161],
					[-b, top, 0.161],
				],
				wall,
				{ from: [-a, y] },
			);
			for (const sign of [-1, 1]) {
				const pt = (x: number, h: number, z: number): V => [x * sign, h, z];
				quad(
					out,
					f,
					[
						pt(a, y, -0.18),
						pt(a, y, 0.17),
						pt(b, top, 0.17),
						pt(b, top, -0.18),
					],
					rim,
				);
				quad(
					out,
					f,
					[
						pt(a, y, 0.19),
						pt(a - 0.132, y, 0.19),
						pt(b - 0.132, top, 0.19),
						pt(b, top, 0.19),
					],
					rim,
				);
			}
		}
		const width = w * 0.438;
		box(0, height - 0.187, 0.226, width, 0.194, 0.465, rim);
		if (roof === "neck") {
			sheet(
				out,
				f,
				[
					[-width * 0.5, height],
					[width * 0.5, height],
					[0, height + 0.426],
				],
				[],
				0.176,
				rim,
			);
			for (const s of [-1, 1])
				bar(
					out,
					f,
					[s * width * 0.53, height, 0.071],
					[0, height + 0.451, 0.071],
					0.124,
					0.44,
					chalk,
					[0, 0, 1],
				);
		} else {
			const head = Array.from({ length: 13 }, (_, i): P => [
				(width * Math.cos((i * Math.PI) / 12)) / 2,
				height + 0.47 * Math.sin((i * Math.PI) / 12),
			]);
			sheet(out, f, head, [], 0.147, rim);
		}
	}
	const y = height * 0.653;
	box(
		0,
		0.16,
		0.192,
		0.912,
		Math.min(y - 0.364, 1.42),
		0.066,
		{ stuff: "planks", tint: style.paint.tint },
		"b",
	);
	box(0, 0.053, 0.259, 1.143, 0.117, 0.231, rim);
	box(0, y, 1.36, 0.163, 0.172, 1.55, oak);
	bar(out, f, [0, y - 0.414, 0.109], [0, y + 0.061, 0.869], 0.089, 0.086, oak);
	if (near) {
		for (const s of [-1, 1])
			box(
				s * 0.442,
				0.164,
				0.228,
				0.082,
				Math.min(y - 0.351, 1.49),
				0.137,
				rim,
			);
		box(0, y - 0.215, 1.219, 0.1, 0.272, 0.132, iron);
		box(0, y - 0.629, 1.154, 0.024, 0.445, 0.028, oak);
	}
	return height;
}

export function roofline(
	out: Built,
	frame: Frame,
	lot: Lot,
	style: Architecture,
	front: number,
	near: boolean,
) {
	const f = within(frame, [0, lot.level * lot.floors, front]);
	const { roof, region, wall, rim } = style;
	const { box } = tools(out, f);
	const w = lot.width,
		half = w * 0.5,
		d = lot.depth + front;
	const english = roof === "parapet",
		paris = region === "paris",
		spanish = region === "madrid";
	const wide = roof === "hip" || roof === "pavilion";
	const timber = spanish && !style.plaza;
	const lip = timber ? 0.673 : english ? 0.128 : wide ? 0.464 : 0.25;
	const cornice = timber ? oak : rim;
	box(0, -0.222, lip, w, 0.218, lip + 0.08, cornice, "b");
	box(0, -0.32, lip * 0.62, w, 0.115, lip * 0.62 + 0.05, cornice, "b");
	box(0, -0.084, lip + 0.071, w, 0.107, lip + 0.19, timber ? tiles : rim, "b");
	if (style.region === "amsterdam" && roof !== "tile")
		return dutchRoof(out, f, lot, style, near);
	if (near && (timber || wide || style.plaza)) {
		const count = Math.ceil(w / (spanish ? 0.439 : 0.632));
		for (let i = 0; i < count; i++) {
			const x = ((i + 0.5) * w) / count - half;
			box(x, -0.407, lip * 0.927, 0.126, 0.203, lip * 0.95, cornice, "bt");
			if (timber)
				bar(
					out,
					f,
					[x, -0.672, 0],
					[x, -0.347, lip * 0.781],
					0.097,
					0.096,
					oak,
				);
		}
	}
	const cap =
		style.pest && lot.key % 3 === 0
			? verdigris
			: paris || english || style.ring || style.pest || style.plaza
				? slate
				: tiles;
	const height = Math.min(
		d * 0.84,
		roof === "mansard"
			? 4.66
			: paris
				? 4.18
				: english
					? 1.737
					: wide
						? 3.49
						: style.plaza
							? 2.96
							: 1.973,
	);
	const hip = wide || style.plaza ? Math.min(half * 0.68, d * 0.29) : 0;
	const ridge = -d / 2;
	// Each course is a pair of eaves, followed by a break and/or a ridge.
	const courses =
		roof === "mansard"
			? ([
					[0, lip],
					[height * 0.713, lip - d * 0.127],
					[height, ridge],
				] as const)
			: ([
					[0, english ? -0.71 : lip],
					[height, ridge],
				] as const);
	for (let i = 1; i < courses.length; i++) {
		const [y, a] = courses[i - 1]!,
			[top, b] = courses[i]!;
		for (const side of [-1, 1]) {
			const z = (t: number) => (side === 1 ? t : ridge * 2 - t);
			const end = half - hip;
			quad(
				out,
				f,
				[
					[-side * half, y, z(a)],
					[side * half, y, z(a)],
					[side * end, top, z(b)],
					[-side * end, top, z(b)],
				],
				cap,
			);
		}
	}
	for (const side of [-1, 1]) {
		if (hip) {
			const apex: V = [side * (half - hip), height, ridge];
			quad(
				out,
				f,
				[[side * half, 0, lip], [side * half, 0, -d - lip], apex, apex],
				cap,
			);
			for (const edge of [lip, -d - lip])
				bar(out, f, [side * half, 0, edge], apex, 0.115, 0.117, cap);
		} else {
			const outline: P[] = courses.map(([y, pos]) => [ridge - pos, y]);
			for (let i = courses.length - 2; i >= 0; i--)
				outline.push([courses[i]![1] - ridge, courses[i]![0]]);
			sheet(
				out,
				within(f, [side * half, 0, ridge], (side * Math.PI) / 2),
				outline,
				[],
				0,
				wall,
			);
		}
	}
	box(0, height - 0.043, ridge + 0.093, w - 2 * hip, 0.096, 0.186, cap);
	if (english) {
		box(0, 0, 0.024, w, 0.683, 0.321, wall);
		box(0, 0.64, 0.083, w, 0.14, 0.448, stone);
	}
	if (near && timber) {
		const n = Math.ceil(w / 0.188);
		const r = (w / n) * 0.487;
		const rim = Array.from({ length: 9 }, (_, i): P => [
			r * Math.cos((i * Math.PI) / 8),
			r * Math.sin((i * Math.PI) / 8),
		]);
		for (let i = 0; i < n; i++)
			sheet(
				out,
				within(f, [-half + (w * (i + 0.5)) / n, -0.016, lip + 0.094]),
				rim,
				[],
				0,
				tiles,
			);
	}
	if (
		!lot.tower &&
		(paris || style.plaza || (wide && lot.key % 3 !== 1)) &&
		d >= 4.5 &&
		height > 2.91
	) {
		const span = w - hip * 0.84;
		const n = Math.max(1, Math.floor(span / (paris ? 2.94 : 3.74)));
		for (let j = 0; j < n; j++)
			dormer(
				out,
				within(f, [span * ((j + 0.5) / n - 0.5), 0.066, lip - 0.136]),
				cap,
				rim,
				paris ? 1 : 0.757,
				near,
			);
	}
	if (!lot.tower && w > 3.6 && lot.role !== "gate") {
		const stack = english ? 1.46 : paris ? 1.09 : 0.729;
		const x = (lot.key % 2 || english ? 1 : -1) * (half - stack * 0.5 - 0.204);
		const z = -d * (english ? 0.369 : 0.258);
		const top = height + (english ? 1.23 : 0.719);
		const material: Of =
			english || paris ? { stuff: "brick", tint: [0.519, 0.321, 0.238] } : wall;
		box(x, 0, z, stack, top, 0.712, material);
		box(
			x,
			top - 0.167,
			z + 0.08,
			stack + 0.158,
			0.182,
			0.874,
			english ? material : stone,
		);
		if (english || paris) {
			const count = english ? 4 : 3;
			for (let i = 0; i < count; i++)
				turned(
					out,
					f,
					[x + stack * ((i + 0.5) / count - 0.5), top, z - 0.347],
					[
						[0.141, 0],
						[0.108, 0.382],
						[0.128, 0.403],
						[0.128, 0.47],
						[0.082, 0.47],
						[0.08, 0.381],
					],
					tiles,
					8,
				);
		}
	}
	return height;
}
