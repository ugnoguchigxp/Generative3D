import { courtLamp, pillars } from "../../algorithms/india";
import { Build } from "./builder";

const teak = 0x65412c,
	deep = 0x422e25,
	trim = 0x905f3e,
	brass = 0xb88d43;
function lamp(b: Build) {
	const [x, z] = courtLamp;
	for (const [y, r, h] of [
		[0.045, 0.215, 0.09],
		[0.12, 0.16, 0.079],
		[0.19, 0.097, 0.078],
		[0.54, 0.036, 0.79],
		[0.32, 0.067, 0.12],
		[0.85, 0.076, 0.12],
		[0.945, 0.212, 0.054],
		[0.989, 0.23, 0.04],
		[1.07, 0.042, 0.17],
		[1.156, 0.07, 0.039],
	] as const)
		b.pole(brass, x, y, z, r, h, true);
	for (let i = 0; i < 5; i++)
		b.at(x, 1, z, Math.PI * 0.4 * i, () =>
			b.piece("ball", brass, [0.216, 0, 0], [0.128, 0.04, 0.071]),
		);
	b.piece("ball", brass, [x, 1.22, z], [0.107, 0.14, 0.107]);
}
function wing(b: Build) {
	b.box(teak, 0, 1.84, -4.48, 9.09, 3.67, 0.21);
	b.use("plaster", () => b.box(0xd5bc96, 0, 1.43, -4.35, 8.92, 2.59, 0.08));
	for (const x of [-1.37, 1.37]) {
		b.put("flowers", x, 0.12, -3.79);
		b.pole(brass, x, 2.176, -3.91, 0.012, 0.521);
		b.use("brass", () => b.pole(brass, x, 1.908, -3.91, 0.123, 0.053));
		b.use("light", () =>
			b.piece("ball", 0xffda93, [x, 1.954, -3.91], [0.047, 0.104, 0.047]),
		);
	}
	for (let i = -4; i <= 4; i++) {
		b.box(deep, i, 1.52, -4.27, 0.126, 2.97, 0.167);
		b.box(trim, i, 2.52, -4.23, 0.188, 0.28, 0.195);
	}
	for (const s of [-1, 1]) {
		const x = s * 2.5;
		b.box(deep, x, 1.56, -4.23, 1.78, 1.47, 0.185);
		for (let i = -5; i <= 5; i++)
			b.box(teak, x + 0.14 * i, 1.59, -4.11, 0.065, 1.33, 0.062);
		for (const y of [0.87, 1.57, 2.28])
			b.box(trim, x, y, -4.093, 1.92, 0.078, 0.163);
		b.box(teak, s * 0.427, 1.23, -4.22, 0.839, 2.21, 0.17);
		for (let j = 0; j < 3; j++) {
			b.box(trim, s * 0.427, 0.56 + j * 0.647, -4.12, 0.668, 0.49, 0.04);
			b.box(teak, s * 0.427, 0.56 + j * 0.647, -4.09, 0.56, 0.389, 0.035);
		}
		b.pole(brass, s * 0.134, 1.13, -4.02, 0.031, 0.21);
	}
	for (const y of [0.27, 2.33, 2.49])
		b.box(deep, 0, y, -4.148, 8.9, 0.12, 0.174);
	b.box(0x905a42, 0, 0.054, -3.49, 9, 0.132, 1.98);
	for (let i = -10; i < 11; i++)
		b.box(trim, i * 0.414, 0.114, -3.474, 0.406, 0.012, 1.91);
	b.box(0xb68b6e, 0, 0.09, -2.54, 5, 0.064, 0.18);
	b.box(deep, 0, 2.46, -2.7, 5.66, 0.235, 0.204);
	b.box(trim, 0, 2.61, -2.7, 5.81, 0.088, 0.287);
	for (let i = -29; i <= 29; i++) {
		const x = 0.15 * i;
		if (Math.abs(x) < 2.74) {
			b.box(teak, x, 2.79, -2.82, 0.096, 0.16, 1.48, [0.504, 0, 0]);
			b.box(trim, x, 2.56, -2.23, 0.114, 0.157, 0.16, [0.504, 0, 0]);
		}
	}
	// Four equal trapezoids slope down toward the rain court. One continuous roof tile per column.
	for (let i = 0; i < 19; i++) {
		const d = 2.13 + 0.148 * i,
			y = 2.68 + 0.0814 * i;
		const red = b.pick([0x9d523a, 0xb96b46, 0xb66040, 0x965239]);
		b.box(red, 0, y, -d, 2 * d + 0.145, 0.136, 0.205, [0.504, 0, 0]);
	}
	for (let i = -31; i <= 31; i++) {
		const x = 0.148 * i,
			z = Math.max(2.05, Math.abs(x));
		b.between(
			b.pick([0xbc6e4c, 0xae5b3f, 0x9e563d]),
			[x, 2.74 + 0.55 * (z - 2.05), -z],
			[x, 4.295, -4.88],
			0.056,
		);
	}
	b.between(deep, [2.05, 2.76, -2.05], [4.91, 4.33, -4.91], 0.109);
	b.box(0x995239, 0, 4.263, -4.87, 9.98, 0.18, 0.213);
}
export function kerala(b: Build) {
	b.box(0xb59172, 0, -0.23, 0, 24, 0.39, 24);
	b.path([-2.5, 0], [2.5, 0], {
		width: 4.8,
		paving: "stones",
		tint: 0xffcd9c,
		scale: 0.78,
		wet: 0.37,
	});
	for (let i = 0; i < 4; i++)
		b.at(0, 0, 0, (i * Math.PI) / 2, () => b.use("wood", () => wing(b)));
	for (const [x, z] of pillars) {
		b.box(deep, x, 0.231, z, 0.385, 0.22, 0.385);
		b.pole(trim, x, 0.41, z, 0.197, 0.144);
		b.piece("column", teak, [x, 1.32, z], [0.248, 1.8, 0.248]);
		for (const y of [0.48, 0.56, 1.93, 2.035, 2.13])
			b.pole(y === 2.035 ? brass : trim, x, y, z, 0.153, 0.054);
		b.box(trim, x, 2.245, z, 0.375, 0.187, 0.375);
		b.box(deep, x, 2.36, z, 0.457, 0.066, 0.457);
		b.at(x, 0, z, Math.abs(z) > 2 ? 0 : Math.PI / 2, () => {
			for (const s of [-1, 1])
				b.between(teak, [0, 2, 0], [0.46 * s, 2.41, 0], 0.066, 0.129);
		});
	}
	b.use("brass", () => lamp(b));
	// A one-metre hoop and an arc equal to the first ten terms of the series, in metres.
	let length = 0;
	for (let i = 0; i < 10; i++) length += (4 * (-1) ** i) / (2 * i + 1);
	const at = (a: number, h: number): [number, number, number] => [
		Math.sin(a) * 0.5,
		h,
		Math.cos(a) * 0.5,
	];
	for (let i = 0; i < 96; i++) {
		b.between(
			0x544230,
			at((i * Math.PI) / 48, 0.023),
			at(((i + 1) * Math.PI) / 48, 0.023),
			0.021,
		);
		const phase = Math.PI - length;
		b.between(
			0xb9542f,
			at(phase + (i * length) / 48, 0.058),
			at(phase + ((i + 1) * length) / 48, 0.058),
			0.015,
		);
	}
	b.box(brass, 0, 0.05, 0.5, 0.014, 0.022, 0.052);
	for (let i = 0; i < 7; i++) {
		const a = i * 0.897;
		b.plant(
			"coconut",
			Math.cos(a) * 7.6,
			Math.sin(a) * 7.6,
			8 + b.random() * 3.6,
		);
		b.plant("shade", Math.sin(a) * 10, Math.cos(a) * 10, 9);
	}
}
