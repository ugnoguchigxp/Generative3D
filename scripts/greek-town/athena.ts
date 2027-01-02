/** The two dedications share the same face, peplos, plinth and scale. Metres before enlargement. */
import { post, swept, type Solid, type V } from "../../src/algorithms/solid";
import { add, mix, smooth } from "../../src/algorithms/vector";
import {
	age,
	bronze,
	edge,
	relief,
	light,
	oval,
	skin,
	tau,
	type Paint,
	type Surface,
} from "./casting";

const { sin, cos, PI } = Math;
function cord(s: Solid, p: (t: number) => V, d: number, rows = 32) {
	swept(s, p, [d, d], { rows, sides: 6 });
}
function trim(s: Solid, surface: Surface, t: number, d: number) {
	cord(s, (u) => surface(tau * u, t), d, 120);
}

// Pleats fan from the girdle across the forward knee. The upper fold drops
// below the waist on either side, with the ends pinned over the shoulders.
export function peplos(paint: Paint) {
	const cloth: Surface = (a, t) => {
		const u = sin(a),
			v = cos(a),
			hip = smooth(0.42, 0.78, t),
			waist = smooth(0.82, 1, t);
		const b = a + 0.119 * t + 0.072 * sin(3 * a + 2.1 * t);
		const groove =
			cos(19 * b + 1.29 * sin(4 * b) + 0.7 * t) +
			0.39 * cos(38 * b + 2.58 * sin(4 * b) + 1.4 * t);
		const drape =
			(0.016 - 0.006 * t) * groove + 0.012 * sin(6 * a + 3 * t) * (1 - t);
		const width = 0.28 - 0.065 * hip - 0.072 * waist - 0.029 * sin(PI * t);
		const hem =
			0.071 + 0.028 * sin(a - 1.6) + 0.014 * cos(3 * a) + 0.009 * groove;
		return [
			-0.02 + 0.055 * t + u * (width + drape),
			mix(hem, 1.042, t),
			-0.012 -
				0.048 * (1 - t) ** 2 +
				(0.21 - 0.042 * hip - 0.046 * waist + drape) * v +
				0.061 * (1 - t) * Math.max(0, -u) * v,
		];
	};
	paint(bronze, (s) => skin(s, 160, 23, cloth));
	paint(age, (s) =>
		skin(s, 160, 4, (a, t) =>
			add(cloth(-a, 0.39 * t), [0.007 * sin(a) * t, 0, -0.007 * cos(a) * t]),
		),
	);
	paint(relief, (s) => {
		trim(s, cloth, 0.009, 0.009);
		trim(s, cloth, 0.035, 0.006);
	});
	const fold: Surface = (a, t) => {
		const u = sin(a),
			v = cos(a);
		const base = 0.859 - 0.069 * u * u + 0.03 * sin(3 * a);
		const waist = smooth(0.05, 0.37, t) * (1 - smooth(0.37, 0.73, t));
		const pinch = smooth(0.72, 1, t);
		const pleat =
			(1 - 0.8 * waist) *
			(0.011 * cos(17 * a + 2.3 * t + sin(a * 4)) + 0.006 * cos(9 * a - 2 * t));
		const gather =
			0.008 *
			sin(36 * t - 6.4 * u * u) *
			Math.max(0, v) *
			(1 - waist) *
			sin(PI * t);
		return [
			0.033 +
				u *
					(0.226 - 0.039 * sin(t * PI) - 0.027 * waist - 0.043 * pinch + pleat),
			mix(base, 1.381 - 0.109 * v * v, t),
			-0.012 + v * (0.185 - 0.047 * waist - 0.054 * pinch + pleat + gather),
		];
	};
	paint(bronze, (s) => {
		skin(s, 136, 30, fold);
		// Turn the overfold under the hem so it also reads when seen from the altar.
		skin(s, 136, 2, (a, t) => {
			const [x, y, z] = fold(-a, 0);
			return [
				mix(x, 0.03 - 0.157 * sin(a), t),
				y + 0.05 * t,
				mix(z, 0.116 * cos(a), t),
			];
		});
		skin(s, 136, 8, (a, t) => {
			const [x, y, z] = fold(a, 1);
			return [
				mix(x, 0.033 + 0.062 * sin(a), t),
				y + 0.024 * sin(PI * t) + 0.033 * t * cos(a) ** 2,
				mix(z, 0.059 * cos(a), t),
			];
		});
	});
	paint(relief, (s) => {
		trim(s, fold, 0.018, 0.01);
		trim(s, fold, 0.059, 0.005);
		trim(s, fold, 0.382, 0.023);
		trim(s, fold, 0.416, 0.012);
		for (const side of [-1, 1]) {
			const x = 0.033 + side * 0.136;
			oval(s, [x, 1.344, 0.074], 0.03, 0.025, 0.022, 16);
			oval(s, [x, 1.347, 0.092], 0.016, 0.015, 0.012);
		}
	});
}

function aegis(paint: Paint) {
	// The scalloped lower edge curves up clear of each arm. The top folds back toward the neck.
	const guard: Surface = (a, t) => {
		const u = sin(a),
			v = cos(a);
		const roll = smooth(0.62, 1, t);
		const scallop = 0.009 * cos(22 * a) * (1 - t) ** 4;
		const width = 0.184 + 0.024 * sin(PI * t) - 0.13 * roll;
		const depth = 0.172 + 0.037 * sin(PI * t) - 0.094 * roll;
		return [
			0.034 + width * u,
			mix(1.067 + 0.113 * u * u + scallop, 1.393 - 0.041 * v * v, t),
			-0.007 + depth * v,
		];
	};
	paint(bronze, (s) => skin(s, 96, 13, guard));
	// Each row overlaps the one below it, with a half-scale offset.
	for (let row = 0; row < 5; row++) {
		const scales = 24 + (row % 2) * 2;
		paint(row % 2 ? light : bronze, (s) =>
			skin(s, scales * 7, 4, (a, t) => {
				const ridge = 0.5 + 0.5 * cos(a * scales + row * PI);
				const v = 0.067 + row * 0.119 + 0.15 * t - 0.06 * ridge * (1 - t);
				const offset = 0.003 + (0.009 + 0.004 * ridge) * (1 - t);
				return add(guard(a, v), [offset * sin(a), 0, offset * cos(a)]);
			}),
		);
	}
	paint(edge, (s) => {
		trim(s, guard, 0, 0.015);
		trim(s, guard, 0.72, 0.014);
		trim(s, guard, 0.96, 0.012);
	});
	// A small face in relief, framed by a wreath of coiled locks.
	paint(relief, (s) => {
		const c: V = [0.034, 1.206, 0.211];
		oval(s, c, 0.053, 0.061, 0.017, 24);
		oval(s, add(c, [0, 0, 0.014]), 0.036, 0.045, 0.021, 20);
		for (let i = 0; i < 18; i++) {
			const a = (tau * i) / 18;
			oval(
				s,
				add(c, [0.044 * sin(a), 0.049 * cos(a), 0.016]),
				0.01,
				0.013,
				0.01,
				8,
			);
		}
		for (const side of [-1, 1]) {
			oval(s, add(c, [side * 0.015, 0.009, 0.032]), 0.014, 0.005, 0.006, 8);
			oval(s, add(c, [side * 0.014, 0.001, 0.033]), 0.008, 0.004, 0.003, 8);
		}
		oval(s, add(c, [0, -0.004, 0.036]), 0.006, 0.012, 0.006, 8);
		oval(s, add(c, [0, -0.021, 0.032]), 0.011, 0.003, 0.004, 8);
	});
}

function helmet(paint: Paint) {
	const centre: V = [0.028, 1.568, 0.004];
	const p = (x: number, y: number, z: number): V =>
		add(centre, [0.972 * x - 0.236 * z, y, 0.236 * x + 0.972 * z]);
	const dome: Surface = (a, t) => {
		const b = t * 1.56,
			r = cos(b);
		return p(
			0.114 * r * sin(a),
			(0.049 * cos(a) - 0.007) * r + 0.134 * sin(b),
			0.14 * r * cos(a),
		);
	};
	paint(bronze, (s) => {
		skin(s, 72, 18, dome);
		for (const side of [-1, 1]) {
			skin(s, 18, 12, (a, t) =>
				p(
					side * (0.093 + 0.012 * t - 0.022 * (1 - t) ** 3) + 0.012 * sin(a),
					-0.134 + 0.162 * t,
					0.062 - 0.036 * t + (0.014 + 0.028 * sin(PI * t)) * cos(a),
				),
			);
			oval(s, p(0.106 * side, 0.01, 0.006), 0.017, 0.024, 0.024);
		}
	});
	paint(edge, (s) => {
		trim(s, dome, 0.01, 0.015);
		trim(s, dome, 0.119, 0.008);
		for (const side of [-1, 1])
			cord(
				s,
				(t) =>
					p(
						side * (0.017 + 0.08 * t),
						0.054 - 0.008 * t,
						0.135 - 0.063 * t * t,
					),
				0.01,
				10,
			);
	});
	// A ridged horsehair crest with a narrow base along the centre of the helmet.
	const fan: Surface = (a, t) => {
		const b = -0.84 + 3.17 * t;
		const radius = 0.18 + 0.049 * cos(a) + 0.074 * t + 0.003 * cos(94 * t);
		return p(
			(0.025 + 0.008 * sin(PI * t) + 0.0025 * sin(130 * t)) * sin(a),
			0.035 + radius * cos(b),
			-0.026 - radius * sin(b),
		);
	};
	paint(age, (s) => skin(s, 16, 124, fan));
	paint(relief, (s) => {
		cord(
			s,
			(t) =>
				p(
					0,
					0.03 + 0.159 * cos(-0.76 + t * 2.28),
					-0.026 - 0.159 * sin(-0.76 + t * 2.28),
				),
			0.043,
		);
		for (let i = 0; i < 8; i++) {
			const b = -0.67 + i * 0.253;
			post(
				s,
				p(0, 0.019, 0),
				p(0, 0.03 + 0.157 * cos(b), -0.026 - 0.157 * sin(b)),
				[0.028, 0.022],
			);
		}
	});
}

function spear(paint: Paint, [x, , z]: V) {
	paint(light, (s) => {
		post(s, [x, 0, z], [x, 1.988, z], [0.027, 0.023], { sides: 14 });
		for (const h of [0.017, 0.061, 1.143, 1.284, 1.925, 1.966])
			post(s, [x, h, z], [x, h + 0.015, z], [0.034, 0.034]);
		// A central ridge and leaf-shaped edges.
		skin(s, 12, 24, (a, t) => {
			const w = 0.012 * (1 - t) + 0.036 * sin(PI * t ** 0.69) + 0.001;
			return [
				x + w * sin(a),
				1.976 + 0.283 * t,
				z +
					(0.002 + 0.014 * (1 - t)) * (0.49 + 0.51 * Math.abs(cos(a))) * cos(a),
			];
		});
	});
}
function shield(paint: Paint, [x, , z]: V) {
	const disc = (a: number, r: number, d = 0): V => {
		const u = r * sin(a),
			bulge = 0.107 * (1 - (r / 0.412) ** 2) + d;
		return [
			x + 0.9 * u + 0.436 * bulge,
			0.412 + r * cos(a),
			z - 0.436 * u + 0.9 * bulge,
		];
	};
	paint(bronze, (s) => {
		skin(s, 96, 14, (a, t) => disc(a, 0.001 + 0.409 * t));
		skin(s, 96, 14, (a, t) => disc(a, 0.41 - 0.409 * t, -0.017));
		skin(s, 96, 2, (a, t) => disc(a, 0.41, 0.003 - 0.021 * t));
		cord(s, (t) => disc(tau * t, 0.401), 0.021, 96);
		for (const r of [0.083, 0.113, 0.323, 0.362])
			cord(s, (t) => disc(tau * t, r, 0.005), 0.013, 80);
		oval(s, disc(0, 0), 0.082, 0.082, 0.082, 20);
	});
	paint(edge, (s) => {
		for (let i = 0; i < 16; i++) {
			const ray = (tau * i) / 16;
			// Raised pointed petals follow the convex face of the shield.
			skin(s, 10, 12, (a, t) =>
				disc(
					ray + 0.126 * sin(a) * (0.04 + 0.96 * sin(t * PI)),
					0.11 + 0.21 * t,
					0.002 + 0.016 * cos(a) * sin(t * PI),
				),
			);
			oval(s, disc(ray, 0.383, 0.006), 0.01, 0.01, 0.01, 8);
		}
	});
}

function owl(paint: Paint, hand: V) {
	const c = add(hand, [0.019, 0.021, -0.057]);
	const p = (x: number, y: number, z: number): V => add(c, [x, y, z]);
	paint(bronze, (s) => {
		oval(s, p(0, 0.095, 0), 0.079, 0.101, 0.064, 20);
		oval(s, p(0, 0.174, 0.013), 0.084, 0.071, 0.071, 24);
		for (const side of [-1, 1]) {
			oval(s, p(0.061 * side, 0.086, -0.022), 0.028, 0.088, 0.056, 16);
			for (let i = 0; i < 5; i++)
				oval(
					s,
					p((0.056 + 0.009 * sin(i * 0.7)) * side, 0.068, -0.07 + 0.02 * i),
					0.019,
					0.062,
					0.014,
					10,
				);
			for (let k = -1; k <= 1; k++) {
				const x = 0.023 * side + 0.01 * k;
				cord(
					s,
					(t) =>
						p(x, 0.011 - 0.023 * t + 0.01 * sin(t * PI), -0.021 + 0.059 * t),
					0.012,
					6,
				);
			}
		}
		for (let j = 0; j < 3; j++)
			for (let k = -2; k <= 2; k++)
				oval(
					s,
					p(k * 0.02, 0.053 + j * 0.022, 0.057 - k * k * 0.004),
					0.012,
					0.014,
					0.006,
					8,
				);
	});
	paint(relief, (s) =>
		post(s, p(0, 0.17, 0.089), p(0, 0.137, 0.099), [0.024, 0.003]),
	);
	for (const side of [-1, 1]) {
		const x = side * 0.034;
		paint(relief, (s) => {
			oval(s, p(x, 0.173, 0.068), 0.038, 0.038, 0.012, 18);
			post(s, p(0, 0.183, 0.08), p(side * 0.074, 0.214, 0.047), [0.014, 0.024]);
		});
		paint(age, (s) => oval(s, p(x, 0.174, 0.082), 0.019, 0.019, 0.01, 14));
		paint(edge, (s) => oval(s, p(x, 0.174, 0.09), 0.009, 0.009, 0.006));
	}
}

function wreath(paint: Paint) {
	paint(age, (s) => {
		oval(s, [0.009, 1.541, -0.112], 0.084, 0.072, 0.065, 20);
		for (let i = -6; i <= 6; i++) {
			const a = PI + i * 0.29;
			skin(s, 8, 16, (b, t) => {
				const u = a + 0.063 * sin(10 * t + i);
				const r = 0.022 * (1 - 0.96 * (1 - t) ** 5) * (1 - 0.92 * t ** 7);
				return [
					0.03 +
						sin(u) * (0.104 + 0.012 * (1 - t) - 0.024 * t ** 6) +
						r * sin(b),
					1.608 - 0.24 * (1 - t),
					-0.015 + cos(u) * (0.114 - 0.019 * t ** 4) + r * cos(b),
				];
			});
		}
	});
	paint(relief, (s) => {
		const branch = (a: number, r: number, y: number): V => [
			0.03 + r * sin(a),
			1.58 + 0.031 * cos(a) + y,
			-0.006 + r * 1.17 * cos(a),
		];
		cord(s, (t) => branch(tau * t, 0.11, 0), 0.009, 52);
		for (const side of [-1, 1])
			for (let i = 0; i < 14; i++) {
				const a = side * (0.26 + i * 0.203);
				skin(s, 8, 7, (b, t) =>
					branch(
						a - 0.24 * t * side,
						0.111 + 0.009 * t + 0.004 * cos(b),
						0.038 * t + 0.011 * sin(b) * (0.06 + sin(PI * t)),
					),
				);
			}
	});
}
export function athena(paint: Paint, armed: boolean, right: V, left: V) {
	if (armed) {
		aegis(paint);
		helmet(paint);
		spear(paint, right);
		shield(paint, left);
	} else {
		wreath(paint);
		owl(paint, left);
	}
}
