import { coils } from "../../algorithms/greek-regalia";
import { swept, type V } from "../../algorithms/solid";
import { bothSides, circle, grasp } from "./japan";
import { type Bench } from "./greek";

function heraldWings({ bow, leaf }: Bench) {
	for (const s of bothSides) {
		for (let i = 0; i < 6; i++) {
			const end = 0.238 - i * 0.021;
			leaf(
				"pearl",
				[s * 0.015, 0.748, 0],
				[s * end, 0.902 - 0.036 * i, 0],
				0.038,
				0.03 * s,
			);
		}
		bow(
			"gold",
			[
				[0, 0.749, 0],
				[s * 0.071, 0.804, 0],
				[s * 0.145, 0.832, 0],
				[s * 0.235, 0.902, 0],
			],
			(t) => 0.027 - 0.025 * t,
			0.021,
		);
		for (let i = 0; i < 4; i++)
			leaf(
				"gold",
				[0, 0.749, 0.008],
				[s * (0.149 - i * 0.021), 0.839 - i * 0.032, 0.008],
				0.022,
			);
	}
}

/** The snakes leave room for a hand below the last turn. */
export function snakeRod(w: Bench, paired: boolean, wings: boolean) {
	const { h, bow, collar, bead, rod, bezel } = w;
	const { top, axis, radius, diameter, tails } = coils(paired);
	const staff = paired ? "gold" : "walnut";
	const thickness = (t: number) => radius(top * t) * 2;
	swept(
		h.of(staff),
		(t) => [axis(top * t), top * t, 0],
		[thickness, thickness],
		{ rows: paired ? 1 : 40, sides: 10, even: 1 },
	);
	if (paired) {
		for (const y of [0.019, 0.193, 0.344, 0.745, 0.802])
			collar(y, 0.023, 0.027, "brass");
		rod("ink", [0, 0.2, 0], [0, 0.34, 0], 0.031);
		bead("gold", [0, 0.827, 0], 0.042);
		bezel(0, 0.827, 0.037, 0.029, "ink-blue");
		if (wings) heraldWings(w);
	} else {
		for (const y of [0.05, 0.325, 0.68, 1.38]) {
			const s = Math.sin(y * 9) > 0 ? 1 : -1;
			rod(
				staff,
				[axis(y), y, 0],
				[axis(y) + s * 0.038, y + 0.046, 0.009],
				0.029,
				0.017,
			);
		}
		bead(staff, [axis(top), top, 0], 0.022);
	}
	for (const tail of tails) {
		const p = tail(1);
		const s = Math.sign(p[0]);
		const skin = paired ? "brass" : "paint-green";
		swept(h.of(skin), tail, [diameter, diameter], {
			sides: 8,
			rows: paired ? 44 : 52,
			even: 0.8,
		});
		const q: V = paired ? [s * 0.049, 0.703, 0.014] : [0.074, 1.413, 0.024];
		const path: V[] = [p, [p[0] + s * 0.012, p[1] + 0.016, s * 0.023], q];
		bow(skin, path, diameter(1), diameter(1), 8);
		const dx = paired ? -s : 1;
		const head: V = [q[0] + dx * 0.013, q[1] + 0.002, q[2]];
		const nose: V = [head[0] + dx * 0.018, head[1] - 0.003, head[2]];
		bow(skin, [q, head, nose], paired ? 0.026 : 0.033, 0.036, 6);
		for (const g of bothSides) {
			bead("gold", [head[0], head[1] + 0.004, head[2] + g * 0.015], 0.0068);
			bead(
				"ink",
				[head[0] + dx * 0.002, head[1] + 0.004, head[2] + g * 0.02],
				0.0035,
			);
		}
		for (let i = 0; i < 14; i++) {
			const t = 0.14 + i * 0.06;
			rod(
				"gold",
				tail(t - 0.004),
				tail(t + 0.004),
				diameter(t) + 0.0016,
				diameter(t) + 0.0016,
				8,
			);
		}
	}
	return paired ? grasp(0.266, 0.031) : grasp(0.86, 2 * radius(0.86));
}

/** A peacock fan above a socket made of two ranks of petals. */
export function sceptre({ rod, leaf, collar, bezel, bead, bow }: Bench) {
	rod("gold", [0, 0, 0], [0, 1.096, 0], 0.029, 0.032, 14);
	for (const y of [0.028, 0.689, 0.91, 1.012, 1.08])
		collar(y, 0.025, 0.029, "brass");
	rod("leather", [0, 0.7, 0], [0, 0.9, 0], 0.033);
	for (const s of bothSides)
		bow(
			"gold",
			[
				[0, 1.016, 0],
				[0.076 * s, 1.05, 0],
				[s * 0.086, 1.12, 0],
				[0.022 * s, 1.189, 0],
			],
			0.017,
		);
	for (let i = -4; i <= 4; i++) {
		const a = i * 0.28;
		const p = (r: number, z: number): V => [
			Math.sin(a) * r,
			1.089 + Math.cos(a) * r,
			z,
		];
		leaf("gold", p(0, 0), p(0.218, 0), 0.055);
		leaf("leather", p(0.034, 0.005), p(0.201, 0.005), 0.04);
		const [x, y] = p(0.16, 0);
		bezel(x, y, 0.012, 0.016, "ink");
	}
	bead("gold", [0, 1.099, 0], 0.059);
	bezel(0, 1.099, 0.056, 0.041, "leather");
	return grasp(0.8, 0.033);
}

/** Two vines climb to a pine cone, with a wide ribbon and ivy leaves at the junction. */
export function thyrsus({ rod, h, leaf, bead, collar, bow, turned }: Bench) {
	rod("oak", [0, 0, 0], [0, 1.294, 0], 0.031, 0.027, 12);
	for (const y of [0.038, 0.716, 0.902, 1.21]) collar(y, 0.023, 0.025);
	for (const s of bothSides) {
		const vine = (t: number): V => [
			s * 0.018 * Math.cos(circle * 2 * t),
			0.923 + 0.324 * t,
			s * 0.018 * Math.sin(circle * 2 * t),
		];
		swept(h.of("paint-green"), vine, [0.009, 0.009], { rows: 36, sides: 6 });
		for (let i = 0; i < 5; i++) {
			const p = vine(0.22 * i);
			leaf(
				"print-green",
				p,
				[s * (0.091 + i * 0.01), p[1] + 0.077, p[2] + 0.01],
				0.068,
				0.009 * s,
			);
		}
		bow(
			"lacquer-red",
			[
				[0, 1.21, 0.018],
				[s * 0.109, 1.146, 0.043],
				[s * 0.125, 1.01, 0.017],
				[s * 0.17, 0.94, 0.03],
			],
			0.033,
			0.005,
		);
		bow(
			"paint-green",
			[
				[0, 1.218, 0],
				[s * 0.077, 1.237, 0.033],
				[s * 0.11, 1.204, 0.052],
			],
			0.011,
		);
		for (let i = 0; i < 4; i++)
			for (let j = 0; j < 4 - i; j++)
				bead(
					"wool-ink",
					[s * (0.07 + 0.026 * (j + i * 0.5)), 1.202 - i * 0.025, 0.052],
					0.017,
				);
	}
	turned(
		"walnut",
		[0, 1.225, 0],
		[
			[0, 0],
			[0.043, 0.022],
			[0.061, 0.094],
			[0.037, 0.15],
			[0, 0.207],
		],
		12,
	);
	for (let k = 0; k < 6; k++)
		for (let j = 0; j < 8; j++) {
			const a = ((j + 0.5 * (k % 2)) * circle) / 8;
			const r = 0.021 + 0.045 * Math.sin(((k + 1) * Math.PI) / 7);
			const p = (d: number, up: number): V => [
				d * Math.cos(a),
				1.23 + k * 0.029 + up,
				d * Math.sin(a),
			];
			leaf(
				k % 2 ? "brass" : "gold",
				p(r - 0.022, 0),
				p(r + 0.014, 0.06),
				0.044,
			);
		}
	return grasp(0.81, 0.029);
}
