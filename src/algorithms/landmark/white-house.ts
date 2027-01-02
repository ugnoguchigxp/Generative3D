/** The Executive Residence. The North Lawn lies a storey above the south side. */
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
import { swept, oblong } from "../house/swept";
import type { V } from "../vector";
import { footOf, headOf, orderOf, shaft } from "./columns";
import {
	HOME,
	lid,
	oblongOf,
	pierced,
	seedOf,
	sidesOf,
	steps,
	walls,
	type Work,
	type Opening,
} from "./kit";
import { residence, scaled } from "./washington";

const { wide, deep, extent, north, porch } = residence;
const radius = (extent - deep) / 2;
const plaster: Of = { stuff: "plaster", tint: [0.91, 0.89, 0.836] };
const chalk: Of = { stuff: "paint", tint: [0.974, 0.965, 0.93] };
const base: Of = { stuff: "ashlar", tint: [0.81, 0.79, 0.742] };
const coping: Of = { stuff: "concrete", tint: [0.835, 0.827, 0.782] };
const iron: Of = { stuff: "iron", tint: [0.19, 0.225, 0.242] };
const lead: Of = { stuff: "iron", tint: [0.365, 0.389, 0.402] };
const beam = 14.08;
const at = (angle: number, r: number): P => [
	Math.sin(angle) * r,
	Math.cos(angle) * r,
];

function ionic(work: Work, f: Frame) {
	const { detail, out } = work;
	const order = orderOf.ionic,
		d = (beam - porch) / order.high;
	const top = beam - porch - d * order.head;
	if (!detail) {
		turned(
			out,
			f,
			[0, 0, 0],
			[
				[0.71, 0],
				[0.71, 0.38],
				[d / 2, 0.53],
				[d * 0.42, top],
				[0.74, top + 0.18],
				[0.74, beam - porch],
			],
			chalk,
			10,
		);
		return;
	}
	footOf(work, f, d, chalk);
	shaft(
		work,
		f,
		[d * order.foot, top],
		[d, d * order.thin],
		detail > 1 ? order.flutes : 0,
		chalk,
	);
	headOf(
		work,
		within(f, [0, top, 0]),
		"ionic",
		d * order.thin,
		d * order.head,
		chalk,
	);
}

/** North and south lintels alternate shallow arcs and triangles, sharing the same horizontal ledge. */
function hood({ out, detail }: Work, f: Frame, round: boolean) {
	board(out, f, [-1.335, 0, -0.03], [1.335, 0.148, 0.325], chalk);
	if (!detail) return;
	const n = round ? 10 : 2;
	const path = Array.from({ length: n + 1 }, (_, i): V => {
		const t = (2 * i) / n - 1;
		return [
			t * 1.34,
			0.16 + (round ? 0.42 * (1 - t * t) : 0.657 * (1 - Math.abs(t))),
			0.205,
		];
	});
	sheet(
		out,
		f,
		[
			[-1.34, 0.112],
			[1.34, 0.112],
			...path.toReversed().map(([x, y]): P => [x, y]),
		],
		[],
		0.119,
		plaster,
	);
	swept(out, f, path, oblong(0.35, 0.125), chalk, { ends: true });
	for (const s of [-1, 1])
		board(
			out,
			f,
			[s * 1.047 - 0.102, -0.324, 0.038],
			[s * 1.047 + 0.102, 0, 0.25],
			chalk,
		);
}

function front(
	work: Work,
	f: Frame,
	length: number,
	count: number,
	south = false,
	northFace = false,
	bow = false,
) {
	const { out, detail } = work;
	const pitch = length / count,
		openings: Opening[] = [];
	for (let j = 0; j < count; j++) {
		const x = (j + 0.5 - count / 2) * pitch;
		if (south && Math.abs(x) < 7) continue;
		const central = Math.abs(x) < 0.01 && (northFace || bow);
		for (const [index, [foot, h]] of (
			[
				[0.48, 2.32],
				[4.06, 3.83],
				[9.87, 3.28],
				[16.69, 1.39],
			] as const
		).entries()) {
			if (index === 0 && northFace) continue;
			const door = central && (index === 1 || (bow && index === 2));
			const y = door ? (index === 1 ? porch : 9.06) : foot;
			const w = door ? 2.31 : index === 3 ? 1.45 : 1.79;
			const high = h + foot - y;
			const of: Opening = {
				x,
				y,
				wide: w,
				high,
				head: door || index === 0 ? "round" : "flat",
				deep: detail ? 0.29 : 0.125,
				fill: "glass",
				...(detail && { round: { ...chalk, wide: 0.142, out: 0.096 } }),
			};
			openings.push(of);
			if (index === 1 && !door)
				hood(work, within(f, [x, y + high + 0.14, 0]), j % 2 === 1);
			if (!detail) continue;
			board(
				out,
				f,
				[x - w * 0.5 - 0.197, y - 0.139, -0.19],
				[x + w * 0.5 + 0.197, y, 0.228],
				coping,
				{ but: "b" },
			);
			const z = -of.deep + 0.012;
			const top = high - (of.head === "round" ? w / 2 : 0);
			for (const d of detail === 2 && index !== 3 ? [-1 / 6, 1 / 6] : [0]) {
				const u = x + d * w;
				board(
					out,
					f,
					[u - 0.031, y, z],
					[u + 0.031, y + top, z + 0.054],
					chalk,
					{ but: "bdt" },
				);
			}
			const rows = index === 3 ? 2 : detail === 2 ? 6 : 2;
			for (let i = 1; i <= rows; i++) {
				if (i === rows && of.head === "flat") continue;
				const mid = y + (top * i) / rows;
				const r = i === rows / 2 ? 0.052 : 0.023;
				board(
					out,
					f,
					[x - w / 2, mid - r, z],
					[x + w / 2, mid + r, z + 0.062],
					chalk,
					{ but: "blr" },
				);
			}
			if (door)
				for (const d of [-1, 1])
					board(
						out,
						f,
						[x + d * 0.113 - 0.027, y + 0.92, z],
						[x + d * 0.113 + 0.027, y + 1.42, z + 0.15],
						iron,
					);
		}
	}
	pierced(
		work,
		f,
		oblongOf(-length / 2, length / 2, 0, 18.47),
		openings,
		plaster,
	);
	for (const [y, h, d] of [
		[0.024, 0.36, 0.16],
		[3.19, 0.24, 0.2],
		[8.96, 0.149, 0.12],
		[13.83, 0.21, 0.129],
		[14.32, 0.52, 0.17],
		[15.19, 0.22, 0.29],
		[15.49, 0.32, 0.53],
		[16.28, 0.12, 0.16],
		[18.35, 0.18, 0.24],
	] as const)
		board(
			out,
			f,
			[-length / 2 - d, y, -0.28],
			[length / 2 + d, y + h, d],
			y === 14.32 ? coping : chalk,
			{ but: "b" },
		);
	if (detail) {
		for (let i = 0; i <= count; i++) {
			const x = Math.max(
				0.42 - length / 2,
				Math.min(length / 2 - 0.42, (i - count / 2) * pitch),
			);
			if (south && Math.abs(x) < 7) continue;
			board(
				out,
				f,
				[x - 0.37, 3.42, -0.032],
				[x + 0.37, beam, 0.106],
				plaster,
				{ but: "b" },
			);
			for (const y of [3.52, 13.59, 13.92])
				board(
					out,
					f,
					[x - 0.471, y, -0.04],
					[x + 0.471, y + 0.155, 0.208],
					chalk,
					{ but: "b" },
				);
		}
		if (detail === 2)
			for (let u = 0.18; u < length; u += 0.43) {
				const x = u - length / 2;
				board(
					out,
					f,
					[x - 0.118, 15.374, 0.047],
					[x + 0.118, 15.507, 0.405],
					chalk,
					{ but: "bt" },
				);
			}
	}
}

function balusters({ out, detail }: Work, f: Frame, length: number) {
	board(out, f, [-length / 2, 0, -0.194], [length / 2, 0.164, 0.194], coping);
	board(out, f, [-length / 2, 0.909, -0.192], [length / 2, 1.06, 0.192], chalk);
	const n = Math.max(1, Math.round(length / (detail ? 0.403 : 0.926)));
	for (let j = 0; j < n; j++) {
		const x = ((j + 0.5) / n - 0.5) * length;
		if (detail === 2 && j % 8)
			turned(
				out,
				f,
				[x, 0.16, 0],
				[
					[0.105, 0],
					[0.105, 0.094],
					[0.074, 0.152],
					[0.128, 0.317],
					[0.057, 0.585],
					[0.089, 0.66],
					[0.094, 0.754],
				],
				chalk,
				6,
			);
		else
			board(
				out,
				f,
				[x - 0.122, 0.16, -0.123],
				[x + 0.122, 0.918, 0.123],
				chalk,
				{ but: "td" },
			);
	}
}

function northPorch(work: Work, f: Frame) {
	const { out, detail } = work;
	const w = 8.4;
	const apron = radius - 1.02;
	board(out, f, [-w, 0, -0.1], [w, porch, apron], base);
	steps(
		out,
		within(f, [0, north, apron]),
		[-w, w],
		porch - north,
		{ tread: (radius - apron) / 2 },
		coping,
	);
	for (const x of [-7.23, -2.41, 2.41, 7.23])
		ionic(work, within(f, [x, porch, 7.92]));
	for (const x of [-7.23, 7.23]) ionic(work, within(f, [x, porch, 3.25]));
	for (const [y, h, d] of [
		[beam, 0.286, 0.06],
		[beam + 0.286, 0.85, 0],
		[15.216, 0.198, 0.194],
		[15.414, 0.378, 0.36],
	] as const)
		board(
			out,
			f,
			[-w - d, y, 0],
			[w + d, y + h, apron + d],
			y > 15 ? chalk : plaster,
		);
	const end = within(f, [0, 15.79, apron]);
	sheet(
		out,
		end,
		[
			[-w, 0],
			[w, 0],
			[0, 3.18],
		],
		[],
		0.016,
		plaster,
	);
	for (const s of [-1, 1]) {
		const x = s * (w + 0.305);
		bar(out, end, [x, 0, 0.205], [0, 3.203, 0.205], 0.67, 0.267, chalk);
		const l = Math.min(0, x),
			r = Math.max(0, x);
		const height = (u: number) => 3.26 * (1 - Math.abs(u / x));
		quad(
			out,
			end,
			[
				[l, height(l), 0.08],
				[r, height(r), 0.08],
				[r, height(r), -apron],
				[l, height(l), -apron],
			],
			lead,
		);
		if (detail)
			for (let j = 0; j < 17; j++) {
				const u = (x * (j + 0.5)) / 17;
				board(
					out,
					end,
					[u - 0.098, height(u) - 0.328, 0.01],
					[u + 0.098, height(u) - 0.138, 0.318],
					chalk,
				);
			}
	}
	if (detail) {
		turned(
			out,
			f,
			[0, 12.52, 4.8],
			[
				[0.17, 0],
				[0.53, 0.47],
				[0.43, 1.072],
				[0.09, 1.18],
				[0.05, 1.56],
			],
			iron,
		);
		turned(
			out,
			f,
			[0, 12.76, 4.8],
			[
				[0.195, 0],
				[0.54, 0.26],
				[0.45, 0.77],
			],
			{ stuff: "lamp", tint: [0.96, 0.86, 0.63] },
		);
	}
}

function southPorch(work: Work, f: Frame) {
	const { out, detail } = work,
		n = detail ? 40 : 20;
	const arc = (r: number) =>
		Array.from({ length: n + 1 }, (_, i) => at(Math.PI * (i / n - 0.5), r));
	const plate = (r: number, lo: number, hi: number, of: Of) => {
		const ring = arc(r);
		walls(out, f, ring, lo, ring, hi, of);
		lid(out, f, ring, hi, of);
		lid(out, f, ring, lo, of, false);
	};
	// Facets on the bow share the same end points, so each window is recessed along its own normal.
	const count = 5,
		half = Math.PI / (count * 2);
	for (let j = -2; j <= 2; j++) {
		const a = j * 2 * half,
			[x, z] = at(a, 6.76 * Math.cos(half));
		front(
			work,
			within(f, [x, 0, z], a),
			2 * 6.76 * Math.sin(half),
			1,
			false,
			false,
			j === 0,
		);
	}
	lid(
		out,
		f,
		Array.from({ length: 6 }, (_, i) => at((i - 2.5) * half * 2, 6.76)),
		18.47,
		lead,
	);
	plate(radius - 0.18, 3.02, porch, coping);
	plate(radius - 0.31, 8.72, 9.06, chalk);
	plate(radius - 0.31, beam, 15.3, plaster);
	plate(radius, 15.3, 15.82, chalk);
	for (let i = 0; i < 6; i++) {
		const a = ((i - 2.5) * Math.PI) / 6;
		const [x, z] = at(a, radius - 1.02);
		const p = within(f, [x, 0, z], a);
		board(out, p, [-0.864, 0, -0.752], [0.864, 3.055, 0.752], base);
		ionic(work, within(p, [0, porch, 0]));
	}
	const rail = (r: number, y: number) => {
		for (let i = 0; i < n; i++) {
			const a = ((i + 0.5) / n - 0.5) * Math.PI,
				[x, z] = at(a, r * Math.cos(Math.PI / (2 * n)));
			balusters(
				work,
				within(f, [x, y, z], a),
				2 * r * Math.sin(Math.PI / (2 * n)) + 0.014,
			);
		}
	};
	rail(radius - 0.54, 9.06);
	rail(radius - 0.26, 15.82);
	for (const s of [-1, 1]) {
		// The two flights turn outwards from the sides of the portico.
		const count = 21,
			inner = 8.94,
			outer = 11.35;
		const anchor = within(f, [(s * (inner + outer)) / 2, 0, 0]);
		board(
			out,
			anchor,
			[s > 0 ? -1.48 : -1.206, 0, 2.48],
			[s > 0 ? 1.206 : 1.48, porch - 0.002, 4.28],
			base,
		);
		const edge = (j: number, r: number, y: number): V => {
			const a = (j / count) * 1.16;
			return [s * (r + 6.17 * (1 - Math.cos(a))), y, 4.28 + 6.17 * Math.sin(a)];
		};
		for (let j = 0; j < count; j++) {
			const y = porch * (1 - j / count);
			const l = s < 0 ? outer : inner,
				r = s < 0 ? inner : outer;
			const low = [
				edge(j + 1, l, 0),
				edge(j + 1, r, 0),
				edge(j, r, 0),
				edge(j, l, 0),
			].map(([x, , z]): P => [x, z]);
			walls(out, f, low, 0, low, y, base);
			lid(out, f, low, y, coping);
			for (const d of [inner + 0.102, outer - 0.102]) {
				const [x, , z] = edge(j, d, y);
				if (detail || j % 2 === 0)
					board(
						out,
						f,
						[x - 0.086, Math.max(0, y - 0.176), z - 0.09],
						[x + 0.086, y + 0.857, z + 0.09],
						chalk,
					);
				bar(
					out,
					f,
					[x, y + 0.88, z],
					edge(j + 1, d, y + 0.88 - porch / count),
					0.203,
					0.137,
					chalk,
				);
			}
		}
	}
}

export const whiteHouse = scaled((work) => {
	const { out, detail, chance } = work;
	const faces = sidesOf(HOME, [0, 0], wide, deep);
	for (const [i, { own, wide: span }] of faces.entries()) {
		front(work, own, span, i % 2 ? 5 : 11, i === 2, i === 0);
		const edge = within(own, [0, 18.53, -0.33]);
		balusters(work, edge, span);
	}
	board(out, HOME, [-wide / 2, 18.34, -deep / 2], [wide / 2, 18.5, deep / 2], {
		...lead,
		seed: seedOf(chance),
	});
	const top = [
		[-wide / 2, deep / 2],
		[wide / 2, deep / 2],
		[wide / 2, -deep / 2],
		[-wide / 2, -deep / 2],
	] as const;
	const crown = top.map(([x, z]): P => [x * 0.62, z * 0.31]);
	walls(out, HOME, top, 18.5, crown, 20.035, lead);
	lid(out, HOME, crown, 20.035, lead);
	for (const side of [-1, 1])
		for (const x of [-20, -10, 10, 20]) {
			const g = frame([x, 18.49, side * 8.26]);
			board(out, g, [-0.91, 0, -0.606], [0.91, 2.47, 0.606], plaster);
			board(out, g, [-1, 2.444, -0.72], [1, 2.715, 0.72], chalk);
			if (detail)
				for (const u of [-0.45, 0, 0.45])
					turned(
						out,
						g,
						[u, 2.71, 0],
						[
							[0.176, 0],
							[0.176, 0.26],
							[0, 0.26],
						],
						iron,
						8,
					);
		}
	northPorch(work, faces[0].own);
	southPorch(work, faces[2].own);
});
