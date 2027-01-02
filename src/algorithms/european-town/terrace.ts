import { chair, roundTable } from "../frontier/goods";
import { bar, frame, quad, turned, type Frame, type Of } from "../house/pieces";
import type { V } from "../vector";
import { chalk, iron, oak, tools, type Drawing } from "./details";
import type { Site } from "./index";
import { randomOf } from "../random";

const walnut: Of = { stuff: "old-wood", tint: [0.398, 0.209, 0.115], seed: 73 };
const wine: Of = { stuff: "paint", tint: [0.571, 0.206, 0.167] };
const linen: Of = { stuff: "paint", tint: [0.915, 0.793, 0.631] };
const green: Of = { stuff: "paint", tint: [0.127, 0.375, 0.306] };

function parasol(draw: Drawing, f: Frame, colour: Of) {
	const g = draw.shape;
	turned(
		g,
		f,
		[0, 0, 0],
		[
			[0.036, 0.74],
			[0.036, 2.91],
			[0.083, 2.94],
			[0, 3.063],
		],
		oak,
		8,
	);
	const at = (i: number, r: number, y: number): V => [
		r * Math.cos((Math.PI * i) / 6),
		y,
		r * Math.sin((Math.PI * i) / 6),
	];
	for (let j = 0; j < 12; j++) {
		const cloth = j % 2 ? linen : colour;
		quad(
			g,
			f,
			[
				at(j, 1.37, 2.131),
				at(j + 1, 1.37, 2.131),
				at(j + 1, 0.677, 2.625),
				at(j, 0.677, 2.625),
			],
			cloth,
		);
		quad(
			g,
			f,
			[
				at(j, 0.677, 2.625),
				at(j + 1, 0.677, 2.625),
				at(j + 1, 0.019, 2.89),
				at(j, 0.019, 2.89),
			],
			cloth,
		);
		quad(
			g,
			f,
			[
				at(j, 1.37, 1.969),
				at(j + 1, 1.37, 1.969),
				at(j + 1, 1.37, 2.131),
				at(j, 1.37, 2.131),
			],
			cloth,
		);
		bar(g, f, at(j, 0, 2.424), at(j, 1.37, 2.119), 0.029, 0.023, oak);
	}
}

function placeSetting(draw: Drawing, f: Frame, sign: number) {
	const out = draw.shape;
	const plate: V = [sign * 0.166, 0.784, 0.062];
	turned(
		out,
		f,
		plate,
		[
			[0.041, 0],
			[0.113, 0.011],
			[0.112, 0.024],
			[0.061, 0.017],
			[0.032, 0.019],
			[0.056, 0.111],
			[0.048, 0.115],
			[0.046, 0.096],
		],
		chalk,
		12,
	);
	turned(
		out,
		f,
		plate,
		[
			[0.052, 0.096],
			[0, 0.096],
		],
		{ stuff: "paint", tint: [0.153, 0.083, 0.044] },
		12,
	);
	for (let i = 0; i < 5; i++) {
		const p = (k: number): V => [
			plate[0] + sign * (0.037 + Math.sin((k * Math.PI) / 5) * 0.038),
			plate[1] + 0.07 + 0.028 * Math.cos((k * Math.PI) / 5),
			plate[2],
		];
		bar(out, f, p(i), p(i + 1), 0.009, 0.01, chalk, [0, 0, 1]);
	}
}

export function terraceSide(site: Site) {
	if (site.seen !== 1890 || site.district !== "avenue") return;
	return site.region === "vienna" ? site.open : -site.open;
}
export function cafe(
	draw: Drawing,
	site: Site,
	ground: (s: number, z: number) => V,
) {
	const side = terraceSide(site);
	if (!side) return;
	const length = site.to - site.from;
	const r = randomOf(site.key, 72);
	const pest = site.region === "budapest";
	const count = Math.min(6, Math.floor((length - 15) / 3.48));
	const group = (length - 15 - count * 3.48) * r();
	for (let j = 0; j < count; j++) {
		const x = 9 + group + 3.48 * j;
		const f = frame(ground(x, side * (3.13 + 0.14 * r())), r() * 0.25 - 0.12);
		roundTable(draw.shape, f, [0, 0, 0], 0.429);
		turned(
			draw.shape,
			f,
			[0, 0.745, 0],
			[
				[0.429, 0],
				[0.429, 0.039],
				[0, 0.039],
			],
			chalk,
			16,
		);
		for (const d of [-1, 1]) {
			chair(
				draw.shape,
				f,
				[d * (0.637 + r() * 0.21), -0.012, r() * 0.19 - 0.1],
				(-d * Math.PI) / 2 + r() * 0.47 - 0.232,
				pest ? green : walnut,
			);
			if (r() < 0.73) placeSetting(draw, f, d);
		}
		if (j % 2 === 0) parasol(draw, f, pest ? green : wine);
		else {
			const { box } = tools(draw.shape, f);
			box(0, 0.784, -0.103, 0.352, 0.023, 0.205, linen);
			for (let t = 0; t < 4; t++)
				box(
					-0.023,
					0.807,
					-0.137 - t * 0.028,
					0.181,
					0.002,
					0.009,
					iron,
					"fblrd",
				);
		}
	}
}
