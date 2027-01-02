import {
	bar,
	board,
	frame,
	sheet,
	turned,
	within,
	type Frame,
	type P,
	type Of,
	type Rgb,
} from "../house/pieces";
import {
	crossOn,
	gabled,
	oblongOf,
	pierced,
	spire,
	type Opening,
} from "../landmark/kit";
import { randomOf } from "../random";
import { front } from "./front";
import {
	batch,
	bent,
	brick,
	bronze,
	dark,
	iron,
	lamp,
	lime,
	limestone,
	oak,
	pillar,
	prop,
	stone,
	timber,
	type Batch,
} from "./kit";
import { paving, type Lot, type DistrictPlan } from "./plan";

const walls: Rgb[] = [
	[0.824, 0.527, 0.388],
	[0.814, 0.638, 0.448],
	[0.858, 0.743, 0.588],
	[0.737, 0.387, 0.294],
	[0.825, 0.602, 0.526],
	[0.64, 0.662, 0.605],
	[0.78, 0.452, 0.327],
	[0.898, 0.791, 0.638],
	[0.69, 0.522, 0.451],
];
const blinds: Rgb[] = [
	[0.184, 0.319, 0.28],
	[0.154, 0.266, 0.235],
	[0.268, 0.333, 0.305],
	[0.269, 0.323, 0.359],
	[0.407, 0.256, 0.202],
];
const tiles: Of = { stuff: "clay", tint: [0.64, 0.353, 0.236] };
const copper: Of = { stuff: "paint", tint: [0.286, 0.493, 0.448] };
function belfry(b: Batch, f: Frame, rng: () => number) {
	const out = b.shape;
	board(out, f, [-2.1, 0, -2.1], [2.1, 20, 2.1], brick, { laid: true });
	for (const [y, h, k] of [
		[0, 0.66, 2.24],
		[18.65, 0.19, 2.22],
		[19.51, 0.29, 2.38],
		[19.8, 0.41, 2.43],
		[24.75, 0.28, 2.39],
		[25.03, 0.49, 2.48],
		[25.52, 0.24, 2.23],
	] as const)
		board(out, f, [-k, y, -k], [k, y + h, k], limestone);
	for (let i = 0; i < 4; i++) {
		const g = within(within(f, [0, 0, 0], (Math.PI * i) / 2), [0, 0, 2.1]);
		for (const x of [-1.89, -0.648, 0.648, 1.89])
			board(out, g, [x - 0.138, 0.59, 0], [x + 0.138, 18.72, 0.165], brick, {
				laid: true,
			});
		for (const y of [4, 8, 12, 16]) {
			board(out, g, [-0.195, y, 0], [0.195, y + 1.11, 0.025], dark);
			board(out, g, [-0.25, y - 0.11, 0], [0.25, y, 0.13], limestone);
		}
		pierced(
			{ out, chance: rng, detail: 2 },
			g,
			oblongOf(-2.1, 2.1, 20.17, 24.78),
			[-1.18, 0, 1.18].map((x) => ({
				x,
				y: 20.58,
				wide: 0.956,
				high: 3.41,
				head: "round",
				fill: "none",
				deep: 0.28,
				round: { ...stone, wide: 0.086, out: 0.072 },
			})),
			limestone,
		);
		for (let j = 0; j < 4; j++)
			pillar(out, g, -1.77 + j * 1.18, 20.34, 0.056, 3.2, 0.228);
	}
	turned(
		out,
		f,
		[0, 20.97, 0],
		[
			[0.72, 0],
			[0.77, 0.095],
			[0.63, 0.171],
			[0.44, 0.71],
			[0.421, 1],
			[0.3, 1.17],
			[0, 1.23],
		],
		bronze,
	);
	board(out, f, [-0.131, 22.06, -2.04], [0.131, 23.16, 2.04], timber);
	spire(
		out,
		f,
		[
			[-2.22, 2.22],
			[2.22, 2.22],
			[2.22, -2.22],
			[-2.22, -2.22],
		],
		25.74,
		[0, 34.2, 0],
		copper,
	);
	crossOn(out, f, [0, 34, 0], 1.77, bronze);
}
function church(b: Batch, f: Frame, rng: () => number) {
	const out = b.shape;
	const border = { ...stone, wide: 0.23, out: 0.145 };
	for (const side of [-1, 1]) {
		const g = within(f, [side * 7, 0, -11], (side * Math.PI) / 2);
		for (let k = -2; k <= 2; k++) {
			const x = k * 4.16;
			board(out, g, [x - 1.96, 0, 0], [x - 1.58, 11.86, 0.23], brick, {
				laid: true,
			});
			board(out, g, [x - 2.06, 0.01, 0], [x - 1.48, 0.858, 0.364], stone);
			board(out, g, [x - 2.06, 10.84, 0], [x - 1.48, 11.213, 0.364], limestone);
			const window = within(g, [x + 0.24, 4.156, 0.055]);
			const rim = (r: number): P[] => [
				[-r, 0],
				[r, 0],
				...Array.from({ length: 15 }, (_, i): P => [
					r * Math.cos((i * Math.PI) / 14),
					3.43 + r * Math.sin((i * Math.PI) / 14),
				]),
			];
			sheet(out, window, rim(1.04), [], 0, limestone);
			sheet(out, window, rim(0.87), [], 0.012, dark);
			for (const u of [-0.486, 0, 0.486])
				board(
					out,
					window,
					[u - 0.021, 0, 0.012],
					[u + 0.021, 4.16, 0.059],
					iron,
				);
			for (const y of [1, 2, 3, 3.43])
				board(out, window, [-0.88, y, 0.018], [0.88, y + 0.049, 0.069], iron);
			board(out, window, [-1.116, -0.19, 0], [1.116, 0, 0.245], limestone);
		}
	}
	const holes: Opening[] = [
		{
			x: 0,
			y: 0,
			wide: 3.18,
			high: 5.17,
			head: "round",
			fill: "door",
			leaf: timber,
			deep: 0.5,
			round: border,
		},
		{
			x: 0,
			y: 7.17,
			wide: 3.28,
			high: 3.28,
			head: "circle",
			fill: "glass",
			deep: 0.45,
			round: border,
		},
	];
	for (const x of [-4.83, 4.83])
		holes.push({
			x,
			y: 1.88,
			wide: 1.842,
			high: 4.76,
			head: "round",
			fill: "glass",
			deep: 0.38,
			round: border,
			rails: 4,
			bars: 0.35,
			leaf: iron,
		});
	pierced(
		{ out, chance: rng, detail: 2 },
		f,
		oblongOf(-7, 7, 0, 11.9),
		holes,
		limestone,
	);
	board(out, f, [-7, 0, -22], [7, 11.88, -0.54], brick, {
		but: "f",
		laid: true,
	});
	for (const x of [-7, 7])
		board(out, f, [x - 0.02, 0, -0.58], [x + 0.02, 11.91, 0], stone);
	for (let k = 0; k < 16; k++) {
		const a = (k * Math.PI) / 8;
		bar(
			out,
			f,
			[0, 8.81, -0.25],
			[1.65 * Math.cos(a), 8.81 + 1.65 * Math.sin(a), -0.25],
			0.086,
			0.085,
			limestone,
			[0, 0, 1],
		);
	}
	for (const x of [-6.48, -3.1, 3.1, 6.48]) {
		board(out, f, [x - 0.51, 0.01, 0], [x + 0.51, 1.38, 0.68], stone);
		pillar(out, f, x, 1.38, 0.27, 9.87, 0.633);
		prop(b, f, "capital", [x, 10.74, 0.26], 3.1);
	}
	for (const x of [-4.8, 4.8]) {
		lamp(b, f, x, 3.36);
		for (let j = 0; j < 2; j++)
			board(
				out,
				f,
				[x - 1.08, 7.97 + j * 0.38, 0],
				[x + 1.08, 8.2 + j * 0.38, 0.14],
				stone,
			);
	}
	for (const y of [11.28, 11.86])
		board(out, f, [-7.35, y, -0.57], [7.35, y + 0.27, 0.73], stone);
	for (const x of [-2.09, 2.09]) pillar(out, f, x, 0, 0.22, 5.11, 0.462);
	sheet(
		out,
		f,
		[
			[-2.67, 5.13],
			[2.67, 5.13],
			[0, 6.61],
		],
		[],
		0.162,
		stone,
	);
	for (const side of [-1, 1]) {
		bar(
			out,
			f,
			[0, 6.69, 0.37],
			[side * 2.69, 5.2, 0.37],
			0.612,
			0.18,
			limestone,
		);
		bar(
			out,
			f,
			[0, 15.84, 0.224],
			[side * 7.33, 12.08, 0.224],
			0.75,
			0.325,
			limestone,
		);
	}
	gabled(out, f, {
		wide: 14,
		from: -22,
		to: 0.18,
		low: 11.9,
		pitch: 0.51,
		over: 0.37,
		cover: tiles,
		wall: limestone,
		under: stone,
	});
	crossOn(out, f, [0, 15.66, 0], 1.84, stone);
	// Ribbed copper cupola on a masonry drum at the crossing.
	const cap = within(f, [0, 0, -14.6]);
	turned(
		out,
		cap,
		[0, 0, 0],
		[
			[4.29, 11.7],
			[4.29, 16.46],
			[4.52, 16.68],
			[4.52, 16.94],
		],
		limestone,
		24,
	);
	const rows = Array.from(
		{ length: 13 },
		(_, i) =>
			[4.47 * Math.cos(i * 0.12), 16.93 + 5.21 * Math.sin(i * 0.12)] as const,
	);
	turned(out, cap, [0, 0, 0], rows, copper, 36);
	for (let i = 0; i < 12; i++) {
		const g = within(cap, [0, 0, 0], (i * Math.PI) / 6);
		for (let j = 1; j < rows.length; j++) {
			const [s, y] = rows[j - 1]!,
				[e, h] = rows[j]!;
			bar(out, g, [0, y, s], [0, h, e], 0.088, 0.091, stone, [1, 0, 0]);
		}
	}
	turned(
		out,
		cap,
		[0, 22.03, 0],
		[
			[0.78, 0],
			[0.82, 0.16],
			[0.62, 0.31],
			[0.62, 1.31],
			[0.86, 1.45],
			[0, 2.52],
		],
		stone,
	);
	crossOn(out, cap, [0, 24.41, 0], 1.18, bronze);
}

function roof(
	b: Batch,
	f: Frame,
	w: number,
	d: number,
	y: number,
	wall: Of,
	rng: () => number,
	near: boolean,
) {
	const out = b.shape;
	const cover = { ...tiles, seed: Math.floor(rng() * 255) };
	const pitch = 0.315 + rng() * 0.137;
	const peak = gabled(out, within(f, [0, 0, -d / 2], Math.PI / 2), {
		wide: d,
		from: -w / 2,
		to: w / 2,
		low: y,
		pitch,
		over: 0.36,
		reach: 0.079,
		cover,
		under: timber,
		wall,
	});
	for (let i = 0; i < (w > 10 ? 2 : 1); i++) {
		const x = (i === 0 ? 1 : -1) * (w * 0.34),
			z = -d * (0.25 + 0.36 * rng());
		const h = peak + 0.63 + rng() * 1.04;
		board(out, f, [x - 0.26, y, z - 0.27], [x + 0.26, h, z + 0.27], brick, {
			laid: true,
			but: "d",
		});
		turned(
			out,
			f,
			[x, h - 0.04, z],
			[
				[0.36, 0],
				[0.51, 0.09],
				[0.4, 0.21],
				[0.568, 0.72],
				[0.57, 0.794],
				[0.39, 0.794],
				[0.32, 0.36],
			],
			brick,
			8,
		);
		board(
			out,
			f,
			[x - 0.33, h + 0.161, z - 0.332],
			[x + 0.33, h + 0.19, z + 0.33],
			dark,
		);
	}
	if (!near || rng() > 0.23 || w < 6) return;
	for (const x of [-1.91, 1.91])
		for (const z of [-d / 2 - 1.47, -d / 2 + 1.47])
			board(
				out,
				f,
				[x - 0.065, peak - 1, z - 0.065],
				[x + 0.065, peak + 1.16, z + 0.065],
				timber,
			);
	board(
		out,
		f,
		[-2, peak + 0.16, -d / 2 - 1.55],
		[2, peak + 0.31, -d / 2 + 1.55],
		oak,
	);
	for (const s of [-1, 1]) {
		for (const h of [0.67, 1.16]) {
			bar(
				out,
				f,
				[-2, peak + h, -d / 2 + 1.47 * s],
				[2, peak + h, -d / 2 + 1.47 * s],
				0.068,
				0.068,
				timber,
			);
			bar(
				out,
				f,
				[s * 1.91, peak + h, -d / 2 - 1.51],
				[s * 1.91, peak + h, -d / 2 + 1.51],
				0.068,
				0.068,
				timber,
			);
		}
	}
}
export function building(t: DistrictPlan, a: Lot) {
	const b = batch(),
		out = b.shape;
	const { x0, x1, z0, z1, turn, key, use, wet, near, floors } = a;
	const side = Math.abs(turn) === Math.PI / 2;
	const w = side ? z1 - z0 : x1 - x0,
		d = side ? x1 - x0 : z1 - z0,
		h = w / 2;
	const core = frame([(x0 + x1) / 2, paving, (z0 + z1) / 2], turn);
	const f = within(core, [0, 0, d / 2]);
	const rng = randomOf(t.seed, key, 3);
	if (use === "church") church(b, f, rng);
	else if (use === "bell") belfry(b, core, rng);
	else {
		const rich = use === "palace" || use === "arcade";
		const wall =
			use === "arcade"
				? lime(
						key % 3 === 0
							? [0.745, 0.482, 0.394]
							: key % 2
								? [0.848, 0.708, 0.619]
								: [0.9, 0.827, 0.719],
						key,
					)
				: rng() < 0.185 && !rich
					? { ...brick, seed: key & 255 }
					: lime(walls[Math.floor(rng() * walls.length)]!, key);
		const shutter = blinds[Math.floor(rng() * blinds.length)]!;
		const common = { wide: w, floors, wall, shutter, rng, near };
		const back = within(core, [0, 0, -d / 2], Math.PI);
		const passage = use === "passage";
		let y = 3.8 + (floors - 1) * 3.16;
		if (near || rich || wet) {
			y = front(b, f, { ...common, use, wet });
		} else
			sheet(out, f, oblongOf(-h, h, 0, y), [], 0, { ...wall, stuff: "facade" });
		const high = near
			? front(b, back, {
					...common,
					use: passage ? "passage" : "home",
					wet: false,
					near: false,
				})
			: 0;
		const plain: Of = { ...wall, stuff: "facade" };
		if (high < y)
			sheet(out, back, oblongOf(-h, h, high, y), [], 0, high ? wall : plain);
		if (passage) {
			board(out, f, [-h, 3.52, -d], [h, 3.8, 0], timber);
			for (let z = -0.35; z > -d; z -= 0.76)
				board(out, f, [-h, 3.42, z - 0.091], [h, 3.55, z], timber);
			for (const x of [-h, h])
				board(out, f, [x - 0.084, 0, -d], [x + 0.084, 3.6, 0], brick, {
					laid: true,
				});
			lamp(b, within(f, [-h, 0, -d * 0.56], Math.PI / 2), 0, 2.97);
		}
		for (const s of [-1, 1]) {
			const exposed = s < 0 ? a.left : a.right;
			const g = within(core, [s * h, 0, 0], (s * Math.PI) / 2);
			const low = passage ? 3.8 : 0;
			if (exposed && near && !passage) {
				const n = Math.max(1, Math.floor(d / 2.45));
				const openings: Opening[] = [];
				for (let i = 0; i < n; i++)
					for (let j = 0; j < floors; j++) {
						const x = ((i + 0.5) * d) / n - d / 2;
						openings.push({
							x,
							y: j ? 4.55 + (j - 1) * 3.16 : 1.36,
							high: j ? 1.76 : 1.25,
							wide: 1,
							deep: 0.16,
							head: "flat",
							fill: "glass",
							leaf: iron,
							rails: 2,
							bars: j ? undefined : 0.16,
							round: { ...limestone, wide: 0.08, out: 0.06 },
						});
					}
				pierced(
					{ out, chance: rng, detail: 1 },
					g,
					oblongOf(-d / 2, d / 2, low, y),
					openings,
					wall,
				);
			} else
				sheet(
					out,
					g,
					oblongOf(-d / 2, d / 2, low, y),
					[],
					0,
					exposed ? plain : wall,
				);
		}
		roof(b, f, w, d, y, wall, rng, near);
	}
	return bent(t, b);
}
