import {
	builder,
	iron,
	soot,
	stone,
	wood,
	shadow,
	type Builder,
} from "../edo/build";
import { built, frame, quad, toned, type Of } from "../house/pieces";
import { randomOf } from "../random";
import type { V } from "../vector";
import { guestWidth, type Site, type View } from "./plan";
import { ink, painting, paperWindow, reed, rod } from "./fittings";
import { brazier, flower, service } from "./utensils";
import { roji } from "./roji";

const clay: Of = { stuff: "earth", tint: [0.59, 0.455, 0.318], seed: 213 };
const lining: Of = { stuff: "cloth", tint: [0.273, 0.247, 0.219] };
const bark: Of = { ...wood, tint: [0.327, 0.238, 0.156] };
const straw: Of = { stuff: "cloth", tint: [0.736, 0.675, 0.469], seed: 201 };

function smallWindow(
	b: Builder,
	width: number,
	height: number,
	cols: number,
	split = false,
	offset = 0,
) {
	// The paper hangs just inside the lattice of branches left visible in the plaster.
	const n = split ? 2 : 1;
	for (let i = 0; i < n; i++)
		paperWindow(
			b.here([(i * width) / n - offset, 0, 0.074 + i * 0.034]),
			width / n,
			height,
			cols,
			4,
			wood,
		);
	for (const h of [0, height])
		b.box(
			-0.056 - offset,
			width + 0.056,
			h - 0.019,
			h + 0.019,
			-0.052,
			0.091,
			wood,
		);
	if (split) {
		for (let x = 0.027; x < width; x += 0.043)
			rod(b, [x, 0, -0.05], [x, height, -0.05], 0.013, reed);
	} else {
		for (let x = 0.018; x < width; x += 0.063)
			rod(
				b,
				[x, 0.008, 0],
				[x + 0.012, height - 0.009, 0],
				0.009,
				bark,
				0.006,
				7,
			);
		for (let y = 0.041; y < height; y += 0.076)
			rod(b, [0, y, -0.013], [width, y + 0.008, -0.013], 0.009, wood, 0.007, 7);
	}
}

function screens(b: Builder, site: Site) {
	const { p, blocks } = site;
	const { w, l, d, u, y, door } = p;
	const a = door - guestWidth / 2,
		c = door + guestWidth / 2;
	const south = b.here([0, y, 0]);
	south.box(l, w, -y + 0.067, 0, -0.064, 0.064, soot);
	south.box(l, a, 0, 0.792, -0.053, 0.053, clay);
	south.box(c, w, 0, 0.792, -0.053, 0.053, clay);
	south.box(l, w, 0.792, 0.852, -0.053, 0.053, wood);
	south.box(l, -w + 0.122, 0.852, 1.427, -0.053, 0.053, clay);
	south.box(w - 0.425, w, 0.852, 1.427, -0.053, 0.053, clay);
	south.box(l, w, 1.427, 1.94, -0.053, 0.053, clay);
	smallWindow(
		south.here([w - 0.425, 0.852, 0], Math.PI),
		u - 0.547,
		0.575,
		3,
		true,
	);
	for (const x of [a, c])
		south.box(x - 0.026, x + 0.026, 0, 0.832, -0.082, 0.088, bark);
	south.box(a, c, 0, 0.031, -0.081, 0.106, wood);
	south.box(-w, a, 0.007, 0.496, -0.057, -0.053, lining);
	for (const x of [l, -w, w])
		rod(south, [x, -y + 0.06, 0.066], [x, 1.977, 0.066], 0.048, bark, 0.044);
	blocks.push([l, a, -0.081, 0.11], [c, w, -0.081, 0.11]);
	const wall = b.here([w, y, -u], -Math.PI / 2);
	wall.box(0, u, -y + 0.066, 0.69, -0.053, 0.053, clay);
	wall.box(0, u, 0.007, 0.543, 0.053, 0.055, lining);
	wall.box(0, u, 1.242, 1.95, -0.053, 0.053, clay);
	const split = u - 0.759;
	wall.box(0, 0.099, 0.69, 1.242, -0.053, 0.053, clay);
	wall.box(0.099, 0.519, 0.69, 0.775, -0.053, 0.053, clay);
	wall.box(0.519, split, 0.69, 1.242, -0.053, 0.053, clay);
	wall.box(u - 0.196, u, 0.69, 1.242, -0.053, 0.053, clay);
	smallWindow(wall.here([0.099, 0.775, 0]), 0.42, 0.467, 2);
	smallWindow(wall.here([split, 0.69, 0]), 0.563, 0.552, 3, false, 0.236);
	rod(wall, [0.586, 0.757, 0.059], [0.586, 1.923, 0.059], 0.015, reed);
	wall.box(0.53, split, 0.676, 0.705, 0.047, 0.089, wood);
	blocks.push([w - 0.058, w + 0.059, -d, 0]);
	const f = builder(built(), frame([a, y + 0.026, 0.097]));
	for (let i = 0; i < 4; i++)
		f.box(
			(i * guestWidth) / 4,
			((i + 1) * guestWidth) / 4 - 0.001,
			0,
			0.775,
			-0.015,
			0.014,
			{ ...wood, seed: i + 1 },
		);
	for (const h of [0.102, 0.66]) {
		f.box(0, guestWidth, h, h + 0.052, 0.013, 0.041, soot);
		for (let j = 0; j < 4; j++)
			f.box(
				j * 0.173 + 0.087,
				j * 0.173 + 0.097,
				h + 0.022,
				h + 0.032,
				0.039,
				0.046,
				iron,
			);
	}
	f.box(0.612, 0.656, 0.301, 0.42, 0.014, 0.018, ink);
	return [{ mesh: f.out, travel: -guestWidth }];
}

function alcove(b: Builder, { p, blocks }: Site) {
	const { w, u, y, d } = p,
		span = u * 0.634,
		x = w - span,
		deep = 0.664;
	const a = b.here([x, y, -u]);
	a.box(-u + span, 0, 0, 1.934, -0.071, 0.009, clay);
	a.box(-u + span, 0, 0, 0.51, 0.009, 0.011, lining);
	a.box(0, span, 1.618, 1.95, -deep, 0.01, clay);
	a.box(-0.04, 0.005, 0, 1.62, -deep, 0, clay);
	a.box(span - 0.036, span + 0.048, 0, 1.62, -deep, 0, clay);
	a.box(0, span, 0, 1.62, -deep - 0.043, -deep, clay);
	a.box(0, span, -0.082, 0.081, -deep, 0, straw);
	// Rounded plaster returns into both rear corners.
	for (const s of [-1, 1])
		for (let j = 0; j < 8; j++) {
			const pt = (i: number, h: number) =>
				[
					s < 0
						? 0.071 - 0.068 * Math.cos(i * 0.19635)
						: span - 0.102 + 0.068 * Math.cos(i * 0.19635),
					h,
					-deep + 0.068 - 0.068 * Math.sin(i * 0.19635),
				] as const;
			quad(
				b.out,
				a.f,
				[pt(j, 0.075), pt(j + 1, 0.075), pt(j + 1, 1.62), pt(j, 1.62)],
				clay,
			);
		}
	rod(a, [0, 0, 0], [0, 1.957, 0], 0.052, bark, 0.043, 20);
	rod(a, [0, 0.06, 0], [span, 0.06, 0], 0.039, wood, 0.033, 20);
	a.box(0, span, 1.59, 1.635, -0.042, 0.033, wood);
	const silk = a.here([span * 0.515, 0, -deep + 0.029]);
	silk.box(-0.193, 0.193, 0.321, 1.53, -0.011, 0.001, {
		stuff: "cloth",
		tint: [0.323, 0.34, 0.278],
		seed: 203,
	});
	silk.box(-0.156, 0.156, 0.475, 1.419, 0.001, 0.005, reed);
	painting(silk.here([-0.142, 0.513, 0.008]), 0.284, 0.872, 216);
	for (const t of [0.317, 1.534])
		rod(silk, [-0.219, t, 0], [0.219, t, 0], 0.012, ink);
	flower(a.here([0.179, 0.081, -0.231]));
	blocks.push([-w, w, -d, -u + 0.014]);
}

function mats(b: Builder, site: Site) {
	const { p, blocks, floors } = site;
	const { w, l, d, y, u, fireX } = p;
	const z = -u + 0.319;
	b.box(l, w, 0, y - 0.28, -d, 0, shadow);
	const hem: Of = { stuff: "cloth", seed: 202, tint: [0.119, 0.144, 0.131] };
	const mat = (x0: number, x1: number, z0: number, z1: number) =>
		b.box(x0, x1, y - 0.071, y, z0, z1, straw);
	mat(0, w, -u, 0);
	mat(-w, 0, z + 0.215, 0);
	mat(-w, 0, -u, z - 0.215);
	mat(-w, fireX - 0.215, z - 0.215, z + 0.215);
	mat(fireX + 0.215, 0, z - 0.215, z + 0.215);
	mat(l, l + w, -u, 0);
	mat(l, -w, -d, -u);
	for (const x of [l, l + w - 0.027, -w, -0.028, 0, w - 0.028])
		b.box(x, x + 0.027, y, y + 0.002, -u, 0, hem);
	b.box(l + w, -w, y - 0.06, y, -u, 0, wood);
	floors.push({ area: [l, w, -d, 0], height: y });
	brazier(b.here([fireX, y, z]), p.seed);
	service(b.here([fireX, y, z]), p.seed);
	blocks.push([fireX - 0.225, fireX + 0.67, z - 0.226, z + 0.376]);
}

function preparation(b: Builder, site: Site) {
	const { p, blocks, items } = site;
	const { l, w, d, u, y, top } = p;
	b.box(l, w, 0.057, top, -d - 0.058, -d + 0.047, clay);
	b.box(w - 0.047, w + 0.047, 0.057, top, -d, -u, clay);
	const opening = -u + 0.229;
	b.box(l - 0.046, l + 0.046, 0.057, top, -d, opening, clay);
	b.box(l - 0.046, l + 0.046, 0.057, top, opening + 0.574, 0, clay);
	b.box(l - 0.046, l + 0.046, 0.057, y + 0.697, opening, opening + 0.574, clay);
	b.box(l - 0.046, l + 0.046, y + 1.228, top, opening, opening + 0.574, clay);
	blocks.push([l - 0.047, l + 0.047, -d, 0], [l, w, -d - 0.06, -d + 0.05]);
	b.box(-w - 0.049, -w + 0.048, y + 1.72, top, -u, 0, clay);
	b.box(-w - 0.046, -w + 0.046, y, top, -d, -u, clay);
	for (let i = 0; i < 2; i++) {
		const panel = b.here(
			[-w + i * 0.038, y, -u + w / 2 + i * 0.048],
			Math.PI / 2,
		);
		panel.box(-w / 2, w / 2, 0, 1.715, -0.013, 0.013, {
			stuff: "cloth",
			tint: [0.717, 0.653, 0.53],
		});
		panel.box(-w / 2, w / 2, 0.007, 0.495, 0.014, 0.016, lining);
		panel.box(w / 2 - 0.08, w / 2 - 0.06, 0.588, 0.675, 0.014, 0.017, ink);
	}
	for (const x of [l, -w]) {
		rod(b, [x, 0, -d], [x, top, -d], 0.049, wood);
		rod(b, [x, 0, 0], [x, top, 0], 0.05, wood);
	}
	blocks.push([-w - 0.06, -w + 0.06, -d, -w + 0.071]);
	const shelf = b.here([l + 0.072, y, -d + 0.52], Math.PI / 2);
	for (const h of [0.089, 0.6, 1.115])
		shelf.box(-0.456, 0.456, h, h + 0.04, 0, 0.333, wood);
	for (const x of [-0.421, 0.421])
		shelf.box(x - 0.019, x + 0.019, 0, 1.163, 0, 0.319, soot);
	items.push(
		{ name: "edo-paper", at: [l + 0.235, y + 1.155, -d + 0.536] },
		{ name: "edo-pail", at: [l + 0.235, y + 0.129, -d + 0.58] },
		{ name: "edo-bucket", at: [l + 0.239, y + 0.64, -d + 0.578] },
	);
	blocks.push([l, l + 0.416, -d, -d + 1.011]);
	smallWindow(
		b.here([l, y + 0.697, opening + 0.574], Math.PI / 2),
		0.574,
		0.531,
		3,
	);
}

function roof(b: Builder, { p, blocks }: Site) {
	const { l, w, top, d, y, u, seed } = p;
	const rand = randomOf(seed, 36),
		mid = (w + l) / 2,
		run = (w - l) / 2 + 0.401,
		peak = top + 0.14 + 0.31 * (run - 0.401);
	// Paired split-bamboo battens over two flat fields, rising rafters over the guests.
	for (const [a, end, lo, hi] of [
		[l, -0.171, -d, 0],
		[-0.171, w, -d, -u + 0.427],
	] as const) {
		b.box(a, end, top - 0.045, top, lo, hi, wood);
		for (let z = lo + 0.14; z < hi; z += 0.277)
			for (const k of [0, 0.032])
				rod(b, [a, top - 0.056, z + k], [end, top - 0.056, z + k], 0.012, reed);
	}
	const a = -0.171,
		h = top + (w - a) * 0.31;
	b.box(a - 0.032, a, top - 0.062, h + 0.06, -u + 0.427, 0, clay);
	// (Up to the slope alone: a wall as high as its upper end would stand out through the roof.)
	const cheek = (z: number): [V, V, V, V] => [
		[a, top - 0.044, z],
		[w, top - 0.044, z],
		[w, top, z],
		[a, h, z],
	];
	quad(b.out, b.f, cheek(-u + 0.427), clay);
	quad(b.out, b.f, cheek(-u + 0.376).toReversed() as [V, V, V, V], clay);
	quad(
		b.out,
		b.f,
		[
			[a, h, 0],
			[w, top, 0],
			[w, top, -u + 0.423],
			[a, h, -u + 0.423],
		],
		wood,
	);
	for (let z = -u + 0.46; z < 0; z += 0.215)
		rod(b, [a, h - 0.026, z], [w, top - 0.026, z], 0.024, reed, 0.019);
	for (let x = a + 0.067; x < w; x += 0.133)
		rod(
			b,
			[x, top + (w - x) * 0.31 - 0.009, 0],
			[x, top + (w - x) * 0.31 - 0.009, -u + 0.425],
			0.009,
			reed,
		);
	// (Seen from without, and over the guests, where the ceiling rises, from within.)
	for (const z of [0, -d])
		for (const s of [-1, 1]) {
			const half: [V, V, V, V] = [
				[mid, top - 0.022, z],
				[mid + s * (run - 0.4), top - 0.022, z],
				[mid + s * (run - 0.4), top + 0.137, z],
				[mid, peak, z],
			];
			quad(b.out, b.f, half, clay);
			quad(b.out, b.f, half.toReversed() as typeof half, clay);
		}
	const cover: Of = { ...wood, tint: [0.346, 0.29, 0.238] };
	function shingles(
		front: Builder,
		start: number,
		len: number,
		drop: number,
		span: number,
	) {
		const m = Math.ceil(len / 0.091);
		const base = start - 0.026,
			edge = base - drop * len;
		quad(
			b.out,
			front.f,
			[
				[-span, edge, len],
				[span, edge, len],
				[span, base, 0],
				[-span, base, 0],
			],
			cover,
		);
		for (const x of [-span, span])
			front.bar([x, base, 0], [x, edge, len], 0.039, 0.061, bark);
		for (let i = 0; i < m; i++) {
			const z = (i * len) / m,
				k = ((i + 1) * len) / m;
			quad(
				b.out,
				front.f,
				[
					[-span, start - drop * k, k],
					[span, start - drop * k, k],
					[span, start - drop * z + 0.021, z],
					[-span, start - drop * z + 0.021, z],
				],
				{ ...cover, tint: toned(cover.tint, 0.86 + 0.26 * rand()) },
			);
			front.box(
				-span,
				span,
				start - drop * k - 0.026,
				start - drop * k + 0.021,
				k - 0.012,
				k,
				bark,
			);
		}
	}

	for (const s of [-1, 1]) {
		const front = b.here([mid, 0, -d / 2], (s * Math.PI) / 2);
		shingles(front, peak, run, 0.31, d / 2 + 0.325);
		front.box(
			-d / 2 - 0.338,
			d / 2 + 0.338,
			peak - run * 0.31 - 0.091,
			peak - run * 0.31,
			run - 0.109,
			run,
			soot,
		);
		for (let x = -d / 2 - 0.273; x < d / 2 + 0.31; x += 0.164)
			front.bar(
				[x, peak - 0.053, 0],
				[x, peak - run * 0.31 - 0.054, run],
				0.04,
				0.053,
				wood,
			);
	}
	rod(
		b,
		[mid, peak + 0.018, 0.409],
		[mid, peak + 0.018, -d - 0.409],
		0.086,
		bark,
	);
	shingles(b.here([mid, 0, 0]), top - 0.012, 1.419, 0.184, run - 0.09);
	for (let x = l - 0.186; x < w + 0.261; x += 0.119)
		rod(b, [x, top - 0.067, 0], [x, top - 0.328, 1.41], 0.019, reed);
	rod(
		b,
		[l - 0.329, top - 0.341, 1.225],
		[w + 0.286, top - 0.341, 1.225],
		0.049,
		bark,
	);
	for (const x of [l + 0.09, w + 0.09]) {
		rod(b, [x, 0.06, 1.227], [x, top - 0.325, 1.227], 0.044, bark, 0.037);
		b.box(x - 0.098, x + 0.098, 0, 0.096, 1.132, 1.32, stone);
		blocks.push([x - 0.063, x + 0.063, 1.159, 1.295]);
	}
	b.box(l, w, y - 0.153, y - 0.029, 0, 0.064, wood);
}

export function teaHouse(site: Site, b: Builder, g: Builder) {
	const { p } = site,
		{ u, w, d, y, door, fireX } = p;
	mats(b, site);
	alcove(b, site);
	preparation(b, site);
	roof(b, site);
	const panels = screens(b, site);
	roji(g, site);
	const views: View[] = [
		{
			name: "二畳の席",
			eye: [door + 0.055, y + 0.68, -0.268],
			aim: [-0.059, y + 0.51, -u + 0.153],
			fov: 71,
		},
		{
			name: "露地",
			eye: [1.54, 1.33, 5.32],
			aim: [-0.33, 1.19, 0.107],
			fov: 49,
		},
		{
			name: "躙口",
			eye: [door, y + 0.495, 0.92],
			aim: [door, y + 0.395, -0.37],
			fov: 61,
		},
		{
			name: "客座",
			eye: [w - 0.303, y + 0.772, -u + 0.655],
			aim: [fireX, y + 0.296, -u + 0.454],
			fov: 60,
		},
		{
			name: "点前座",
			eye: [-w + 0.348, y + 0.775, -0.44],
			aim: [w - 0.14, y + 0.825, -u + 0.847],
			fov: 77,
		},
		{
			name: "茶碗と茶筅",
			eye: [fireX + 0.59, y + 0.31, -u + 0.895],
			aim: [fireX + 0.313, y + 0.105, -u + 0.545],
			fov: 50,
		},
		{
			name: "室床",
			eye: [0.121, y + 0.636, -0.633],
			aim: [0.15, y + 0.789, -u - 0.28],
			fov: 61,
		},
		{
			name: "蹲踞",
			eye: [1.167, 1.02, 3.352],
			aim: [1.87, 0.44, 2.437],
			fov: 49,
		},
		{
			name: "次の間",
			eye: [-w - 0.422, y + 0.962, -0.32],
			aim: [-w - 0.616, y + 0.773, -d + 0.31],
			fov: 58,
		},
		{
			name: "俯瞰",
			eye: [1.74, 7.1 + d * 0.39, 6.72],
			aim: [-0.32, 1.01, 1.45 - d * 0.4],
			fov: 55,
		},
	];
	return { panels, views };
}
