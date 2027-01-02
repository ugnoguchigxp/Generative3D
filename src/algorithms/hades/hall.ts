/** The house of Hades: columns and a gable before the cliff, a hall behind them that goes into it; and the gate on the shore. */
import {
	bar,
	board,
	corner,
	quad,
	sheet,
	turned,
	within,
	type Of,
	type P,
} from "../house/pieces";
import { footOf, headOf, shaft } from "../landmark/columns";
import { mix, type V } from "../vector";
import { hall, porch, tartarus, terrace } from "./plan";
import {
	barred,
	ashlar,
	black,
	block,
	brazier,
	bronze,
	burning,
	dark,
	HOME,
	lamp,
	metal,
	mid,
	pale,
	silver,
	slabs,
	smoothStone,
	type Yard,
} from "./stone";

/** The columns before it: how thick, how high, how far from one to the next, and how many across and along. */
const outer = { d: 1.96, high: 11, apart: 4.7, across: 8, along: 6 } as const;
const inner = { d: 0.98, high: 10.6 } as const;
const doric = (yard: Yard, [x, y, z]: V, d: number, high: number, of: Of) => {
	const f = within(HOME, [x, y, z]);
	const head = d * 0.46;
	shaft(yard, f, [0, high - head], [d, d * 0.78], 20, of);
	headOf(yard, within(f, [0, high - head, 0]), "doric", d * 0.78, head, of);
};
const ionic = (yard: Yard, [x, y, z]: V, d: number, high: number, of: Of) => {
	const f = within(HOME, [x, y, z]);
	const [foot, head] = [d * 0.5, d * 0.5];
	footOf(yard, f, d, of);
	shaft(yard, f, [foot, high - head], [d, d * 0.84], 24, of);
	headOf(yard, within(f, [0, high - head, 0]), "ionic", d * 0.84, head, of);
};
/** A gable over `half` to either side: its face, set back, and what runs up along its edges. */
function gable(
	yard: Yard,
	z: number,
	back: number,
	half: number,
	y: number,
	rise: number,
	face: Of,
	edge: Of,
) {
	const { out } = yard;
	sheet(
		out,
		HOME,
		[
			[-half, y],
			[half, y],
			[0, y + rise],
		],
		[],
		z - 0.5,
		face,
	);
	for (const s of [-1, 1]) {
		const long = Math.hypot(half, rise);
		const up: V = [(s * rise) / long, half / long, 0];
		bar(
			out,
			HOME,
			[s * (half + 0.5), y + 0.1, z - 0.2],
			[0, y + rise + 0.32, z - 0.2],
			0.9,
			0.55,
			edge,
			up,
		);
		// The roof behind it, in one slope to either side.
		const [a, b]: [V, V] = [
			[s * (half + 0.7), y + 0.12, 0],
			[0, y + rise + 0.5, 0],
		];
		const four = [
			[a[0], a[1], z],
			[a[0], a[1], back],
			[b[0], b[1], back],
			[b[0], b[1], z],
		] as [V, V, V, V];
		quad(
			out,
			HOME,
			s > 0 ? four : ([four[3], four[2], four[1], four[0]] as [V, V, V, V]),
			{ stuff: "flat-tile", tint: dark },
		);
	}
}

export function house(yard: Yard) {
	const { out } = yard;
	const { front, wall, back, half, high, floor } = hall;
	const { d, apart, across, along } = outer;
	const w = ((across - 1) * apart) / 2;
	const y = terrace.y;
	// The terrace's floor, with a strip of paler stone up to the steps.
	block(
		yard,
		[-terrace.half, y - 0.6, terrace.back],
		[terrace.half, y, 0],
		slabs(mid, 210),
		"dblr",
	);
	block(
		yard,
		[-3.4, y, front + 4.4],
		[3.4, y + 0.006, 0],
		slabs(pale, 130),
		"dblrf",
	);
	for (const s of [-1, 1])
		for (const x of [3.4, 3.9])
			block(
				yard,
				[s * x - 0.05, y, front + 4.4],
				[s * x + 0.05, y + 0.012, 0],
				metal(silver),
				"d",
			);
	for (let i = 0; i < porch.steps; i++) {
		const by = porch.from - front - i * porch.tread;
		block(
			yard,
			[-w - by + 0.2, y + i * porch.rise, wall - 20],
			[w + by - 0.2, y + (i + 1) * porch.rise, front + by],
			slabs(dark, 129),
			"db",
		);
	}
	const stone = ashlar(mid, 12);
	const plain = smoothStone(mid);
	for (let i = 0; i < across; i++)
		for (let k = 0; k < along; k++) {
			if (k > 1 && i > 0 && i < across - 1) continue;
			doric(
				yard,
				[i * apart - w, floor, front - k * apart],
				d,
				outer.high,
				k ? plain : smoothStone(pale),
			);
			yard.blocks.push({
				x: i * apart - w - 0.8,
				z: front - k * apart - 0.8,
				wide: 1.6,
				deep: 1.6,
				low: y,
				high: 12,
			});
		}
	// Beams on the columns, with a band of silver, blocks over each column and between them.
	const top = floor + outer.high;
	const far = front - (along - 1) * apart - 6;
	const ring = (low: number, up: number, by: number, of: Of) => {
		block(
			yard,
			[-w - by, top + low, front - 0.9],
			[w + by, top + up, front + by],
			of,
			"b",
		);
		for (const s of [-1, 1])
			block(
				yard,
				[s * w - by, top + low, far],
				[s * w + by, top + up, front - 0.9],
				of,
				"fb",
			);
	};
	ring(0, 1.35, 0.86, stone);
	ring(1.35, 1.5, 0.96, metal(silver));
	ring(1.5, 2.8, 0.84, ashlar(dark, 14));
	ring(2.8, 3.4, 1.55, stone);
	for (let k = -(across - 1); k <= across - 1; k++) {
		const x = (k * apart) / 2;
		for (const s of [-0.24, 0, 0.24])
			block(
				yard,
				[x - 0.09 + s, top + 1.5, front + 0.8],
				[x + 0.09 + s, top + 2.72, front + 0.95],
				plain,
				"db",
			);
	}
	for (const s of [-1, 1])
		for (let k = 0; k <= (along - 1) * 2; k++) {
			const z = front - (k * apart) / 2;
			block(
				yard,
				s > 0
					? [w + 0.8, top + 1.5, z - 0.33]
					: [-w - 0.95, top + 1.5, z - 0.33],
				s > 0
					? [w + 0.95, top + 2.72, z + 0.33]
					: [-w - 0.8, top + 2.72, z + 0.33],
				plain,
				"d",
			);
		}
	gable(
		yard,
		front + 1.3,
		far,
		w + 1.1,
		top + 3.4,
		4.5,
		ashlar(dark, 15),
		stone,
	);
	// In the gable: the two-pronged staff, between two torches turned down.
	const g = (x: number, up: number): V => [x, top + 3.4 + up, front + 0.95];
	bar(out, HOME, g(0, 0.3), g(0, 2.5), 0.22, 0.2, metal(silver), [0, 0, 1]);
	for (const s of [-1, 1]) {
		bar(
			out,
			HOME,
			g(0, 2.45),
			g(s * 0.62, 2.72),
			0.2,
			0.2,
			metal(silver),
			[0, 0, 1],
		);
		bar(
			out,
			HOME,
			g(s * 0.6, 2.62),
			g(s * 0.5, 3.7),
			0.18,
			0.18,
			metal(silver),
			[0, 0, 1],
		);
		// Its handle, bound twice, and the bowl, from which the fire runs down to the ground.
		const along = (t: number) => g(s * mix(3.3, 7.6, t), mix(2.75, 0.62, t));
		for (const [from, to, wide] of [
			[0, 0.62, 0.2],
			[0.08, 0.13, 0.32],
			[0.5, 0.55, 0.32],
			[0.62, 0.74, 0.46],
			[0.72, 0.77, 0.62],
		] as const)
			bar(
				out,
				HOME,
				along(from),
				along(to),
				wide,
				wide,
				metal(bronze),
				[0, 0, 1],
			);
		for (const [a, b, c] of [
			[0.76, 1.0, 0.16],
			[-0.24, 0.9, 0.12],
			[0.26, 0.94, 0.12],
		] as const) {
			const [x0, y0, z0] = along(0.76);
			const [x1, y1, z1] = along(b);
			const off = a === 0.76 ? 0 : a;
			bar(
				out,
				HOME,
				[x0, y0 + off * 0.7, z0],
				[x1, y1 + off * 1.5, z1],
				c,
				0.14,
				metal(silver),
				[0, 0, 1],
			);
		}
	}
	// The coffered roof over the columns, and the hall's own walls.
	block(
		yard,
		[-w + 0.8, top + 0.5, far],
		[w - 0.8, top + 1.2, front - 0.9],
		ashlar(dark, 16),
		"tlrb",
	);
	for (let z = front - 1.9; z > far + 3; z -= 2.35)
		block(
			yard,
			[-w + 0.8, top + 0.1, z - 0.2],
			[w - 0.8, top + 0.55, z + 0.2],
			stone,
			"tlr",
		);
	const [door, lintel] = [2.7, 8.6];
	barred(yard, [-half, back - 1], [half, back], y, 13);
	for (const s of [-1, 1]) {
		const span = (a: number, b: number) =>
			(s > 0 ? [a, b] : [-b, -a]) as [number, number];
		const [a, b] = span(door, w - 0.4);
		block(yard, [a, floor, wall - 1], [b, floor + high, wall], stone, "d");
		yard.blocks.push({
			x: a,
			z: wall - 1,
			wide: b - a,
			deep: 1,
			low: y,
			high: 13,
		});
		const [c, e] = span(half, half + 1);
		block(
			yard,
			[c, floor, back - 1],
			[e, floor + high, wall - 1],
			ashlar(dark, 17),
			"d",
		);
		yard.blocks.push({
			x: c,
			z: back - 1,
			wide: 1,
			deep: wall - back,
			low: y,
			high: 13,
		});
		// The frame of the door, and its two leaves of bronze, thrown open.
		const [h, i] = span(door - 0.05, door + 0.62);
		block(
			yard,
			[h, floor, wall - 1.1],
			[i, floor + lintel + 0.6, wall + 0.22],
			smoothStone(pale),
			"d",
		);
		const [j, k] = span(door + 0.05, door + 0.2);
		block(
			yard,
			[j, floor + 0.05, wall - 3.6],
			[k, floor + lintel, wall - 1.1],
			metal(bronze),
			"d",
		);
		barred(
			yard,
			[s * (door - 0.02), wall - 3.6],
			[s * (door + 0.2), wall - 1],
			floor,
			lintel,
		);
		for (let r = 0; r < 4; r++)
			for (const q of [0, 1])
				block(
					yard,
					s > 0
						? [door - 0.02, floor + 0.5 + r * 2, wall - 3.35 + q * 1.15]
						: [-door - 0.0, floor + 0.5 + r * 2, wall - 3.35 + q * 1.15],
					s > 0
						? [door + 0.05, floor + 2.1 + r * 2, wall - 2.45 + q * 1.15]
						: [-door + 0.02, floor + 2.1 + r * 2, wall - 2.45 + q * 1.15],
					metal([0.45, 0.4, 0.31]),
					"d",
				);
		// A dado, and a silver line over it, the whole way back.
		const [l, m] = span(half - 0.12, half);
		block(
			yard,
			[l, floor, back],
			[m, floor + 1.5, wall - 1],
			smoothStone(black),
			"d",
		);
		block(
			yard,
			[l, floor + 1.5, back],
			[m, floor + 1.58, wall - 1],
			metal(silver),
			"d",
		);
		for (let n = 0; n < 6; n++) {
			const z = wall - 6 - n * 5.6;
			ionic(yard, [s * 6.1, floor, z], inner.d, inner.high, metal(silver));
			yard.blocks.push({
				x: s * 6.1 - 0.5,
				z: z - 0.5,
				wide: 1,
				deep: 1,
				low: y,
				high: 11.5,
			});
			const [q, t] = span(half - 0.45, half);
			block(
				yard,
				[q, floor, z - 0.55],
				[t, floor + inner.high, z + 0.55],
				ashlar(mid, 18),
				"d",
			);
			barred(yard, [q, z - 0.55], [t, z + 0.55], floor, inner.high);
			if (n % 2 === 0)
				lamp(yard, [s * (half - 0.75), floor + 3.1, z], {
					much: 1.1,
					reach: 11,
				});
		}
		const [u, v] = span(5.55, 6.65);
		block(
			yard,
			[u, floor + inner.high, back],
			[v, floor + high, wall - 1],
			stone,
			"t",
		);
		brazier(yard, [s * 6.2, floor, wall + 4.6], 1.7, 1.7, 17);
		brazier(yard, [s * 13.6, y, front + 9], 2.3, 2.6, 28);
		brazier(yard, [s * 4.6, floor + 0.7, back + 5.1], 1.5, 1.8, 16);
	}
	block(
		yard,
		[-door, floor + lintel, wall - 1],
		[door, floor + high, wall],
		stone,
	);
	block(
		yard,
		[-door - 0.62, floor + lintel, wall - 1.1],
		[door + 0.62, floor + lintel + 0.6, wall + 0.24],
		smoothStone(pale),
	);
	block(
		yard,
		[-door - 0.9, floor + lintel + 0.6, wall - 0.4],
		[door + 0.9, floor + lintel + 0.85, wall + 0.5],
		smoothStone(pale),
	);
	block(
		yard,
		[-half, floor + high, back - 1],
		[half, floor + high + 0.5, wall],
		ashlar(dark, 19),
		"tlrfb",
	);
	for (let z = wall - 3.2; z > back; z -= 2.8)
		block(
			yard,
			[-half, floor + high - 0.5, z - 0.22],
			[half, floor + high, z + 0.22],
			stone,
			"tlr",
		);
	block(
		yard,
		[-half, floor, back - 1],
		[half, floor + high, back],
		ashlar(black, 20),
		"dblr",
	);
	block(
		yard,
		[-half, floor - 0.02, back],
		[half, floor + 0.004, wall + 0.02],
		slabs([0.24, 0.25, 0.28], 212),
		"dblrf",
	);
	block(
		yard,
		[-1.5, floor, back + 6],
		[1.5, floor + 0.014, wall],
		smoothStone([0.24, 0.135, 0.16]),
		"db",
	);
	thrones(yard);
}
/** Two seats of black wood and silver on a dais, before a wheel of silver rays that gives no light. */
function thrones(yard: Yard) {
	const { out } = yard;
	const { back, floor } = hall;
	const top = floor + 0.72;
	for (let i = 0; i < 4; i++)
		block(
			yard,
			[-5.6 + i * 0.36, floor + i * 0.18, back],
			[5.6 - i * 0.36, floor + (i + 1) * 0.18, back + 6.2 - i * 0.36],
			slabs(i % 2 ? pale : dark, 129),
			"db",
		);
	yard.blocks.push({
		x: -5.6,
		z: back,
		wide: 11.2,
		deep: 6.2,
		low: terrace.y,
		high: 2.4,
	});
	const silvered = metal(silver);
	const seat = (x: number, s: number) => {
		const at = (a: number, b: number, c: number): V => [
			x + a * s,
			top + b * s,
			back + 1.6 + c * s,
		];
		const piece = (a: V, b: V, of: Of) => board(out, HOME, a, b, of, {});
		const wood = smoothStone(black);
		piece(at(-0.62, 0.5, 0), at(0.62, 0.66, 1.05), wood);
		piece(at(-0.62, 0.66, 0), at(0.62, 2.7, 0.16), wood);
		piece(
			at(-0.52, 0.8, 0.16),
			at(0.52, 2.5, 0.19),
			smoothStone([0.3, 0.16, 0.19]),
		);
		piece(
			at(-0.5, 0.66, 0.2),
			at(0.5, 0.75, 1),
			smoothStone([0.3, 0.16, 0.19]),
		);
		for (const k of [-1, 1]) {
			for (const c of [0.08, 0.95])
				turned(
					out,
					HOME,
					at(k * 0.54, 0, c),
					[
						[0.09 * s, 0],
						[0.06 * s, 0.1 * s],
						[0.09 * s, 0.25 * s],
						[0.05 * s, 0.4 * s],
						[0.08 * s, 0.5 * s],
					],
					silvered,
					10,
				);
			const [l, r] = [
				at(k * 0.62 - 0.07, 1.1, 0.1),
				at(k * 0.62 + 0.07, 1.22, 1.1),
			];
			piece(l, r, wood);
			piece(
				at(k * 0.62 - 0.05, 0.66, 0.95),
				at(k * 0.62 + 0.05, 1.1, 1.05),
				silvered,
			);
			turned(
				out,
				HOME,
				at(k * 0.56, 2.7, 0.08),
				[
					[0.05 * s, 0],
					[0.1 * s, 0.08 * s],
					[0.03 * s, 0.24 * s],
					[0, 0.32 * s],
				],
				silvered,
				10,
			);
		}
		bar(
			out,
			HOME,
			at(-0.64, 2.68, 0.08),
			at(0.64, 2.68, 0.08),
			0.2 * s,
			0.07 * s,
			silvered,
		);
	};
	seat(-1.35, 1.5);
	seat(1.35, 1.32);
	const wheel: V = [0, floor + 6.1, back + 0.12];
	for (let k = 0; k < 24; k++) {
		const a = (k / 24) * 2 * Math.PI;
		const [from, to] = [1.15, k % 2 ? 1.8 : 2.5];
		bar(
			out,
			HOME,
			[wheel[0] + Math.sin(a) * from, wheel[1] + Math.cos(a) * from, wheel[2]],
			[wheel[0] + Math.sin(a) * to, wheel[1] + Math.cos(a) * to, wheel[2]],
			0.13,
			0.07,
			silvered,
			[0, 0, 1],
		);
	}
	turned(
		out,
		{ ...within(HOME, wheel), y: [0, 0, 1], z: [0, -1, 0] },
		[0, 0, 0],
		[
			[1.12, 0],
			[1.12, 0.1],
			[0.95, 0.14],
			[0.9, 0.06],
			[0, 0.03],
		],
		silvered,
		32,
	);
}

/** The gate on the shore, open to the river: whoever comes from the pier goes through it, and up to the left into the town. */
export const gate = { x: 80, z: 165.2, half: 1.9, high: 5.2 } as const;
export function gates(yard: Yard) {
	const { x, z, half, high } = gate;
	const wide = half + 2.3;
	for (const s of [-1, 1]) {
		const span = (a: number, b: number) =>
			(s > 0 ? [x + a, x + b] : [x - b, x - a]) as [number, number];
		const [a, b] = span(half, wide);
		block(yard, [a, 0, z - 1.5], [b, high, z + 1.1], ashlar(dark, 81));
		block(
			yard,
			[a - 0.12, 0, z - 1.62],
			[b + 0.12, 0.7, z + 1.22],
			ashlar(mid, 82),
		);
		yard.blocks.push({
			x: a,
			z: z - 1.5,
			wide: b - a,
			deep: 2.6,
			low: 0,
			high,
		});
		doric(
			yard,
			[x + s * (half + 0.62), 0, z + 1.75],
			0.8,
			high,
			smoothStone(pale),
		);
		doric(
			yard,
			[x + s * (half + 1.95), 0, z + 1.75],
			0.8,
			high,
			smoothStone(pale),
		);
		const [c, d] = span(half - 0.12, half - 0.02);
		block(yard, [c, 0.06, z - 3.1], [d, high - 0.4, z - 1.5], metal(bronze));
		barred(yard, [c - 0.04, z - 3.1], [d + 0.04, z - 1.5], 0, high);
		// (Its columns stand too near to the wall and to each other for anybody to get behind them.)
		const [e, g] = span(half + 0.17, half + 2.4);
		barred(yard, [e, z + 1.1], [g, z + 2.2], 0, high);
		for (let k = 0; k < 4; k++)
			block(
				yard,
				[c - 0.04, 0.5 + k * 1.15, z - 2.95],
				[d + 0.04, 1.35 + k * 1.15, z - 1.65],
				metal([0.45, 0.4, 0.31]),
			);
		lamp(yard, [x + s * (half + 1.28), 2.7, z + 1.35], {
			much: 1.5,
			reach: 14,
		});
		brazier(yard, [x + s * (wide + 1.1), 0, z + 0.6], 1.4, 1.5, 15);
	}
	block(
		yard,
		[x - wide - 0.1, high, z - 1.6],
		[x + wide + 0.1, high + 0.75, z + 2.3],
		ashlar(mid, 83),
		"",
	);
	block(
		yard,
		[x - wide - 0.14, high + 0.75, z - 1.64],
		[x + wide + 0.14, high + 0.84, z + 2.34],
		metal(silver),
		"",
	);
	block(
		yard,
		[x - wide, high + 0.84, z - 1.5],
		[x + wide, high + 1.5, z + 2.2],
		ashlar(dark, 84),
		"",
	);
	block(
		yard,
		[x - wide - 0.45, high + 1.5, z - 1.9],
		[x + wide + 0.45, high + 1.75, z + 2.65],
		smoothStone(pale),
		"",
	);
	const f = within(HOME, [x, 0, 0]);
	sheet(
		yard.out,
		f,
		[
			[-wide - 0.2, high + 1.75],
			[wide + 0.2, high + 1.75],
			[0, high + 2.95],
		],
		[],
		z + 2.25,
		ashlar(dark, 85),
	);
	for (const s of [-1, 1]) {
		const long = Math.hypot(wide + 0.4, 1.25);
		bar(
			yard.out,
			f,
			[s * (wide + 0.45), high + 1.8, z + 2.4],
			[0, high + 3.1, z + 2.4],
			0.5,
			0.24,
			smoothStone(pale),
			[(s * 1.25) / long, (wide + 0.4) / long, 0],
		);
		const four = [
			[s * (wide + 0.5), high + 1.85, z + 2.6],
			[s * (wide + 0.5), high + 1.85, z - 1.9],
			[0, high + 3.2, z - 1.9],
			[0, high + 3.2, z + 2.6],
		] as [V, V, V, V];
		quad(
			yard.out,
			f,
			s > 0 ? four : ([four[3], four[2], four[1], four[0]] as [V, V, V, V]),
			{ stuff: "flat-tile", tint: dark },
		);
	}
	// The base that the dog sits on, before the gate and beside the pier.
	block(
		yard,
		[hound.x - 1.5, 0, hound.z - 2.1],
		[hound.x + 1.5, 0.3, hound.z + 1.8],
		ashlar(mid, 86),
	);
	block(
		yard,
		[hound.x - 1.3, 0.3, hound.z - 1.9],
		[hound.x + 1.3, hound.y - 0.18, hound.z + 1.6],
		smoothStone(dark),
	);
	block(
		yard,
		[hound.x - 1.42, hound.y - 0.18, hound.z - 2.0],
		[hound.x + 1.42, hound.y, hound.z + 1.7],
		smoothStone(mid),
	);
	yard.blocks.push({
		x: hound.x - 1.5,
		z: hound.z - 2.1,
		wide: 3,
		deep: 3.9,
		low: 0,
		high: 5,
	});
}
export const hound = { x: 90, y: 1.7, z: 164.4, high: 3.5 } as const;

/** Three walls, one in the other, and a tower of iron at their gate, on the island in the fire. */
export function prison(yard: Yard) {
	const { out } = yard;
	const { x, z, top } = tartarus;
	const f = within(HOME, [x, top, z]);
	const toRiver = Math.atan2(-46, -70);
	const rings = [
		[27, 6.5, 0.32],
		[20.5, 11, 0.24],
		[14, 16, 0],
	] as const;
	for (const [r, high, gap] of rings) {
		const many = Math.round(r * 1.9);
		for (let k = 0; k < many; k++) {
			const a = toRiver + ((k + 0.5) / many) * 2 * Math.PI;
			const near = Math.abs(
				((a - toRiver + 3 * Math.PI) % (2 * Math.PI)) - Math.PI,
			);
			if (near < gap / 2 + 0.05) continue;
			const own = within(f, [Math.sin(a) * r, 0, Math.cos(a) * r], a);
			const half = (Math.PI * r) / many + 0.06;
			board(
				out,
				own,
				[-half, -3, -0.8],
				[half, high, 0.8],
				ashlar(r > 25 ? [0.31, 0.29, 0.28] : [0.26, 0.255, 0.27], 90 + (k % 9)),
				{ laid: true, but: "d" },
			);
			if (k % 2)
				board(
					out,
					own,
					[-half * 0.8, high, -0.8],
					[half * 0.8, high + 0.9, 0.8],
					ashlar([0.27, 0.26, 0.265], 99),
					{ laid: true, but: "d" },
				);
			if (k % 7 === 3) {
				board(
					out,
					own,
					[-1.6, -4, -1.6],
					[1.6, high + 2.4, 1.6],
					ashlar([0.28, 0.27, 0.275], 98),
					{ laid: true, but: "d" },
				);
				board(
					out,
					own,
					[-1.8, high + 2.4, -1.8],
					[1.8, high + 3, 1.8],
					ashlar([0.33, 0.315, 0.31], 98),
					{ laid: true },
				);
			}
		}
	}
	// The tower stands beside the way in; the doors are of bronze, between posts of adamant.
	const tower = within(
		f,
		[Math.sin(toRiver + 0.24) * 24.5, 0, Math.cos(toRiver + 0.24) * 24.5],
		toRiver,
	);
	const iron = metal([0.25, 0.245, 0.255]);
	for (const [half, low, up] of [
		[3, -3, 9],
		[2.65, 9, 18],
		[2.3, 18, 26],
	] as const) {
		board(out, tower, [-half, low, -half], [half, up, half], iron, {
			laid: true,
			but: "d",
		});
		for (const s of [-1, 1])
			for (const t of [-1, 1])
				board(
					out,
					tower,
					[s * half - 0.25, low, t * half - 0.25],
					[s * half + 0.25, up + 0.3, t * half + 0.25],
					iron,
					{ but: "d" },
				);
		board(
			out,
			tower,
			[-half - 0.3, up - 0.5, -half - 0.3],
			[half + 0.3, up, half + 0.3],
			iron,
			{},
		);
		board(
			out,
			tower,
			[-0.35, up - 5, half],
			[0.35, up - 3, half + 0.03],
			burning,
			{},
		);
	}
	for (const s of [-1, 1])
		for (const t of [-1, 0, 1])
			board(
				out,
				tower,
				[s * 2.2 - 0.3, 26, t * 2 - 0.3],
				[s * 2.2 + 0.3, 27.4, t * 2 + 0.3],
				iron,
				{ but: "d" },
			);
	for (const [r, high] of rings.slice(0, 2)) {
		const door = within(
			f,
			[Math.sin(toRiver) * r, 0, Math.cos(toRiver) * r],
			toRiver,
		);
		for (const s of [-1, 1]) {
			board(
				out,
				door,
				[s * 3.1 - 0.7, -3, -1],
				[s * 3.1 + 0.7, high + 1.2, 1],
				smoothStone(black),
				{ but: "d" },
			);
			board(
				out,
				door,
				[s * 1.2 - 1.2, 0, -0.15],
				[s * 1.2 + 1.2, high - 0.8, 0.15],
				metal([0.42, 0.36, 0.27]),
				{ but: "d" },
			);
			for (let k = 0; k < 4; k++)
				board(
					out,
					door,
					[s * 1.2 - 0.85, 0.5 + (k * (high - 1.6)) / 4, 0.15],
					[s * 1.2 + 0.85, 0.2 + ((k + 0.85) * (high - 1.6)) / 4, 0.24],
					metal([0.47, 0.4, 0.3]),
					{ but: "d" },
				);
		}
		board(
			out,
			door,
			[-3.9, high - 0.8, -1],
			[3.9, high + 0.6, 1],
			smoothStone(black),
			{},
		);
	}
}
/** A lid of darkness in the innermost ring: nobody has seen how deep it is. */
export function pit(yard: Yard) {
	const { x, z, top } = tartarus;
	const f = within(HOME, [x, top + 0.4, z]);
	const of: Of = { stuff: "dark", tint: [0.02, 0.02, 0.025] };
	const middle = corner(yard.out, f, [0, 0, 0], [0, 1, 0], of, [0, 0]);
	const ring = Array.from({ length: 24 }, (_, k): P => [
		Math.sin((k / 24) * 2 * Math.PI) * 13.4,
		Math.cos((k / 24) * 2 * Math.PI) * 13.4,
	]).map(([a, b]) => corner(yard.out, f, [a, 0, b], [0, 1, 0], of, [a, b]));
	ring.forEach((own, k) =>
		yard.out.index.push(middle, own, ring[(k + 1) % 24]!),
	);
}
