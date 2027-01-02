import { stoneWalk } from "./garden";
import { plant } from "./planting";
import {
	builder,
	cedar,
	soot,
	stone,
	wood,
	iron,
	tiles,
	roof,
	type Builder,
} from "../edo/build";
import { grass, fence, soil } from "../edo/castle-grounds";
import { brass } from "../edo/palace";
import { pine } from "../edo/garden";
import { built, frame, type Of } from "../house/pieces";
import { randomOf } from "../random";
import { hills, tree } from "./outside";
import { painting, paperWindow, rod } from "./fittings";
import { pull } from "./joinery";
import { doorLine, type Site } from "./plan";

export const gilt: Of = { ...brass, seed: 230 },
	vermilion: Of = { ...wood, tint: [0.55, 0.212, 0.135] };
export const bronze: Of = {
	stuff: "iron",
	tint: [0.226, 0.31, 0.255],
	seed: 214,
};

export function steps(
	b: Builder,
	site: Site,
	x: number,
	z: number,
	width: number,
	h: number,
	count: number,
	run: number,
	of = stone,
) {
	for (let i = 0; i < count; i++) {
		const y = (h * (count - i)) / count,
			x0 = x - width / 2,
			x1 = x + width / 2,
			z0 = z + run * i,
			z1 = z0 + run;
		b.box(x0, x1, 0, y, z0, z1, of);
		b.box(x0 - 0.02, x1 + 0.02, y - 0.038, y, z1 - 0.007, z1 + 0.024, of);
		site.floors.push({ area: [x0, x1, z0, z1], height: y });
	}
}

// The outer two leaves take the sliding pair behind the posts.
export function entrance(
	b: Builder,
	site: Site,
	x: number,
	z: number,
	height: number,
) {
	const { p, blocks } = site,
		a = p.u / 2,
		active = doorLine(p) === z;
	function leaf(v: Builder, s: number, i: number) {
		if (p.temple) {
			v.box(0, a, 0, 0.616, -0.033, 0.032, soot);
			for (let j = 0; j < 9; j++)
				v.box(
					(j * a) / 9,
					((j + 1) * a) / 9 - 0.003,
					0.089,
					0.494,
					0.03,
					0.046,
					wood,
				);
			paperWindow(v.here([0, 0.61, 0]), a, height - 0.61, 4, 6, soot);
			for (let i = 1; i < 17; i++)
				v.box(
					(a * i) / 17 - 0.012,
					(a * i) / 17 + 0.012,
					0.62,
					height,
					0.031,
					0.063,
					wood,
				);
		} else if (z < 0) {
			v.box(0, a, 0, height, -0.022, 0.022, {
				stuff: "cloth",
				tint: [0.81, 0.76, 0.64],
			});
			painting(
				v.here([0.03, 0.06, 0.024]),
				a - 0.06,
				height - 0.1,
				226,
				i / 4,
				(i + 1) / 4,
			);
		} else paperWindow(v, a, height, 5, 9, wood);
		for (const t of [0, a - 0.041])
			v.box(t, t + 0.041, 0, height, -0.043, 0.044, soot);
		for (const h of [0, height - 0.061])
			v.box(0, a, h, h + 0.061, -0.043, 0.044, soot);
		pull(v, s > 0 ? 0.097 : a - 0.097, 0.863, p.temple ? 0.066 : 0.046);
	}
	const panels = [];
	for (const s of [-1, 1]) {
		const t = s < 0 ? -p.u : a;
		leaf(b.here([x + t, p.y, z - 0.042]), s, s < 0 ? 0 : 3);
		blocks.push([x + t, x + t + a, z - 0.09, z + 0.11]);
		const start = x + (s < 0 ? -a : 0);
		if (active) {
			const mesh = built();
			leaf(builder(mesh, frame([start, p.y, z + 0.071])), s, s < 0 ? 1 : 2);
			panels.push({ mesh, travel: s * a });
		} else leaf(b.here([start + s * a, p.y, z + 0.071]), s, s < 0 ? 1 : 2);
	}
	b.box(x - p.u, x + p.u, p.y - 0.016, p.y + 0.018, z - 0.132, z + 0.141, wood);
	b.box(
		x - p.u,
		x + p.u,
		p.y + height,
		p.y + height + 0.124,
		z - 0.15,
		z + 0.155,
		soot,
	);
	return panels;
}

function gateway(g: Builder, site: Site, x: number, z: number) {
	const { p, blocks } = site,
		half = p.temple ? 1.61 : 1.5;
	const b = g.here([x, 0, z]);
	for (const s of [-1, 1]) {
		const at = s * half;
		for (const k of [-0.62, 0.51]) {
			const r = k < 0 ? 0.115 : 0.151;
			b.box(at - r, at + r, 0, 3.26, k - r, k + r, soot);
			b.box(at - 0.203, at + 0.203, 0, 0.176, k - 0.203, k + 0.203, stone);
			for (const y of [0.23, 2.48, 2.89])
				b.box(
					at - r - 0.01,
					at + r + 0.01,
					y,
					y + 0.126,
					k - r - 0.01,
					k + r + 0.01,
					iron,
				);
		}
		b.box(at - 0.128, at + 0.128, 2.868, 3.125, -0.979, 0.913, wood);
		const door = b.here([at, 0, 0.39], Math.PI / 2);
		for (let i = 0; i < 10; i++)
			door.box(
				(half * i) / 10,
				(half * (i + 1)) / 10 - 0.005,
				0.043,
				2.59,
				-0.056,
				0.056,
				soot,
			);
		for (const h of [0.193, 1.153, 2.258]) {
			door.box(0.012, half - 0.014, h, h + 0.171, -0.078, 0.078, iron);
			for (let i = 0; i < 6; i++)
				rod(
					door,
					[0.113 + i * 0.241, h + 0.082, -0.096],
					[0.113 + i * 0.241, h + 0.082, 0.096],
					0.023,
					brass,
					0.021,
					8,
				);
		}
		const end = s < 0 ? p.l - 4 : p.r + 4,
			gap = Math.abs(end - x) - half;
		fence(g.here([x + at + (s * gap) / 2, 0, z]), gap, 2.11);
		blocks.push(
			[x + at - 0.17, x + at + 0.17, z - 1.29, z + 0.71],
			[Math.min(x + at, end), Math.max(x + at, end), z - 0.59, z + 0.169],
		);
	}
	b.box(-half - 0.49, half + 0.49, 2.588, 2.894, -0.171, 0.674, wood);
	b.box(-half - 0.79, half + 0.79, 3.033, 3.23, -0.074, 0.36, soot);
	roof(
		b.here([0, 0, 0.674]),
		2 * half + 1.91,
		1.384,
		3.28,
		0.525,
		0.714,
		tiles,
		wood,
	);
	if (p.temple) {
		b.box(-0.818, 0.818, 2.602, 3.273, 0.69, 0.799, gilt);
		b.box(-0.778, 0.778, 2.64, 3.233, 0.79, 0.822, soot);
		painting(b.here([-0.747, 2.659, 0.824]), 1.494, 0.546, 222);
	}
}

export function compound(g: Builder, site: Site) {
	const { p } = site,
		{ l, r, d, temple, seed, u } = p;
	const x = temple ? 0 : 5.5 * u,
		z = temple ? 13.6 : 6.5 * u;
	const roll = randomOf(seed, 114);
	g.box(-176, 176, -0.26, -0.011, -176, 176, grass);
	hills(g, randomOf(seed, 161), false);
	g.box(l - 4, r + 4, -0.071, -0.004, -d - 3, z + 5, { ...soil, seed: 235 });
	const start = temple ? 1.898 : 0.851,
		end = z + 4.34;
	stoneWalk(g, site, x, start, end, 1.112);
	gateway(g, site, x, z);
	fence(g.here([(l + r) / 2, 0, -d - 3]), r - l + 8, 2.21);
	for (const s of [-1, 1]) {
		const side = s < 0 ? l - 4 : r + 4;
		fence(
			g.here([side, 0, (z - d - 3) / 2], (s * Math.PI) / 2),
			z + d + 3,
			2.146,
		);
		for (let i = 0; i < 7; i++) {
			const v = -d - 2 + ((z + d + 1) * i) / 6;
			tree(
				g.here([side + s * (1.52 + roll()), 0, v]),
				5.6 + roll() * 2.61,
				seed + s + i,
				i % 4 === 1,
			);
			for (let j = 0; j < 4; j++)
				plant(
					site.bushes,
					g.here([side - s * (1.28 + roll() * 0.4), 0, v + j * 0.715]),
					0.54 + roll() * 0.481,
					roll,
					j === 0 && i % 3 === 1,
				);
		}
		pine(g.here([side - s * 1.98, 0, z - 2.921]), seed + s, 5.314, 0.81);
	}
	for (let i = 0; i < 7; i++)
		tree(
			g.here([l + ((r - l) * i) / 6, 0, -d - 5.5]),
			6.15 + roll() * 1.76,
			seed + i + 1,
			i === 5,
		);
}

export function timberCeiling(
	b: Builder,
	x0: number,
	x1: number,
	z: number,
	d: number,
	h: number,
) {
	b.box(x0, x1, h, h + 0.139, z - d, z, cedar);
	const rows = Math.ceil(d / 0.299);
	for (let i = 0; i < rows; i++) {
		const t = z - (i * d) / rows;
		b.box(x0, x1, h - 0.016, h, t - 0.013, t, soot);
	}
	const n = Math.ceil((x1 - x0) / 0.874);
	for (let j = 0; j <= n; j++) {
		const x = x0 + (j * (x1 - x0)) / n;
		b.box(x - 0.032, x + 0.032, h - 0.074, h, z - d, z, wood);
	}
}
