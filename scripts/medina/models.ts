/** The things of a size of their own in the old towns. Rebuild them with bun scripts/medina/models.ts [name ...]. */
import {
	block,
	line,
	plate,
	post,
	rounds,
	solid,
	spun,
	swept,
	type Solid,
	type V,
} from "../../src/algorithms/solid";
import { corner, face } from "../../src/algorithms/solid/pieces";
import { teak } from "../../src/algorithms/medina/build";
import { randomOf } from "../../src/algorithms/random";
import { fretted, glazed, louvred, woven } from "../../src/parts/medina/glsl";
import { Stuff } from "../../src/parts/models/read";
import { packed, ready, type Built, type Plain } from "../megacity/glb";
import { faultsOfPropFile } from "../models/check";

type Rgb = readonly [number, number, number];
const hex = (n: number): Rgb => [
	(n >> 16) / 255,
	((n >> 8) & 255) / 255,
	(n & 255) / 255,
];
const by = (c: Rgb, k: number): Rgb => [c[0] * k, c[1] * k, c[2] * k];
/** `tinted`: how much of the colour it is given where it stands shows. `glow`: how much light it gives by night, to 15. */
type Coat = { kind?: number; glow?: number; tinted?: number };
function painted() {
	const item: Plain & Solid = { ...solid(), look: [], color: [] };
	const add = (
		rgb: Rgb,
		make: (s: Solid) => void,
		{ kind = Stuff.paint, glow = 0, tinted = 0 }: Coat = {},
	) => {
		const start = item.position.length;
		make(item);
		const bytes = rgb.map((v) =>
			Math.round(
				255 * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4),
			),
		);
		for (let i = start; i < item.position.length; i += 3) {
			item.color.push(...bytes, Math.round(tinted * 255));
			item.look.push(kind * 16 + glow, 255, 0, 0);
		}
	};
	return { item, add };
}
type Made = Built;
const plain = (make: (far: boolean) => Plain): Made => ({
	near: make(false),
	far: make(true),
	pieces: [],
});
const wood: Coat = { kind: Stuff.woodUp, tinted: 1 };
const level: Coat = { kind: Stuff.wood, tinted: 1 };
const lattice: Coat = { kind: fretted, tinted: 1 };
const slats: Coat = { kind: louvred, tinted: 1 };
const metal: Coat = { kind: Stuff.metal };
const lime = hex(0xe6dfce);
const clay = hex(0xad957d);
const [red, brass] = [hex(0x9a6a50), hex(0xa58d5f)];

/** A bay of fretted wood: 2.2 m wide, 3.2 high, and 0.62 out from the wall; it stands on brackets. */
function roshan(far: boolean) {
	const { item, add } = painted();
	const [half, deep] = [1.06, 0.6];
	if (far) {
		add(
			by(teak, 0.92),
			(s) => block(s, [-half, 0.28, 0], [half, 1.02, deep], 0, ["-z"]),
			wood,
		);
		add(
			teak,
			(s) =>
				block(s, [-half + 0.02, 1.02, 0], [half - 0.02, 2.28, deep - 0.02], 0, [
					"-z",
					"-y",
					"+y",
				]),
			slats,
		);
		add(
			by(teak, 0.95),
			(s) =>
				block(s, [-half + 0.02, 2.28, 0], [half - 0.02, 2.66, deep - 0.02], 0, [
					"-z",
					"-y",
					"+y",
				]),
			lattice,
		);
		add(
			by(teak, 0.85),
			(s) =>
				block(s, [-half - 0.17, 2.66, 0], [half + 0.17, 2.94, deep + 0.17], 0, [
					"-z",
				]),
			level,
		);
		return item;
	}
	// Brackets, and a floor that steps out over them.
	add(
		by(teak, 0.8),
		(s) => {
			for (const x of [-0.86, 0, 0.86])
				plate(
					s,
					[
						[0, 0],
						[0.12, 0.02],
						[0.2, 0.12],
						[0.42, 0.17],
						[0.5, 0.28],
						[0, 0.28],
					],
					"x",
					[x - 0.05, x + 0.05],
				);
		},
		wood,
	);
	for (const [y, h, out] of [
		[0.28, 0.07, 0.03],
		[0.35, 0.05, 0],
		[0.98, 0.07, 0.035],
		[2.24, 0.07, 0.035],
		[2.62, 0.06, 0.05],
		[2.68, 0.1, 0.1],
		[2.78, 0.05, 0.2],
	] as const)
		add(
			by(teak, 0.86),
			(s) =>
				block(s, [-half - out, y, 0], [half + out, y + h, deep + out], 0.006, [
					"-z",
				]),
			level,
		);
	// Its foot: panels, each with a raised field.
	add(
		by(teak, 0.96),
		(s) =>
			block(s, [-half + 0.03, 0.4, 0], [half - 0.03, 0.98, deep - 0.03], 0, [
				"-z",
				"-y",
				"+y",
			]),
		wood,
	);
	const bays = 4;
	const pitch = (2 * half) / bays;
	const mid = (k: number) => -half + pitch * (k + 0.5);
	add(
		by(teak, 1.08),
		(s) => {
			for (let k = 0; k < bays; k++) {
				block(
					s,
					[mid(k) - 0.19, 0.47, deep - 0.04],
					[mid(k) + 0.19, 0.9, deep - 0.005],
					0.012,
					["-z"],
				);
				block(
					s,
					[mid(k) - 0.1, 0.55, deep - 0.01],
					[mid(k) + 0.1, 0.82, deep + 0.015],
					0.01,
					["-z"],
				);
			}
			for (const x of [-1, 1])
				block(
					s,
					[x * (half - 0.04), 0.47, 0.13],
					[x * (half - 0.005), 0.9, deep - 0.13],
					0.012,
				);
		},
		wood,
	);
	// Posts.
	add(
		by(teak, 0.84),
		(s) => {
			for (let k = 0; k <= bays; k++) {
				const x = Math.max(
					-half + 0.045,
					Math.min(half - 0.045, -half + pitch * k),
				);
				block(
					s,
					[x - 0.045, 0.4, deep - 0.07],
					[x + 0.045, 2.62, deep + 0.012],
					0.006,
					["-z", "-y", "+y"],
				);
			}
			for (const x of [-1, 1])
				block(
					s,
					[x * (half - 0.07), 0.4, 0],
					[x * (half + 0.012), 2.62, 0.08],
					0.006,
					["-z", "-y", "+y"],
				);
		},
		wood,
	);
	// Shutters: some raised a little, so that one looks out below and is not seen.
	add(
		[0.09, 0.075, 0.06],
		(s) =>
			block(s, [-half + 0.06, 1.05, 0], [half - 0.06, 2.24, deep - 0.16], 0, [
				"-z",
				"-y",
				"+y",
			]),
		{ kind: Stuff.paint, glow: 5 },
	);
	for (let k = 0; k < bays; k++) {
		const [l, r] = [mid(k) - pitch / 2 + 0.05, mid(k) + pitch / 2 - 0.05];
		const up = [0, 0.42, 0.16, 0][k]!;
		add(
			teak,
			(s) =>
				block(
					s,
					[l, 1.05 + up, deep - 0.075],
					[r, 1.62 + Math.max(0, up - 0.2), deep - 0.035],
					0.004,
				),
			slats,
		);
		add(
			by(teak, 0.97),
			(s) => block(s, [l, 1.65, deep - 0.1], [r, 2.24, deep - 0.06], 0.004),
			k % 3 ? lattice : slats,
		);
		add(
			by(teak, 0.8),
			(s) => block(s, [l, 1.61, deep - 0.09], [r, 1.66, deep - 0.02], 0.004),
			level,
		);
		// Over them, fretwork under small pointed heads.
		add(
			by(teak, 0.93),
			(s) =>
				block(s, [l, 2.31, deep - 0.09], [r, 2.62, deep - 0.05], 0, [
					"-z",
					"-y",
					"+y",
				]),
			lattice,
		);
		add(
			by(teak, 1.05),
			(s) => {
				const w = (r - l) / 2;
				for (const sign of [-1, 1])
					plate(
						s,
						[
							[mid(k) + sign * w, 2.31],
							[mid(k) + sign * w, 2.62],
							[mid(k), 2.62],
							[mid(k) + sign * w * 0.36, 2.545],
							[mid(k) + sign * w * 0.78, 2.44],
						],
						"z",
						[deep - 0.05, deep - 0.015],
					);
			},
			wood,
		);
	}
	for (const x of [-1, 1]) {
		add(
			teak,
			(s) =>
				block(
					s,
					[x * (half - 0.07), 1.05, 0.08],
					[x * (half - 0.03), 2.24, deep - 0.07],
					0.004,
				),
			slats,
		);
		add(
			by(teak, 0.93),
			(s) =>
				block(
					s,
					[x * (half - 0.07), 2.31, 0.08],
					[x * (half - 0.03), 2.62, deep - 0.07],
					0.004,
				),
			lattice,
		);
	}
	// A row of points hangs from the eaves, and a low roof falls to them.
	add(
		by(teak, 0.9),
		(s) => {
			const [w, d] = [half + 0.2, deep + 0.2];
			for (let k = 0; k < 12; k++) {
				const x = -w + ((k + 0.5) * 2 * w) / 12;
				plate(
					s,
					[
						[x - 0.09, 2.8],
						[x - 0.09, 2.73],
						[x, 2.65],
						[x + 0.09, 2.73],
						[x + 0.09, 2.8],
					],
					"z",
					[d - 0.02, d],
				);
			}
			for (const sign of [-1, 1])
				for (let k = 0; k < 4; k++) {
					const z = ((k + 0.5) * d) / 4;
					plate(
						s,
						[
							[z - 0.09, 2.8],
							[z - 0.09, 2.73],
							[z, 2.65],
							[z + 0.09, 2.73],
							[z + 0.09, 2.8],
						],
						"x",
						[
							Math.min(sign * w, sign * (w - 0.02)),
							Math.max(sign * w, sign * (w - 0.02)),
						],
					);
				}
		},
		wood,
	);
	add(
		by(teak, 0.74),
		(s) => {
			const [w, d] = [half + 0.2, deep + 0.2];
			const at: V[] = [
				[-w, 2.83, d],
				[w, 2.83, d],
				[w, 3.02, 0.02],
				[-w, 3.02, 0.02],
				[-w, 2.83, 0.02],
				[w, 2.83, 0.02],
			];
			for (const list of [
				[0, 1, 2, 3],
				[0, 3, 4],
				[1, 5, 2],
			]) {
				const [p, q, r] = [at[list[0]!]!, at[list[1]!]!, at[list[2]!]!];
				const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]] as const;
				const v = [r[0] - p[0], r[1] - p[1], r[2] - p[2]] as const;
				const n: V = [
					u[1] * v[2] - u[2] * v[1],
					u[2] * v[0] - u[0] * v[2],
					u[0] * v[1] - u[1] * v[0],
				];
				const own = list.map((i) => corner(s, at[i]!, n));
				for (let i = 2; i < own.length; i++)
					face(s, own[0]!, own[i - 1]!, own[i]!);
			}
		},
		level,
	);
	return item;
}

const glassTones = [
	0x8f5e53, 0x5f7a8a, 0xb89f6c, 0x6d8672, 0xcfc6ae, 0x7a6c80,
].map(hex);
/** A half round window 1 m wide: small panes of coloured glass in a web cut out of lime. */
function takhrim(far: boolean) {
	const { item, add } = painted();
	const arc = (r: number, a: number): [number, number] => [
		r * Math.cos(a),
		r * Math.sin(a),
	];
	const steps = far ? 6 : 14;
	const half = (r: number) =>
		Array.from({ length: steps + 1 }, (_, k) => arc(r, (Math.PI * k) / steps));
	const flat = (
		s: Solid,
		places: readonly (readonly [number, number])[],
		z: number,
	) => {
		const own = places.map(([x, y]) => corner(s, [x, y, z], [0, 0, 1]));
		for (let i = 2; i < own.length; i++) face(s, own[0]!, own[i - 1]!, own[i]!);
	};
	if (far) {
		add(lime, (s) => flat(s, half(0.6), 0.022), { kind: Stuff.stone });
		add([0.44, 0.4, 0.36], (s) => flat(s, half(0.42), 0.028), {
			kind: Stuff.glass,
			glow: 9,
		});
		return item;
	}
	// The band about it.
	add(
		lime,
		(s) => {
			for (let k = 0; k < steps; k++) {
				const [a, b] = [(Math.PI * k) / steps, (Math.PI * (k + 1)) / steps];
				plate(
					s,
					[arc(0.47, a), arc(0.6, a), arc(0.6, b), arc(0.47, b)],
					"z",
					[0.002, 0.03],
				);
			}
			block(s, [-0.6, -0.05, 0.002], [0.6, 0.03, 0.03], 0);
		},
		{ kind: Stuff.stone },
	);
	// Panes, and the web over them.
	const rings = [0.02, 0.17, 0.32, 0.475];
	for (let r = 0; r < 3; r++) {
		const many = [4, 7, 10][r]!;
		for (let k = 0; k < many; k++) {
			const [a, b] = [(Math.PI * k) / many, (Math.PI * (k + 1)) / many];
			add(
				glassTones[(k * 2 + r * 3 + (k > many / 2 ? 1 : 0)) % 6]!,
				(s) =>
					flat(
						s,
						[
							arc(rings[r]!, a),
							arc(rings[r + 1]!, a),
							arc(rings[r + 1]!, (a + b) / 2),
							arc(rings[r + 1]!, b),
							arc(rings[r]!, b),
						],
						0.006,
					),
				{ kind: Stuff.glass, glow: 9 },
			);
		}
		add(
			lime,
			(s) => {
				for (let k = 1; k < many; k++) {
					const a = (Math.PI * k) / many;
					const [c, t] = [Math.cos(a), Math.sin(a)];
					const w = 0.011;
					const [p, q] = [arc(rings[r]!, a), arc(rings[r + 1]!, a)];
					flat(
						s,
						[
							[p[0] + t * w, p[1] - c * w],
							[q[0] + t * w, q[1] - c * w],
							[q[0] - t * w, q[1] + c * w],
							[p[0] - t * w, p[1] + c * w],
						],
						0.018,
					);
				}
				if (r < 2)
					for (let k = 0; k < steps; k++) {
						const [a, b] = [(Math.PI * k) / steps, (Math.PI * (k + 1)) / steps];
						flat(
							s,
							[
								arc(rings[r + 1]! - 0.013, a),
								arc(rings[r + 1]! + 0.013, a),
								arc(rings[r + 1]! + 0.013, b),
								arc(rings[r + 1]! - 0.013, b),
							],
							0.019,
						);
					}
				// A round eye in every pane.
				for (let k = 0; k < many; k++) {
					const a = (Math.PI * (k + 0.5)) / many;
					const [x, y] = arc((rings[r]! + rings[r + 1]!) / 2 + 0.01, a);
					const e = 0.034;
					for (let j = 0; j < 6; j++) {
						const [u, v] = [(j * Math.PI) / 3, ((j + 1) * Math.PI) / 3];
						const on = (m: number, w: number): [number, number] => [
							x + m * Math.cos(w),
							y + m * Math.sin(w),
						];
						flat(
							s,
							[on(e - 0.011, u), on(e, u), on(e, v), on(e - 0.011, v)],
							0.018,
						);
					}
				}
			},
			{ kind: Stuff.stone },
		);
	}
	return item;
}

/** A door of two leaves, 1.24 by 2.12 m, with nails in rows, a ring to knock with for women and a bar for men. */
function gate(far: boolean) {
	const { item, add } = painted();
	add(
		by(teak, 0.75),
		(s) => {
			for (const x of [-0.62, 0.54])
				block(s, [x, 0, 0], [x + 0.08, 2.12, 0.1], far ? 0 : 0.008, ["-z"]);
			block(s, [-0.62, 2.02, 0], [0.62, 2.12, 0.11], far ? 0 : 0.008, ["-z"]);
		},
		wood,
	);
	for (const side of [-1, 1]) {
		const planks = far ? 1 : 3;
		const w = 0.535 / planks;
		for (let k = 0; k < planks; k++)
			add(
				by(teak, [1, 0.93, 1.05][k]!),
				(s) => {
					const [a, b] = [side * (0.006 + k * w), side * ((k + 1) * w)];
					block(
						s,
						[Math.min(a, b), 0.02, 0.01],
						[Math.max(a, b), 2.02, 0.055],
						far ? 0 : 0.006,
						["-z"],
					);
				},
				wood,
			);
	}
	if (far) return item;
	add(
		by(teak, 0.72),
		(s) => block(s, [-0.035, 0.02, 0.05], [0.035, 2.02, 0.085], 0.008, ["-z"]),
		wood,
	);
	const iron = hex(0x4b443c);
	for (const y of [0.34, 0.86, 1.38, 1.8]) {
		add(
			iron,
			(s) => {
				for (const side of [-1, 1])
					block(
						s,
						[Math.min(side * 0.05, side * 0.52), y - 0.03, 0.05],
						[Math.max(side * 0.05, side * 0.52), y + 0.03, 0.062],
						0.002,
						["-z"],
					);
			},
			metal,
		);
		add(
			hex(0x6c6253),
			(s) => {
				for (const side of [-1, 1])
					for (let k = 0; k < 5; k++)
						spunAlong(
							s,
							[side * (0.09 + k * 0.1), y, 0.062],
							[
								[0.024, 0],
								[0.018, 0.012],
								[0.001, 0.02],
							],
							6,
						);
			},
			metal,
		);
	}
	add(
		hex(0x7a6844),
		(s) => {
			for (const side of [-1, 1])
				spunAlong(
					s,
					[side * 0.2, 1.16, 0.055],
					[
						[0.055, 0],
						[0.05, 0.012],
						[0.001, 0.022],
					],
					10,
				);
			// The ring, and the bar.
			for (let k = 0; k < 8; k++) {
				const [a, b] = [(k * Math.PI) / 4, ((k + 1) * Math.PI) / 4];
				post(
					s,
					[-0.2 + 0.05 * Math.sin(a), 1.1 + 0.05 * Math.cos(a), 0.088],
					[-0.2 + 0.05 * Math.sin(b), 1.1 + 0.05 * Math.cos(b), 0.088],
					[0.016, 0.016],
					{ sides: 5, bevel: 0 },
				);
			}
			post(s, [0.2, 1.17, 0.088], [0.2, 1.02, 0.095], [0.02, 0.034], {
				sides: 6,
				bevel: 0.004,
			});
		},
		metal,
	);
	return item;
}
/** Turned about a line that looks out of a wall. */
function spunAlong(
	s: Solid,
	[x, y, z]: V,
	rows: readonly (readonly [number, number])[],
	sides: number,
) {
	const first = s.position.length / 3;
	spun(s, rounds([...rows]), sides);
	for (let i = first; i < s.position.length / 3; i++)
		for (const [list, off] of [
			[s.position, [x, y, z]],
			[s.normal, [0, 0, 0]],
		] as const) {
			const [a, b, c] = [list[3 * i]!, list[3 * i + 1]!, list[3 * i + 2]!];
			[list[3 * i], list[3 * i + 1], list[3 * i + 2]] = [
				a + off[0]!,
				-c + off[1]!,
				b + off[2]!,
			];
		}
}

/** What stands on a dome: three balls on a rod, and a crescent. A metre high. */
function alem(far: boolean) {
	const { item, add } = painted();
	const sides = far ? 5 : 14;
	add(
		hex(0x9a7f4c),
		(s) => {
			spun(
				s,
				rounds(
					far
						? [
								[0.07, 0],
								[0.1, 0.12],
								[0.02, 0.24],
								[0.06, 0.36],
								[0.015, 0.7],
								[0, 0.7],
							]
						: [
								[0.1, 0],
								[0.06, 0.03],
								[0.045, 0.06],
								[0.11, 0.12, 0.02],
								[0.115, 0.17, 0.02],
								[0.03, 0.25],
								[0.025, 0.29],
								[0.075, 0.345, 0.015],
								[0.075, 0.38, 0.015],
								[0.02, 0.45],
								[0.018, 0.48],
								[0.048, 0.515, 0.01],
								[0.045, 0.54, 0.01],
								[0.014, 0.59],
								[0.012, 0.7],
								[0, 0.7],
							],
				),
				sides,
			);
			const many = far ? 6 : 14;
			const horn = (k: number, inner: boolean): readonly [number, number] => {
				const a = -Math.PI / 2 + (k / many - 0.5) * 5.2;
				return inner
					? [0.108 * Math.cos(a), 0.875 + 0.108 * Math.sin(a)]
					: [0.15 * Math.cos(a), 0.845 + 0.15 * Math.sin(a)];
			};
			for (let k = 0; k < many; k++) {
				const own = [
					horn(k, false),
					horn(k + 1, false),
					horn(k + 1, true),
					horn(k, true),
				];
				const apart = own.filter(
					(p, i) =>
						Math.hypot(
							p[0] - own[(i + 1) % own.length]![0],
							p[1] - own[(i + 1) % own.length]![1],
						) > 0.004,
				);
				if (apart.length > 2) plate(s, apart, "z", [-0.012, 0.012]);
			}
		},
		metal,
	);
	return item;
}

/** A lamp of pierced brass with coloured panes. It hangs from where it is put. */
function lantern(far: boolean) {
	const { item, add } = painted();
	const old = hex(0x7d6540);
	const sides = 6;
	const hung = (
		rows: readonly (readonly [number, number])[],
		how: Coat,
		rgb: Rgb,
		n = sides,
	) => add(rgb, (s) => spun(s, rounds([...rows]), n), how);
	if (!far)
		add(
			old,
			(s) =>
				post(s, [0, 0, 0], [0, -0.2, 0], [0.012, 0.012], {
					sides: 4,
					bevel: 0,
				}),
			metal,
		);
	hung(
		far
			? ([
					[0.01, 0],
					[0.012, -0.2],
					[0.13, -0.32],
				].toReversed() as [number, number][])
			: [
					[0.135, -0.33],
					[0.125, -0.31],
					[0.06, -0.25],
					[0.045, -0.215],
					[0.012, -0.19],
				],
		metal,
		old,
		far ? 6 : 12,
	);
	hung(
		[
			[0.085, -0.6],
			[0.118, -0.33],
		],
		{ kind: Stuff.glass, glow: 15 },
		hex(0xdcae62),
	);
	hung(
		[
			[0.001, -0.67],
			[0.05, -0.64],
			[0.095, -0.605],
			[0.095, -0.59],
		],
		metal,
		old,
		far ? 6 : 12,
	);
	if (far) return item;
	add(
		old,
		(s) => {
			for (let k = 0; k < sides; k++) {
				const a = (k / sides) * Math.PI * 2;
				post(
					s,
					[0.09 * Math.cos(a), -0.6, 0.09 * Math.sin(a)],
					[0.123 * Math.cos(a), -0.33, 0.123 * Math.sin(a)],
					[0.014, 0.014],
					{ sides: 4, bevel: 0 },
				);
				const b = ((k + 1) / sides) * Math.PI * 2;
				for (const t of [0.34, 0.68]) {
					const r = 0.09 + 0.033 * t;
					const y = -0.6 + 0.27 * t;
					post(
						s,
						[r * Math.cos(a), y, r * Math.sin(a)],
						[r * Math.cos(b), y, r * Math.sin(b)],
						[0.009, 0.009],
						{ sides: 4, bevel: 0 },
					);
				}
			}
			post(s, [0, -0.67, 0], [0, -0.72, 0], [0.02, 0.008], {
				sides: 6,
				bevel: 0,
			});
		},
		metal,
	);
	return item;
}

const vessel = (
	s: Solid,
	[x, y, z]: V,
	k: number,
	rows: readonly (readonly [number, number])[],
	sides: number,
) => {
	const first = s.position.length / 3;
	spun(s, rounds(rows.map(([a, b]) => [a * k, b * k] as const)), sides);
	for (let i = first; i < s.position.length / 3; i++) {
		s.position[3 * i] = s.position[3 * i]! + x;
		s.position[3 * i + 1] = s.position[3 * i + 1]! + y;
		s.position[3 * i + 2] = s.position[3 * i + 2]! + z;
	}
};
/** A jar for water, with two ears; 0.68 m high. */
function jar(far: boolean) {
	const { item, add } = painted();
	add(
		clay,
		(s) =>
			vessel(
				s,
				[0, 0, 0],
				1,
				far
					? [
							[0, 0],
							[0.08, 0],
							[0.21, 0.32],
							[0.09, 0.57],
							[0.12, 0.68],
							[0, 0.6],
						]
					: [
							[0, 0],
							[0.075, 0],
							[0.085, 0.02],
							[0.17, 0.17],
							[0.212, 0.3],
							[0.205, 0.4],
							[0.15, 0.51],
							[0.092, 0.565],
							[0.086, 0.62],
							[0.118, 0.665],
							[0.118, 0.685],
							[0.095, 0.68],
							[0.07, 0.6],
							[0, 0.55],
						],
				far ? 8 : 20,
			),
		{ kind: Stuff.stone, tinted: 1 },
	);
	if (far) return item;
	add(
		by(clay, 0.93),
		(s) => {
			for (const x of [-1, 1])
				swept(
					s,
					line([
						[x * 0.09, 0.6, 0],
						[x * 0.17, 0.6, 0],
						[x * 0.195, 0.5, 0],
						[x * 0.165, 0.46, 0],
					]),
					[0.028, 0.02],
					{ up: [0, 0, 1], sides: 6, rows: 7 },
				);
			vessel(
				s,
				[0, 0, 0],
				1,
				[
					[0.207, 0.395],
					[0.216, 0.385],
					[0.217, 0.37],
					[0.208, 0.36],
				],
				20,
			);
		},
		{ kind: Stuff.stone, tinted: 1 },
	);
	return item;
}
/** Three open sacks of spice, 1.2 m in a row. */
function spice(far: boolean) {
	const { item, add } = painted();
	const sides = far ? 7 : 16;
	const heaps = [0x9f6a4c, 0xb29a5f, 0x775447].map(hex);
	for (let k = 0; k < 3; k++) {
		const at: V = [(k - 1) * 0.4, 0, (k % 2) * 0.05 - 0.02];
		const big = [1, 0.94, 1.04][k]!;
		add(
			by(hex(0xb7a27c), [1, 0.92, 0.97][k]!),
			(s) =>
				vessel(
					s,
					at,
					big,
					far
						? [
								[0.15, 0],
								[0.19, 0.2],
								[0.18, 0.46],
							]
						: [
								[0, 0],
								[0.14, 0],
								[0.18, 0.05],
								[0.192, 0.2],
								[0.176, 0.38],
								[0.18, 0.42],
								[0.2, 0.44],
								[0.2, 0.47],
								[0.178, 0.48],
								[0.165, 0.45],
							],
					sides,
				),
			{ kind: Stuff.cloth },
		);
		add(
			heaps[k]!,
			(s) =>
				vessel(
					s,
					at,
					big,
					[
						[0.172, 0.45],
						[0.13, 0.49],
						[0.05, 0.575],
						[0, 0.59],
					],
					sides,
				),
			{ kind: Stuff.stone },
		);
	}
	return item;
}
/** Rugs in a pile, and some rolled up that lean behind it; 1.3 m wide. */
function rugs(far: boolean) {
	const { item, add } = painted();
	const tones = [
		0x835349, 0x56626d, 0xa38b68, 0x6d4a44, 0x77725f, 0x906a57,
	].map(hex);
	const cloth: Coat = { kind: Stuff.cloth };
	for (let k = 0; k < 6; k++) {
		const y = k * 0.075;
		const off = [0, 0.02, -0.015, 0.03, -0.02, 0.01][k]!;
		add(
			tones[k]!,
			(s) =>
				block(
					s,
					[-0.62 + off, y + 0.002, -0.2],
					[0.12 + off, y + 0.075, 0.24 + off / 2],
					far ? 0 : 0.022,
					["-y"],
				),
			cloth,
		);
	}
	for (let k = 0; k < 4; k++) {
		const x = 0.24 + k * 0.125;
		const high = 1.02 + [0.05, 0.16, 0, 0.1][k]!;
		// (They lean on the edge of a table.)
		const lean = (y: number) => 0.06 - 0.33 * y;
		add(
			tones[(k + 2) % 6]!,
			(s) =>
				post(s, [x, 0.005, lean(0)], [x, high, lean(high)], [0.118, 0.118], {
					sides: far ? 5 : 10,
					bevel: far ? 0 : 0.012,
				}),
			cloth,
		);
		if (!far)
			add(
				hex(0xd6c8a8),
				(s) =>
					post(
						s,
						[x, 0.12, lean(0.12)],
						[x, 0.17, lean(0.17)],
						[0.124, 0.124],
						{
							sides: 10,
							bevel: 0,
						},
					),
				cloth,
			);
	}
	return item;
}
/** Beaten copper: pans, a ewer and a tray that leans against them; 1.1 m wide. */
function copper(far: boolean) {
	const { item, add } = painted();
	const n = far ? 8 : 20;
	add(
		red,
		(s) =>
			vessel(
				s,
				[-0.33, 0, 0.02],
				1,
				far
					? [
							[0, 0],
							[0.17, 0],
							[0.2, 0.22],
							[0.15, 0.3],
							[0, 0.2],
						]
					: [
							[0, 0],
							[0.13, 0],
							[0.18, 0.05],
							[0.2, 0.15],
							[0.185, 0.25],
							[0.15, 0.3],
							[0.17, 0.33],
							[0.155, 0.33],
							[0.13, 0.29],
							[0, 0.06],
						],
				n,
			),
		metal,
	);
	add(
		brass,
		(s) =>
			vessel(
				s,
				[0.02, 0, 0.1],
				1,
				far
					? [
							[0, 0],
							[0.09, 0],
							[0.11, 0.15],
							[0.03, 0.33],
							[0.05, 0.45],
							[0, 0.5],
						]
					: [
							[0, 0],
							[0.085, 0],
							[0.08, 0.02],
							[0.05, 0.045],
							[0.11, 0.13],
							[0.112, 0.18],
							[0.045, 0.29],
							[0.034, 0.35],
							[0.056, 0.42],
							[0.05, 0.44],
							[0.02, 0.48],
							[0.016, 0.5],
							[0.001, 0.52],
						],
				n,
			),
		metal,
	);
	add(
		red,
		(s) =>
			vessel(
				s,
				[0.36, 0, 0.06],
				0.86,
				far
					? [
							[0, 0],
							[0.15, 0],
							[0.2, 0.12],
							[0, 0.1],
						]
					: [
							[0, 0],
							[0.13, 0],
							[0.19, 0.07],
							[0.21, 0.13],
							[0.2, 0.135],
							[0.17, 0.08],
							[0, 0.02],
						],
				n,
			),
		metal,
	);
	add(
		by(brass, 0.95),
		(s) => {
			const first = s.position.length / 3;
			spun(
				s,
				rounds(
					far
						? [
								[0, 0],
								[0.26, 0],
								[0.27, 0.02],
								[0, 0.015],
							]
						: [
								[0, 0],
								[0.24, 0],
								[0.27, 0.025],
								[0.262, 0.028],
								[0.235, 0.008],
								[0.12, 0.008],
								[0.11, 0.014],
								[0, 0.014],
							],
				),
				far ? 9 : 28,
			);
			// It stands on its rim and leans back.
			const [c, t] = [Math.cos(1.25), Math.sin(1.25)];
			for (let i = first; i < s.position.length / 3; i++)
				for (const [list, off] of [
					[s.position, [0.2, 0.258, -0.2]],
					[s.normal, [0, 0, 0]],
				] as const) {
					const [x, y, z] = [list[3 * i]!, list[3 * i + 1]!, list[3 * i + 2]!];
					[list[3 * i], list[3 * i + 1], list[3 * i + 2]] = [
						x + off[0]!,
						y * c - z * t + off[1]!,
						y * t + z * c + off[2]!,
					];
				}
		},
		metal,
	);
	if (!far)
		add(
			brass,
			(s) => {
				swept(
					s,
					line([
						[0.05, 0.4, 0.1],
						[0.13, 0.38, 0.1],
						[0.15, 0.26, 0.1],
						[0.105, 0.18, 0.1],
					]),
					[0.012, 0.018],
					{ up: [0, 0, 1], sides: 5, rows: 8 },
				);
				swept(
					s,
					line([
						[-0.08, 0.14, 0.1],
						[-0.15, 0.22, 0.1],
						[-0.17, 0.36, 0.1],
					]),
					[0.018, 0.018],
					{ up: [0, 0, 1], sides: 5, rows: 6 },
				);
			},
			metal,
		);
	return item;
}

/** A leaf of a date palm along +z, 3 m long: a rib that bends down, and blades that stand from it in a shallow v. */
function frond(bend: number, rise: number, far: boolean) {
	const { item, add } = painted();
	const long = 3.1;
	const way = (t: number): V => {
		const a = rise - bend * t;
		return [
			0,
			(long * (Math.sin(rise) + Math.sin(a)) * t) / 2,
			(long * (Math.cos(rise) + Math.cos(a)) * t) / 2,
		];
	};
	const green = hex(0x6f7a4a);
	const many = far ? 5 : 24;
	const blade = (s: Solid, a: V, b: V, c: V) => {
		const n: V = [
			(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]),
			(b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]),
			(b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]),
		];
		const up = Math.sign(n[1]) || 1;
		for (const k of [up, -up]) {
			// (Lit as a round crown is, rather than each blade by itself.)
			const look: V = [
				n[0] * k * 0.5,
				Math.abs(n[1]) * (k === up ? 1 : -0.6) + 0.0004,
				n[2] * k * 0.5,
			];
			const own = [a, b, c].map((p) => corner(s, p, look));
			if (k === 1) s.index.push(own[0]!, own[1]!, own[2]!);
			else s.index.push(own[0]!, own[2]!, own[1]!);
		}
	};
	if (!far)
		add(
			hex(0x93905f),
			(s) =>
				swept(
					s,
					way,
					[(t) => 0.055 * (1 - t) + 0.008, (t) => 0.04 * (1 - t) + 0.007],
					{ sides: 3, rows: 6 },
				),
			{ kind: Stuff.leaf },
		);
	for (let k = 0; k < many; k++) {
		const t = 0.14 + (0.86 * (k + 0.5)) / many;
		const p = way(t);
		const q = way(Math.min(1, t + (far ? 0.86 / many : 0.022)));
		const reach = 0.62 * Math.sin(Math.PI * Math.min(1, 0.2 + t * 0.78)) ** 0.7;
		add(
			by(green, 0.86 + ((k * 7) % 5) * 0.06),
			(s) => {
				for (const side of [-1, 1]) {
					const tip: V = [
						side * reach * 0.8,
						(p[1] + q[1]) / 2 + reach * 0.16 - 0.1 * t,
						p[2] + reach * 0.58,
					];
					blade(s, p, q, tip);
				}
			},
			{ kind: Stuff.leaf, tinted: 0.5 },
		);
	}
	return item;
}
/** A date palm, 8 m to the heart of its crown. */
function palm(): Made {
	const make = (far: boolean) => {
		const { item, add } = painted();
		const [high, sides] = [7.4, far ? 6 : 11];
		const lean = (y: number): readonly [number, number] => [
			0.28 * (y / high) ** 2,
			0.1 * Math.sin((y / high) * 3),
		];
		add(
			hex(0x846b51),
			(s) => {
				const rows = far ? 3 : 30;
				const first = s.position.length / 3;
				const list: [number, number][] = [];
				for (let k = 0; k <= rows; k++) {
					const y = (k / rows) * high;
					const r = 0.215 - 0.055 * (y / high) + 0.07 * Math.exp(-y * 3);
					list.push([r, y]);
					if (!far && k < rows)
						list.push([r + 0.035, y + (high / rows) * 0.82]);
				}
				list.push([0, high + 0.05]);
				spun(s, rounds(list), sides);
				for (let i = first; i < s.position.length / 3; i++) {
					const [dx, dz] = lean(s.position[3 * i + 1]!);
					s.position[3 * i] = s.position[3 * i]! + dx;
					s.position[3 * i + 2] = s.position[3 * i + 2]! + dz;
				}
			},
			{ kind: Stuff.woodUp },
		);
		const [cx, cz] = lean(high);
		if (!far) {
			// Stubs of leaves that were cut, and the fruit.
			add(
				hex(0x9c8258),
				(s) => {
					for (let k = 0; k < 22; k++) {
						const [a, y] = [k * 2.4, high - 0.95 + k * 0.042];
						const [c, t] = [Math.cos(a), Math.sin(a)];
						post(
							s,
							[cx + c * 0.12, y, cz + t * 0.12],
							[cx + c * 0.33, y + 0.24, cz + t * 0.33],
							[0.1, 0.05],
							{ sides: 4, bevel: 0 },
						);
					}
				},
				{ kind: Stuff.woodUp },
			);
			add(
				hex(0xa06a35),
				(s) => {
					for (let k = 0; k < 5; k++) {
						const a = k * 1.26 + 0.4;
						vessel(
							s,
							[cx + Math.cos(a) * 0.52, high - 0.78, cz + Math.sin(a) * 0.52],
							1,
							[
								[0, 0],
								[0.09, 0.08],
								[0.12, 0.25],
								[0.05, 0.5],
								[0, 0.56],
							],
							7,
						);
					}
				},
				{ kind: Stuff.leaf },
			);
		}
		return { item, crown: [cx, high, cz] as const };
	};
	const [near, far] = [make(false), make(true)];
	const chance = randomOf(17, 4);
	/** Young ones stand up in the middle; the old ones hang. */
	const whorls = [
		{ many: 9, rise: 1.25, bend: 1.15, size: 0.86 },
		{ many: 13, rise: 0.72, bend: 1.5, size: 1 },
		{ many: 13, rise: 0.12, bend: 1.45, size: 0.95 },
	] as const;
	const places = whorls.map(({ many, size }, w) =>
		Array.from({ length: many }, (_, k) => [
			near.crown[0],
			near.crown[1] - 0.05 - w * 0.11,
			near.crown[2],
			((k + (chance() - 0.5) * 0.5) / many) * Math.PI * 2 + w * 0.7,
			(chance() - 0.5) * 0.24,
			size * (0.9 + chance() * 0.18),
			1,
			1,
		]),
	);
	for (const [w, { many, rise, bend, size }] of whorls.entries()) {
		const leaf = frond(bend, rise, true);
		for (let k = 0; k < many; k += 2) {
			const [x, y, z, turn] = places[w]![k]!;
			const first = far.item.position.length / 3;
			const [c, s] = [
				Math.cos(turn!) * size * 1.1,
				Math.sin(turn!) * size * 1.1,
			];
			for (let i = 0; i < leaf.position.length; i += 3) {
				const [a, b, d] = [
					leaf.position[i]!,
					leaf.position[i + 1]!,
					leaf.position[i + 2]!,
				];
				far.item.position.push(
					x! + a * c * 1.5 + d * s,
					y! + b * size,
					z! - a * s * 1.5 + d * c,
				);
				const [p, q, r] = [
					leaf.normal[i]!,
					leaf.normal[i + 1]!,
					leaf.normal[i + 2]!,
				];
				far.item.normal.push(
					p * Math.cos(turn!) + r * Math.sin(turn!),
					q,
					r * Math.cos(turn!) - p * Math.sin(turn!),
				);
			}
			far.item.color.push(...leaf.color);
			far.item.look.push(...leaf.look);
			far.item.index.push(...leaf.index.map((i) => i + first));
		}
	}
	return {
		near: near.item,
		far: far.item,
		pieces: whorls.map(({ rise, bend }, w) => ({
			shape: frond(bend, rise, false),
			places: places[w]!,
		})),
	};
}

/** Things turned on a wheel or beaten round, set down side by side: where each stands, how large, and its outline from the ground up. */
type Turned = readonly [
	at: V,
	size: number,
	rgb: Rgb,
	rows: readonly (readonly [number, number])[],
];
function setOut(
	add: ReturnType<typeof painted>["add"],
	list: readonly Turned[],
	coat: Coat,
	sides: number,
) {
	for (const [at, size, rgb, rows] of list)
		add(rgb, (s) => vessel(s, at, size, rows, sides), coat);
}
/** A wide pot with a lid, for oil or for dates; 0.56 m high. */
function crock(far: boolean) {
	const { item, add } = painted();
	const coat: Coat = { kind: Stuff.stone, tinted: 1 };
	setOut(
		add,
		far
			? [
					[
						[0, 0, 0],
						1,
						clay,
						[
							[0.14, 0],
							[0.27, 0.24],
							[0.17, 0.44],
							[0.04, 0.54],
							[0, 0.56],
						],
					],
				]
			: [
					[
						[0, 0, 0],
						1,
						clay,
						[
							[0, 0],
							[0.14, 0],
							[0.155, 0.02],
							[0.25, 0.14],
							[0.275, 0.25],
							[0.25, 0.35],
							[0.18, 0.42],
							[0.175, 0.45],
							[0.21, 0.47],
							[0.21, 0.485],
							[0, 0.47],
						],
					],
					[
						[0, 0, 0],
						1,
						by(clay, 0.86),
						[
							[0.195, 0.482],
							[0.19, 0.5],
							[0.06, 0.535],
							[0.03, 0.54],
							[0.045, 0.565],
							[0.03, 0.585],
							[0, 0.588],
						],
					],
					// Two lines drawn in the wet clay, and the ridge between them.
					[
						[0, 0, 0],
						1,
						by(clay, 0.8),
						[
							[0.268, 0.27],
							[0.279, 0.275],
							[0.276, 0.295],
							[0.262, 0.3],
						],
					],
				],
		coat,
		far ? 8 : 20,
	);
	return item;
}
/** Bowls in piles with plates stood up behind them, glazed; 0.72 m wide, for a shelf. */
function bowls(far: boolean) {
	const { item, add } = painted();
	const [blue, green, cream, brown] = [
		0x5d7280, 0x6d8883, 0xc6bba2, 0x877060,
	].map(hex) as [Rgb, Rgb, Rgb, Rgb];
	const coat: Coat = { kind: glazed };
	const sides = far ? 7 : 14;
	const piles: Turned[] = [];
	for (const [k, [x, many, rgb]] of (
		[
			[-0.26, 4, green],
			[0.0, 5, cream],
			[0.25, 3, blue],
		] as const
	).entries())
		for (let i = 0; i < (far ? 1 : many); i++)
			piles.push([
				[x, i * 0.035, 0.06],
				[1, 0.92, 1.05][k]!,
				by(rgb, 1 - (i % 2) * 0.12),
				far
					? [
							[0.05, 0],
							[0.105, 0.06 + many * 0.035],
							[0, 0.03 + many * 0.035],
						]
					: i < many - 1
						? [
								[0.05, 0.01],
								[0.09, 0.04],
								[0.108, 0.075],
							]
						: [
								[0.05, 0.01],
								[0.09, 0.04],
								[0.108, 0.075],
								[0.1, 0.075],
								[0, 0.03],
							],
			]);
	setOut(add, piles, coat, sides);
	for (const [x, r, rgb] of [
		[-0.13, 0.14, blue],
		[0.13, 0.15, brown],
	] as const)
		add(
			rgb,
			(s) =>
				facingOut(
					s,
					[x, r + 0.005, -0.09],
					far
						? [
								[r, 0],
								[r * 0.6, -0.02],
								[0, -0.02],
							]
						: [
								[r, 0],
								[r * 0.98, 0.008],
								[r * 0.72, -0.012],
								[r * 0.6, -0.02],
								[0, -0.02],
							],
					far ? 9 : 22,
					0.22,
				),
			coat,
		);
	return item;
}
/** Turned about a line that looks out of a wall, and leaned back by `lean`. */
function facingOut(
	s: Solid,
	at: V,
	rows: readonly (readonly [number, number])[],
	sides: number,
	lean = 0,
) {
	const first = s.position.length / 3;
	spun(s, rounds([...rows]), sides);
	const [c, t] = [Math.cos(Math.PI / 2 - lean), Math.sin(Math.PI / 2 - lean)];
	for (let i = first; i < s.position.length / 3; i++)
		for (const [list, off] of [
			[s.position, at],
			[s.normal, [0, 0, 0]],
		] as const) {
			const [x, y, z] = [list[3 * i]!, list[3 * i + 1]!, list[3 * i + 2]!];
			[list[3 * i], list[3 * i + 1], list[3 * i + 2]] = [
				x + off[0]!,
				y * c - z * t + off[1]!,
				y * t + z * c + off[2]!,
			];
		}
}
/** A tray of beaten copper that hangs on a wall by its rim; 0.56 m across, from the nail it hangs on down. */
function tray(far: boolean) {
	const { item, add } = painted();
	add(
		red,
		(s) =>
			facingOut(
				s,
				[0, -0.28, 0.012],
				far
					? [
							[0.28, 0],
							[0.26, 0.03],
							[0.2, 0.01],
							[0, 0.014],
						]
					: [
							[0.262, 0],
							[0.28, 0.024],
							[0.272, 0.032],
							[0.245, 0.012],
							[0.19, 0.01],
							[0.18, 0.018],
							[0.17, 0.01],
							[0.1, 0.01],
							[0.09, 0.02],
							[0.075, 0.014],
							[0.03, 0.024],
							[0, 0.028],
						],
				far ? 10 : 30,
			),
		{ kind: Stuff.metal, tinted: 1 },
	);
	return item;
}
/** Pots, a jug and a coffee pot for a shelf; 0.74 m wide. */
function pots(far: boolean) {
	const { item, add } = painted();
	const sides = far ? 7 : 18;
	setOut(
		add,
		[
			[
				[-0.25, 0, 0],
				1,
				red,
				far
					? [
							[0.09, 0],
							[0.12, 0.1],
							[0.08, 0.2],
							[0, 0.2],
						]
					: [
							[0, 0],
							[0.09, 0],
							[0.12, 0.05],
							[0.122, 0.11],
							[0.085, 0.17],
							[0.098, 0.2],
							[0.088, 0.2],
							[0, 0.15],
						],
			],
			[
				[0.02, 0, -0.01],
				1,
				brass,
				far
					? [
							[0.06, 0],
							[0.085, 0.09],
							[0.03, 0.22],
							[0.05, 0.3],
							[0, 0.34],
						]
					: [
							[0, 0],
							[0.065, 0],
							[0.05, 0.02],
							[0.082, 0.07],
							[0.085, 0.11],
							[0.04, 0.19],
							[0.032, 0.24],
							[0.05, 0.285],
							[0.044, 0.3],
							[0.015, 0.33],
							[0.012, 0.35],
							[0, 0.36],
						],
			],
			[
				[0.26, 0, 0.01],
				0.95,
				by(red, 0.92),
				far
					? [
							[0.12, 0],
							[0.13, 0.13],
							[0.05, 0.19],
							[0, 0.21],
						]
					: [
							[0, 0],
							[0.115, 0],
							[0.128, 0.02],
							[0.128, 0.12],
							[0.135, 0.125],
							[0.13, 0.14],
							[0.07, 0.17],
							[0.02, 0.18],
							[0.024, 0.205],
							[0, 0.215],
						],
			],
		],
		metal,
		sides,
	);
	if (far) return item;
	add(
		brass,
		(s) => {
			swept(
				s,
				line([
					[0.05, 0.27, -0.01],
					[0.12, 0.25, -0.01],
					[0.125, 0.15, -0.01],
					[0.08, 0.1, -0.01],
				]),
				[0.01, 0.014],
				{ up: [0, 0, 1], sides: 5, rows: 7 },
			);
			swept(
				s,
				line([
					[-0.06, 0.1, -0.01],
					[-0.115, 0.17, -0.01],
					[-0.125, 0.27, -0.01],
				]),
				[0.014, 0.014],
				{ up: [0, 0, 1], sides: 5, rows: 6 },
			);
		},
		metal,
	);
	return item;
}
/** A box in ten parts, each with its heap: spices, roots and dried flowers. It slopes to whoever buys; 1.2 m wide. */
function bins(far: boolean) {
	const { item, add } = painted();
	const heaps = [
		0xa8643f, 0xb99a4a, 0x7d4c3c, 0x8c8a55, 0xc2ab7e, 0x9d5548, 0x5f4a3b,
		0xb07f3f, 0x8f6d78, 0xa99a77,
	].map(hex);
	const [wide, deep, rise] = [1.2, 0.56, 0.1];
	const up = (z: number) => rise * (0.5 - z / deep);
	const pale: Coat = { kind: Stuff.wood };
	const tone = hex(0x7f6147);
	// The boards round it and between the parts: their tops follow the slope.
	const slab = (x0: number, x1: number, high: number) => (s: Solid) =>
		plate(
			s,
			[
				[deep / 2, 0],
				[deep / 2, high + up(deep / 2)],
				[-deep / 2, high + up(-deep / 2)],
				[-deep / 2, 0],
			].toReversed() as [number, number][],
			"x",
			[x0, x1],
		);
	for (const x of far
		? [-0.6, 0.576]
		: [-0.6, -0.372, -0.132, 0.108, 0.348, 0.576])
		add(tone, slab(x, x + 0.024, 0.13), pale);
	for (const z of far
		? [deep / 2 - 0.02, -deep / 2]
		: [deep / 2 - 0.02, -0.01, -deep / 2])
		add(
			by(tone, 1.08),
			(s) =>
				block(s, [-0.6, 0, z], [0.6, 0.135 + up(z), z + 0.02], far ? 0 : 0.004),
			pale,
		);
	for (let k = 0; k < 10; k++) {
		const [i, j] = [k % 5, k < 5 ? 0 : 1];
		const [x, z] = [(i - 2) * (wide / 5), j ? -0.145 : 0.135];
		const y = 0.075 + up(z);
		add(
			heaps[(k * 3 + j) % 10]!,
			(s) => {
				// A heap that fills its square, higher in the middle.
				const [w, d, h] = [0.108, 0.125, 0.085 + 0.02 * ((k * 7) % 3)];
				const rings = far ? 1 : 3;
				const round = far ? 4 : 12;
				const at = (r: number, a: number): V => {
					const share = r / rings;
					const [c, t] = [Math.cos(a), Math.sin(a)];
					const square = 1 / Math.max(Math.abs(c), Math.abs(t));
					const reach = share * (1 + (square - 1) * share);
					return [
						x + c * reach * w,
						y + h * (1 - share ** 1.4) + 0.006 * Math.sin(a * 5 + k),
						z + t * reach * d,
					];
				};
				const turn = far ? Math.PI / 4 : 0;
				const top = corner(s, [x, y + h, z], [0, 1, 0]);
				let last: number[] = [];
				for (let r = 1; r <= rings; r++) {
					const own = Array.from({ length: round }, (_, n) => {
						const a = turn + (n / round) * Math.PI * 2;
						return corner(s, at(r, a), [
							Math.cos(a) * 0.55,
							0.8,
							Math.sin(a) * 0.55,
						]);
					});
					for (let n = 0; n < round; n++) {
						const m = (n + 1) % round;
						if (r === 1) face(s, top, own[m]!, own[n]!);
						else {
							face(s, last[n]!, own[m]!, own[n]!);
							face(s, last[n]!, last[m]!, own[m]!);
						}
					}
					last = own;
				}
			},
			{ kind: Stuff.stone },
		);
	}
	if (!far)
		// A scoop left in one of them.
		add(
			brass,
			(s) => {
				post(s, [0.26, 0.22, 0.06], [0.33, 0.31, 0.17], [0.016, 0.016], {
					sides: 6,
					bevel: 0,
				});
				vessel(
					s,
					[0.245, 0.165, 0.045],
					1,
					[
						[0, 0],
						[0.035, 0.012],
						[0.045, 0.045],
						[0.04, 0.045],
						[0, 0.015],
					],
					9,
				);
			},
			metal,
		);
	return item;
}
/** Cloths folded and piled on a shelf in three piles; 0.78 m wide, 0.36 high. */
function bolts(far: boolean) {
	const { item, add } = painted();
	const tones = [
		0x845c55, 0x5a6874, 0xab9874, 0x68766d, 0xc2b69c, 0x76555f, 0x957257,
		0x535a63, 0xa58f86,
	].map(hex);
	const cloth: Coat = { kind: Stuff.cloth, tinted: 0.6 };
	for (let p = 0; p < 3; p++) {
		const x = (p - 1) * 0.265;
		const many = [5, 4, 6][p]!;
		let y = 0;
		for (let k = 0; k < many; k++) {
			const h = 0.052 + 0.018 * ((k * 5 + p * 3) % 3);
			const [w, off] = [
				0.115 + 0.007 * ((k * 3 + p) % 3),
				0.008 * (((k * 2 + p) % 3) - 1),
			];
			add(
				tones[(p * 4 + k * 2) % 9]!,
				(s) =>
					block(
						s,
						[x - w + off, y, -0.13],
						[x + w + off, y + h - 0.002, 0.13 + off],
						far ? 0 : 0.02,
						k ? ["-z", "-y"] : ["-z", "-y"],
					),
				cloth,
			);
			y += h;
		}
	}
	return item;
}
/** A rug that hangs from a rail: 1.15 by 1.9 m, its top at nought. What is woven in it is drawn (../../src/parts/medina/glsl.ts). */
function rug(far: boolean) {
	const { item, add } = painted();
	const [half, long] = [0.575, 1.9];
	const [n, m] = far ? [1, 1] : [8, 6];
	add(
		hex(0x86584e),
		(s) => {
			const wave = (x: number, y: number) =>
				0.03 + (far ? 0 : 0.016 * Math.sin(x * 9 + 0.6) * (y / long) ** 0.7);
			const own: number[][] = [];
			for (let j = 0; j <= m; j++)
				own.push(
					Array.from({ length: n + 1 }, (_, i) => {
						const [x, y] = [-half + (2 * half * i) / n, (long * j) / m];
						const e = 0.01;
						return corner(
							s,
							[x, -y, wave(x, y)],
							[-(wave(x + e, y) - wave(x - e, y)) / (2 * e), 0, 1],
						);
					}),
				);
			for (let j = 0; j < m; j++)
				for (let i = 0; i < n; i++) {
					const [a, b] = [own[j]!, own[j + 1]!];
					face(s, b[i]!, b[i + 1]!, a[i + 1]!);
					face(s, b[i]!, a[i + 1]!, a[i]!);
				}
			// Its edge, so that it is no sheet of paper when one goes by.
			for (const x of [-half, half])
				block(s, [x - 0.008, -long, 0.004], [x + 0.008, 0, 0.034], 0, ["-z"]);
		},
		{ kind: woven, tinted: 1 },
	);
	return item;
}
/** A low stool with a seat of cord, 0.4 m high. */
function stool(far: boolean) {
	const { item, add } = painted();
	const r = 0.17;
	add(
		by(teak, 0.95),
		(s) => {
			for (const x of [-r, r])
				for (const z of [-r, r])
					block(
						s,
						[x - 0.022, 0, z - 0.022],
						[x + 0.022, 0.42, z + 0.022],
						far ? 0 : 0.006,
						["-y"],
					);
			if (far) return;
			for (const y of [0.12, 0.27])
				for (const side of [-r, r]) {
					block(s, [-r, y, side - 0.012], [r, y + 0.026, side + 0.012], 0);
					block(
						s,
						[side - 0.012, y + 0.04, -r],
						[side + 0.012, y + 0.066, r],
						0,
					);
				}
		},
		wood,
	);
	add(
		hex(0xb39c70),
		(s) => block(s, [-r, 0.36, -r], [r, 0.4, r], far ? 0 : 0.012),
		{ kind: Stuff.cloth },
	);
	return item;
}
/** Scales that hang from a hook: a beam of brass and two pans; 0.5 m wide. */
function scales(far: boolean) {
	const { item, add } = painted();
	const thin = { sides: far ? 3 : 5, bevel: 0 };
	add(
		brass,
		(s) => {
			post(s, [0, 0, 0], [0, -0.2, 0], [0.012, 0.012], thin);
			post(s, [-0.24, -0.185, 0], [0.24, -0.2, 0], [0.016, 0.016], thin);
			for (const [x, y] of [
				[-0.235, -0.185],
				[0.235, -0.2],
			] as const) {
				for (let k = 0; k < 3; k++) {
					const a = (k / 3) * Math.PI * 2 + 0.4;
					post(
						s,
						[x, y, 0],
						[x + 0.095 * Math.cos(a), y - 0.3, 0.095 * Math.sin(a)],
						[0.005, 0.005],
						{ sides: 3, bevel: 0 },
					);
				}
				vessel(
					s,
					[x, y - 0.33, 0],
					1,
					far
						? [
								[0, 0],
								[0.1, 0.032],
								[0, 0.02],
							]
						: [
								[0, 0],
								[0.06, 0.008],
								[0.1, 0.034],
								[0.096, 0.036],
								[0.055, 0.014],
								[0, 0.006],
							],
					far ? 6 : 14,
				);
			}
		},
		metal,
	);
	return item;
}
/** A round basket of dates or dried limes, 0.46 m across. */
function basket(far: boolean) {
	const { item, add } = painted();
	const sides = far ? 8 : 18;
	add(
		hex(0xb0966a),
		(s) =>
			vessel(
				s,
				[0, 0, 0],
				1,
				far
					? [
							[0.16, 0],
							[0.23, 0.17],
							[0.2, 0.15],
						]
					: [
							[0, 0],
							[0.155, 0],
							[0.17, 0.015],
							[0.205, 0.09],
							[0.222, 0.15],
							[0.234, 0.165],
							[0.225, 0.178],
							[0.205, 0.165],
							[0.195, 0.14],
						],
				sides,
			),
		{ kind: Stuff.cloth },
	);
	const chance = randomOf(41, 6);
	const tone = hex(0x6f4634);
	add(
		by(tone, 0.8),
		(s) =>
			vessel(
				s,
				[0, 0, 0],
				1,
				[
					[0.205, 0.14],
					[0.12, 0.185],
					[0, 0.205],
				],
				sides,
			),
		{ kind: Stuff.stone, tinted: 1 },
	);
	if (far) return item;
	for (let k = 0; k < 24; k++) {
		const [r, a] = [0.185 * Math.sqrt(chance()), chance() * 6.28];
		const size = 0.03 + chance() * 0.008;
		add(
			by(tone, 0.85 + chance() * 0.5),
			(s) =>
				vessel(
					s,
					[r * Math.cos(a), 0.198 - 1.35 * r * r - size * 0.5, r * Math.sin(a)],
					size,
					[
						[0.98, 0.5],
						[0.7, 1.15],
						[0, 1.4],
					],
					6,
				),
			{ kind: Stuff.stone, tinted: 1 },
		);
	}
	return item;
}
/** Basil in a clay pot, as it stands by a door; 0.62 m high. */
function herb(far: boolean) {
	const { item, add } = painted();
	setOut(
		add,
		[
			[
				[0, 0, 0],
				1,
				hex(0xa27358),
				far
					? [
							[0.1, 0],
							[0.15, 0.25],
							[0, 0.22],
						]
					: [
							[0, 0],
							[0.1, 0],
							[0.135, 0.2],
							[0.155, 0.205],
							[0.157, 0.25],
							[0.135, 0.25],
							[0, 0.22],
						],
			],
		],
		{ kind: Stuff.stone, tinted: 1 },
		far ? 7 : 16,
	);
	const chance = randomOf(43, 8);
	const many = far ? 14 : 84;
	const green = hex(0x66784a);
	for (let k = 0; k < many; k++) {
		const [a, lean] = [k * 2.4, Math.sqrt((k + 0.5) / many)];
		const at: V = [
			0.17 * lean * Math.cos(a),
			0.3 + 0.27 * (1 - lean ** 2) + 0.05 * chance(),
			0.17 * lean * Math.sin(a),
		];
		const big = (far ? 0.12 : 0.052) * (0.8 + 0.5 * chance());
		const [out, side]: [V, V] = [
			[Math.cos(a) * 0.8, 0.45 - 0.5 * lean, Math.sin(a) * 0.8],
			[-Math.sin(a), 0, Math.cos(a)],
		];
		const on = (u: number, v: number): V => [
			at[0] + (out[0] * u + side[0] * v) * big,
			at[1] + out[1] * u * big,
			at[2] + (out[2] * u + side[2] * v) * big,
		];
		add(
			by(green, 0.78 + 0.5 * chance()),
			(s) => {
				const four = [on(-0.6, 0), on(0.3, 0.55), on(1.2, 0), on(0.3, -0.55)];
				for (const sign of [1, -1]) {
					// (As it lies, and lit a little as the whole bush is.)
					const look: V = [
						-out[1] * Math.cos(a) * sign + out[0] * 0.3,
						0.8 * sign,
						-out[1] * Math.sin(a) * sign + out[2] * 0.3,
					];
					const own = four.map((p) => corner(s, p, look));
					if (sign > 0) own.reverse();
					face(s, own[0]!, own[1]!, own[2]!);
					face(s, own[0]!, own[2]!, own[3]!);
				}
			},
			{ kind: Stuff.leaf },
		);
	}
	return item;
}

const all: Record<string, () => Made> = {
	roshan: () => plain(roshan),
	takhrim: () => plain(takhrim),
	gate: () => plain(gate),
	alem: () => plain(alem),
	lantern: () => plain(lantern),
	jar: () => plain(jar),
	spice: () => plain(spice),
	rugs: () => plain(rugs),
	copper: () => plain(copper),
	crock: () => plain(crock),
	bowls: () => plain(bowls),
	tray: () => plain(tray),
	pots: () => plain(pots),
	bins: () => plain(bins),
	bolts: () => plain(bolts),
	rug: () => plain(rug),
	stool: () => plain(stool),
	scales: () => plain(scales),
	basket: () => plain(basket),
	herb: () => plain(herb),
	palm,
};
await ready();
for (const [name, make] of Object.entries(all)) {
	if (process.argv.length > 2 && !process.argv.slice(2).includes(name))
		continue;
	const made = make();
	const bytes = packed(name, made, name === "palm" ? 0.5 : 0.45);
	const faults = await faultsOfPropFile(name, bytes);
	console.log(
		name,
		`${(bytes.length / 1024).toFixed(1)} KB`,
		made.near.index.length / 3,
		made.far.index.length / 3,
		faults.join(", "),
	);
	if (faults.length) process.exitCode = 1;
	else
		await Bun.write(
			new URL(`../../src/parts/medina/assets/${name}.glb`, import.meta.url),
			bytes,
		);
}
