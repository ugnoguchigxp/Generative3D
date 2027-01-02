/** Low buildings and gardens between the curtain walls and the keep. */
import { sheet, turned, toned, type Of, type P } from "../house/pieces";
import { gable, hipAndGable, sag } from "../landmark/eaves";
import { boss } from "../landmark/castle-trim";
import { sidesOf, steps, type Work } from "../landmark/kit";
import {
	builder,
	iron,
	lattice,
	roof,
	shadow,
	shoji,
	soot,
	stone,
	tiles,
	wood,
	type Builder,
} from "./build";
import type { Court } from "./castle-layout";

export const plaster: Of = { stuff: "plaster", tint: [0.87, 0.851, 0.797] };
export const brass: Of = { stuff: "paint", tint: [0.823, 0.621, 0.287] };
const post: Of = { stuff: "timber", tint: [0.358, 0.235, 0.163] };
const ridge: Of = { stuff: "plaster", tint: [0.278, 0.299, 0.335] };
const boards: Of = { stuff: "planks", tint: [0.278, 0.223, 0.183] };
const granite: Of = { stuff: "concrete", tint: [0.567, 0.542, 0.489] };

export function lantern(b: Builder) {
	turned(
		b.out,
		b.f,
		[0, 0, 0],
		[
			[0.44, 0.01],
			[0.44, 0.14],
			[0.21, 0.24],
			[0.135, 0.35],
			[0.135, 0.87],
			[0.32, 0.96],
			[0.32, 1.07],
		],
		granite,
		8,
	);
	b.box(-0.17, 0.17, 1.07, 1.47, -0.17, 0.17, shoji);
	for (const x of [-0.19, 0.19])
		for (const z of [-0.19, 0.19])
			b.box(x - 0.044, x + 0.044, 1.05, 1.5, z - 0.044, z + 0.044, granite);
	turned(
		b.out,
		b.f,
		[0, 1.47, 0],
		[
			[0.53, 0],
			[0.53, 0.057],
			[0.22, 0.16],
			[0.1, 0.26],
			[0.136, 0.34],
			[0.018, 0.46],
		],
		granite,
		8,
	);
}

/** A portico standing clear of the deck. The rolling bargeboard meets the
 * inclined roof behind it, and both posts have iron shoes and bronze caps. */
function carriagePorch(work: Work, b: Builder, timber: Of) {
	for (const sign of [-1, 1]) {
		const p = b.here([sign * 2.52, 0, 3.34]);
		p.box(-0.32, 0.32, 0, 0.29, -0.32, 0.32, granite);
		p.box(-0.179, 0.179, 0.27, 4.16, -0.18, 0.18, timber);
		for (const y of [0.27, 3.24, 3.76]) {
			p.box(-0.203, 0.203, y, y + 0.2, -0.2, 0.2, iron);
			boss(work, p.f, 0, y + 0.1, 0.201, 0.082, brass);
		}
		p.box(-0.39, 0.39, 3.84, 4, -0.39, 0.4, timber);
		p.box(-0.19, 0.19, 3.58, 3.87, -3.46, 0.5, timber);
		b.bar(
			[sign * 2.52, 3.16, 3.34],
			[sign * 1.58, 4, 3.34],
			0.159,
			0.197,
			timber,
		);
		lantern(b.here([sign * 3.64, 0, 4.59]));
	}
	b.box(-3.28, 3.28, 3.88, 4.18, 3.12, 3.62, timber);
	b.box(-3.38, 3.38, 4.13, 4.22, 3.05, 3.7, brass);
	gable(
		work,
		b.here([0, 4.19, 3.66]).f,
		{ wide: 8.38, high: 1.85, back: 6.39, kind: "rolling", over: 0.51 },
		{ tile: tiles, under: timber, ridge, fittings: brass },
		plaster,
		timber,
	);
	steps(
		b.out,
		b.here([0, 0, 1.14]).f,
		[-2, 2],
		0.89,
		{ rise: 0.178, tread: 0.34 },
		granite,
	);
}

/** Halls are centred in their own frames. The main entrance faces local +z. */
export function hall(
	work: Work,
	b: Builder,
	w: number,
	d: number,
	kind: "audience" | "study" | "quarters",
	red = false,
) {
	const grand = kind === "audience";
	const h = grand ? 5.24 : kind === "study" ? 4.55 : 3.98;
	const timber = red ? { ...post, tint: [0.546, 0.225, 0.146] as const } : post;
	const a = w / 2,
		c = d / 2;
	b.box(-a - 0.44, a + 0.44, 0, 0.39, -c - 0.44, c + 0.44, stone);
	b.box(-a - 0.03, a + 0.03, 0.38, h, -c, c, plaster);
	b.box(-a - 1.14, a + 1.14, 0.696, 0.89, -c - 1.14, c + 1.14, wood);
	for (const [side, { own, wide }] of sidesOf(b.f, [0, 0], w, d).entries()) {
		const face = builder(b.out, own),
			half = wide / 2;
		const count = Math.max(3, 2 * Math.round((wide / 2.16 - 1) / 2) + 1),
			span = wide / count;
		for (let i = 0; i <= count; i++) {
			const x = -half + i * span;
			face.box(x - 0.084, x + 0.084, 0.89, h, -0.07, 0.147, timber);
			face.box(x - 0.089, x + 0.089, 0.053, 0.74, 0.77, 0.971, soot);
			face.box(x - 0.14, x + 0.14, 0, 0.2, 0.73, 0.998, granite);
			if (i === count) continue;
			const bay = face.here([x + span / 2, 0, 0]);
			const door = grand && side === 0 && Math.abs(i - (count - 1) / 2) <= 1;
			const s = span * 0.5 - 0.091;
			if (door) {
				bay.box(-s, s, 0.9, 3.45, 0, 0.089, boards);
				for (const y of [1.22, 2.26, 3.18]) {
					bay.box(-s, s, y - 0.048, y + 0.048, 0.09, 0.124, timber);
					for (const sign of [-1, 1])
						boss(work, bay.f, sign * s * 0.83, y, 0.126, 0.07, brass);
				}
				bay.box(-0.051, 0.051, 0.9, 3.45, 0.07, 0.143, iron);
			} else {
				bay.box(-s, s, 0.88, 1.35, 0.026, 0.081, timber);
				lattice(bay, s, 1.34, 3.23, 0.125, 0.257, soot, shoji);
				bay.box(-0.042, 0.042, 0.93, 3.26, 0.12, 0.172, timber);
			}
			if (grand) lattice(bay, s, 3.52, 3.99, 0.108, 0.173, timber, shadow);
			if (!door && (grand || i % 2 === 0)) {
				bay.box(-0.078, 0.078, 0.88, h - 0.27, 0.83, 0.997, timber);
				bay.box(-0.265, 0.265, h - 0.61, h - 0.48, 0.7, 1.15, timber);
				bay.box(-0.091, 0.091, h - 0.57, h - 0.36, 0.7, 1.32, brass);
			}
		}
		for (const y of [1, 3.28, h - 0.36])
			face.box(
				-half - 0.119,
				half + 0.119,
				y - 0.076,
				y + 0.076,
				0.05,
				0.167,
				timber,
			);
		face.box(
			-half - 0.99,
			half + 0.99,
			h - 0.46,
			h - 0.247,
			0.821,
			1.051,
			soot,
		);
		if (grand && side === 0) carriagePorch(work, face, timber);
	}
	hipAndGable(
		work,
		b.f,
		{
			out: [a + 2.01, c + 2.01],
			eaves: h - 0.54,
			rise: sag(grand ? 0.55 : 0.49, c + 2.01),
			lift: grand ? 0.72 : 0.48,
			over: 2.01,
		},
		{ tile: tiles, ridge, under: timber, fittings: grand ? brass : iron },
		plaster,
		timber,
	);
}

/** Covered passages and long defensive galleries use the same roof and
 * post spacing. A gallery has shutters and a plaster crest on both sides. */
export function gallery(
	b: Builder,
	width: number,
	deep: number,
	kind: "open" | "white" | "dark",
	covered = true,
) {
	const a = width / 2,
		z = deep / 2;
	const open = kind === "open",
		h = open ? 3.19 : 3.87;
	const n = Math.round(width / 2.36);
	b.box(-a, a, 0, open ? 0.71 : 0.43, -z, z, stone);
	b.box(
		-a,
		a,
		open ? 0.71 : 0.43,
		open ? 0.89 : h,
		-z,
		z,
		open ? wood : plaster,
	);
	for (const side of [b, b.here([0, 0, 0], Math.PI)]) {
		if (!open)
			side.box(
				-a,
				a,
				0.39,
				kind === "dark" ? 2.95 : 1.19,
				z,
				z + 0.056,
				boards,
			);
		for (let i = 0; i <= n; i++) {
			const x = width * (i / n - 0.5);
			side.box(
				x - 0.075,
				x + 0.075,
				0.48,
				h,
				z - 0.121,
				z + 0.071,
				open || kind === "dark" ? post : plaster,
			);
			if (i === n || open) continue;
			const at = side.here([x + width / (2 * n), 0, z]);
			lattice(
				at,
				0.53,
				1.54,
				2.69,
				0.127,
				0.187,
				kind === "dark" ? plaster : soot,
				shadow,
			);
			at.box(-0.644, 0.644, 2.68, 2.814, 0, 0.24, soot);
		}
		side.box(-a, a, h - 0.35, h - 0.04, z - 0.07, z + 0.129, soot);
	}
	if (covered)
		roof(
			b.here([0, 0, z]),
			width + 0.21,
			deep,
			h,
			0.47,
			0.69,
			tiles,
			open ? wood : plaster,
			false,
		);
}

/** Timber doors below barred vents, fireproof windows in the thick gable ends. */
export function storehouse(b: Builder, w: number, d: number) {
	const a = w / 2,
		z = d / 2;
	b.box(-a - 0.149, a + 0.149, 0, 0.58, -z - 0.15, z + 0.15, stone);
	b.box(-a, a, 0.58, 4.67, -z, z, plaster);
	for (const s of [-1, 1]) {
		const f = b.here([s * w * 0.223, 0, z]);
		f.box(-1.04, 1.04, 0.53, 2.92, -0.1, 0.108, soot);
		for (const y of [0.87, 1.84, 2.53])
			f.box(-1.05, 1.05, y, y + 0.117, 0.11, 0.144, iron);
		f.box(-0.06, 0.06, 0.58, 2.91, 0.11, 0.167, iron);
		lattice(f, 0.511, 3.24, 4, 0.114, 0.193, soot, shadow);
		f.box(-1.12, 1.12, 0.13, 0.34, 0, 0.67, granite);
		lattice(
			b.here([a * s, 0, 0], (s * Math.PI) / 2),
			0.56,
			2.94,
			3.951,
			0.109,
			0.178,
			soot,
			shadow,
		);
	}
	b.box(-a, a, 2.88, 3.09, z, z + 0.91, tiles);
	roof(b.here([0, 0, z]), w + 1.32, d, 4.61, 0.58, 0.73, tiles, plaster, false);
}

/** Low spreading crowns in three layers; the taller pines use the garden maker. */
export function shrub(
	b: Builder,
	size: number,
	roll: () => number,
	autumn = false,
) {
	const base = autumn
		? ([0.588, 0.269, 0.162] as const)
		: ([0.266, 0.392, 0.196] as const);
	for (let k = 0; k < 11; k++) {
		const a = 2.4 * k,
			r = size * (0.46 + roll() * 0.28),
			u = size * (1 - k / 10) * 0.76;
		turned(
			b.out,
			b.f,
			[u * Math.cos(a), size * (0.07 + k * 0.059), u * Math.sin(a)],
			[
				[0.01, -0.12 * size],
				[r, 0.06 * size],
				[r * 0.67, 0.31 * size],
				[0.01, 0.405 * size],
			],
			{ stuff: "leaves", tint: toned(base, 0.63 + roll() * 0.44 + k * 0.019) },
			7,
		);
	}
}

/** A shallow pond edged with individual rocks, a low stone bridge and a small island. */
export function garden(b: Builder, rx: number, rz: number, roll: () => number) {
	const ring: P[] = [];
	for (let i = 0; i < 56; i++) {
		const a = (i * Math.PI) / 28,
			t =
				0.88 +
				0.064 * Math.cos(5 * a) +
				0.054 * Math.sin(3 * a) +
				roll() * 0.041;
		const x = rx * Math.cos(a) * t,
			z = rz * Math.sin(a) * t;
		ring.push([x, -z]);
		const r = 0.4 + roll() * 0.49;
		turned(
			b.out,
			b.f,
			[x, 0, z],
			[
				[r * 0.85, 0.014],
				[r, 0.17],
				[r * 0.58, 0.2 + roll() * 0.39],
				[0.02, 0.43],
			],
			{ ...granite, tint: toned(granite.tint, 0.63 + roll() * 0.43) },
			7,
		);
		if (i % 4 === 1)
			shrub(b.here([x * 1.1, 0, z * 1.14]), 0.77 + roll(), roll, i % 9 === 0);
	}
	// The pond is horizontal. Map the sheet's local +z normal onto +y.
	const f = b.f;
	sheet(b.out, { ...f, y: [-f.z[0], 0, -f.z[2]], z: f.y }, ring, [], 0.1, {
		stuff: "paint",
		tint: [0.157, 0.325, 0.326],
	});
	const x = -rx * 0.39;
	// Flat lengths of stone rest on two banks and intermediate piers.
	for (const sign of [-1, 1]) {
		const step = b.here([x, 0, sign * rz * 1.064], sign === 1 ? 0 : Math.PI);
		steps(
			b.out,
			step.f,
			[-0.75, 0.75],
			0.515,
			{ rise: 0.171, tread: 0.32 },
			granite,
		);
	}
	for (let k = -1; k <= 1; k++) {
		const z = k * rz * 0.707;
		b.box(
			x - 0.75,
			x + 0.75,
			0.29,
			0.515,
			z - rz * 0.354,
			z + rz * 0.354,
			granite,
		);
		b.box(x - 0.54, x + 0.54, 0, 0.31, z - 0.32, z + 0.32, stone);
	}
	shrub(b.here([rx * 0.31, 0, rz * 0.26]), 1.47, roll);
	lantern(b.here([rx * 0.78, 0, -rz * 0.56]));
}

/** Staggered halls and distinct covered links, with the formal entrance on the approach. */
export function palace(work: Work, b: Builder, c: Court) {
	const { hallX: x, hallZ: z, rise, east, lip } = c;
	const upper = b.here([0, rise, 0]);
	const rear = x - 4;
	hall(work, upper.here([x, 0, z]), 22, 11, "audience");
	hall(work, upper.here([rear, 0, z - 17]), 18, 9, "study");
	gallery(upper.here([rear, 0, z - 9], Math.PI / 2), 7.8, 3.2, "open");
	const wing = east - 8.2;
	hall(work, upper.here([wing, 0, z - 2], Math.PI / 2), 16, 6, "quarters");
	const a = x + 11,
		link = wing - 3 - a;
	gallery(upper.here([a + link / 2, 0, z]), link + 0.12, 3.1, "open");
	hall(work, upper.here([x + 14, 0, z - 18]), 11, 6, "quarters");
	gallery(upper.here([x + 6.8, 0, z - 17]), 4, 2.8, "open");
	const pondX = east - 14.7;
	garden(upper.here([pondX, 0, lip - 11.4]), 6.1, 4.55, work.chance);
}

// Stone-edged beds break up the forecourts without blocking the paths.
export function planting(
	b: Builder,
	width: number,
	depth: number,
	chance: () => number,
	colour = false,
) {
	const a = width / 2,
		z = depth / 2;
	b.box(-a, a, 0.012, 0.15, -z, z, {
		stuff: "earth",
		tint: [0.347, 0.393, 0.22],
	});
	for (const s of [-1, 1]) {
		b.box(-a, a, 0.02, 0.187, s * z - 0.071, s * z + 0.071, granite);
		b.box(s * a - 0.071, s * a + 0.071, 0.02, 0.187, -z, z, granite);
	}
	const count = Math.max(2, Math.floor(width / 1.9));
	for (let i = 0; i < count; i++) {
		const x = width * ((i + 0.5) / count - 0.5);
		shrub(
			b.here([x, 0.1, (chance() - 0.5) * z]),
			0.53 + chance() * 0.61,
			chance,
			colour && i % 5 === 1,
		);
	}
}

/** A deciduous tree with forked limbs and overlapping pads of autumn foliage. */
export function maple(b: Builder, h: number, chance: () => number) {
	const trunk: [number, number, number] = [0.15, h * 0.43, -0.26];
	b.bar([0, 0, 0], trunk, 0.301, 0.318, soot);
	for (let i = 0; i < 11; i++) {
		const t = i / 11,
			a = i * 2.4;
		const span = h * (0.45 - 0.33 * t);
		const x = Math.sin(a) * span,
			z = Math.cos(a) * span,
			y = h * (0.53 + t * 0.47);
		const elbow: [number, number, number] = [x * 0.42, y - h * 0.129, z * 0.44];
		b.bar(trunk, elbow, 0.147, 0.142, soot);
		b.bar(elbow, [x, y, z], 0.083, 0.089, post);
		for (let j = 0; j < 4; j++) {
			const r = h * (0.126 + chance() * 0.094);
			turned(
				b.out,
				b.f,
				[
					x + r * 0.69 * Math.cos(1.61 * j),
					y + j * 0.189,
					z + r * 0.69 * Math.sin(1.61 * j),
				],
				[
					[0.02, -0.34 * r],
					[r, 0],
					[r * 0.66, r * 0.38],
					[0.01, r * 0.54],
				],
				{
					stuff: "leaves",
					tint: toned(
						[0.655, 0.281 + chance() * 0.176, 0.153],
						0.71 + chance() * 0.36,
					),
				},
				9,
			);
		}
	}
}
