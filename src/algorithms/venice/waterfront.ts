import {
	bar,
	board,
	frame,
	quad,
	sheet,
	turned,
	within,
	type Frame,
	type Of,
	type P,
} from "../house/pieces";
import type { V } from "../vector";
import {
	batch,
	bent,
	brick,
	bronze,
	iron,
	limestone,
	oak,
	prop,
	stone,
	timber,
	type Batch,
} from "./kit";
import {
	count,
	deck,
	paving,
	riser,
	tread,
	under,
	type Mooring,
	type Span,
	type Venice,
	type DistrictPlan,
} from "./plan";

function ponte(b: Batch, s: Span) {
	const out = b.shape,
		f = frame([s.x, 0, s.z], s.across ? 0 : -Math.PI / 2);
	const { half, flat, end } = s,
		w = s.width / 2,
		crown = deck(s, 0);
	const n = 2 * Math.ceil(half / 0.434) + 1;
	const arch = Array.from({ length: n + 1 }, (_, j): P => {
		const x = half * ((2 * j) / n - 1);
		return [x, under(s, x)];
	});
	for (let i = 0; i < n; i++) {
		const [x, y] = arch[i]!,
			[u, h] = arch[i + 1]!;
		quad(
			out,
			f,
			[
				[x, y, -w],
				[u, h, -w],
				[u, h, w],
				[x, y, w],
			],
			brick,
			{ open: [0.63, 0.63, 0.63, 0.63] },
		);
	}
	const line = (x: number) =>
		crown - riser * Math.max(0, (Math.abs(x) - flat) / tread);
	board(
		out,
		f,
		[-flat, crown - 0.21, -w - 0.048],
		[flat, crown, w + 0.048],
		stone,
	);
	for (const sign of [-1, 1]) {
		const side = within(f, [0, 0, 0], sign === 1 ? 0 : Math.PI);
		const edge = within(side, [0, 0, w]);
		sheet(
			out,
			edge,
			[
				[-end, -1],
				[-half, -1],
				...arch,
				[half, -1],
				[end, -1],
				[end, line(end) - 0.17],
				[flat, crown - 0.17],
				[-flat, crown - 0.17],
				[-end, line(end) - 0.17],
			],
			[],
			0,
			brick,
		);
		for (let i = 0; i < n; i++) {
			const [x, y] = arch[i]!,
				[u, h] = arch[i + 1]!;
			const key = i === (n - 1) / 2;
			const d = key ? 0.252 : 0.176,
				k = key ? 0.16 : 0.093;
			const a = x - (0.086 * x) / half,
				c = u - (0.086 * u) / half;
			quad(
				out,
				edge,
				[
					[x, y, -0.01],
					[u, h, -0.01],
					[u, h, k],
					[x, y, k],
				],
				limestone,
			);
			quad(
				out,
				edge,
				[
					[x + 0.006, y, k],
					[u - 0.006, h, k],
					[c - 0.006, h + d, k],
					[a + 0.006, y + d, k],
				],
				key ? limestone : stone,
			);
			quad(
				out,
				edge,
				[
					[a, y + d, k],
					[c, h + d, k],
					[c, h + d, 0],
					[a, y + d, 0],
				],
				limestone,
			);
		}
		for (let j = 0; j < count - 1; j++) {
			const x = flat + j * tread,
				y = deck(s, x + tread / 2);
			board(
				out,
				side,
				[x, y - 0.19, -w - 0.048],
				[x + tread, y, w + 0.048],
				stone,
			);
			board(
				out,
				side,
				[x, y - 0.059, -w - 0.066],
				[x + tread, y, w + 0.066],
				limestone,
			);
		}
		// A continuous handrail, with each iron upright seated in a tread.
		const z = w - 0.116;
		const at = (x: number, h: number): V => [x, line(x) + h, z];
		for (const h of [0.144, 0.25, 0.887, 0.97]) {
			const d = h > 0.94 ? 0.079 : 0.036;
			for (const [a, c] of [
				[-end, -flat],
				[-flat, flat],
				[flat, end],
			] as const)
				bar(out, side, at(a, h), at(c, h), d * 1.22, d, iron);
		}
		const rail = (a: number, c: number, k: number) => {
			for (let j = 0; j < k; j++) {
				const x = a + ((c - a) * (j + 0.5)) / k;
				const y = deck(s, x);
				board(
					out,
					side,
					[x - 0.019, y - 0.04, z - 0.019],
					[x + 0.019, line(x) + 0.94, z + 0.019],
					iron,
				);
				if (j % 2 === 0) {
					for (const dx of [-0.098, 0.098]) {
						bar(out, side, at(x, 0.274), at(x + dx, 0.544), 0.021, 0.024, iron);
						bar(out, side, at(x + dx, 0.544), at(x, 0.868), 0.021, 0.024, iron);
					}
					turned(
						out,
						side,
						at(x, 0.56),
						[
							[0.049, -0.064],
							[0.063, 0],
							[0.042, 0.072],
						],
						bronze,
						8,
					);
				}
			}
		};
		rail(-end, -flat, 26);
		rail(-flat, flat, Math.floor(10 * flat));
		rail(flat, end, 26);
		for (const x of [-end + 0.18, -flat + 0.15, flat - 0.15, end - 0.18]) {
			const y = deck(s, x);
			board(
				out,
				side,
				[x - 0.127, y, z - 0.136],
				[x + 0.127, y + 0.96, z + 0.136],
				stone,
			);
			turned(
				out,
				side,
				[x, y + 0.96, z],
				[
					[0.203, 0],
					[0.203, 0.066],
					[0.096, 0.113],
					[0.123, 0.217],
					[0.081, 0.297],
					[0, 0.33],
				],
				limestone,
				10,
			);
		}
	}
}
const tar: Of = { stuff: "paint", tint: [0.088, 0.083, 0.092] };
const brass: Of = { stuff: "iron", tint: [0.82, 0.601, 0.27] };
const velvet: Of = { stuff: "cloth", tint: [0.545, 0.112, 0.115] };
const steel: Of = { stuff: "iron", tint: [0.792, 0.793, 0.728] };
function gondola(b: Batch, f: Frame) {
	const out = b.shape;
	const station = (t: number, s: number) => {
		const bow = 0.181 * (1 - t * t),
			w = 0.017 + 0.695 * (1 - t * t) ** 0.85;
		const up = t ** 4;
		const keel: V = [bow + s * w * 0.61, -0.16 + 0.87 * up, 5.515 * t];
		const lip: V = [bow + s * w, 0.38 + 0.614 * up, 5.515 * t];
		const sole: V = [bow + s * w * 0.76, 0.102 + 0.69 * up, 5.515 * t];
		return { keel, lip, sole };
	};
	for (const side of [-1, 1]) {
		for (let i = -20; i < 20; i++) {
			const a = station(i / 20, side),
				c = station((i + 1) / 20, side);
			const left = station(i / 20, 0),
				right = station((i + 1) / 20, 0);
			const plank = (v: [V, V, V, V], of: Of) => {
				quad(out, f, v, of);
				quad(out, f, [v[3], v[2], v[1], v[0]], of);
			};
			plank([a.keel, c.keel, c.lip, a.lip], tar);
			plank([a.sole, c.sole, right.sole, left.sole], oak);
			if (i >= 10 || i < -10) plank([a.lip, c.lip, right.lip, left.lip], tar);
			bar(out, f, a.lip, c.lip, 0.055, 0.054, tar);
			bar(
				out,
				f,
				[a.lip[0], a.lip[1] + 0.029, a.lip[2]],
				[c.lip[0], c.lip[1] + 0.029, c.lip[2]],
				0.03,
				0.017,
				brass,
			);
			if (i % 3 === 0) bar(out, f, a.sole, a.lip, 0.062, 0.065, tar, [0, 0, 1]);
		}
		for (const z of [-1.31, 0.99]) {
			const x = side * 0.469 + 0.173;
			turned(
				out,
				f,
				[x, 0.176, z],
				[
					[0.06, 0],
					[0.068, 0.39],
					[0.035, 0.44],
					[0.077, 0.5],
					[0, 0.59],
				],
				brass,
				9,
			);
		}
	}
	for (const z of [-1.38, 0.93]) {
		board(out, f, [-0.343, 0.16, z - 0.25], [0.698, 0.288, z + 0.25], tar);
		board(out, f, [-0.318, 0.288, z - 0.24], [0.674, 0.405, z + 0.24], velvet);
		board(out, f, [-0.318, 0.405, z - 0.26], [0.674, 0.769, z - 0.175], velvet);
		for (let i = 0; i < 8; i++) {
			const x = -0.28 + i * 0.129;
			board(out, f, [x, 0.557, z - 0.18], [x + 0.019, 0.581, z - 0.16], brass);
		}
		bar(
			out,
			f,
			[-0.335, 0.779, z - 0.19],
			[0.691, 0.779, z - 0.19],
			0.054,
			0.049,
			brass,
		);
	}
	// The comb on the prow and the notches of the forcola at the stern.
	for (const s of [-1, 1]) {
		const g = within(f, [s * 0.022, 0, 5.48], (-s * Math.PI) / 2);
		const profile: P[] = [
			[-0.04, 0.63],
			[0.062, 0.663],
			[0.094, 1.375],
			[0.306, 1.52],
			[0.311, 1.617],
			[0.098, 1.726],
			[-0.213, 1.646],
			[-0.044, 1.517],
		];
		sheet(
			out,
			g,
			profile.map(([x, y]) => [s * x, y]),
			[],
			0,
			steel,
		);
	}
	for (let k = 0; k < 6; k++)
		board(
			out,
			f,
			[-0.022, 0.789 + k * 0.101, 5.5],
			[0.022, 0.836 + k * 0.101, 5.736],
			steel,
		);
	board(out, f, [-0.024, 1.28, 5.268], [0.024, 1.331, 5.538], steel);
	bar(
		out,
		f,
		[0, 0.726, -5.46],
		[0, 1.33, -5.598],
		0.045,
		0.082,
		steel,
		[1, 0, 0],
	);
	bar(
		out,
		f,
		[-0.38, 0.366, -2.79],
		[-0.45, 1.06, -2.68],
		0.076,
		0.088,
		timber,
	);
	bar(
		out,
		f,
		[-0.442, 0.814, -2.72],
		[-0.591, 0.978, -2.66],
		0.059,
		0.066,
		timber,
	);
	bar(out, f, [-0.482, 0.94, -2.664], [-0.427, 0.46, 1.92], 0.047, 0.047, oak);
	bar(out, f, [-0.427, 0.46, 1.92], [-0.247, 0.55, 3.63], 0.137, 0.046, oak);
}
export function touringGondola() {
	const b = batch();
	gondola(b, frame([0, 0, 0], Math.PI));
	return b.shape;
}
function mooring(b: Batch, m: Mooring, tide: number) {
	const f = frame([m.x, 0, m.z], m.turn);
	gondola(b, within(f, [0, tide, 0]));
	const out = b.shape;
	// The post always stands on the bank side, whatever the heading.
	const side =
		Math.abs(m.turn) === Math.PI / 2
			? (m.z > 50 ? -1 : 1) * Math.sign(m.turn)
			: m.x < 0
				? 1
				: Math.sign(Math.cos(m.turn));
	for (const z of [-3.91, 3.91]) {
		const post = within(f, [side * 0.721, 0, z]);
		turned(
			out,
			post,
			[0, 0, 0],
			[
				[0.132, -1],
				[0.12, 2.57],
				[0.127, 2.63],
				[0, 2.63],
			],
			timber,
			12,
		);
		if (m.striped) {
			const red: Of = { stuff: "paint", tint: [0.62, 0.22, 0.17] };
			const stripe = (a: number, y: number): V => [
				0.133 * Math.cos(a),
				y,
				0.133 * Math.sin(a),
			];
			for (let k = 0; k < 24; k++)
				for (let i = 0; i < 12; i++) {
					const a = (i * Math.PI) / 6 - k * 0.58,
						c = a + Math.PI / 6,
						y = 0.36 + k * 0.094;
					quad(
						out,
						post,
						[
							stripe(a, y),
							stripe(a - 0.58, y + 0.094),
							stripe(c - 0.58, y + 0.094),
							stripe(c, y),
						],
						i < 6 ? limestone : red,
					);
				}
			turned(
				out,
				post,
				[0, 2.616, 0],
				[
					[0.158, 0],
					[0.166, 0.085],
					[0.061, 0.145],
					[0.102, 0.235],
					[0, 0.36],
				],
				brass,
				12,
			);
		}
		for (let k = 0; k < 4; k++)
			turned(
				out,
				post,
				[0, 0.78 + k * 0.032, 0],
				[
					[0.137, 0],
					[0.147, 0.015],
					[0.137, 0.03],
				],
				oak,
				12,
			);
		const slack: V = [side * 0.673, 0.41 + tide * 0.48, z * 0.941];
		bar(out, f, [side * 0.721, 0.81, z], slack, 0.029, 0.027, oak);
		bar(out, f, slack, [side * 0.56, 0.43 + tide, z * 0.84], 0.029, 0.027, oak);
	}
}
/** Linen dries between the upper windows. Give the line a sag and each sheet its own folds. */
function laundry(b: Batch, t: Venice) {
	const o = b.shape,
		w = t.values.lane;
	const fabrics: Of[] = [
		{ stuff: "cloth", tint: [0.91, 0.854, 0.75] },
		{ stuff: "cloth", tint: [0.43, 0.56, 0.63] },
		{ stuff: "cloth", tint: [0.675, 0.322, 0.235] },
	];
	for (const [i, z] of [4.14, -5.41, -16.72, 15.65].entries()) {
		const f = frame([t.alley, 5.39 + (i % 2) * 0.39, z]);
		const height = (x: number) => (0.96 * x * (x - w)) / (w * w);
		for (let k = 0; k < 16; k++) {
			const x = (k * w) / 16,
				u = ((k + 1) * w) / 16;
			bar(o, f, [x, height(x), 0], [u, height(u), 0], 0.016, 0.018, timber);
		}
		for (let j = 0; j < 3; j++) {
			const x = w * (0.084 + 0.299 * j),
				wide = 0.24 * w,
				h = j === 0 ? 0.656 : j === 1 ? 1.13 : 0.879;
			const at = (u: number, y: number): V => [
				x + wide * u,
				height(x + wide * u) - y * h,
				0.065 * y * y + 0.034 * Math.sin(16 * u + i * 0.3) * (0.51 + y),
			];
			const cloth = fabrics[(j + i) % 3]!;
			for (let k = 0; k < 12; k++) {
				const a = k / 12,
					c = (k + 1) / 12;
				const draw = (lower: number, upper: number, of: Of) => {
					const l = at(a, lower),
						r = at(c, lower),
						p = at(c, upper),
						q = at(a, upper);
					quad(o, f, [l, r, p, q], of);
					quad(o, f, [q, p, r, l], of);
				};
				draw(1, 0.95, cloth);
				draw(0.95, 0.924, fabrics[j === i % 3 ? 1 : 0]!);
				draw(0.924, 0, cloth);
			}
			for (const u of [0.087, 0.91]) {
				const [a, y, c] = at(u, 0);
				board(
					o,
					f,
					[a - 0.015, y - 0.06, c - 0.026],
					[a + 0.015, y + 0.045, c + 0.026],
					oak,
				);
			}
		}
	}
}
export function waterfront(t: Venice | DistrictPlan) {
	const b = batch(),
		o = b.shape,
		f = frame([0, 0, 0]);
	for (const q of t.islands) {
		const cuts = [
			q.z0,
			...(t.section ? [-20, 20] : [-65, -30, 7, 44]).filter(
				(z) => z > q.z0 && z < q.z1,
			),
			q.z1,
		];
		for (let j = 1; j < cuts.length; j++) {
			const a = cuts[j - 1]!,
				z = cuts[j]!;
			board(o, f, [q.x0, -1.45, a], [q.x1, paving - 0.153, z], brick, {
				laid: true,
			});
			board(o, f, [q.x0, paving - 0.153, a], [q.x1, paving, z], {
				stuff: "paving",
				seed: 204,
				tint: [0.634, 0.59, 0.521],
			});
		}
		for (const x of [q.x0, q.x1])
			for (let j = 1; j < cuts.length; j++)
				board(
					o,
					f,
					[x - 0.016, paving - 0.221, cuts[j - 1]!],
					[x + 0.016, paving + 0.012, cuts[j]!],
					stone,
				);
	}
	if (t.well) {
		const plaza = frame([t.well[0], paving, t.well[1]]);
		turned(
			o,
			plaza,
			[0, 0, 0],
			[
				[1.2, 0],
				[1.2, 0.073],
				[1.07, 0.116],
				[1.07, 0.159],
				[0, 0.159],
			],
			stone,
			8,
		);
		prop(b, plaza, "well", [0, 0.16, 0]);
		for (let k = 0; k < 4; k++) {
			const g = within(plaza, [0, 0, 0], (k * Math.PI) / 2);
			board(o, g, [-4.24, -0.033, 4.11], [4.11, 0.007, 4.24], limestone);
			prop(b, g, "rosette", [0, -0.019, 3.37], 0.58);
		}
	}
	if ("pier" in t) {
		const landing = frame([-t.r, paving, t.pier], Math.PI / 2);
		const half = t.values.lane / 2;
		for (let i = 0; i < 7; i++)
			board(
				o,
				landing,
				[-half, -1.26, i * 0.27],
				[half, -0.149 * (i + 1), i * 0.27 + 0.273],
				stone,
			);
		for (const x of [-half, half])
			turned(
				o,
				landing,
				[x, 0, 1.42],
				[
					[0.12, -1.45],
					[0.103, 0.67],
					[0, 0.69],
				],
				timber,
				12,
			);
		laundry(b, t);
	}

	for (const s of t.bridges) ponte(b, s);
	for (const m of t.moorings) mooring(b, m, t.values.tide);
	return bent(t, b);
}
