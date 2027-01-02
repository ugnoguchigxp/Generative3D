import {
	board,
	frame,
	quad,
	turned,
	joined,
	bar,
	type Of,
	type Frame,
} from "../house/pieces";
import { bridge } from "../bridge";
import { randomOf } from "../random";
import { fbm2, ridge2 } from "../value-noise";
import { work } from "./work";
import type { V } from "../vector";
import {
	batch,
	finish,
	origin,
	soil,
	stone,
	timber,
	reed,
	tint,
	type Batch,
} from "./craft";
import { dressed } from "./masonry";
import { beyond, portal } from "./build";
import {
	clearing,
	bank,
	branch,
	level,
	landing,
	pier,
	type Town,
} from "./index";
const tau = 2 * Math.PI;
const green = tint("earth", [0.441, 0.477, 0.235]);
const sand = tint("earth", [0.701, 0.562, 0.375], 1, finish.ground);
const yard = { ...soil, seed: finish.ground };
const quay = { ...stone, seed: finish.quay };
function box(
	b: Batch,
	x: number,
	y: number,
	z: number,
	w: number,
	h: number,
	d: number,
	m: Of,
) {
	board(b.shape, origin, [x, y - h, z], [x + w, y, z + d], m, {
		but: "d",
		laid: true,
	});
}
function path(
	b: Batch,
	x: number,
	z: number,
	w: number,
	d: number,
	y: number,
	end: number,
	m: Of,
) {
	quad(
		b.shape,
		origin,
		[
			[x, y, z],
			[x, end, z + d],
			[x + w, end, z + d],
			[x + w, y, z],
		],
		m,
	);
}
function stakes(b: Batch, x: number, z: number, d: number, r: () => number) {
	for (let i = 0.1; i < d; i += 0.26 + r() * 0.12)
		turned(
			b.shape,
			origin,
			[x, -0.12, z + i],
			[
				[0.054, 0],
				[0.047, 0.54 + r() * 0.21],
				[0, 0.62],
			],
			r() > 0.5 ? timber : reed,
			6,
		);
}
function banks(b: Batch, t: Town, canal: number) {
	const gap = landing / 2;
	for (const s of [-1, 1]) {
		const x = s < 0 ? -93 : branch / 2;
		box(b, x, bank, -81, 93 - branch / 2, 2.1, 98.9, sand);
		const edge = (a: number, z: number, w: number) => {
			box(b, a, bank, z, w, 2.1, 21 - z, sand);
			box(b, a, bank + 0.006, 20.67, w, 1.3, 0.33, quay);
		};
		if (s < 0) {
			edge(x, 17.9, pier - gap - x);
			edge(pier + gap, 17.9, -branch / 2 - pier - gap);
		} else edge(x, 17.9, 91);
		box(b, s < 0 ? -2.3 : 2, bank + 0.008, -40, 0.3, 1.65, 60.66, quay);
		box(
			b,
			pier + (s < 0 ? -gap : gap - 0.29),
			bank + 0.026,
			17.9,
			0.29,
			1.68,
			3.1,
			quay,
		);
	}
	for (let i = 0; i < 5; i++)
		box(
			b,
			pier - gap + 0.29,
			bank - 0.16 * (i + 1),
			17.9 + i * 0.32,
			landing - 0.58,
			1.04,
			0.32,
			quay,
		);
	for (const x of [pier - 2.46, pier + 2.46, 8, 13, 18]) {
		turned(
			b.shape,
			origin,
			[x, -1, 21.19],
			[
				[0.096, 0],
				[0.086, 2.12],
				[0, 2.12],
			],
			timber,
			10,
		);
		for (let i = 0; i < 5; i++)
			turned(
				b.shape,
				origin,
				[x, 0.84 + i * 0.038, 21.19],
				[
					[0.093, 0],
					[0.093, 0.029],
				],
				reed,
				10,
			);
	}
	const crossing = bridge(
		{
			style: "plank",
			span: branch,
			water: bank,
			bed: 1.8,
			round: 0,
			rail: "none",
		},
		t.seed,
	);
	joined(b.shape, frame([0, bank, 18]), crossing.shape);
	const r = randomOf(t.seed, 82);
	for (const { x, z, w, d } of t.fields) {
		const left = x - w / 2,
			top = z - d / 2;
		box(b, left, 0.39, top, w, 1.34, d, soil);
		for (const a of [left + 0.04, left + w - 0.04]) stakes(b, a, top, d, r);
		for (let dx = 0.12; dx < w; dx += 0.26) {
			const height = 0.44 + 0.15 * r();
			box(
				b,
				left + dx - 0.06,
				height,
				top - 0.05,
				0.113,
				height + 0.17,
				0.133,
				timber,
			);
		}
		box(b, left, 0.397, top + 0.19, w, 0.134, 0.19, timber);
	}
	for (let x = -30; x < 30; x += 20)
		box(b, x + 1, 0.19, 20.94 + canal, 18, 0.56, 0.115, soil);
	box(b, -92, 0.405, t.fields[0]!.z + t.fields[0]!.d / 2, 184, 1.48, 52, green);
	// More beds beyond the two ends of the canal.
	for (let x = -75; x <= 75; x += 15)
		if (Math.abs(x) > 30) box(b, x - 4, 0.5, 22 + canal, 8, 1.5, 32, green);
}
function village(b: Batch, t: Town, width: number) {
	box(b, -90, -0.014, -74, 180, 1, 203, green);
	const a = width / 2;
	const ash = tint("earth", [0.832, 0.769, 0.655], 1, finish.ground);
	box(b, -a, 0.205, -65, width, 0.25, 180, ash);
	for (const s of [-1, 1]) {
		const f = frame([0, 0, 25], s > 0 ? 0 : Math.PI);
		quad(
			b.shape,
			f,
			[
				[0, 0.21, -90],
				[0, 0.21, 90],
				[a, 0.232, 90],
				[a, 0.232, -90],
			],
			ash,
		);
		board(b.shape, f, [a, -0.02, -90], [a + 0.4, 0, 90], soil);
		board(b.shape, f, [a + 0.4, -0.02, -90], [a + 0.53, 0.069, 90], soil);
		board(b.shape, f, [a - 0.047, 0.2, -90], [a, 0.233, 90], ash);
	}
	for (const c of t.courts) {
		const s = Math.sign(c.x);
		const f = frame([0, 0, c.z], s > 0 ? 0 : Math.PI);
		board(
			b.shape,
			f,
			[a + 0.525, -0.02, -0.85],
			[Math.abs(c.x), 0, 0.85],
			sand,
		);
		for (let j = 0; j < 4; j++)
			board(
				b.shape,
				f,
				[a + 0.1375 * j, 0.154, -0.75],
				[a + 0.1375 * j + 0.133, 0.232, 0.75],
				timber,
			);
		for (const z of [-0.64, 0.64])
			bar(
				b.shape,
				f,
				[a - 0.1, 0.114, z],
				[a + 0.67, 0.114, z],
				0.111,
				0.102,
				timber,
			);
		quad(
			b.shape,
			f,
			[
				[a + 0.55, 0.232, -0.74],
				[a + 0.55, 0.232, 0.74],
				[a + 1.85, 0.001, 0.74],
				[a + 1.85, 0.001, -0.74],
			],
			soil,
		);
		const patch = clearing(c);
		box(
			b,
			patch.x - patch.w / 2,
			0.004,
			patch.z - patch.d / 2,
			patch.w,
			0.04,
			patch.d,
			{ ...yard, seed: finish.clearing },
		);
	}
}
function roadside(b: Batch, f: Frame, length: number, h: number, seed: number) {
	board(
		b.shape,
		f,
		[-length / 2, -0.57, -0.59],
		[length / 2, h, 0],
		tint("earth", [0.315, 0.286, 0.233]),
		{ laid: true },
	);
	dressed(b.shape, f, -length / 2, length / 2, -0.36, h, seed, 0.104);
}
function highland(b: Batch, t: Town, lane: number, grade: number) {
	const edge = lane / 2,
		road = (z: number) => level(z, grade);
	const paving = tint("rubble", [0.562, 0.516, 0.427], 1, finish.ground);
	path(b, -edge, -9, lane - 0.35, 85, road(-9), road(76), paving);
	path(
		b,
		edge - 0.35,
		-9,
		0.35,
		85,
		road(-9) - 0.088,
		road(76) - 0.088,
		tint("water", [0.32, 0.516, 0.513]),
	);
	for (const x of [edge - 0.35, edge])
		bar(
			b.shape,
			origin,
			[x, road(-9) - 0.1, -9],
			[x, road(76) - 0.1, 76],
			0.065,
			0.18,
			stone,
		);
	// Coping courses flank the runnel, with narrow joints and splashes of water in shade.
	const r = randomOf(t.seed, 239);
	for (const [x, w] of [
		[-edge, 0.27],
		[edge - 0.55, 0.2],
		[edge - 0.068, 0.068],
	] as const) {
		for (let z = 7; z < 52;) {
			const length = 0.3 + r() * 0.57;
			box(
				b,
				x,
				road(z + length * 0.5) + 0.021,
				z,
				w,
				0.115,
				length - 0.014,
				tint("earth", [0.52, 0.499, 0.424], 0.7 + r() * 0.35),
			);
			z += length;
		}
	}
	for (const c of t.courts) {
		const s = Math.sign(c.x),
			y = c.y,
			z = c.z - 11,
			gate = c.entry[1];
		const x = s < 0 ? -25 - edge : edge;
		box(b, x, y, z, 25, 1.2, 22, yard);
		const front = (where: number) =>
			frame([s * edge, y, where], (-s * Math.PI) / 2);
		const size = 3.06;
		portal(b, front(gate), size, 2.63, 0.59, stone, true);
		for (const [a, u] of [
			[z, gate - size / 2],
			[gate + size / 2, z + 22],
		] as const)
			roadside(b, front((a + u) / 2), u - a, 2.63, t.seed + c.id);
		// Cap the street wall with overlapping slabs, leaving the lintel visible below.
		const caps = randomOf(105, c.id, t.seed);
		for (let a = 0; a < 22;) {
			const next = Math.min(22, a + 0.483 + caps() * 0.61);
			board(
				b.shape,
				front(z + (next + a) / 2),
				[(a - next) / 2, 2.611, -0.633],
				[(next - a) / 2 - 0.01, 2.704 + caps() * 0.072, 0.113],
				tint(
					"earth",
					[0.483, 0.444, 0.382],
					0.842 + caps() * 0.283,
					finish.stone,
				),
			);
			a = next;
		}
		for (const off of [0, 21.4])
			box(b, x + 0.59, y + 2.65, z + off, 23.82, 3.23, 0.6, stone);
		box(
			b,
			s > 0 ? edge + 24.4 : -edge - 25,
			y + 2.65,
			z,
			0.59,
			3.25,
			22,
			stone,
		);
		// The inside of the compound wall is also the back wall seen through each door.

		for (const sign of [-1, 1]) {
			dressed(
				b.shape,
				frame([c.x, y, c.z + sign * 10.4], sign > 0 ? Math.PI : 0),
				-11.9,
				11.9,
				0,
				2.65,
				t.seed + c.id,
				0.061,
			);
			const wall = frame([c.x + sign * 11.9, y, c.z], (-sign * Math.PI) / 2);
			const gap = (gate - c.z) * sign;
			const runs =
				sign === s
					? [[-10.4, 10.4] as const]
					: [[-10.4, gap - size / 2] as const, [gap + size / 2, 10.4] as const];
			for (const [lo, hi] of runs)
				dressed(b.shape, wall, lo, hi, 0, 2.65, t.seed + c.id + 1, 0.069);
		}
		if (s > 0)
			for (let j = -1; j <= 1; j++)
				box(
					b,
					edge - 0.48,
					y + 0.037,
					gate + j * 0.47 - 0.23,
					0.55,
					0.103,
					0.46,
					stone,
				);
	}
	for (const s of [-1, 1])
		for (let j = 0; j < 6; j++) {
			const x = s < 0 ? -74 : 2.1;
			const y = road(7) + 1.2 * (j + 1);
			box(b, x, y, 1 - j * 6, 71.9, 2, 6, stone);
			box(b, x, y + 0.04, 1 - j * 6, 71.9, 0.05, 5.59, green);
		}
	for (let j = 0; j < 48; j++) {
		const z = 7 - 0.75 * (j + 1);
		box(b, -2.1, road(7) + 0.15 * (j + 1), z, 4.2, 1, 0.75, stone);
	}
	for (const z of [7, 52])
		path(
			b,
			-48,
			z,
			96,
			z === 7 ? 1 : 35,
			road(z) - 0.02,
			road(z === 7 ? 8 : 87) - 0.02,
			paving,
		);
	for (const x of [-74, 25 + edge])
		box(b, x, -0.3, 8, 74 - 25 - edge, 1.4, 44, green);
	// Fill the stretch of hillside behind the last terrace and the far side of the cross street.
	box(b, -75, road(7) + 7.17, -80, 150, 9, 51, green);
	box(b, -80, road(87) - 0.1, 87, 160, 1.5, 45, green);
}
/** A valley beyond the last courtyard, with several progressively lighter ridges. */
export function ridges(t: Town) {
	const b = batch(),
		tall = t.values.site === "ollantaytambo";
	for (let j = 0; j < 3; j++) {
		const radius = 89 + 48 * j,
			n = 384;
		const tops = Array.from({ length: n }, (_, k) => {
			const a = (k * tau) / n;
			return (
				(tall ? 30 : 12) *
				(1 + j * 0.36) *
				(0.22 +
					1.23 * fbm2(2.65 * Math.cos(a), 2.65 * Math.sin(a), t.seed + j) +
					0.14 * ridge2(5 * Math.cos(a), 5 * Math.sin(a), t.seed - j))
			);
		});
		const p = (i: number, h: number): V => {
			const a = (i * tau) / n,
				d = radius * (0.56 + 0.53 * h);
			return [
				Math.sin(a) * d,
				(tops[i % n]! + 3) * h -
					3 +
					(tall ? 1.3 : 0.75) *
						h *
						(ridge2(
							12 * Math.sin(a) + h * 4,
							12 * Math.cos(a) + h * 3,
							t.seed,
						) -
							0.5),
				30 + Math.cos(a) * d,
			];
		};
		for (let i = 0; i < n; i++)
			for (let k = 0; k < 12; k++) {
				const h = k / 12;
				quad(
					b.shape,
					origin,
					[p(i + 1, h), p(i, h), p(i, h + 1 / 12), p(i + 1, h + 1 / 12)],
					tint(
						"earth",
						tall ? [0.465, 0.466, 0.4] : [0.316, 0.412, 0.263],
						0.72 + 0.42 * fbm2(i / 9, k / 3, t.seed),
					),
				);
			}
	}
	return b;
}
export function terrain(t: Town) {
	const b = batch(),
		v = t.values;
	if (v.site === "mexica") banks(b, t, v.canal);
	else if (v.site === "ceren") village(b, t, v.pathWidth);
	else highland(b, t, v.lane, v.grade);
	work(b, t);
	beyond(b, t);
	return b;
}
