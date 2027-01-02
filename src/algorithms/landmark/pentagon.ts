/** One set of parallel offsets, from the limestone facade down to the lawn. */
import {
	board,
	frame,
	quad,
	within,
	type Frame,
	type Of,
} from "../house/pieces";
import {
	oblongOf,
	pierced,
	seedOf,
	steps,
	type Work,
	type Opening,
} from "./kit";
import { halfAngle, pentagonPlan as plan, scaled } from "./washington";

const slope = Math.tan(halfAngle);
const stone: Of = { stuff: "ashlar", tint: [0.785, 0.745, 0.661] };
const sill: Of = { stuff: "concrete", tint: [0.865, 0.817, 0.736] };
const coping: Of = { stuff: "iron", tint: [0.415, 0.447, 0.446] };
const framePaint: Of = { stuff: "iron", tint: [0.298, 0.309, 0.302] };
const shingle: Of = { stuff: "slate", tint: [0.328, 0.357, 0.389] };
const felt: Of = { stuff: "concrete", tint: [0.6, 0.604, 0.586] };
const height = plan.roof;
const floors = 5,
	foot = 0.48,
	storey = (height - foot - 0.72) / floors;

/** Walls in the light courts have the same five storeys as the outer facade. Scale the grain
 * to the bay count using the cell size of the shared facade material. */
function windows({ out, chance }: Work, f: Frame, length: number, n: number) {
	let seed = seedOf(chance);
	while ((seed * 0.73) % 1 >= 0.55) seed = seed === 255 ? 0 : seed + 1;
	const w = n * (1.9 + 0.8 * ((seed * 0.21) % 1)),
		h = floors * (3.1 + 0.5 * ((seed * 0.47) % 1));
	const x = length / 2;
	const k = out.grain.length;
	quad(
		out,
		f,
		[
			[-x, foot, 0],
			[x, foot, 0],
			[x, foot + storey * floors, 0],
			[-x, foot + storey * floors, 0],
		],
		{ stuff: "facade", seed, tint: [0.724, 0.707, 0.667] },
	);
	out.grain.splice(k, 8, 0, 0, w, 0, w, h, 0, h);
}

function elevation(work: Work, f: Frame, length: number, outer: boolean) {
	const { out, detail } = work,
		x = length / 2;
	const n = Math.round(length / 3.42),
		pitch = length / n;
	board(out, f, [-x, 0, -0.32], [x, foot, 0.054], coping, { but: "bd" });
	board(out, f, [-x, height - 0.72, -0.3], [x, height, 0.19], stone, {
		but: "b",
	});
	if (!detail || !outer) windows(work, f, length, n);
	else {
		for (let i = 0; i < floors; i++) {
			const y = foot + i * storey;
			const row: Opening[] = [];
			for (let j = 0; j < n; j++) {
				const u = (j + 0.5) * pitch - x,
					r = pitch * 0.321;
				row.push({
					x: u,
					y: y + 0.66,
					wide: 2 * r,
					high: 2.29,
					deep: 0.237,
					fill: "glass",
					head: "flat",
				});
				if (detail === 2) {
					board(
						out,
						f,
						[u - r - 0.106, y + 0.549, -0.03],
						[u + r + 0.106, y + 0.661, 0.135],
						sill,
						{ but: "bdlr" },
					);
					board(
						out,
						f,
						[u - 0.046, y + 0.66, -0.239],
						[u + 0.046, y + 2.95, -0.134],
						framePaint,
						{ but: "btd" },
					);
					board(
						out,
						f,
						[u - r, y + 2.235, -0.234],
						[u + r, y + 2.31, -0.14],
						framePaint,
						{ but: "blr" },
					);
				}
			}
			pierced(work, f, oblongOf(-x, x, y, y + storey), row, stone);
			board(out, f, [-x, y + 0.282, -0.015], [x, y + 0.39, 0.086], sill, {
				but: "b",
			});
		}
	}
	const stride = outer ? 2 : 5;
	if (outer || detail)
		for (let i = stride; i < n; i += stride) {
			const u = i * pitch - x;
			board(
				out,
				f,
				[u - 0.177, 0.3, -0.03],
				[u + 0.177, height - 0.54, 0.147],
				sill,
				{ but: "btd" },
			);
		}
	if (outer) {
		for (const y of [foot, foot + storey, height - 0.46]) {
			board(out, f, [-x, y - 0.136, 0], [x, y + 0.08, 0.313], sill, {
				but: "b",
			});
		}
		for (const s of [-1, 1]) {
			const g = within(f, [s * (x - 0.64), 0, 0]);
			board(out, g, [-0.65, 0, -0.056], [0.65, height, 0.3], stone);
		}
	}
}

/** Raised terrace, metal doors and a wider, columned portico on the two principal fronts. */
function portico(work: Work, f: Frame, face: number) {
	const { out, detail } = work;
	const wide = face < 2;
	const count = wide ? 12 : 6;
	const pitch = wide ? 3.42 : 3.06;
	const x = (count * pitch) / 2,
		d = wide ? 7.4 : 3.46,
		h = wide ? 15.44 : 7.86;
	const base = wide ? 1.36 : 0.68;
	board(out, f, [-x - 1, 0, 0], [x + 1, base, d], stone);
	steps(
		out,
		within(f, [0, 0, d]),
		[-x - 0.29, x + 0.29],
		base,
		{ tread: 0.4 },
		sill,
	);
	board(out, f, [-x - 0.8, base, 0.029], [x + 0.8, h, 0.37], stone);
	for (let j = 0; j <= count; j++) {
		const u = j * pitch - x;
		board(
			out,
			f,
			[u - 0.518, base, d - 1.74],
			[u + 0.518, h - 1, d - 0.68],
			sill,
			{ but: "td" },
		);
		for (const y of [base, h - 1.51])
			board(
				out,
				f,
				[u - 0.638, y, d - 1.855],
				[u + 0.638, y + 0.538, d - 0.566],
				stone,
			);
		if (j === count) continue;
		const middle = u + pitch / 2;
		for (let i = 0; i < (wide ? 3 : 1); i++) {
			const y = base + i * 4.23;
			board(
				out,
				f,
				[middle - 1.14, y, 0.37],
				[middle + 1.14, y + 3.335, 0.469],
				{
					stuff: "glass",
					tint: [0.28, 0.293, 0.294],
					seed: seedOf(work.chance),
				},
			);
			if (detail) {
				board(
					out,
					f,
					[middle - 0.073, y, 0.468],
					[middle + 0.073, y + 3.335, 0.604],
					framePaint,
				);
				board(
					out,
					f,
					[middle - 1.156, y + 2.55, 0.457],
					[middle + 1.156, y + 2.68, 0.561],
					framePaint,
				);
			}
		}
	}
	board(out, f, [-x - 0.85, h - 1, 0.02], [x + 0.85, h, d - 0.25], stone);
	board(out, f, [-x - 0.97, h, -0.05], [x + 0.97, h + 0.267, d], sill);
	if (detail)
		for (let i = -count; i <= count; i++)
			board(
				out,
				f,
				[i * 1.6 - 0.536, h - 0.838, d - 0.251],
				[i * 1.6 + 0.536, h - 0.236, d - 0.218],
				coping,
			);
}

/** The corners of successive roof sections lie on the same radial line. */
function roof(work: Work, f: Frame, d: number, hip: boolean) {
	const { out, chance, detail } = work;
	const section = (a: number, b: number, ya: number, yb: number, of: Of) => {
		const l = a * slope,
			r = b * slope;
		quad(
			out,
			f,
			[
				[-l, ya, a],
				[l, ya, a],
				[r, yb, b],
				[-r, yb, b],
			],
			of,
		);
	};
	const end = d - plan.ring,
		mid = (d + end) / 2;
	const ridge = height + (hip ? 3.04 : 0);
	section(d, mid, height, ridge, hip ? shingle : felt);
	section(mid, end, ridge, height, hip ? shingle : felt);
	if (hip) {
		section(mid + 0.36, mid - 0.36, ridge + 0.046, ridge + 0.046, coping);
		if (detail)
			for (let x = 6 - mid * slope; x < mid * slope - 5; x += 8.35) {
				for (const s of [-1, 1]) {
					const g = within(
						f,
						[x, height + 1.22, mid + 4.63 * s],
						s === 1 ? 0 : Math.PI,
					);
					board(out, g, [-0.89, -0.38, -0.99], [0.89, 1.265, 0.96], sill);
					board(out, g, [-0.734, 0.1, 0.951], [0.734, 0.987, 1.01], framePaint);
					board(out, g, [-1.025, 1.26, -1.02], [1.025, 1.45, 1.08], coping);
				}
			}
	} else {
		for (let s = -1; s <= 1; s += 2) {
			const z = mid + s * (plan.ring / 2 - 0.33),
				half = z * slope - 0.22;
			board(
				out,
				f,
				[-half, height - 0.12, z - 0.162],
				[half, height + 0.42, z + 0.162],
				coping,
			);
		}
		for (let x = 6 - end * slope; x < end * slope - 6; x += 13) {
			const z = mid + (chance() - 0.5) * 8;
			board(
				out,
				f,
				[x - 2.7, height, z - 1.44],
				[x + 2.7, height + 0.836, z + 1.44],
				sill,
			);
			board(
				out,
				f,
				[x - 2.47, height + 0.836, z - 1.29],
				[x + 2.47, height + 0.911, z + 1.29],
				coping,
			);
			if (detail)
				for (const u of [-1, 1])
					board(
						out,
						f,
						[x + u * 1.22 - 0.83, height + 0.91, z - 0.786],
						[x + u * 1.22 + 0.83, height + 1.04, z + 0.786],
						framePaint,
					);
		}
	}
}

export const pentagon = scaled((work) => {
	const { out } = work;
	for (let side = 0; side < 5; side++) {
		const f = frame([0, 0, 0], side * halfAngle * 2);
		for (let i = 0; i < 5; i++) {
			const d = plan.apothem - i * (plan.ring + plan.gap);
			const end = d - plan.ring;
			elevation(work, within(f, [0, 0, d]), 2 * d * slope, i === 0);
			elevation(work, within(f, [0, 0, end], Math.PI), 2 * end * slope, false);
			roof(work, f, d, i === 0 || i === 4);
			if (i)
				for (const s of [-1, 1]) {
					const u = s * (d + plan.gap / 2) * slope * 0.52;
					board(
						out,
						f,
						[u - 5.6, 0, d - 0.035],
						[u + 5.6, height - 0.28, d + plan.gap + 0.035],
						stone,
					);
					board(
						out,
						f,
						[u - 5.88, height - 0.28, d - 0.01],
						[u + 5.88, height + 0.1, d + plan.gap + 0.01],
						felt,
					);
					for (const k of [-1, 1])
						windows(
							work,
							within(f, [u + k * 5.61, 0, d + plan.gap / 2], (k * Math.PI) / 2),
							plan.gap,
							3,
						);
				}
		}
		portico(work, within(f, [0, 0, plan.apothem]), side);
	}
});
