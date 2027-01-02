import { plate, type V } from "../solid";
import { add, sub, unit } from "../vector";
import { Kit, circle, pi, quad, radial, sample, skin, tau, up } from "./kit";

function reflector(k: Kit) {
	const dish = new Kit(k.detail);
	const bowl = sample([5, 10, 20][k.detail]!, (t) => [
		1.85 * t,
		1.91 + 0.58 * t * t,
	]);
	skin(dish.get("white"), bowl, 0, tau, k.sides, true);
	skin(
		dish.get("pearl"),
		bowl.map(([r, y]) => [r, y - 0.04]),
		0,
		tau,
		k.sides,
	);
	dish.rim("ivory", 1.85, 2.439, 0.061, 0.032);
	dish.can("tile", 0.42, 1.68, 1.91, 0.34);
	dish.can("black", 0.29, 1.9, 2.17, 0.12);
	for (const a of circle(3, pi)) {
		for (const side of [-1, 1]) {
			dish.rod(
				"satin",
				radial(1.49, a + side * 0.052, 2.26),
				radial(0.17, a, 3.46),
				0.033,
			);
			dish.rod(
				"dark",
				radial(0.64, a + side * 0.36, 1.34),
				radial(0.63, a, 1.94),
				0.069,
			);
		}
	}
	dish.can("black", 0.24, 3.37, 3.54, 0.19);
	dish.rim("satin", 0.25, 3.385, 0.037, 0.06);
	dish.can("graphite", 0.074, 3.54, 3.8);
	dish.rim("brass", 0.092, 3.73, 0.052, 0.029);
	if (k.detail)
		for (const a of circle(16)) {
			for (let j = 1; j < 6; j++) {
				const rib = (u: number) => radial(1.85 * u, a, 1.853 + 0.58 * u * u);
				dish.rod("ivory", rib(j / 6), rib((j + 1) / 6), 0.045);
			}
		}
	k.put("dish", dish.surfaces());
}

// A triangular open lattice, with the two magnetometers halfway out and at the tip.
function magnetometers(k: Kit) {
	const mast = new Kit(k.detail);
	const count = [12, 36, 54][k.detail]!;
	function beam(i: number, j: number): V {
		const a = (j * tau) / 3;
		return [0.123 * Math.sin(a), 0.123 * Math.cos(a), (13 * i) / count];
	}
	for (let j = 0; j < 3; j++) {
		mast.rod("bright", beam(0, j), beam(count, j), 0.023);
		for (let i = 0; i < count; i++) {
			mast.rod("satin", beam(i, j), beam(i + 1, j + 1), 0.014);
			if (i % 2 === 0) mast.rod("alloy", beam(i, j), beam(i, j + 1), 0.016);
		}
	}
	for (const z of [6.5, 13]) {
		mast.box("tile", [-0.13, -0.135, z - 0.13], [0.13, 0.135, z + 0.13], 0.035);
		mast.rod("pearl", [0, 0, z + 0.11], [0, 0, z + 0.21], 0.16);
	}
	mast.rod("dark", [0, 0, -0.14], [0, 0, 0.31], 0.34);
	const yaw = -2.56;
	k.put("magnetometer", mast.surfaces(), radial(0.86, yaw, 1.11), yaw);
}

function power(k: Kit) {
	const bank = new Kit(k.detail);
	bank.rod("graphite", [0, 0, 0], [0, 0, 3.7], 0.19);
	for (const s of [-1, 1])
		bank.rod("satin", [s * 0.18, 0.18, 0], [0, 0, 1.34], 0.071);
	for (let i = 0; i < 3; i++) {
		const z = 1.05 + i * 0.9;
		bank.rod("tile", [0, 0, z], [0, 0, z + 0.77], 0.32);
		for (const a of circle(6)) {
			const fin = (r: number, d: number): V => [
				r * Math.cos(a),
				r * Math.sin(a),
				z + d,
			];
			quad(
				bank.get("graphite"),
				fin(0.14, 0),
				fin(0.253, 0.07),
				fin(0.253, 0.7),
				fin(0.14, 0.77),
			);
			quad(
				bank.get("graphite"),
				fin(0.14, 0.77),
				fin(0.253, 0.7),
				fin(0.253, 0.07),
				fin(0.14, 0),
			);
			if (k.detail) bank.rod("dark", fin(0.25, 0.07), fin(0.25, 0.7), 0.016);
		}
		for (const j of [0, 0.72])
			bank.rod("satin", [0, 0, z + j], [0, 0, z + j + 0.05], 0.363);
	}
	k.put("rtg", bank.surfaces(), [-0.78, 0.96, 0.15], -1.22);
}

function science(k: Kit) {
	const truss = new Kit(k.detail);
	const point = (i: number, s: number): V => [i * 0.5, 0.18 * s, 0.13 * s];
	for (const s of [-1, 1]) {
		truss.rod("satin", point(0, s), point(6, s), 0.067);
		for (let i = 0; i < 6; i++)
			truss.rod("alloy", point(i, s), point(i + 1, -s), 0.036);
	}
	truss.box("graphite", [0.84, -0.26, -0.23], [1.46, 0.27, 0.23], 0.04);
	truss.box("tile", [1.69, -0.28, -0.22], [2.06, 0.28, 0.22], 0.055);
	truss.rod("black", [1.87, 0.2, 0], [1.87, 0.45, 0], 0.29);
	truss.rod("satin", [3, -0.43, 0], [3, 0.21, 0], 0.29);
	truss.rod("dark", [1.26, -0.17, 0], [1.04, -0.78, 0.14], 0.044);
	truss.box("pearl", [0.79, -1.04, 0.12], [1.29, -0.56, 0.16]);
	k.put("science-boom", truss.surfaces(), [0.74, 1.33, 0]);
	const scan = new Kit(k.detail);
	scan.box("tile", [-0.51, -0.61, -0.42], [0.57, 0, 0.23], 0.046);
	scan.box("dark", [-0.35, -0.78, -0.37], [0.44, -0.58, 0.19], 0.032);
	for (const [x, y, d, l] of [
		[-0.23, -0.29, 0.46, 0.75],
		[0.285, -0.19, 0.22, 0.92],
		[0.28, -0.48, 0.19, 0.6],
		[0.12, -0.68, 0.14, 0.42],
	] as const) {
		scan.rod("graphite", [x, y, 0.16], [x, y, l], d);
		scan.rod("satin", [x, y, l - 0.047], [x, y, l], d * 1.04);
		scan.rod("black", [x, y, l], [x, y, l + 0.017], d * 0.93);
		scan.rod("glass", [x, y, l + 0.016], [x, y, l + 0.021], d * 0.66);
	}
	k.put(
		"scan",
		scan.surfaces(),
		[3, -0.41, 0],
		0,
		{ hinge: up, turn: pi * 0.48 },
		undefined,
		"science-boom",
	);
}

export function voyager(k: Kit) {
	plate(
		k.get("tile"),
		circle(10, pi / 10).map((a) => [0.9 * Math.sin(a), 0.9 * Math.cos(a)]),
		"y",
		[0.77, 1.39],
		0,
	);
	k.can("dark", 0.62, 1.37, 1.74, 0.4);
	k.rim("brass", 0.9, 1.36, 0.041, 0.09);
	k.rim("dark", 0.9, 0.746, 0.043, 0.12);
	for (const a of circle(10)) {
		const at = (x: number, y: number, r = 0.86) =>
			add(radial(r, a, y), radial(x, a + pi / 2));
		quad(
			k.get("graphite"),
			at(-0.251, 0.81),
			at(0.251, 0.81),
			at(0.251, 1.335),
			at(-0.251, 1.335),
		);
		if (k.detail) {
			k.rod("satin", at(0.268, 0.76), at(0.268, 1.39), 0.016);
			if (a !== 0)
				for (let j = 0; j < 5; j++)
					k.rod(
						"dark",
						at(-0.21, 0.89 + 0.077 * j),
						at(0.21, 0.89 + 0.077 * j),
						0.036,
					);
		}
	}
	for (const a of circle(3, pi)) {
		const foot = radial(0.53, a, 0.05);
		for (const s of [-1, 1])
			k.rod("alloy", foot, radial(0.71, a + s * 0.49, 0.78), 0.053);
		k.rod("dark", sub(foot, [0, 0.05, 0]), add(foot, [0, 0.06, 0]), 0.169);
	}
	const record = new Kit(k.detail);
	record.rod("brass", [0, 0, 0], [0, 0, 0.036], 0.354);
	record.rod("foil", [0, 0, 0.035], [0, 0, 0.041], 0.31);
	if (k.detail) {
		for (const a of circle(12))
			record.rod(
				"brass",
				[-0.057, -0.05, 0.042],
				[-0.057 + 0.064 * Math.sin(a), -0.05 + 0.064 * Math.cos(a), 0.042],
				0.003,
			);
		record.rod("gold", [0.052, 0.056, 0.04], [0.052, 0.056, 0.043], 0.09);
	}
	k.put("record", record.surfaces(), [0, 1.08, 0.853]);
	for (const s of [-1, 1]) {
		const base: V = [s * 0.45, 0.84, 0.67];
		const dir = unit([s * 0.71, -0.46, 0.54]);
		const tip = add(base, dir, 10);
		k.rod("dark", base, add(base, dir, 0.4), 0.094);
		k.rod("bright", base, tip, 0.028, 0.017);
		k.box(
			"satin",
			sub(tip, [0.024, 0.024, 0.024]),
			add(tip, [0.024, 0.024, 0.024]),
		);
	}
	reflector(k);
	science(k);
	magnetometers(k);
	power(k);
}
