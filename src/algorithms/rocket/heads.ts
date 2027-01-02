import { probe } from "./probe";
import {
	Kit,
	pi,
	radial,
	quad,
	sample,
	skin,
	tau,
	circle,
	type Profile,
} from "./kit";
import { engines, markings, nozzle } from "./stages";
import type { Part } from "./types";
import { plate } from "../solid";

export function cap(k: Kit, r: number, h: number, straight: number) {
	// A rounded tip and a longer shoulder than a hemisphere.
	return [
		[r, 0],
		...sample(k.detail === 2 ? 22 : 10, (u) => [
			u === 1 ? 0 : r * Math.cos((u * pi) / 2),
			straight + (h - straight) * Math.sin((u * pi) / 2) ** 0.82,
		]),
	] satisfies Profile;
}
export function lining(k: Kit, p: Part, r: number, h: number) {
	const wall = p.thickness ?? 0.021 * r;
	return cap(k, r - wall, h - wall, p.straight ?? 0.43 * h);
}
export function fairing(k: Kit, p: Part, r: number, h: number) {
	const half = new Kit(k.detail);
	const wall = p.thickness ?? 0.021 * r,
		straight = p.straight ?? 0.43 * h;
	const outside = cap(k, r, h, straight),
		inside = lining(k, p, r, h);
	skin(half.get(p.color ?? "white"), outside, 0, pi, k.sides / 2);
	skin(half.get("pearl"), inside, 0, pi, k.sides / 2, true);
	skin(
		half.get("dark"),
		[
			[r - wall, 0],
			[r, 0],
		],
		0,
		pi,
		k.sides / 2,
	);
	for (const s of [-1, 1]) {
		for (let i = 1; i < outside.length; i++) {
			const [a, y] = outside[i - 1]!,
				[b, z] = outside[i]!,
				[c, t] = inside[i]!,
				[d, w] = inside[i - 1]!;
			quad(
				half.get("seam"),
				[0, y, a * s],
				[0, z, b * s],
				[0, t, c * s],
				[0, w, d * s],
				[-1, 0, 0],
			);
			if (k.detail && b > 0)
				half.rod("pearl", [0, y, a * s], [0, z, b * s], r * 0.009);
		}
	}
	for (const y of [0, 0.046 * straight, 0.954 * straight]) {
		skin(
			half.get(y ? "pearl" : "dark"),
			[
				[1.003 * r, y],
				[1.003 * r, y + 0.019 * r],
			],
			0,
			pi,
			k.sides / 2,
		);
	}
	if (k.detail)
		for (const f of [0.23, 0.58, 0.94]) {
			const y = f * straight;
			skin(
				half.get("ivory"),
				[
					[r - wall * 1.2, y],
					[r - wall * 1.2, y + 0.028 * r],
				],
				0,
				pi,
				k.sides / 2,
				true,
			);
		}
	const shell = half.surfaces();
	for (const s of [-1, 1])
		k.put(s < 0 ? "left" : "right", shell, [0, 0, 0], s < 0 ? pi : 0, {
			slide: [s * 2.12 * r, 0.28 * r, 0],
			hinge: [0, 0, 1],
			turn: -0.26,
		});
}
export function head(k: Kit, p: Part, r: number, h: number, seed: number) {
	switch (p.of) {
		case "nose":
			skin(
				k.get(p.color ?? "ivory"),
				cap(k, r, h, p.straight ?? h * 0.025),
				0,
				tau,
				k.sides,
			);
			k.can("pearl", r, 0, h * 0.022);
			break;
		case "side-booster": {
			const cut = p.style === "short" ? 0.716 : 0.834;
			const body = cut * h;
			k.can("ivory", r, 0, body);
			skin(k.get("white"), cap(k, r, h, body).slice(1), 0, tau, k.sides);
			k.can("tile", r * 1.004, 0, 0.044 * h);
			for (const v of [0.057, 0.23, 0.46, 0.67, 0.91, 0.994]) {
				k.rim(
					v === 0.994 || v === 0.057 ? "dark" : "pearl",
					r * 1.018,
					body * v,
					0.052 * r,
					0.028 * r,
				);
				if (k.detail) k.rim("pearl", r * 1.01, body * v - 0.06 * r, 0.022 * r);
			}
			k.rod("pearl", [0, 0, r], [0, body, r], 0.078 * r);
			engines(k, 1, r, p.bell ?? (2 * r) / 1.855);
			break;
		}
		case "kick":
			k.can("dark", r * 0.98, 0, h * 0.046);
			k.lathe("satin", [
				[0, 0.02 * h],
				[0.55 * r, 0.02 * h],
				[r, h * 0.27],
				[r, h * 0.71],
				[0.62 * r, h * 0.94],
				[0, h * 0.94],
			]);
			for (const a of circle(8))
				k.rod(
					"gold",
					radial(0.93 * r, a, 0.043 * h),
					radial(0.58 * r, a, 0.95 * h),
					0.035 * r,
				);
			k.can("gold", r * 0.68, h * 0.91, h);
			break;
		case "probe":
			probe(k, r, h, seed);
			break;
		case "capsule":
			k.can("steel", r, 0, 0.57 * h);
			k.rim("pearl", r * 1.02, h * 0.51, r * 0.16, 0.11 * r);
			k.can("ivory", r * 1.01, 0.57 * h, h, 0.24 * r);
			for (const a of circle(4))
				k.patch("ivory", r * 1.006, a, a + pi * 0.28, h * 0.14, h * 0.52);
			break;
		case "tower":
			for (const a of circle(4, pi / 4)) {
				k.rod("ivory", radial(r, a), radial(r * 0.52, a, h * 0.44), 0.096 * r);
				k.rod(
					"pearl",
					radial(r, a),
					radial(r * 0.52, a + pi / 2, h * 0.44),
					0.062 * r,
				);
			}
			k.can("ivory", r * 0.59, 0.42 * h, 0.903 * h);
			k.can("tile", r * 0.59, 0.903 * h, h, 0.024 * r);
			break;
		case "pencil": {
			const short = p.style === "short";
			k.can("pearl", r, 0, h * (short ? 1 : 0.774));
			if (!short) k.can("satin", r, 0.774 * h, h, r * 0.05);
			for (const j of [0.09, 0.62, 0.754])
				k.rim("dark", r * 1.009, j * h, 0.135 * r, 0.034 * r);
			const fin = new Kit(k.detail);
			plate(
				fin.get("satin"),
				[
					[0, 0],
					[1.44 * r, 0],
					[1.44 * r, r * 0.8],
					[0, r * 3.89],
				],
				"x",
				[-r * 0.055, r * 0.055],
			);
			const shared = fin.surfaces();
			for (const [i, a] of circle(short ? 2 : 4).entries())
				k.put(
					"fin-" + i,
					shared,
					radial(0.972 * r, short ? a * 0.4 - 0.628 : a),
					short ? a * 0.4 - 0.628 : a,
				);
			break;
		}
		case "stick":
			k.rod("bamboo", [0, 0, 0], [0, h, 0], r * 2);
			break;
		case "experimental": {
			for (const [v, size] of [
				[0, 1],
				[0.182, 0.87],
			] as const) {
				k.lathe(v ? "copper" : "satin", [
					[0, v * h],
					[0.68 * r, h * v],
					[size * r, h * (v + 0.022)],
					[size * r, h * (v + 0.119)],
					[r * 0.62, h * (v + 0.141)],
					[0, h * (v + 0.141)],
				]);
				for (const y of [v + 0.027, v + 0.11])
					k.rim("dark", r * (size + 0.01), h * y, r * 0.068, r * 0.029);
			}
			for (const a of circle(3, pi)) {
				k.rod(
					"steel",
					radial(r * 0.91, a, 0.11 * h),
					radial(1.12 * r, a, 0.4 * h),
					r * 0.102,
				);
				k.rod(
					"satin",
					radial(1.12 * r, a, 0.4 * h),
					radial(0.69 * r, a, 0.913 * h),
					r * 0.1,
				);
				k.rod(
					"copper",
					radial(0.69 * r, a, 0.913 * h),
					radial(0.27 * r, a, 0.98 * h),
					r * 0.089,
				);
				k.rod(
					"steel",
					radial(0.96 * r, a, 0.126 * h),
					radial(0.85 * r, a + tau / 3, 0.21 * h),
					r * 0.065,
				);
			}
			// The open frame and triangular braces around the raised motor.
			k.rim("seam", 0.802 * r, h * 0.877, h * 0.008, 0.065 * r);
			for (const a of circle(3, pi)) {
				k.rod(
					"dark",
					radial(0.77 * r, a, h * 0.882),
					radial(0.176 * r, a, h * 0.982),
					r * 0.039,
				);
				k.rod(
					"satin",
					radial(0.77 * r, a, h * 0.882),
					radial(0.66 * r, a, h * 0.882 + 0.0001 * h),
					r * 0.04,
				);
			}
			k.rim("dark", 0.77 * r, h * 0.909, 0.083 * r, 0.11 * r);
			k.rim("satin", 1.16 * r, h * 0.399, 0.067 * r, 0.1 * r);
			k.rod("copper", [0, 0.31 * h, 0], [r, 0.435 * h, 0], 0.11 * r);
			k.rod("copper", [r, 0.435 * h, 0], [r * 0.28, 0.975 * h, 0], 0.099 * r);
			k.put(
				"engine",
				nozzle(k, r * 0.48, h * 0.096),
				[0, 0.904 * h, 0],
				0,
				undefined,
				[0, 0, 0],
			);
			break;
		}
		case "exhibit":
			k.can("dark", 2.08 * r, 0, h * 0.024, 1.74 * r);
			k.can("satin", 1.5 * r, h * 0.024, h * 0.047);
			k.lathe("ivory", [
				[0, h * 0.047],
				[r, h * 0.047],
				[r, h * 0.54],
				[0.866 * r, 0.582 * h],
				[0.866 * r, 0.761 * h],
				[0.713 * r, 0.812 * h],
				[0.713 * r, h * 0.875],
				[0, h],
			]);
			for (const [x, y] of [
				[1, 0.16],
				[1, 0.51],
				[0.866, 0.626],
				[0.866, 0.75],
				[0.713, 0.836],
			] as const)
				k.rim("seam", r * (x + 0.005), y * h, h * 0.006);
			k.can("tile", r * 0.72, 0.87 * h, h, 0.008 * r);
			k.rim("clay", r * 0.72, h * 0.85, h * 0.02);
			markings(k, r, h * 0.056, h * 0.148, 4);
			k.box(
				"gold",
				[-0.74 * r, 0.028 * h, 1.26 * r],
				[0.74 * r, 0.057 * h, 1.35 * r],
			);
			break;
	}
}
