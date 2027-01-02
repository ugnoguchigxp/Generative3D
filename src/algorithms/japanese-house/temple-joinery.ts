import { iron, stone, wood, type Builder } from "../edo/build";
import { turned, type Of } from "../house/pieces";
import { rounded, swept, oblong } from "../house/swept";
import type { V } from "../vector";
import { bronze, gilt, vermilion } from "./compound";
import { rod } from "./fittings";

const lacquer: Of = { stuff: "paint", tint: [0.158, 0.09, 0.063] };
const deep: Of = { stuff: "timber", tint: [0.31, 0.156, 0.092] };
const indigo: Of = { stuff: "paint", tint: [0.113, 0.19, 0.191] };
const fine: Of = { ...gilt, tint: [0.677, 0.474, 0.218] };

// Curled terminals cut back under the beam with the grain, visible on both sides.
function cloud(b: Builder, s: number, length: number) {
	const beam: V[] = [];
	for (let k = 0; k <= 21; k++) {
		const t = k / 21,
			a = 5.3 * t;
		beam.push([
			s * length * (0.59 - 0.584 * Math.cos(a) * (1 - 0.774 * t)),
			0.119 * Math.sin(a) * (1 - 0.752 * t),
			0,
		]);
	}
	swept(b.out, b.f, beam, rounded(0.201, 8, 0.143), deep, {
		right: [0, 0, 1],
		smooth: true,
		ends: true,
		taper: (t) => [1 - 0.52 * t, 1 - 0.78 * t],
	});
	for (const side of [-1, 1])
		swept(
			b.out,
			b.f,
			beam.map(([x, y], i) => [x, y, side * 0.097 * (1 - (0.5 * i) / 21)]),
			rounded(0.015, 5),
			fine,
			{ right: [0, 0, 1], smooth: true, taper: (t) => [1, 1 - 0.72 * t] },
		);
}
function bloom(b: Builder, r: number) {
	for (let i = 0; i < 8; i++) {
		const a = i * Math.PI * 0.25,
			x = r * Math.cos(a),
			y = r * Math.sin(a);
		rod(
			b,
			[x * 0.104, y * 0.104, 0.02],
			[x * 0.716, y * 0.716, 0.03],
			0.122 * r,
			fine,
			0.225 * r,
			7,
		);
		rod(
			b,
			[x * 0.716, y * 0.716, 0.03],
			[x, y, 0.015],
			0.225 * r,
			gilt,
			0.022 * r,
			7,
		);
	}
	rod(b, [0, 0, 0.009], [0, 0, 0.055], r * 0.211, bronze, r * 0.17, 10);
	rod(b, [0, 0, 0.056], [0, 0, 0.064], r * 0.122, gilt, r * 0.087, 8);
}

// Column shoes and the nail heads of the wrapped copper bands.
export function shoe(b: Builder, r: number, base: boolean) {
	if (base)
		turned(
			b.out,
			b.f,
			[0, 0, 0],
			[
				[r * 1.76, 0],
				[r * 1.76, 0.103],
				[r * 1.63, 0.122],
				[r * 1.61, 0.16],
				[r * 1.291, 0.185],
				[0.001, 0.185],
			],
			stone,
			20,
		);
	const y = base ? 0.176 : 0;
	turned(
		b.out,
		b.f,
		[0, y, 0],
		[
			[r, 0.001],
			[r * 1.096, 0.012],
			[r * 1.122, 0.031],
			[r * 1.07, 0.037],
			[r * 1.055, 0.197],
			[r * 1.083, 0.205],
			[r * 1.065, 0.22],
			[r, 0.221],
		],
		base ? bronze : lacquer,
		24,
	);
	for (const h of [0.046, 0.178]) {
		turned(
			b.out,
			b.f,
			[0, y + h, 0],
			[
				[r * 1.052, 0],
				[r * 1.08, 0.004],
				[r * 1.071, 0.012],
				[r * 1.04, 0.013],
			],
			fine,
			24,
		);
	}
	for (let i = 0; i < 12; i++) {
		const a = b.here([0, y + 0.113, 0], (i * Math.PI) / 6);
		rod(a, [0, 0, r * 1.018], [0, 0, r * 1.119], 0.012, gilt, 0.009, 6);
	}
}

// The lower tie rises between the porch posts. A pair of curved braces
// carries the upper beam. Their outlines leave the gable open to the light.
export function portico(b: Builder, u: number) {
	const w = 0.735 * u;
	const tie = b.here([0, 3.039, 2.484]);
	const arch: V[] = Array.from({ length: 25 }, (_, i) => {
		const t = i / 12 - 1;
		return [w * t, 0.107 * (1 - t * t), 0];
	});
	swept(b.out, tie.f, arch, oblong(0.258, 0.224), deep, {
		right: [0, 0, 1],
		ends: true,
	});
	for (const side of [-1, 1]) {
		for (const h of [-0.099, 0.089]) {
			swept(
				b.out,
				tie.f,
				arch.map(([x, y]) => [x, y + h, side * 0.132]),
				rounded(0.021, 6),
				h > 0 ? wood : fine,
				{ right: [0, 0, 1], smooth: true },
			);
		}
		const x = side * w;
		shoe(b.here([x, 0, 2.484]), 0.125, true);
		shoe(b.here([x, 2.754, 2.484]), 0.125, false);
		cloud(tie.here([x, 0, 0]), side, 0.499);
		cloud(tie.here([x, 0.013, 0], -Math.PI / 2), 1, 0.451);
		const brace: V[] = [];
		for (let j = 0; j <= 12; j++) {
			const v = j / 12;
			brace.push([
				side * (0.77 - 0.694 * v),
				0.196 + 0.273 * (1 - Math.cos(v * Math.PI)) * 0.5,
				0,
			]);
		}
		swept(b.out, tie.f, brace, rounded(0.202, 8, 0.098), wood, {
			right: [0, 0, 1],
			smooth: true,
			ends: true,
		});
		cloud(tie.here([side * 0.45, 0.294, 0]), -side, 0.237);
		// The longer beams return into the main roof, deepening over the posts.
		const line: V[] = Array.from({ length: 13 }, (_, k) => [
			x,
			3.272 + 0.574 * (1 - Math.cos((k * Math.PI) / 12)) * 0.5,
			2.48 - (2.48 * k) / 12,
		]);
		swept(b.out, b.f, line, oblong(0.159, 0.18), deep, {
			right: [1, 0, 0],
			ends: true,
		});
		for (const sign of [-1, 1])
			swept(
				b.out,
				b.f,
				line.map(([px, y, z]) => [px + sign * 0.081, y - 0.059, z]),
				rounded(0.019, 5),
				fine,
				{ right: [1, 0, 0] },
			);
		for (let j = 0; j < 7; j++) {
			const x = side * (0.202 + 0.156 * j);
			const h = 0.095 + 0.326 * (1 - j / 7) ** 1.49;
			b.box(x - 0.021, x + 0.021, 3.683, 3.683 + h, 3.161, 3.212, deep);
		}
	}
	for (const z of [-0.137, 0.137])
		bloom(tie.here([0, 0.353, z], z < 0 ? Math.PI : 0), 0.143);
	for (let j = -4; j <= 4; j++)
		bloom(
			tie.here([j * w * 0.19, 0.09 - 0.107 * (0.19 * j) ** 2, 0.137]),
			j === 0 ? 0.088 : 0.045,
		);
}

// The rin rests on a braided cushion. The beater lies across a pair of low rests.
export function singingBowl(a: Builder) {
	a.box(-0.355, 0.355, 0, 0.038, -0.336, 0.336, lacquer);
	a.box(-0.303, 0.303, 0.034, 0.25, -0.291, 0.291, deep);
	a.box(-0.352, 0.352, 0.063, 0.078, -0.321, 0.321, fine);
	a.box(-0.358, 0.358, 0.211, 0.229, -0.321, 0.321, fine);
	for (const s of [-1, 1]) {
		const side = a.here([0, 0, 0], s === 1 ? 0 : Math.PI);
		side.box(-0.252, 0.252, 0.083, 0.204, 0.29, 0.3, indigo);
		for (let i = -2; i <= 2; i++)
			bloom(side.here([i * 0.099, 0.144, 0.304]), 0.038);
	}
	a.box(-0.371, 0.371, 0.228, 0.265, -0.358, 0.358, lacquer);
	a.box(-0.378, 0.378, 0.24, 0.25, -0.36, 0.36, fine);
	turned(
		a.out,
		a.f,
		[0, 0.261, -0.058],
		[
			[0.094, 0],
			[0.2, 0.014],
			[0.227, 0.041],
			[0.221, 0.084],
			[0.191, 0.101],
			[0.095, 0.098],
		],
		{ stuff: "cloth", tint: [0.292, 0.115, 0.137], seed: 202 },
		32,
	);
	turned(
		a.out,
		a.f,
		[0, 0.329, -0.058],
		[
			[0.01, 0],
			[0.134, 0.021],
			[0.194, 0.054],
			[0.228, 0.119],
			[0.242, 0.192],
			[0.239, 0.239],
			[0.233, 0.25],
			[0.225, 0.244],
			[0.227, 0.199],
			[0.208, 0.118],
			[0.169, 0.073],
			[0.105, 0.048],
			[0.006, 0.046],
		],
		iron,
		48,
	);
	for (const [y, r] of [
		[0.433, 0.221],
		[0.461, 0.235],
		[0.531, 0.242],
		[0.568, 0.24],
	] as const)
		turned(
			a.out,
			a.f,
			[0, y, -0.058],
			[
				[r - 0.005, 0],
				[r + 0.003, 0.005],
				[r, 0.009],
				[r - 0.005, 0.01],
			],
			fine,
			40,
		);
	for (const x of [-0.169, 0.169])
		a.box(x - 0.015, x + 0.015, 0.265, 0.304, 0.199, 0.272, deep);
	rod(a, [-0.246, 0.328, 0.236], [0.274, 0.328, 0.236], 0.021, wood, 0.024, 14);
	rod(
		a,
		[0.118, 0.328, 0.236],
		[0.248, 0.328, 0.236],
		0.03,
		vermilion,
		0.031,
		12,
	);
	for (const x of [0.12, 0.24])
		rod(
			a,
			[x, 0.328, 0.236],
			[x + 0.008, 0.328, 0.236],
			0.032,
			gilt,
			0.032,
			12,
		);
}
