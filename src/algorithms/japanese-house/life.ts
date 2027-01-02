import {
	cedar,
	iron,
	lime,
	wood,
	shadow,
	soot,
	stone,
	pot,
	type Builder,
} from "../edo/build";
import { painting, rod } from "./fittings";
import { drawers } from "../edo/fittings";
import { brass } from "../edo/palace";
import { turned, quad, type Of, type P } from "../house/pieces";
import { add, type V } from "../vector";
import { randomOf } from "../random";
import { tradeHall } from "./trade";
import type { Site } from "./plan";

const ink: Of = { stuff: "paint", tint: [0.098, 0.091, 0.083] };
const rope: Of = { stuff: "straw", tint: [0.76, 0.614, 0.39] };
const red: Of = { stuff: "paint", tint: [0.481, 0.171, 0.105] };
const blue: Of = { stuff: "cloth", tint: [0.154, 0.258, 0.307] };
const lacquer: Of = { stuff: "paint", tint: [0.224, 0.108, 0.096] };
const bowl: Of = { stuff: "tile", tint: [0.67, 0.747, 0.69] };
const round = (b: Builder, base: V, profile: P[], of: Of, n = 20) =>
	turned(b.out, b.f, base, profile, of, n);

export function desk(b: Builder, w: number, h: number, of: Of) {
	for (const x of [-w + 0.073, w - 0.073])
		for (const z of [-0.218, 0.218]) {
			b.box(x - 0.03, x + 0.03, 0, h, z - 0.034, z + 0.034, of);
			b.box(x - 0.038, x + 0.038, 0.02, 0.044, z - 0.043, z + 0.043, brass);
		}
	b.box(-w + 0.052, w - 0.052, h - 0.114, h - 0.055, -0.218, 0.218, of);
	for (const s of [-1, 1]) {
		const a = b.here([0, 0, 0], s < 0 ? Math.PI : 0);
		a.box(-w + 0.042, w - 0.042, h - 0.081, h - 0.068, 0.218, 0.256, of);
		a.box(-w + 0.088, w - 0.088, h - 0.113, h - 0.105, 0.218, 0.224, soot);
		for (const k of [-1, 1]) {
			const x = k * (w - 0.073);
			a.bar(
				[x, h * 0.34, 0.213],
				[x - k * 0.126, h - 0.086, 0.213],
				0.022,
				0.026,
				of,
			);
			a.box(x - 0.033, x + 0.033, h - 0.119, h - 0.079, 0.251, 0.256, iron);
			for (const off of [-0.019, 0.019])
				rod(
					a,
					[x + off, h - 0.098, 0.255],
					[x + off, h - 0.098, 0.26],
					0.005,
					brass,
					0.003,
					7,
				);
		}
	}
	b.box(-w, w, h - 0.056, h, -0.291, 0.291, of);
	b.box(-w + 0.001, w - 0.001, h - 0.027, h - 0.022, -0.293, 0.293, brass);
}
function inkstone(b: Builder) {
	const granite: Of = { ...iron, tint: [0.187, 0.179, 0.177] };
	// Rounded tray, a shallow grinding surface sloping into the deep ink well.
	const stone = b.here([0.19, 0, -0.012]);
	stone.box(-0.077, 0.077, 0, 0.018, -0.12, 0.12, granite);
	stone.box(-0.064, 0.064, 0.018, 0.025, -0.023, 0.112, granite);
	for (const s of [-1, 1]) {
		const z = s * 0.114,
			x = s * 0.07;
		stone.box(-0.072, 0.072, 0.018, 0.032, z - 0.006, z + 0.006, granite);
		stone.box(x - 0.007, x + 0.007, 0.018, 0.032, -0.117, 0.117, granite);
		rod(stone, [x, 0.032, -0.117], [x, 0.032, 0.117], 0.006, granite);
		rod(stone, [-0.069, 0.032, z], [0.069, 0.032, z], 0.006, granite);
	}
	quad(
		stone.out,
		stone.f,
		[
			[-0.064, 0.025, -0.023],
			[0.064, 0.025, -0.023],
			[0.064, 0.019, -0.058],
			[-0.064, 0.019, -0.058],
		],
		granite,
	);
	stone.box(-0.063, 0.063, 0.018, 0.021, -0.108, -0.034, {
		stuff: "tile",
		tint: [0.043, 0.039, 0.05],
		seed: 215,
	});
	// Turn the brush and its split tip along the same axis.
	const p = (t: number): V => [
		0.352 - 0.077 * t,
		0.009 + 0.007 * t,
		-0.166 + 0.353 * t,
	];
	rod(b, p(0), p(0.83), 0.006, cedar, 0.007, 12);
	for (const t of [0.013, 0.041, 0.74, 0.82])
		rod(b, p(t), p(t + 0.013), 0.007, ink, 0.007, 12);
	rod(b, p(0.833), p(0.871), 0.007, brass, 0.008, 12);
	rod(b, p(0.871), p(0.911), 0.006, lime, 0.009, 12);
	rod(b, p(0.911), p(0.97), 0.009, soot, 0.004, 12);
	rod(b, p(0.97), add(p(1), [-0.004, -0.005, 0]), 0.004, ink, 0.0006, 9);
	const rest = b.here([0.311, 0, 0.033], -0.216);
	rest.box(-0.032, 0.032, 0, 0.006, -0.009, 0.009, bowl);
	for (const s of [-1, 1])
		rod(rest, [s * 0.011, 0.004, 0], [s * 0.027, 0.023, 0], 0.008, bowl, 0.004);
}
export function papers(b: Builder, counting: boolean, document = false) {
	const book = b.here([-0.132, 0, 0], 0.12);
	book.box(-0.182, 0.182, 0, 0.022, -0.142, 0.142, lime);
	for (const s of [-1, 1])
		book.box(
			s * 0.09 - 0.089,
			s * 0.09 + 0.089,
			0.022,
			0.026,
			-0.142,
			0.142,
			lime,
		);
	for (let i = 0; i < 5; i++) {
		const y = 0.002 + i * 0.004;
		for (const s of [-1, 1]) {
			const x = 0.182 * s,
				z = 0.142 * s;
			book.box(-0.181, 0.181, y, y + 0.00065, z - 0.0006, z + 0.0006, {
				...lime,
				tint: [0.633, 0.563, 0.457],
			});
			book.box(x - 0.0005, x + 0.0005, y, y + 0.00065, -0.142, 0.142, {
				...lime,
				tint: [0.706, 0.604, 0.491],
			});
		}
	}
	const roll = randomOf(12);
	if (document) {
		const f = book.here([-0.179, 0.0268, 0.138]).f;
		painting(
			{ ...book, f: { ...f, y: [-f.z[0], 0, -f.z[2]], z: f.y } },
			0.358,
			0.276,
			227,
		);
	} else
		for (let i = -7; i <= 7; i++)
			if (i !== 0)
				for (let j = 0; j < 12; j++) {
					const z = j * 0.018 - 0.107;
					book.box(
						i * 0.021,
						i * 0.021 + 0.002 + roll() * 0.006,
						0.026,
						0.0266,
						z,
						z + 0.004 + roll() * 0.011,
						iron,
					);
				}
	if (!counting) {
		inkstone(b);
		return;
	}
	const a = b.here([0.29, 0, 0], -0.16);
	for (const s of [-1, 1]) {
		a.box(-0.184, 0.184, 0, 0.024, s * 0.076 - 0.005, s * 0.076 + 0.005, soot);
		a.box(s * 0.179 - 0.005, s * 0.179 + 0.005, 0, 0.024, -0.076, 0.076, soot);
	}
	a.box(-0.18, 0.18, 0.003, 0.024, -0.026, -0.02, soot);
	for (let i = 0; i < 15; i++) {
		const x = (i - 7) * 0.022;
		a.box(x - 0.002, x + 0.002, 0.009, 0.013, -0.076, 0.076, cedar);
		const n = i % 5;
		for (let j = 0; j < 6; j++) {
			const z =
				j < 2
					? -0.06 + 0.014 * j
					: -0.009 + 0.015 * (j - 2) + (j - 2 >= n ? 0.024 : 0);
			const f = a.here([x, 0.012, z]).f;
			turned(
				a.out,
				{ ...f, y: f.z, z: [0, -1, 0] },
				[0, 0, 0],
				[
					[0.005, -0.006],
					[0.01, 0],
					[0.005, 0.006],
				],
				wood,
				8,
			);
		}
	}
}

function cup(b: Builder, x: number, h: number, z: number) {
	round(
		b,
		[x, h, z],
		[
			[0.028, 0],
			[0.031, 0.014],
			[0.048, 0.043],
			[0.052, 0.087],
			[0.047, 0.087],
			[0.044, 0.062],
			[0.003, 0.046],
		],
		bowl,
	);
	round(
		b,
		[x, h + 0.065, z],
		[
			[0.045, 0],
			[0.001, 0.001],
		],
		{ stuff: "tile", tint: [0.38, 0.364, 0.171] },
	);
	for (const y of [0.066, 0.075])
		round(
			b,
			[x, h + y, z],
			[
				[0.052, 0],
				[0.052, 0.003],
			],
			blue,
		);
}

function provisions(b: Builder) {
	for (const y of [0.06, 0.542, 1.028, 1.579])
		b.box(-0.72, 0.72, y, y + 0.051, -0.05, 0.36, wood);
	for (const x of [-0.683, 0.683])
		b.box(x - 0.029, x + 0.029, 0, 1.632, -0.041, 0.35, soot);
	for (const x of [-0.414, 0, 0.414]) {
		round(
			b,
			[x, 0.111, 0.144],
			[
				[0.115, 0],
				[0.153, 0.214],
				[0.127, 0.295],
				[0.081, 0.325],
				[0.094, 0.351],
				[0.003, 0.353],
			],
			lacquer,
		);
		for (let i = 0; i < 5; i++)
			round(
				b,
				[x, 0.593 + i * 0.027, 0.137],
				[
					[0.054, 0],
					[0.121, 0.094],
					[0.112, 0.095],
					[0.052, 0.017],
				],
				i % 2 === 0 ? soot : red,
			);
		cup(b, x, 1.079, 0.15);
	}
}

function alcove(b: Builder, sword: boolean) {
	b.box(-0.774, 0.774, 0, 0.076, -0.124, 0.39, soot);
	b.box(-0.774, 0.774, 0.076, 0.104, -0.124, 0.409, wood);
	b.box(-0.76, 0.76, 0.104, 2.14, -0.09, -0.063, lime);
	for (const x of [-0.77, 0.77])
		b.box(x - 0.048, x + 0.048, 0, 2.27, -0.13, 0.411, wood);
	b.box(-0.8, 0.8, 2.06, 2.24, -0.12, 0.411, soot);
	b.box(-0.31, 0.31, 0.61, 1.975, -0.059, -0.047, blue);
	quad(
		b.out,
		b.f,
		[
			[-0.26, 0.74, -0.045],
			[0.26, 0.74, -0.045],
			[0.26, 1.82, -0.045],
			[-0.26, 1.82, -0.045],
		],
		{ stuff: "cloth", tint: lime.tint, seed: 207 },
	);
	for (const y of [0.61, 1.975])
		b.box(-0.35, 0.35, y - 0.016, y + 0.016, -0.072, -0.028, soot);
	if (sword) {
		const rack = b.here([0, 0.104, 0.2]);
		rack.box(-0.431, 0.431, 0, 0.035, -0.086, 0.086, ink);
		for (const x of [-0.31, 0.215]) {
			rack.box(x - 0.02, x + 0.02, 0, 0.41, -0.06, -0.019, ink);
			for (const y of [0.113, 0.311])
				rack.box(x - 0.019, x + 0.019, y - 0.02, y, -0.025, 0.071, red);
		}
		for (const y of [0.139, 0.337]) {
			for (let i = 0; i < 12; i++) {
				const tip = (j: number): V => [
					-0.369 + 0.08 * j,
					y + 0.084 * (j / 12) ** 2,
					0.025,
				];
				rack.bar(tip(i), tip(i + 1), 0.032, 0.051, ink);
			}
			rack.box(-0.39, -0.371, y - 0.057, y + 0.059, -0.027, 0.077, brass);
			rack.box(-0.688, -0.39, y - 0.023, y + 0.023, 0.008, 0.041, ink);
			for (let i = 0; i < 13; i++) {
				const x = -0.683 + i * 0.022;
				rack.bar(
					[x, y - 0.023, 0.041],
					[x + 0.02, y + 0.023, 0.041],
					0.005,
					0.007,
					rope,
				);
				rack.bar(
					[x, y + 0.023, 0.041],
					[x + 0.02, y - 0.023, 0.041],
					0.005,
					0.007,
					rope,
				);
			}
		}
	} else pot(b.here([0.33, 0.104, 0.15]), 50);
}

function kettle(b: Builder) {
	round(
		b,
		[0, 0, 0],
		[
			[0.003, 0.006],
			[0.168, 0.008],
			[0.224, 0.111],
			[0.213, 0.208],
			[0.163, 0.234],
			[0.164, 0.251],
			[0.122, 0.252],
			[0.121, 0.233],
		],
		iron,
		32,
	);
	round(
		b,
		[0, 0, 0],
		[
			[0.177, 0.253],
			[0.184, 0.268],
			[0.167, 0.284],
			[0.05, 0.302],
			[0.018, 0.316],
			[0.035, 0.34],
			[0.003, 0.35],
		],
		soot,
	);
	for (let i = 0; i < 24; i++) {
		const v = (j: number): V => [
			0.222 * Math.cos((j * Math.PI) / 24),
			0.162 + 0.302 * Math.sin((j * Math.PI) / 24),
			0,
		];
		b.bar(v(i), v(i + 1), 0.014, 0.014, iron);
	}
}
function hearth(b: Builder, h: number, seed: number) {
	b.box(-0.551, 0.551, 0, 0.016, -0.551, 0.551, stone);
	for (let i = 0; i < 4; i++) {
		const rim = b.here([0, 0, 0], (i * Math.PI) / 2);
		rim.box(-0.62, 0.54, 0, 0.076, 0.54, 0.62, soot);
		rim.box(-0.61, 0.535, 0.076, 0.089, 0.552, 0.61, wood);
	}
	const roll = randomOf(seed, 8);
	for (let i = 0; i < 72; i++) {
		const a = i * 2.4,
			r = roll() * 0.27;
		round(
			b,
			[r * Math.cos(a), 0.018, r * Math.sin(a)],
			[
				[0.043, 0],
				[0.031, roll() * 0.064],
				[0.006, 0.061],
			],
			i % 3 ? shadow : { stuff: "embers", tint: [0.85, 0.281, 0.074] },
			6,
		);
	}
	for (let i = 0; i < 3; i++)
		b.here([0, 0, 0], i * 2.094).bar(
			[0, 0.065, 0.092],
			[0, 0.044, 0.48],
			0.081,
			0.072,
			soot,
		);
	kettle(b.here([0, 0.19, 0]));
	round(
		b,
		[0, 0, 0],
		[
			[0.012, 0.688],
			[0.012, 1.7],
		],
		iron,
	);
	for (let i = 0; i < 12; i++) {
		const at = (j: number): V => [
			0.036 + 0.036 * Math.cos((Math.PI * j) / 9),
			0.675 + 0.053 * Math.sin((Math.PI * j) / 9),
			0,
		];
		b.bar(at(i + 8), at(i + 9), 0.012, 0.012, iron);
	}
	round(
		b,
		[0, 0, 0],
		[
			[0.032, 1.251],
			[0.041, 1.29],
			[0.041, h],
		],
		wood,
	);
	for (let i = 0; i < 6; i++)
		round(
			b,
			[0, 1.31 + i * 0.245, 0],
			[
				[0.042, 0],
				[0.047, 0.008],
				[0.042, 0.021],
			],
			soot,
		);
	b.bar([-0.23, 1.122, 0], [0.262, 1.273, 0], 0.073, 0.084, wood);
	b.bar([0.253, 1.28, 0], [0.043, 1.51, 0], 0.015, 0.015, rope);
	b.box(-0.081, 0.081, h - 0.05, h + 0.093, -1.94, 1.94, soot);
}

function cargo(b: Builder) {
	b.box(-0.461, 0.461, 0.018, 0.581, -0.285, 0.285, soot);
	for (let j = 0; j < 5; j++) {
		const y = j * 0.105 + 0.024;
		for (const s of [-1, 1]) {
			b.box(
				-0.46,
				0.46,
				y,
				y + 0.102,
				s * 0.288 - 0.014,
				s * 0.288 + 0.014,
				wood,
			);
			b.box(
				s * 0.465 - 0.012,
				s * 0.465 + 0.012,
				y,
				y + 0.102,
				-0.3,
				0.3,
				oakColor,
			);
		}
	}
	b.box(-0.49, 0.49, 0.555, 0.62, -0.317, 0.317, wood);
	for (const s of [-1, 1]) {
		for (const x of [-0.43, 0.43]) {
			b.box(
				x - 0.028,
				x + 0.028,
				0.014,
				0.621,
				s * 0.312 - 0.009,
				s * 0.312 + 0.009,
				iron,
			);
			for (const y of [0.073, 0.49, 0.585])
				b.box(
					x - 0.007,
					x + 0.007,
					y - 0.007,
					y + 0.007,
					s * 0.322 - 0.005,
					s * 0.322 + 0.005,
					brass,
				);
		}
		for (const x of [-0.315, 0.315]) {
			for (let i = 0; i < 3; i++) {
				const line = x + 0.014 * i;
				b.box(line, line + 0.012, 0.62, 0.633, -0.326, 0.326, rope);
				b.box(
					line,
					line + 0.012,
					0.006,
					0.629,
					s * 0.323 - 0.007,
					s * 0.323 + 0.007,
					rope,
				);
			}
		}
	}
	b.box(-0.045, 0.045, 0.444, 0.61, 0.298, 0.331, iron);
	b.box(-0.031, 0.031, 0.46, 0.508, 0.331, 0.353, brass);
}
const oakColor: Of = { ...wood, tint: [0.565, 0.382, 0.224] };
function scale(b: Builder) {
	round(
		b,
		[0, 0, 0],
		[
			[0.11, 0],
			[0.107, 0.026],
			[0.048, 0.042],
			[0.022, 0.065],
			[0.012, 0.59],
			[0.024, 0.615],
			[0.003, 0.634],
		],
		brass,
	);
	b.box(-0.344, 0.344, 0.526, 0.55, -0.013, 0.013, soot);
	for (const s of [-1, 1]) {
		const x = 0.312 * s;
		round(
			b,
			[x, 0, 0],
			[
				[0.004, 0.093],
				[0.081, 0.106],
				[0.137, 0.15],
				[0.138, 0.157],
				[0.132, 0.16],
				[0.08, 0.114],
				[0.001, 0.097],
			],
			brass,
			32,
		);
		for (let j = 0; j < 3; j++) {
			const a = j * 2.094;
			b.bar(
				[x, 0.543, 0],
				[x + 0.132 * Math.cos(a), 0.152, 0.132 * Math.sin(a)],
				0.0036,
				0.0036,
				iron,
			);
		}
	}
	for (let i = 0; i < 3; i++)
		round(
			b,
			[-0.32 + i * 0.04, 0.109, 0],
			[
				[0.019, 0],
				[0.018, 0.05],
				[0.01, 0.057],
				[0.001, 0.058],
			],
			iron,
		);
}

function shop(b: Builder, { p, blocks, items }: Site) {
	const { w, y, f, bays } = p;
	const h = y + 0.261;
	blocks.push([-w, w, -0.795, 0.083]);
	b.box(-w, w, 0.032, h - 0.064, -0.72, 0, soot);
	drawers(b, 2 * w - 0.083);
	b.box(-w - 0.012, w + 0.012, h - 0.065, h, -0.778, 0.081, oakColor);
	const count = 2 * bays + 1;
	b.box(-w - 0.09, w + 0.09, 2.36, 2.393, 0.239, 0.277, cedar);
	for (const x of [-w + 0.08, w - 0.08])
		b.box(x - 0.037, x + 0.037, 2.31, 2.365, -0.074, 0.321, soot);
	for (let j = 0; j < count; j++) {
		const width = (2 * w) / count,
			x = -w + (j + 0.5) * width;
		const of: Of = {
			...blue,
			seed: 205,
		};
		const z = 0.251 + Math.sin(j) * 0.02;
		const end = 1.762 + Math.cos(j * 1.4) * 0.031;
		const half = width / 2 - 0.013;
		quad(
			b.out,
			b.f,
			[
				[x - half, end, z],
				[x + half, end, z],
				[x + half, 2.363, 0.248],
				[x - half, 2.363, 0.248],
			],
			of,
		);
		if (j % 2 === 0)
			items.push({
				name: j === 0 ? "edo-paper" : "edo-silk",
				at: [x, h, -0.415],
			});
	}
	for (let j = -1; j <= 1; j++) {
		const x = j * 0.412,
			a = x - 0.192,
			c = x + 0.192;
		const of: Of = {
			stuff: "cloth",
			seed: 203,
			tint: [blue, red, rope][j + 1]!.tint,
		};
		quad(
			b.out,
			b.f,
			[
				[a, h + 0.006, 0.102],
				[c, h + 0.006, 0.102],
				[c, h + 0.006, -0.27],
				[a, h + 0.006, -0.27],
			],
			of,
		);
		quad(
			b.out,
			b.f,
			[
				[a, 0.284, 0.119],
				[c, 0.284, 0.119],
				[c, h + 0.006, 0.102],
				[a, h + 0.006, 0.102],
			],
			of,
		);
	}
	const shelf = b.here([-w + 0.1, y, -f / 2], Math.PI / 2);
	const half = (f - 1.92) / 2;
	shelf.box(-half, half, 0, 1.77, 0, 0.038, wood);
	for (const x of [-half, half])
		shelf.box(x - 0.036, x + 0.036, 0, 1.77, 0, 0.498, soot);
	for (let i = 0; i < 4; i++) {
		const h = i * 0.436;
		shelf.box(-half, half, h, h + 0.039, 0, 0.487, oakColor);
		for (let j = 0; j < Math.floor((2 * half) / 0.56); j++)
			items.push({
				name: (i + j) % 3 === 0 ? "edo-paper" : "edo-silk",
				at: [-w + 0.361, y + h + 0.039, -f / 2 + half - 0.31 - j * 0.56],
			});
	}
	blocks.push([-w, -w + 0.626, -f + 0.89, -0.89]);
	if (p.kind === "wholesale") {
		const z = -f / 2;
		const counter = b.here([-1.04, y, z], Math.PI / 2);
		desk(counter, 0.887, 0.48, soot);
		papers(counter.here([0, 0.48, 0]), true);
		cup(counter, 0.734, 0.48, -0.138);
		b.box(-1.874, -1.404, y, y + 0.063, z - 0.25, z + 0.25, blue);
		blocks.push([-1.35, -0.73, z - 0.89, z + 0.89]);
		for (const x of [-0.71, 0.71])
			counter.box(x - 0.027, x + 0.027, 0.48, 0.784, -0.254, -0.194, wood);
		counter.box(-0.764, 0.764, 0.744, 0.8, -0.254, -0.194, wood);
		for (let i = -9; i <= 9; i++)
			counter.box(
				i * 0.072 - 0.011,
				i * 0.072 + 0.011,
				0.48,
				0.764,
				-0.237,
				-0.21,
				wood,
			);
	}
}

function shipping(b: Builder, { p, blocks }: Site) {
	const { r, f, port } = p;

	const x = r - 0.502;
	const chest = b.here([x, 0, -1.601], -Math.PI / 2);
	cargo(chest);
	if (port) scale(chest.here([0, 0.633, 0]));
	else papers(chest.here([0, 0.634, 0]), true);
	blocks.push([x - 0.36, x + 0.36, -2.105, -1.09]);
	cargo(b.here([x, 0, -f + 0.46]));
	blocks.push([x - 0.51, x + 0.51, -f + 0.11, -f + 0.83]);
}

export function furnish(b: Builder, site: Site) {
	const { p, items, blocks } = site;
	const { w, l, r, f, d, merchant, warrior, farm, y, wing, top } = p;
	if (p.port) tradeHall(b, site);
	else if (merchant) shop(b, site);
	if (merchant && p.store) shipping(b, site);
	if (farm) {
		hearth(b.here([p.fireX, y, -f / 2]), top - y - 0.21, p.seed);
		blocks.push([p.fireX - 0.63, p.fireX + 0.63, -f / 2 - 0.63, -f / 2 + 0.63]);
		if (p.headman) {
			for (const s of [-1, 1]) {
				const pad = b.here([p.fireX, y, -f / 2 + s * 1.09]);
				pad.box(-0.351, 0.351, 0, 0.015, -0.301, 0.301, {
					...rope,
					stuff: "cloth",
					seed: 201,
				});
				for (const x of [-0.332, 0.332])
					pad.box(x - 0.019, x + 0.019, 0.001, 0.017, -0.301, 0.301, {
						...blue,
						seed: 202,
					});
			}
		}
		for (let i = 0; i < 3; i++) {
			const z = -1.2 - i * 0.37;
			b.bar([r - 0.352, 0.046, z], [r - 0.12, 1.524, z], 0.046, 0.049, cedar);
			b.bar([r - 0.553, 0.014, z], [r - 0.326, 0.045, z], 0.131, 0.027, iron);
		}
		blocks.push([r - 0.56, r, -2.17, -1.09]);
	}
	const x = wing ? l : -w,
		z = -f - (d - f) / 2;
	const niche = b.here([x + 0.21, y, z], Math.PI / 2);
	if (p.headman) guestRoom(b, site);
	else {
		if (p.kind === "farm") provisions(niche);
		else alcove(niche, warrior);
		blocks.push([x, x + 0.64, z - 0.82, z + 0.82]);
	}
	const place = wing ? -f / 2 : warrior ? -f * 0.5 : z;
	const dx = wing ? p.deskX : warrior ? -w + 0.75 : -Math.min(0.886, w - 1.012);
	const writing = b.here([dx, y, place], Math.PI / 2);
	desk(writing, 0.568, 0.324, lacquer);
	if (p.kind === "farm") {
		cup(writing, -0.32, 0.324, 0.084);
		cup(writing, 0.32, 0.324, -0.064);
		round(
			writing,
			[0, 0.324, 0],
			[
				[0.082, 0],
				[0.152, 0.075],
				[0.15, 0.086],
				[0.038, 0.012],
			],
			wood,
		);
	} else papers(writing.here([0, 0.324, 0]), merchant || p.headman);
	if (p.headman) records(b, site, writing.here([0, 0.324, 0]));
	if (p.grand) {
		const tea = b.here([-1.39, y, -1.11], 0.06);
		desk(tea, 0.514, 0.272, lacquer);
		for (const x of [-0.292, 0.292]) {
			cup(tea, x, 0.272, 0.105);
			tea.box(x - 0.217, x + 0.217, 0, 0.054, -0.89, -0.41, {
				stuff: "cloth",
				tint: [0.23, 0.243, 0.34],
				seed: 203,
			});
		}
		round(
			tea,
			[0, 0.272, -0.088],
			[
				[0.051, 0],
				[0.092, 0.103],
				[0.056, 0.156],
				[0.026, 0.21],
				[0.037, 0.253],
				[0.029, 0.257],
				[0.02, 0.192],
			],
			bowl,
		);
		blocks.push([-1.96, -0.823, -1.448, -0.771]);
	}
	blocks.push([dx - 0.31, dx + 0.31, place - 0.58, place + 0.58]);
	const cushion: Of = {
		stuff: "cloth",
		tint: [0.293, 0.335, 0.352],
		seed: 203,
	};
	if (!farm || wing)
		b.box(
			dx + 0.346,
			dx + 0.848,
			y,
			y + 0.053,
			place - 0.251,
			place + 0.251,
			cushion,
		);
	// Service area along the outside wall, keeping the middle of the lane clear.
	const hearthZ = -d + 0.771;
	const stove = b.here([r - 0.41, 0, hearthZ], -Math.PI / 2);
	stove.box(-0.602, 0.602, 0, 0.133, -0.341, 0.351, stone);
	stove.box(-0.58, 0.58, 0.13, 0.55, -0.32, 0.33, {
		stuff: "earth",
		tint: [0.54, 0.411, 0.321],
	});
	for (const x of [-0.285, 0.285]) {
		stove.box(x - 0.161, x + 0.161, 0.14, 0.368, 0.32, 0.339, shadow);
		stove.box(x - 0.194, x + 0.194, 0.364, 0.39, 0.315, 0.369, iron);
		round(
			stove,
			[x, 0.55, 0],
			[
				[0.26, 0],
				[0.25, 0.04],
				[0.16, 0.071],
			],
			soot,
		);
		kettle(stove.here([x, 0.621, 0]));
	}
	blocks.push([r - 0.81, r, hearthZ - 0.62, hearthZ + 0.62]);
	if (d - f > 2.97) {
		items.push({ name: "edo-pail", at: [r - 0.406, 0, -d + 1.762] });
		blocks.push([r - 0.602, r, -d + 1.545, -d + 1.987]);
	}
	if (p.warrior || p.farm) {
		const cabinet = b.here([r - 0.152, 0, -f + 0.52], -Math.PI / 2);
		cabinet.box(-0.446, 0.446, 0, 0.61, -0.064, 0.32, soot);
		drawers(cabinet.here([0, 0, 0.32]), 0.878);
		cabinet.box(-0.463, 0.463, 0.61, 0.66, -0.067, 0.416, wood);
		for (let i = 0; i < 4; i++)
			round(
				cabinet,
				[-0.226, 0.66 + 0.019 * i, 0.17],
				[
					[0.044, 0],
					[0.081, 0.059],
					[0.082, 0.066],
					[0.072, 0.065],
					[0.033, 0.011],
				],
				bowl,
			);
		blocks.push([r - 0.61, r, -f + 0.036, -f + 1.023]);
	}
	items.push({ name: "edo-bucket", at: [w + 0.235, 0, -d + 0.458] });
	blocks.push([w, w + 0.39, -d + 0.268, -d + 0.665]);
}

function guestRoom(b: Builder, { p, blocks }: Site) {
	const { guest: c, u, d, y, l, w } = p;
	const a = b.here([c, y, -d + 0.11]);
	const post = 0.126 * u;
	a.box(-u, u, 0, 0.147, 0, 0.796, lacquer);
	a.box(-u, u, 0.147, 0.166, 0, 0.787, oakColor);
	a.box(-u, u, 0.166, 2.31, -0.01, 0.038, lime);
	a.box(-u, u, 2.29, 2.75, 0, 0.77, lime);
	a.box(-u, u, 2.211, 2.31, 0.69, 0.8, soot);
	round(
		a,
		[post, 0, 0.718],
		[
			[0.103, 0.02],
			[0.1, 0.23],
			[0.081, 2.38],
		],
		wood,
		22,
	);
	a.box(post - 0.039, post + 0.038, 0.145, 2.25, 0, 0.73, lime);
	const scroll = a.here([(post - u) / 2, 0, 0.067]);
	scroll.box(-0.428, 0.428, 0.44, 2.114, -0.01, 0, { ...blue, seed: 203 });
	scroll.box(-0.329, 0.329, 0.619, 1.964, 0, 0.012, rope);
	quad(
		b.out,
		scroll.f,
		[
			[-0.26, 0.749, 0.015],
			[0.26, 0.749, 0.015],
			[0.26, 1.829, 0.015],
			[-0.26, 1.829, 0.015],
		],
		{ stuff: "cloth", tint: lime.tint, seed: 207 },
	);
	for (const h of [0.441, 2.114]) {
		scroll.box(-0.461, 0.461, h - 0.017, h + 0.017, -0.019, 0.023, ink);
		for (const x of [-0.47, 0.47])
			scroll.box(
				x - 0.017,
				x + 0.017,
				h - 0.021,
				h + 0.021,
				-0.022,
				0.023,
				brass,
			);
	}
	const display = a.here([(post + u) / 2, 0, 0.08]),
		half = (u - post) / 2;
	display.box(-half, half, 0.156, 0.625, 0, 0.59, soot);
	for (const side of [-1, 1]) {
		const leaf = display.here([(side * half) / 2, 0, 0]);
		leaf.box(-half / 2 + 0.026, half / 2 - 0.026, 0.196, 0.584, 0.591, 0.613, {
			...rope,
			stuff: "cloth",
			seed: 203,
		});
		leaf.box(
			0.147 * side - 0.02,
			0.147 * side + 0.02,
			0.354,
			0.422,
			0.613,
			0.625,
			iron,
		);
	}
	display.box(-half, 0.126, 1.264, 1.31, 0, 0.521, lacquer);
	display.box(-0.123, half, 0.985, 1.031, 0, 0.521, lacquer);
	display.box(0.018, 0.049, 1.031, 1.264, 0.036, 0.511, wood);
	for (let i = 0; i < 3; i++) {
		const x = -0.34 + i * 0.336;
		round(
			display,
			[x, 0.625, 0.277],
			[
				[0.094, 0],
				[0.106, 0.121],
				[0.111, 0.13],
				[0.106, 0.153],
				[0.01, 0.162],
			],
			i === 1 ? red : ink,
		);
		round(
			display,
			[x, 0.753, 0.277],
			[
				[0.112, 0],
				[0.112, 0.009],
			],
			brass,
		);
	}
	for (let i = 0; i < 5; i++)
		display.box(
			0.182,
			0.521,
			1.032 + i * 0.041,
			1.071 + i * 0.041,
			0.06,
			0.369,
			i % 2 ? blue : rope,
		);
	const vase = a.here([-u + 0.39, 0.166, 0.541]);
	round(
		vase,
		[0, 0, 0],
		[
			[0.085, 0],
			[0.142, 0.139],
			[0.121, 0.218],
			[0.057, 0.302],
			[0.068, 0.361],
			[0.051, 0.361],
			[0.051, 0.292],
		],
		{ stuff: "tile", tint: [0.197, 0.304, 0.291] },
		30,
	);
	const roll = randomOf(p.seed, 53);
	for (let i = 0; i < 6; i++) {
		const stem = vase.here([0, 0, 0], i * 2.4);
		const h = 0.59 + 0.54 * roll(),
			reach = 0.11 + 0.28 * roll();
		stem.bar([0, 0.286, 0], [reach * 0.32, h * 0.76, 0], 0.009, 0.01, wood);
		stem.bar([reach * 0.32, h * 0.76, 0], [reach, h, 0], 0.007, 0.007, wood);
		for (let j = 0; j < 4; j++) {
			const t = j / 3;
			const flower = stem.here([
				reach * (0.32 + 0.68 * t),
				h * (0.76 + 0.24 * t),
				0,
			]);
			for (let n = 0; n < 5; n++)
				round(
					flower.here([0, 0, 0], n * 1.257),
					[0.02, 0, 0],
					[
						[0.004, -0.02],
						[0.025, 0],
						[0.012, 0.023],
					],
					i % 2 ? lime : red,
					6,
				);
			quad(
				b.out,
				flower.f,
				[
					[0, 0, 0],
					[0.069, -0.012, 0.022],
					[0.159, 0.04, 0.036],
					[0.075, 0.02, 0.013],
				],
				{ stuff: "leaves", tint: [0.261, 0.368, 0.199] },
			);
		}
	}
	blocks.push([l, -w, -d, -d + 0.94]);
	const tray = b.here([c + 0.92, y, -d + 2.18], -0.17);
	desk(tray, 0.417, 0.21, lacquer);
	cup(tray, -0.12, 0.211, 0.091);
	cup(tray, 0.19, 0.211, -0.04);
	blocks.push([c + 0.43, c + 1.41, -d + 1.8, -d + 2.56]);
	for (const x of [c + 0.91, c - 0.91])
		b.box(x - 0.275, x + 0.275, y, y + 0.054, -d + 1.04, -d + 1.57, {
			...blue,
			seed: 203,
		});
}

// Stitched covers, document boxes and a small red ink pad in the office.
function records(b: Builder, { p, blocks }: Site, desk: Builder) {
	const { w, f, y } = p;
	const shelf = b.here([-w + 0.127, y, -f + 0.843], Math.PI / 2);
	const roll = randomOf(p.seed, 81);
	for (const h of [0.037, 0.436, 0.831, 1.222])
		shelf.box(-0.622, 0.622, h, h + 0.052, 0, 0.429, wood);
	for (const x of [-0.577, 0, 0.577])
		shelf.box(x - 0.024, x + 0.024, 0, 1.272, 0.01, 0.412, soot);
	shelf.box(-0.582, 0.582, 0.045, 1.264, 0, 0.029, soot);
	function register(a: Builder, cover: Of) {
		a.box(-0.166, 0.166, 0.003, 0.036, -0.111, 0.111, lime);
		for (const h of [0, 0.036])
			a.box(-0.169, 0.169, h, h + 0.004, -0.113, 0.113, cover);
		a.box(-0.131, -0.01, 0.04, 0.041, -0.083, -0.046, lime);
		for (let i = 0; i < 4; i++) {
			const z = i * 0.058 - 0.087;
			a.box(0.15, 0.17, 0.04, 0.042, z, z + 0.003, rope);
			a.box(0.168, 0.17, 0, 0.041, z, z + 0.003, rope);
		}
		a.box(0.149, 0.151, 0.04, 0.042, -0.09, 0.092, rope);
	}
	for (const x of [-0.288, 0.288]) {
		for (const h of [0.488, 0.883])
			for (let j = 0; j < (h < 0.7 ? 7 : x < 0 ? 4 : 6); j++)
				register(
					shelf.here([x, h + 0.04 * j, 0.229], (roll() - 0.5) * 0.26),
					j % 3 === 0 ? blue : wood,
				);
		const box = shelf.here([x, 0.09, 0.214]);
		box.box(-0.246, 0.246, 0, 0.29, -0.16, 0.16, lacquer);
		box.box(-0.247, 0.247, 0.23, 0.245, -0.161, 0.161, ink);
		box.box(-0.051, 0.051, 0.14, 0.237, 0.16, 0.172, brass);
		box.box(-0.014, 0.014, 0.164, 0.211, 0.172, 0.179, iron);
	}
	blocks.push([-w, -w + 0.576, -f + 0.18, -f + 1.49]);
	register(desk.here([-0.439, 0, -0.12], Math.PI / 2), blue);
	desk.box(-0.49, -0.332, 0, 0.024, 0.031, 0.204, iron);
	desk.box(-0.478, -0.344, 0.024, 0.025, 0.052, 0.193, ink);
	desk.bar([-0.457, 0.03, 0.085], [-0.316, 0.031, 0.24], 0.011, 0.01, cedar);
	desk.bar([-0.316, 0.031, 0.24], [-0.296, 0.03, 0.261], 0.008, 0.007, ink);
	round(
		desk,
		[0.463, 0, 0.168],
		[
			[0.048, 0],
			[0.053, 0.025],
			[0.049, 0.031],
			[0.044, 0.028],
			[0.001, 0.027],
		],
		bowl,
	);
	round(
		desk,
		[0.463, 0.028, 0.168],
		[
			[0.044, 0],
			[0.001, 0.003],
		],
		red,
	);
	round(
		desk,
		[0.34, 0, 0.16],
		[
			[0.02, 0],
			[0.021, 0.024],
			[0.014, 0.054],
			[0.023, 0.073],
			[0.019, 0.081],
			[0.001, 0.083],
		],
		soot,
	);
}
