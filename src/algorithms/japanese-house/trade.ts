import {
	cedar,
	wood,
	soot,
	iron,
	lattice,
	lime,
	shadow,
	type Builder,
} from "../edo/build";
import { brass } from "../edo/palace";
import { turned, quad, toned, type Of, type P } from "../house/pieces";
import type { V } from "../vector";
import type { Site } from "./plan";
const cord: Of = { stuff: "straw", tint: [0.694, 0.539, 0.319] };
const indigo: Of = { stuff: "cloth", tint: [0.174, 0.289, 0.337] };
const porcelain: Of = { stuff: "tile", tint: [0.873, 0.892, 0.828], seed: 210 };
const silk: Of = { stuff: "cloth", tint: [0.938, 0.874, 0.693], seed: 211 };

// Two loops of raw silk, pinched under the bindings. The grain runs around the hank.
function hank(b: Builder, tint: number) {
	const thread = { ...silk, tint: toned(silk.tint, tint) };
	function at(j: number, k: number): V {
		const a = (j * Math.PI) / 18,
			t = (k * Math.PI) / 6,
			z = 0.208 * Math.cos(a);
		const r = 0.031 - 0.012 * Math.exp(-(((Math.abs(z) - 0.096) / 0.023) ** 2));
		return [
			Math.sin(a) * (0.042 + r * Math.cos(t)),
			r * Math.sin(t) + 0.014 * Math.sin(2 * a),
			z + r * Math.cos(a) * Math.cos(t),
		];
	}
	for (let i = 0; i < 36; i++)
		for (let j = 0; j < 12; j++)
			quad(
				b.out,
				b.f,
				[at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)],
				thread,
			);
	for (const z of [-0.096, 0.096]) {
		const next = (i: number): V => [
			0.065 * Math.cos((i * Math.PI) / 9),
			0.038 * Math.sin((i * Math.PI) / 9),
			z,
		];
		for (let i = 0; i < 18; i++)
			b.bar(next(i), next(i + 1), 0.009, 0.006, z < 0 ? indigo : cord);
	}
}

function caseOfSilk(b: Builder) {
	b.box(-0.49, 0.49, 0, 0.289, -0.299, 0.299, soot);
	for (const s of [-1, 1]) {
		b.box(s * 0.49 - 0.021, s * 0.49 + 0.021, 0, 0.408, -0.337, 0.337, wood);
		for (let i = 0; i < 4; i++)
			b.box(
				-0.47,
				0.47,
				i * 0.102,
				i * 0.102 + 0.1,
				s * 0.304 - 0.019,
				s * 0.304 + 0.019,
				cedar,
			);
		for (const x of [-0.433, 0.433]) {
			b.box(
				x - 0.027,
				x + 0.027,
				0.01,
				0.405,
				s * 0.329 - 0.008,
				s * 0.329 + 0.008,
				iron,
			);
			for (const h of [0.051, 0.34])
				b.box(
					x - 0.006,
					x + 0.006,
					h,
					h + 0.012,
					s * 0.34 - 0.006,
					s * 0.34 + 0.006,
					brass,
				);
		}
	}
	b.box(-0.51, 0.51, 0.406, 1.04, -0.343, -0.299, wood);
	for (const h of [0.419, 0.969])
		b.box(-0.51, 0.51, h, h + 0.061, -0.345, -0.277, cedar);
	for (const x of [-0.399, 0.399])
		b.box(x - 0.026, x + 0.026, 0.394, 1.042, -0.351, -0.268, iron);
	for (let row = 0; row < 3; row++)
		for (let j = 0; j < 6 - row; j++)
			hank(
				b.here(
					[-0.381 + j * 0.153 + row * 0.0765, 0.327 + 0.071 * row, 0.02],
					0.024 * (j % 2),
				),
				0.91 + 0.045 * ((j + row) % 3),
			);
	b.box(-0.087, 0.087, 0.282, 0.396, 0.324, 0.339, iron);
	b.box(-0.028, 0.028, 0.312, 0.358, 0.338, 0.361, brass);
}

// The same pattern wraps the vessel regardless of the changes in circumference.
function vessel(b: Builder, size: number, wide = false) {
	const profile: P[] = wide
		? [
				[0.081, 0],
				[0.091, 0.019],
				[0.16, 0.063],
				[0.207, 0.14],
				[0.199, 0.146],
				[0.158, 0.084],
				[0.083, 0.041],
				[0.001, 0.04],
			]
		: [
				[0.11, 0],
				[0.111, 0.037],
				[0.147, 0.121],
				[0.19, 0.246],
				[0.191, 0.319],
				[0.167, 0.383],
				[0.091, 0.435],
				[0.09, 0.476],
				[0.104, 0.495],
				[0.104, 0.514],
				[0.088, 0.514],
				[0.084, 0.473],
				[0.075, 0.451],
				[0.123, 0.369],
				[0.001, 0.321],
			];
	const n = 40,
		uv = b.out.grain;
	const start = uv.length;
	turned(
		b.out,
		b.f,
		[0, 0, 0],
		profile.map(([r, h]) => [r * size, h * size]),
		porcelain,
		n,
	);
	for (let i = start; i < uv.length; i += 2) {
		uv[i] = (((i - start) / 2) % (n + 1)) / n;
		uv[i + 1] = uv[i + 1]! / (size * (wide ? 0.146 : 0.514));
	}
}

// A shoulder pole fits through the two slings. Short transverse lashings hold the wrapping.
export function bale(b: Builder) {
	const f = b.f;
	turned(
		b.out,
		{ x: f.z, y: f.x, z: f.y, at: f.at },
		[0, -0.46, 0.32],
		[
			[0.006, 0],
			[0.197, 0.02],
			[0.273, 0.09],
			[0.302, 0.262],
			[0.302, 0.667],
			[0.268, 0.834],
			[0.206, 0.909],
			[0.006, 0.92],
		],
		cord,
		24,
	);
	for (const x of [-0.314, -0.156, 0.156, 0.314]) {
		for (const dx of [-0.012, 0.012])
			turned(
				b.out,
				{ x: f.z, y: f.x, z: f.y, at: f.at },
				[0, x + dx, 0.32],
				[
					[0.3, -0.01],
					[0.31, 0],
					[0.304, 0.01],
				],
				soot,
				24,
			);
	}
	for (let i = 0; i < 8; i++) {
		const a = (i * Math.PI) / 4;
		const pt = (x: number, r: number): V => [
			x,
			0.32 + r * Math.cos(a),
			r * Math.sin(a),
		];
		b.bar(pt(-0.32, 0.306), pt(0.32, 0.306), 0.014, 0.015, wood);
		for (const s of [-1, 1])
			b.bar(pt(s * 0.32, 0.306), pt(s * 0.466, 0.165), 0.014, 0.015, wood);
	}
}

function front(b: Builder, { p }: Site) {
	const { w, u, y } = p;
	for (let i = 0; i < 3; i++) {
		const bay = b.here([-w + (i + 0.5) * u, 0, 0]);
		const a = u / 2;
		bay.box(-a, a, 0.027, y, -0.054, 0.052, wood);
		bay.box(-a, a, y - 0.086, y + 0.011, -0.13, 0.184, cedar);
		bay.box(a - 0.073, a + 0.073, 0, 2.49, -0.08, 0.082, soot);
		if (i === 0) {
			lattice(bay, a - 0.085, y, 2.436, 0.012, 0.069, soot, shadow);
			continue;
		}
		// Raised timber shutters, with a prop at each end.
		for (let j = 0; j < 7; j++) {
			const z = 0.09 + j * 0.151,
				h = 2.39 - 0.189 * z;
			bay.box(-a + 0.072, a - 0.072, h - 0.049, h, z, z + 0.149, wood);
		}
		for (const s of [-1, 1]) {
			const x = s * (a - 0.126);
			bay.bar([x, 2.312, 0.07], [x, 2.107, 1.161], 0.065, 0.073, soot);
			bay.bar([x, 1.04, 0.043], [x, 2.104, 1.052], 0.054, 0.051, cedar);
		}
		bay.box(-a, a, 2.024, 2.072, 1.012, 1.061, soot);
		for (let j = 0; j < 3; j++) {
			const x = ((j - 1) * u) / 3,
				half = u / 6 - 0.014,
				base = (i === 1 ? 0.994 : 1.39) + Math.cos(j * 2) * 0.027;
			const color = i === 1 ? indigo : { ...indigo, tint: lime.tint };
			const at = (k: number, h: number): V => [
				x + half * (k / 8 - 1),
				h,
				1.036 + 0.034 * Math.sin(k * 1.23) * (2.1 - h),
			];
			for (let k = 0; k < 16; k++)
				quad(
					b.out,
					b.f,
					[at(k, base), at(k + 1, base), at(k + 1, 2.054), at(k, 2.054)],
					{ ...color, seed: 209 },
					{ from: [half * (k / 8 - 1), 0] },
				);
		}
	}
}

export function tradeHall(b: Builder, site: Site) {
	const { p, blocks, items } = site;
	const { w, f, r, y } = p;
	front(b, site);
	// Stack the bales clear of the route between the landing and the store.
	for (let i = 0; i < 3; i++) {
		bale(
			b.here(
				[
					r - 0.591,
					i === 2 ? 0.47 : 0,
					-f - 0.822 - (i === 2 ? 0.38 : 0.76 * i),
				],
				0.08,
			),
		);
	}
	blocks.push([r - 1.131, r, -f - 1.989, -f - 0.442]);
	const chest = b.here([-1.085, y, -f + 0.643], 0.14);
	chest.box(-0.543, 0.543, 0, 0.112, -0.32, 0.32, wood);
	exportChest(chest.here([0, 0.112, 0]));
	blocks.push([-1.69, -0.489, -f + 0.21, -f + 1.08]);
	blocks.push([-w, w, 0, 1.14]);
	const stand = b.here([-1.25, y + 0.008, -1.65], 0.14);
	// Mat for unpacking the ceramics, with a dyed border and exposed warp.
	const mat = stand.here([0.251, -0.008, 0.082]);
	mat.box(-0.99, 0.99, 0.001, 0.008, -0.737, 0.737, {
		...cord,
		stuff: "cloth",
		seed: 201,
	});
	for (const s of [-1, 1]) {
		const x = s * 0.944;
		mat.box(x - 0.024, x + 0.024, 0.008, 0.01, -0.737, 0.737, indigo);
		for (let j = 0; j < 72; j++) {
			const z = j * 0.02 - 0.718;
			mat.box(
				s * 0.988 - 0.022,
				s * 0.988 + 0.023,
				0.003,
				0.007,
				z,
				z + 0.011,
				cord,
			);
		}
	}
	caseOfSilk(stand);
	blocks.push([-1.86, -0.64, -2.13, -1.16]);
	vessel(stand.here([0.768, 0, 0.032]), 1.13);
	for (let i = 0; i < 4; i++)
		vessel(stand.here([0.697, 0.04 * i, 0.496]), 0.94, true);
	blocks.push([-0.84, -0.13, -2.01, -0.84]);
	const table = b.here([0.721, y, -2.31], -0.09);
	table.box(-0.743, 0.743, 0.292, 0.366, -0.397, 0.397, cedar);
	for (const x of [-0.676, 0.676]) {
		table.box(x - 0.031, x + 0.031, 0, 0.294, -0.341, 0.341, soot);
		table.box(x - 0.063, x + 0.063, 0.017, 0.052, -0.362, 0.362, wood);
	}
	for (let i = 0; i < 5; i++)
		hank(
			table.here([-0.604 + 0.151 * i, 0.408, 0.01], 0.061),
			0.924 + 0.018 * i,
		);
	for (let i = 0; i < 3; i++)
		hank(table.here([-0.471 + 0.151 * i, 0.483, 0.01], -0.026), 0.951);
	vessel(table.here([0.461, 0.366, -0.064]), 0.78, true);
	blocks.push([-0.069, 1.51, -2.79, -1.84]);
	const tally = table.here([0.298, 0.367, 0.209], -0.153);
	tally.box(-0.167, 0.167, 0, 0.012, -0.082, 0.082, lime);
	for (let i = -4; i < 5; i++)
		for (let j = -2; j <= 2; j++)
			tally.box(
				i * 0.03,
				i * 0.03 + 0.007,
				0.012,
				0.013,
				j * 0.021,
				j * 0.021 + 0.013,
				soot,
			);
	tally.bar([-0.137, 0.015, 0.091], [0.174, 0.015, 0.071], 0.009, 0.009, cedar);
	const rack = b.here([-w + 0.14, y, -f + 0.97], Math.PI / 2);
	for (const h of [0.05, 0.762, 1.408])
		rack.box(-0.813, 0.813, h, h + 0.05, -0.038, 0.56, wood);
	for (const x of [-0.768, 0.768])
		rack.box(x - 0.035, x + 0.035, 0, 1.49, -0.039, 0.56, soot);
	for (let i = 0; i < 3; i++) {
		vessel(rack.here([-0.48 + i * 0.48, 0.1, 0.263]), 1.17);
		for (let j = 0; j < 4 + i; j++)
			vessel(
				rack.here([-0.473 + i * 0.48, 0.812 + 0.038 * j, 0.28]),
				0.91,
				true,
			);
	}
	blocks.push([-w, -w + 0.727, -f + 0.03, -f + 1.875]);
	items.push(
		{ name: "edo-paper", at: [-w + 0.414, y + 1.458, -f + 0.57] },
		{ name: "edo-silk", at: [-w + 0.414, y + 1.458, -f + 1.32] },
	);
	for (const [x, z] of [
		[r - 0.51, -3.34],
		[-w + 0.432, -f + 2.71],
		[-w + 0.432, -0.724],
	] as const) {
		const h = x > 0 ? 0 : y;
		bale(b.here([x, h, z], Math.PI / 2));
		blocks.push([x - 0.34, x + 0.34, z - 0.471, z + 0.471]);
	}
}

// Domed lid and ironwork follow the type of lacquer coffer made for export.
function exportChest(b: Builder) {
	const lacquer: Of = {
		stuff: "paint",
		seed: 212,
		tint: [0.113, 0.079, 0.071],
	};
	const w = 0.4565,
		r = 0.2595,
		y = 0.613 - r;
	b.here([-w, 0, 0]).box(0, 2 * w, 0, y, -r, r, lacquer);
	const arc = (x: number, k: number, rad: number): V => [
		x,
		y + rad * Math.sin((k * Math.PI) / 32),
		rad * Math.cos((k * Math.PI) / 32),
	];
	for (let k = 0; k < 32; k++) {
		quad(
			b.out,
			b.f,
			[arc(-w, k, r), arc(w, k, r), arc(w, k + 1, r), arc(-w, k + 1, r)],
			lacquer,
			{ from: [0, (k * Math.PI * r) / 32] },
		);
		for (const s of [-1, 1]) {
			const x = s * w;
			quad(
				b.out,
				b.f,
				[
					arc(x, k, r),
					arc(x, k + 1, r),
					arc(x, k + 1, 0.001),
					arc(x, k, 0.001),
				],
				soot,
			);
			b.bar(arc(x, k, r), arc(x, k + 1, r), 0.008, 0.013, brass);
		}
	}
	for (const s of [-1, 1]) {
		const side = b.here([s * w, 0, 0], (s * Math.PI) / 2);
		for (const x of [-0.117, 0.117])
			side.box(x - 0.016, x + 0.016, 0.187, 0.252, -0.001, 0.029, brass);
		for (let j = 0; j < 16; j++) {
			const pt = (n: number): V => [
				0.117 * Math.cos((n * Math.PI) / 16),
				0.213 - 0.082 * Math.sin((n * Math.PI) / 16),
				0.031,
			];
			side.bar(pt(j), pt(j + 1), 0.012, 0.012, brass);
		}
		const front = b.here([0, 0, 0], s < 0 ? Math.PI : 0);
		for (const h of [0.012, y - 0.009, y + 0.008])
			front.box(-w, w, h - 0.004, h + 0.004, r - 0.002, r + 0.006, brass);
		for (const x of [-w + 0.012, w - 0.012])
			front.box(x - 0.005, x + 0.005, 0.008, y, r, r + 0.003, brass);
		for (const x of [-0.293, 0.293])
			if (s < 0)
				front.box(
					x - 0.029,
					x + 0.029,
					y - 0.093,
					y + 0.087,
					r - 0.018,
					r + 0.006,
					brass,
				);
	}
	for (let k = 0; k < 11; k++) {
		const x = (k - 5) * 0.019;
		const h = 0.049 + 0.041 * Math.cos(k * 1.255);
		b.box(
			x - 0.01,
			x + 0.01,
			y - h - 0.015,
			y + h - 0.01,
			r - 0.017,
			r + 0.012,
			brass,
		);
	}
	b.box(-0.028, 0.028, y - 0.047, y + 0.102, r - 0.033, r + 0.019, brass);
	b.box(-0.013, 0.013, y - 0.038, y + 0.011, r + 0.019, r + 0.022, iron);
}
