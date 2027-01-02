import { pond } from "./garden";
import {
	builder,
	wood,
	soot,
	tiles,
	lime,
	stone,
	roof,
	shadow,
	type Builder,
} from "../edo/build";
import { brass } from "../edo/palace";
import { grass, soil, fence } from "../edo/castle-grounds";
import { pine } from "../edo/garden";
import { built, frame, turned, type Of } from "../house/pieces";
import { randomOf } from "../random";
import { dais, type View, type Plan, type Site } from "./plan";
import { deck, pull, mats } from "./joinery";
import { ink, painting, paperWindow, rod, reed } from "./fittings";
import { tree } from "./outside";

const cypress: Of = { ...wood, tint: [0.711, 0.501, 0.336] };
const lacquer: Of = { stuff: "paint", tint: [0.22, 0.116, 0.092] };
const scarlet: Of = { stuff: "cloth", tint: [0.592, 0.167, 0.113] };
const h = 2.135;

function gild(b: Builder, x: number, y: number, r: number) {
	const f = b.here([x, y, 0]).f;
	turned(
		b.out,
		{ ...f, y: f.z, z: [0, -1, 0] },
		[0, 0, 0],
		[
			[r * 0.82, 0],
			[r, 0.007],
			[r * 0.91, 0.014],
			[r * 0.77, 0.009],
			[r * 0.62, 0.016],
			[r * 0.28, 0.021],
			[0.001, 0.026],
		],
		brass,
		8,
	);
	for (let i = 0; i < 8; i++) {
		const a = (i * Math.PI) / 4;
		const p = x + Math.cos(a) * r * 0.535,
			q = y + Math.sin(a) * r * 0.535;
		b.box(p - 0.005, p + 0.005, q - 0.005, q + 0.005, 0.016, 0.019, ink);
	}
}

function panel(
	b: Builder,
	a: number,
	start: number,
	end: number,
	handle: number,
	tag = 219,
) {
	b.box(0, a, 0, h, -0.022, 0.022, ink);
	for (const s of [-1, 1]) {
		const face = s === 1 ? b : b.here([a, 0, 0], Math.PI);
		painting(
			face.here([0.017, 0.021, 0.023]),
			a - 0.034,
			h - 0.042,
			tag,
			s === 1 ? start : 1 - end,
			s === 1 ? end : 1 - start,
		);
		if (handle) {
			const at = handle * s < 0 ? 0.115 : a - 0.115;
			gild(face.here([0, 0, 0.023]), at, 0.923, 0.073);
			pull(face, at, 0.923, 0.046);
		}
	}
}

function division(b: Builder, { p, blocks }: Site) {
	const { w, f, y, top } = p;
	const a = w / 2;
	const panels = [];
	b.box(-w, w, y - 0.031, y + 0.008, -f - 0.016, -f + 0.124, cypress);
	b.box(-w, w, y, y + dais, -f - 0.09, -f - 0.045, lacquer);
	b.box(
		-w,
		w,
		y + dais - 0.027,
		y + dais + 0.01,
		-f - 0.11,
		-f - 0.039,
		cypress,
	);
	for (const s of [-1, 1]) {
		const start = s === -1 ? 0 : 0.75;
		panel(
			b.here([s === -1 ? -w : a, y + 0.015, -f + 0.021]),
			a,
			start,
			start + 0.25,
			-s,
		);
		const mesh = built();
		panel(
			builder(mesh, frame([s === -1 ? -a : 0, y + 0.015, -f + 0.081])),
			a,
			start - s * 0.25,
			start - s * 0.25 + 0.25,
			s,
		);
		panels.push({ mesh, travel: a * s });
		blocks.push([s < 0 ? -w : a, s < 0 ? -a : w, -f - 0.06, -f + 0.115]);
	}
	const rail = b.here([0, y + h, -f]);
	rail.box(-w, w, 0, top - y - h, -0.081, 0.111, lime);
	for (const z of [0.115, -0.082]) {
		const face = rail.here([0, 0, z], z < 0 ? Math.PI : 0);
		face.box(-w, w, -0.013, 0.119, -0.028, 0.041, cypress);
		face.box(-w, w, 0.111, 0.167, -0.031, 0.035, wood);
		face.box(-w, w, 1.051, 1.147, -0.04, 0.061, cypress);
		for (const s of [-1, 1]) {
			const a = face.here([s * w * 0.5, 0.241, 0]),
				half = w * 0.456;
			a.box(-half, half, 0, 0.782, 0, 0.04, ink);
			a.box(-half + 0.056, half - 0.056, 0.054, 0.726, 0.04, 0.045, shadow);
			for (let x = -half + 0.059; x < half - 0.05; x += 0.021)
				a.box(x, x + 0.012, 0.055, 0.725, 0.045, 0.054, reed);
			for (let j = 0; j < 3; j++)
				a.box(
					-half + 0.055,
					half - 0.055,
					0.114 + j * 0.263,
					0.128 + j * 0.263,
					0.052,
					0.06,
					wood,
				);
		}
		for (const x of [0, w - 0.108, -w + 0.108])
			gild(face.here([0, 0, 0.043]), x, 0.058, 0.057);
	}
	return panels;
}

function ceiling(b: Builder, w: number, d: number, upper: boolean) {
	const rise = upper ? 0.346 : 0,
		band = upper ? 0.334 : 0;
	b.box(-w, w, rise, rise + 0.086, -d, 0, cypress);
	const span = 2 * (w - band),
		depth = d - 2 * band;
	const m = Math.round(span / 0.68),
		n = Math.round(depth / 0.68);
	const frame = b.here([0, rise, 0]);
	for (let i = 0; i <= m * 5; i++) {
		const x = span * (i / (m * 5) - 0.5),
			r = i % 5 === 0 ? 0.032 : 0.008;
		frame.box(x - r, x + r, -2 * r, 0.005, -d + band, -band, wood);
	}
	for (let j = 0; j <= n * 5; j++) {
		const z = -band - (depth * j) / (n * 5),
			r = j % 5 === 0 ? 0.032 : 0.008;
		frame.box(-span / 2, span / 2, -2 * r - 0.004, 0, z - r, z + r, wood);
	}
	if (!upper) return;
	const center = b.here([0, 0, -d / 2]);
	for (let j = 0; j < 4; j++) {
		const side = center.here([0, 0, 0], (j * Math.PI) / 2),
			z = j % 2 ? w : d / 2,
			half = j % 2 ? d / 2 : w;
		side.box(-half, half, -0.11, 0.008, z - 0.099, z + 0.008, wood);
		for (let k = 0; k < 9; k++) {
			const t = k / 9,
				v = (k + 1) / 9;
			const a = band * (1 - Math.cos(t * 1.571)),
				c = band * (1 - Math.cos(v * 1.571));
			const y = rise * Math.sin(t * 1.571),
				end = rise * Math.sin(v * 1.571);
			side.box(
				-half + a,
				half - a,
				y - 0.011,
				end + 0.005,
				z - c - 0.002,
				z - a + 0.006,
				cypress,
			);
			for (let i = 1; i < (j % 2 ? n : m); i++) {
				const f = (2 * i) / (j % 2 ? n : m) - 1;
				side.bar(
					[f * (half - a), y - 0.034, z - a],
					[f * (half - c), end - 0.034, z - c],
					0.062,
					0.069,
					wood,
				);
			}
		}
	}
}

function shoin(b: Builder, span: number) {
	b.box(0, span, 0, 0.463, -0.075, 0.024, wood);
	b.box(0, span, 0.438, 0.506, -0.11, 0.276, lacquer);
	for (let j = 0; j < 4; j++) {
		const a = span / 4,
			leaf = b.here([j * a, 0.516, 0]);
		paperWindow(leaf, a, 1.566, 5, 8, cypress);
		painting(
			leaf.here([0.014, 0.014, 0.021]),
			a - 0.028,
			0.389,
			219,
			j / 4,
			(j + 1) / 4,
		);
		leaf.box(0, a, 0.407, 0.436, 0, 0.033, wood);
	}
	b.box(0, span, 2.094, 2.661, -0.04, 0.044, ink);
	const count = Math.round(span / 0.136);
	for (let i = 0; i < count; i++) {
		const a = (span * i) / count,
			end = (span * (i + 1)) / count;
		for (const s of [-1, 1]) {
			const y = 2.35 + s * 0.214;
			b.bar([a, 2.35, 0.057], [end, y, 0.057], 0.023, 0.024, reed);
			b.bar([a, y, 0.057], [end, 2.35, 0.057], 0.023, 0.024, reed);
		}
	}
	b.box(0, span, 2.666, 3.501, -0.064, 0.027, lime);
	for (const y of [2.112, 2.658, 3.328])
		b.box(0, span, y - 0.055, y + 0.055, 0, 0.091, cypress);
}

function tassel(b: Builder) {
	for (const s of [-1, 1]) {
		rod(b, [0, 0.011, 0], [s * 0.034, -0.196, 0.047], 0.009, scarlet);
		rod(b, [s * 0.034, -0.196, 0.047], [0, -0.251, 0.066], 0.008, scarlet);
		rod(b, [0, -0.251, 0.066], [s * 0.091, -0.193, 0.067], 0.012, scarlet);
		rod(
			b,
			[s * 0.091, -0.193, 0.067],
			[s * 0.098, -0.264, 0.068],
			0.014,
			scarlet,
		);
		rod(b, [s * 0.098, -0.264, 0.068], [0, -0.251, 0.066], 0.011, scarlet);
		const at = b.here([s * 0.049, -0.616, 0.076]);
		turned(
			b.out,
			at.f,
			[0, 0, 0],
			[
				[0.043, 0],
				[0.03, 0.186],
				[0.016, 0.235],
				[0.029, 0.254],
				[0.021, 0.276],
				[0.005, 0.285],
			],
			scarlet,
			24,
		);
		rod(b, [0, -0.251, 0.066], [s * 0.049, -0.339, 0.076], 0.011, scarlet);
		for (let i = 0; i < 25; i++) {
			const v = at.here([0, 0, 0], (i * 6.283) / 25);
			v.bar([0.042, 0, 0], [0.025, 0.21, 0], 0.002, 0.002, wood);
		}
	}
}

function daisWall(b: Builder, p: Plan) {
	const { u, d, f, y } = p,
		a = u * 1.5,
		level = y + dais;
	const back = b.here([-a, level, -d]);
	back.box(0, 3 * u, 0.026, 3.42, -0.781, -0.749, wood);
	back.box(0, 3 * u, 0, 0.123, -0.75, 0.024, lacquer);
	back.box(0, 3 * u, 0.123, 0.149, -0.75, 0.039, cypress);
	back.box(0, 3 * u, 2.68, 3.44, -0.75, 0.019, lime);
	painting(back.here([0, 0.146, -0.744]), 2 * u, 2.534, 218);
	painting(back.here([2 * u, 0.148, -0.741]), u, 2.532, 220);
	for (const x of [0, u * 2, u * 3]) {
		back.box(x - 0.073, x + 0.073, 0, 3.47, -0.746, 0.082, cypress);
		back.box(x + 0.073, x + 0.096, 0.139, 2.683, -0.726, -0.681, ink);
	}
	back.box(0, 2 * u, 2.597, 2.733, -0.175, 0.126, cypress);
	const shelves = back.here([u * 2 + 0.068, 0, 0]),
		w = u - 0.136;
	shelves.box(0, w, 0.134, 0.574, -0.698, 0, ink);
	for (let j = 0; j < 2; j++) {
		const slide = shelves.here([0.016 + (j * w) / 2, 0.153, 0.003]);
		painting(slide, w / 2 - 0.032, 0.388, 221, j / 2, (j + 1) / 2);
		pull(slide, j ? 0.109 : w / 2 - 0.129, 0.196, 0.004);
	}
	shelves.box(0, w, 2.291, 2.72, -0.722, 0.023, ink);
	for (let j = 0; j < 4; j++)
		painting(
			shelves.here([0.014 + (w * j) / 4, 2.336, 0.025]),
			w / 4 - 0.029,
			0.328,
			219,
			j / 4,
			(j + 1) / 4,
		);
	for (const [start, end, k] of [
		[0, w * 0.597, 1.199],
		[w * 0.43, w, 1.63],
	] as const) {
		shelves.box(start, end, k, k + 0.054, -0.727, -0.108, ink);
		shelves.box(start, end, k + 0.012, k + 0.026, -0.108, -0.1, brass);
		gild(shelves.here([0, 0, -0.103]), (start + end) / 2, k + 0.022, 0.029);
	}
	shelves.box(w * 0.51, w * 0.51 + 0.041, 1.25, 1.636, -0.641, -0.164, lacquer);
	const span = d - f;
	const west = b.here([-a, level, -f], Math.PI / 2);
	shoin(west, span);
	const east = b.here([a, level, -d], -Math.PI / 2);
	east.box(0, span, 0.01, 3.47, -0.121, -0.087, lime);
	for (let i = 0; i < 4; i++) {
		const x = (i * span) / 4;
		panel(east.here([x, 0.221, 0]), span / 4, i / 4, (i + 1) / 4, 0, 221);
		for (const h of [0.269, 2.253])
			gild(east.here([0, 0, 0.031]), x + 0.087, h, 0.064);
	}
	for (const y of [0.071, 2.393, 2.62, 3.238]) {
		east.box(0, span, y, y + 0.125, -0.14, 0.134, y > 2.6 ? cypress : ink);
		for (let j = 0; j < 7; j++)
			gild(east.here([0, 0, 0.136]), ((j + 0.5) * span) / 7, y + 0.062, 0.064);
	}
	for (const t of [0.27, 0.73]) {
		const x = t * span;
		gild(east.here([0, 0, 0.027]), x, 1.61, 0.104);
		tassel(east.here([x, 1.61, 0.061]));
	}
	for (const x of [0, span / 2, span - 0.078]) {
		east.box(x - 0.071, x + 0.071, 0.073, 2.665, -0.065, 0.099, ink);
		for (const y of [0.341, 1.86, 2.285])
			gild(east.here([0, 0, 0.101]), x, y, 0.071);
	}
}

function lowerWalls(b: Builder, { p, blocks }: Site) {
	const { w, f, y, top } = p,
		ceil = top - y;
	for (const s of [-1, 1]) {
		const side = b.here([s * w, y, s < 0 ? 0 : -f], (-s * Math.PI) / 2);
		const n = p.front * 2,
			span = f / n;
		for (let i = 0; i < n; i++) {
			const face = side.here([i * span, 0, 0]);
			if (s > 0) panel(face, span, i / n, (i + 1) / n, i % 2 ? -1 : 1);
			else {
				paperWindow(face, span, h, 5, 9, cypress);
				painting(
					face.here([0.012, 0.016, 0.024]),
					span - 0.024,
					0.536,
					219,
					i / n,
					(i + 1) / n,
				);
				face.box(0, span, 0.544, 0.586, 0.012, 0.048, wood);
			}
		}
		side.box(0, f, h, ceil, -0.061, 0.053, lime);
		for (const k of [h, ceil - 0.116])
			side.box(0, f, k, k + 0.122, -0.068, 0.098, cypress);
		for (const x of [0, f * 0.5, f])
			gild(
				side.here([0, 0, 0.1]),
				Math.max(0.101, Math.min(f - 0.101, x)),
				h + 0.06,
				0.052,
			);
		blocks.push(
			[s * w - 0.071, s * w + 0.071, -p.d, 0],
			[s * p.u * 1.5 - 0.133, s * p.u * 1.5 + 0.324, -p.d, -f],
		);
		const front = b.here([s < 0 ? -w : w / 2, y, 0]);
		paperWindow(front, w / 2, h, 9, 9, cypress);
		blocks.push([s < 0 ? -w : w / 2, s < 0 ? -w / 2 : w, -0.081, 0.081]);
	}
	b.box(-w, w, y + h, top, -0.069, 0.069, lime);
	b.box(-w, w, y + h - 0.038, y + h + 0.124, -0.109, 0.098, cypress);
	for (const x of [-w, -w / 2, w / 2, w])
		b.box(x - 0.073, x + 0.073, 0, top, -0.081, 0.081, wood);
}

function grounds(b: Builder, site: Site) {
	const { p, ornaments, blocks } = site;
	const { seed, w, d } = p,
		roll = randomOf(seed, 61);
	b.box(-112, 112, -0.211, -0.008, -112, 112, grass);
	b.box(-w - 1.58, w + 1.58, -0.024, 0, -d - 1.51, 4.23, soil);
	pond(b.here([0, 0, 9.78]), site, 5.13, 2.37, roll);
	for (const s of [-1, 1]) {
		pine(b.here([s * 4.386, 0, 4.254]), seed + s, 4.23, 0.72);
		ornaments.push({ name: "lantern-snow", at: [s * 3.063, 0, 3.01] });
		blocks.push(
			[s * 3.063 - 0.283, s * 3.063 + 0.283, 2.75, 3.27],
			[s * 4.386 - 0.43, s * 4.386 + 0.43, 3.83, 4.67],
		);
		for (let j = 0; j < 6; j++)
			tree(
				b.here([s * (6.511 + roll()), 0, j * 3.81 - d]),
				3.884 + roll() * 2.799,
				seed + j,
				j % 3 === 1,
			);
		fence(
			b.here([s * 8.45, 0, (11.36 - d) / 2], Math.PI / 2),
			18.16 + d,
			2.072,
		);
	}
	fence(b.here([0, 0, -d - 3.4]), 17, 2.478);
	for (let i = 0; i < 6; i++)
		tree(
			b.here([-8 + i * 3.2, 0, -d - 4.52]),
			5 + roll() * 2,
			seed + 12 + i,
			i % 4 === 1,
		);
	fence(b.here([0, 0, 14.76]), 20, 2.478);
	for (let i = 0; i < 5; i++)
		tree(b.here([-6 + i * 3, 0, 13.145]), 5.51, seed + i, i % 3 === 2);
}

export function audienceHall(site: Site, b: Builder, g: Builder) {
	const { p, blocks, floors } = site;
	const { w, u, f, d, y, seed, top } = p,
		upper = 1.5 * u,
		level = y + dais;
	b.box(-w - 1.31, w + 1.31, 0.05, y - 0.062, -d - 0.84, 1.52, soot);
	b.box(-upper, upper, y - 0.072, level - 0.06, -d, -f, wood);
	mats(b.here([-w, y, 0]), 7, 2 * p.front, u / 2, seed);
	mats(b.here([-upper, level, -f]), 6, 5, u / 2, seed + 1);
	floors.push(
		{ area: [-w - 1.31, w + 1.31, -d, 1.52], height: y },
		{ area: [-upper, upper, -d, -f], height: level },
		{ area: [-0.91, 0.91, 1.52, 2.026], height: y / 2 },
	);
	b.box(-0.91, 0.91, 0, y / 2, 1.52, 2.026, stone);
	deck(b.here([-w - 1.31, y, 1.52]), 2 * w + 2.62, 1.52, seed);
	for (const s of [-1, 1]) {
		deck(b.here([s < 0 ? -w - 1.31 : w, y, 0]), 1.31, d + 0.83, seed);
		const x = s * (w + 1.221);
		for (let j = 0; j <= 7; j++) {
			const z = 1.374 - (j * (d + 2.03)) / 7;
			b.box(x - 0.073, x + 0.073, 0, top, z - 0.071, z + 0.071, cypress);
			blocks.push([x - 0.073, x + 0.073, z - 0.073, z + 0.073]);
		}
		for (const k of [0.19, 0.562])
			b.box(x - 0.049, x + 0.049, y + k, y + k + 0.064, -d - 0.8, 1.34, wood);
		blocks.push([x - 0.052, x + 0.052, -d, 1.34]);
		b.box(x - 0.089, x + 0.089, top - 0.188, top, -d - 0.76, 1.51, soot);
		for (const t of [1, 2, 3])
			b.box(
				(s * w * t) / 3 - 0.083,
				(s * w * t) / 3 + 0.083,
				0.023,
				y - 0.067,
				1.327,
				1.479,
				wood,
			);
	}
	lowerWalls(b, site);
	const panels = division(b, site);
	daisWall(b, p);
	ceiling(b.here([0, top, 0]), w, f, false);
	ceiling(b.here([0, top, -f]), upper, d - f, true);
	roof(
		b.here([0, 0, 1.551]),
		2 * w + 3.732,
		d + 2.443,
		top + 0.091,
		0.351,
		0.667,
		tiles,
		lime,
	);
	b.box(-w - 1.31, w + 1.31, y, top, -d - 0.87, -d - 0.815, lime);
	for (const s of [-1, 1]) {
		b.box(s * w - 0.06, s * w + 0.06, y, top, -d - 0.84, -f, lime);
		b.box(s < 0 ? -w : upper, s < 0 ? -upper : w, y, top, -f - 0.141, -f, wood);
	}
	blocks.push([-upper, upper, -d - 0.82, -d + 0.11]);
	grounds(g, site);
	const views: View[] = [
		{
			name: "謁見の間",
			eye: [0, y + 0.944, -f * 0.311],
			aim: [0, level + 1.156, -d],
			fov: 44,
		},
		{
			name: "入側廊下",
			eye: [-w - 0.596, y + 1.47, 1.18],
			aim: [-w - 0.786, y + 1.18, -f + 0.973],
			fov: 63,
		},
		{
			name: "家臣の目線",
			eye: [-0.295, y + 0.791, -f + 1.782],
			aim: [-0.483, level + 0.977, -d + 0.471],
			fov: 54,
		},
		{
			name: "上段から",
			eye: [-0.376, level + 0.879, -d + 1.284],
			aim: [0, y + 0.716, -f + 2.69],
			fov: 58,
		},
		{
			name: "付書院と大床",
			eye: [upper - 0.701, level + 1.216, -f - 0.583],
			aim: [-0.809, level + 1.382, -d + 0.179],
			fov: 55,
		},
		{
			name: "帳台構の飾り",
			eye: [upper - 1.611, level + 1.419, -d + 0.829],
			aim: [upper, level + 1.355, -d + (d - f) * 0.34],
			fov: 55,
		},
		{
			name: "折上格天井",
			eye: [-0.94, level + 0.85, -d + 0.826],
			aim: [0.14, top, -f - 1.69],
			fov: 76,
		},
		{
			name: "桜の襖",
			eye: [0.633, y + 1.284, -f * 0.36],
			aim: [w, y + 0.998, -f * 0.642],
			fov: 58,
		},
		{
			name: "庭から広間へ",
			eye: [0, 1.56, 5.68],
			aim: [0, y + 1.924, -1.373],
			fov: 69,
		},
		{
			name: "俯瞰",
			eye: [4.2, 13.8 + d * 0.35, 8.8],
			aim: [0, 1.53, -d / 2 + 1.03],
			fov: 54,
		},
	];
	return { panels, views };
}
