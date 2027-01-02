import { post, type Solid, type V } from "../../src/algorithms/solid";
import { add } from "../../src/algorithms/vector";
import {
	age,
	bronze,
	light,
	edge,
	relief,
	oval,
	skin,
	tau,
	type Paint,
} from "./casting";

export type Figure =
	| "athena"
	| "athenaUnarmed"
	| "orator"
	| "zeus"
	| "ares"
	| "poseidon"
	| "nike"
	| "heracles"
	| "apollo";

function rod(s: Solid, a: V, b: V, from: number, to = from, sides = 9) {
	post(s, a, b, [from, to], { sides, bevel: 0 });
}
function wreath(s: Solid, centre: V, r: number, flat: boolean) {
	const p = (a: number, d: number, h = 0): V =>
		add(
			centre,
			flat
				? [d * Math.sin(a), h, d * Math.cos(a) * 1.15]
				: [d * Math.sin(a), d * Math.cos(a), h],
		);
	for (let i = 0; i < 32; i++) {
		const a = (i * tau) / 32;
		rod(s, p(a, r), p(a + tau / 32, r), 0.014);
		for (const side of [-1, 1]) {
			const b = a + 0.217 * side;
			rod(s, p(a, r), p(b, r + 0.031, 0.016), 0.015, 0.002);
		}
	}
}
function thunder(paint: Paint, hand: V) {
	paint(edge, (s) => {
		rod(s, add(hand, [-0.04, 0.11, 0]), add(hand, [0.04, -0.11, 0]), 0.035);
		for (const side of [-1, 1]) {
			const p = (x: number, y: number): V => add(hand, [x * side, y * side, 0]);
			const u = p(-0.124, 0.278),
				v = p(-0.044, 0.246);
			rod(s, p(-0.023, 0.065), u, 0.072, 0.029, 5);
			rod(s, u, v, 0.034, 0.045, 5);
			rod(s, v, p(-0.198, 0.52), 0.066, 0.002, 5);
			for (const slit of [-1, 1]) {
				const u = p(-0.086 + slit * 0.092, 0.19);
				rod(s, p(-0.033, 0.075), u, 0.041, 0.026);
				rod(s, u, p(-0.153 + slit * 0.134, 0.367), 0.032, 0.002);
			}
		}
		wreath(s, [0.031, 1.763, -0.012], 0.11, true);
	});
}
function trident(paint: Paint, [x, , z]: V) {
	paint(relief, (s) => {
		rod(s, [x, 0, z], [x, 2.02, z], 0.036, 0.027);
		for (const y of [0.03, 0.107, 1.817, 1.88, 1.941])
			rod(s, [x, y, z], [x, y + 0.029, z], 0.052);
	});
	paint(edge, (s) => {
		for (const k of [-1, 0, 1]) {
			const u = x + 0.162 * k,
				h = k ? 2.208 : 2.294;
			if (k) {
				rod(s, [x, 1.94, z], [x + 0.13 * k, 1.987, z], 0.05, 0.039);
				rod(s, [x + 0.13 * k, 1.987, z], [u, 2.052, z], 0.042, 0.03);
			}
			rod(s, [u, k ? 2.047 : 1.94, z], [u, h, z], 0.029, 0.022);
			rod(s, [u, h - 0.022, z], [u, h + 0.145, z], 0.082, 0.002, 4);
		}
		oval(s, [x, 1.955, z], 0.055, 0.063, 0.05);
	});
}
function victory(paint: Paint, hand: V) {
	paint(edge, (s) => wreath(s, add(hand, [-0.061, 0.132, 0]), 0.151, false));
	for (const side of [-1, 1]) {
		// Long primaries overlap the shorter coverts. The leading edge sweeps over the shoulders.
		for (let layer = 0; layer < 3; layer++)
			for (let j = 0; j < 22; j++) {
				const k = j / 21;
				const root: V = [
					0.024 + side * (0.102 + 0.191 * k),
					1.128 + 0.312 * k,
					-0.107 - 0.072 * k,
				];
				const span = (0.54 + 0.55 * Math.sin(1.32 * k)) * (1 - layer * 0.224);
				const dy = (-0.427 + 1.29 * k) * (1 - layer * 0.223);
				const length = Math.hypot(span, dy);
				const feather = (a: number, t: number): V => {
					const spread = 0.066 * Math.sin(0.016 + 3.11 * t) ** 0.58;
					const w = Math.sin(a) * spread;
					return add(root, [
						side * (span * t - (w * dy) / length),
						dy * t + (w * span) / length + 0.139 * Math.sin(t * Math.PI),
						-0.214 * t +
							layer * (0.018 + 0.042 * t) +
							spread * 0.27 * Math.cos(a),
					]);
				};
				paint(layer === 0 ? bronze : layer === 1 ? light : relief, (s) =>
					skin(s, 8, 11, (a, t) => feather(-side * a, t)),
				);
			}
	}
}
function lyre(paint: Paint, left: V) {
	const c = add(left, [-0.166, -0.135, 0.042]);
	paint(relief, (s) => {
		oval(s, c, 0.225, 0.127, 0.082, 28);
		for (const j of [-1, 1]) {
			const p = (u: number, y: number): V => add(c, [u * j, y, 0]);
			rod(s, p(0.152, 0.041), p(0.218, 0.229), 0.072, 0.043);
			rod(s, p(0.218, 0.219), p(0.157, 0.447), 0.044, 0.029);
			rod(s, p(0.154, 0.441), p(0.173, 0.526), 0.037, 0.002);
		}
		rod(s, add(c, [-0.213, 0.412, 0]), add(c, [0.213, 0.412, 0]), 0.032);
	});
	paint(edge, (s) => {
		for (let j = -3; j <= 3; j++) {
			const u = 0.039 * j;
			rod(
				s,
				add(c, [u * 0.79, 0.022, 0.092]),
				add(c, [u, 0.428, 0.007]),
				0.006,
			);
			oval(s, add(c, [u, 0.424, 0.011]), 0.012, 0.021, 0.013, 8);
		}
		rod(
			s,
			add(c, [-0.132, 0.023, 0.088]),
			add(c, [0.132, 0.023, 0.088]),
			0.015,
		);
		wreath(s, [0.031, 1.75, -0.011], 0.114, true);
	});
}

function lion(paint: Paint, hand: V) {
	paint(bronze, (s) => {
		const [x, y, z] = hand;
		skin(s, 23, 19, (a, t) => {
			const r =
				(0.032 + 0.081 * (1 - t) ** 1.51) *
				(1 + 0.105 * Math.cos(a * 8 + t * 2.7));
			return [
				x + 0.013 * (t - 1) + r * Math.sin(a),
				(y + 0.164) * t,
				z + r * Math.cos(a),
			];
		});
		for (let i = 0; i < 12; i++) {
			const a = i * 1.579;
			const h = 0.064 + i * 0.045,
				radius = 0.107 - 0.079 * h;
			oval(
				s,
				[x - 0.014 + radius * Math.sin(a), h, z + radius * Math.cos(a)],
				0.029,
				0.043,
				0.027,
				8,
			);
		}
		oval(s, [x, y + 0.162, z], 0.042, 0.033, 0.042);
		skin(s, 40, 14, (a, t) => [
			0.223 + (0.14 - 0.051 * t + 0.017 * Math.sin(11 * a)) * Math.sin(a),
			0.723 + t * 0.714 + 0.044 * Math.sin(4 * a) * (1 - t),
			-0.22 + t * 0.19 + 0.08 * Math.cos(a),
		]);
		oval(s, [0.25, 1.418, 0.074], 0.134, 0.137, 0.131, 20);
		// Tufts of mane trail down the shoulder in overlapping rows.
		for (let j = 0; j < 2; j++)
			for (let i = 0; i < 23; i++) {
				const a = ((i + 0.5 * j) * tau) / 23;
				const u = Math.sin(a),
					v = Math.cos(a);
				skin(s, 9, 9, (b, t) => {
					const r = 0.034 * Math.sin(0.014 + 2.47 * t) ** 0.61;
					const w = 0.094 + (0.084 - 0.037 * j) * (1 - t);
					return [
						0.251 + w * u + r * Math.sin(b) + 0.009 * Math.sin(6 * t + i),
						1.424 +
							w * v -
							(1 - t) * (0.11 - 0.061 * j + 0.018 * Math.cos(4 * a)),
						0.106 + 0.057 * j + r * Math.cos(b) + t * 0.043,
					];
				});
			}
	});
	paint(relief, (s) => {
		oval(s, [0.25, 1.42, 0.157], 0.103, 0.108, 0.086, 20);
		oval(s, [0.25, 1.395, 0.231], 0.036, 0.063, 0.046);
		oval(s, [0.25, 1.302, 0.219], 0.058, 0.038, 0.049);
		for (const side of [-1, 1]) {
			oval(s, [0.25 + side * 0.032, 1.358, 0.241], 0.039, 0.032, 0.043);
			oval(s, [0.25 + side * 0.08, 1.502, 0.158], 0.035, 0.037, 0.022);
			oval(s, [0.25 + side * 0.069, 1.395, 0.213], 0.034, 0.046, 0.03);
			rod(
				s,
				[0.25 + side * 0.018, 1.431, 0.247],
				[0.25 + side * 0.077, 1.456, 0.219],
				0.025,
				0.043,
			);
		}
	});
	paint(age, (s) => {
		rod(s, [0.25, 1.359, 0.264], [0.25, 1.388, 0.266], 0.021, 0.059, 5);
		for (const side of [-1, 1]) {
			oval(s, [0.25 + side * 0.046, 1.422, 0.231], 0.021, 0.011, 0.009);
			oval(s, [0.25 + side * 0.081, 1.504, 0.178], 0.021, 0.025, 0.009);
		}
		oval(s, [0.25, 1.326, 0.239], 0.056, 0.029, 0.025);
	});
	paint(edge, (s) => {
		for (const side of [-1, 1])
			rod(
				s,
				[0.25 + side * 0.044, 1.342, 0.262],
				[0.25 + side * 0.036, 1.299, 0.263],
				0.019,
				0.002,
			);
	});
}

function sword(paint: Paint, hand: V) {
	const p = (t: number, u = 0): V =>
		add(hand, [-0.465 * t + u * 0.886, -0.886 * t - 0.465 * u, 0]);
	paint(edge, (s) => {
		rod(s, p(-0.135), p(0.126), 0.033);
		oval(s, p(-0.129), 0.038, 0.038, 0.037);
		rod(s, p(0.106, -0.113), p(0.106, 0.113), 0.037);
		for (const side of [-1, 1]) {
			rod(
				s,
				[0.034 + side * 0.054, 1.694, 0.116],
				[0.034 + side * 0.091, 1.728, 0.084],
				0.024,
			);
			rod(
				s,
				[0.034 + side * 0.084, 1.675, 0.076],
				[0.034 + side * 0.06, 1.561, 0.107],
				0.071,
				0.034,
			);
		}
		rod(s, [0.034, 1.745, 0.137], [0.034, 1.627, 0.162], 0.037, 0.019);
	});
	paint(relief, (s) => {
		rod(s, p(0.114), p(0.542), 0.063, 0.093, 4);
		rod(s, p(0.542), p(0.786), 0.093, 0.002, 4);
	});
	paint(relief, (s) => {
		for (let j = -4; j <= 4; j++) {
			const a = j * 0.344;
			rod(
				s,
				[0.034 + 0.215 * Math.sin(a), 1.086, 0.209 * Math.cos(a)],
				[0.034 + 0.299 * Math.sin(a), 0.665, 0.249 * Math.cos(a)],
				0.048,
				0.066,
				5,
			);
		}
	});
}

export function attributes(name: Figure, paint: Paint, right: V, left: V) {
	switch (name) {
		case "zeus":
			thunder(paint, right);
			break;
		case "poseidon":
			trident(paint, right);
			break;
		case "apollo":
			lyre(paint, left);
			break;
		case "ares":
			sword(paint, right);
			break;
		case "heracles":
			lion(paint, right);
			break;
		case "nike":
			victory(paint, right);
			break;
	}
}
