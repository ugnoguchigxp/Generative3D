import * as T from "three";
import { Fossil, ivory, ochre, umber } from "./fossil";
import { group, type P } from "./kit";

// Palmar face, Norman (1980) figs. 59–61, 78. The fused wrist is wider
// than the three weight-bearing metacarpals. Finger V is free of the column.
function manus() {
	const g = new T.Group(),
		carpus = new Fossil();
	carpus.sweep(
		ochre,
		12,
		[-0.136, 0.023, 0, 0.03, 0.036],
		[-0.113, 0.028, 0, 0.058, 0.056],
		[-0.064, 0.019, 0, 0.055, 0.078],
		[-0.035, 0.022, 0, 0.041, 0.065],
		[0.013, 0.016, 0, 0.045, 0.071],
		[0.064, 0.02, 0, 0.054, 0.072],
		[0.106, 0.019, 0, 0.059, 0.052],
		[0.13, 0.012, 0, 0.044, 0.046],
	);
	carpus.sweep(
		ivory,
		10,
		[-0.106, 0.046, 0.028, 0.018, 0.018],
		[-0.08, 0.015, 0.047, 0.034, 0.028],
		[-0.057, -0.021, 0.045, 0.023, 0.026],
		[-0.042, -0.038, 0.028, 0.013, 0.017],
	);
	carpus.sweep(
		ivory,
		10,
		[-0.025, -0.017, 0.044, 0.013, 0.024],
		[0.01, -0.021, 0.062, 0.018, 0.019],
		[0.069, -0.01, 0.056, 0.027, 0.026],
		[0.108, -0.015, 0.031, 0.016, 0.021],
	);
	// II, III and IV vary in length. Only II and III end in broad unguals.
	for (const [i, x, y, r] of [
		[1, 0.066, -0.165, 0.024],
		[0, 0, -0.202, 0.027],
		[-1, -0.069, -0.207, 0.023],
	] as const) {
		const z = i === 0 ? 0 : -0.012;
		carpus.shaft(
			[x, -0.029, z],
			[x * 1.06, y, z + 0.008],
			r,
			1.31,
			0.016,
			ivory,
			12,
		);
		const knuckle: P = [x * 1.1, y - 0.002, z + 0.009],
			end: P = [x * 1.35, y - 0.072, 0.023];
		carpus.shaft(knuckle, end, 0.026, 1.24, 0, ochre, 11);
		const dx = i * 0.006;
		carpus.sweep(
			ivory,
			10,
			[end[0] + dx, y - 0.074, 0.022, 0.025, 0.026],
			[end[0] + dx, y - 0.09, 0.024, 0.031, 0.033],
			[end[0] + 2 * dx, y - 0.103, 0.027, 0.023, 0.026],
		);
		if (i < 0) continue;
		const base = x * 1.35 + dx * 2,
			tip = i === 1 ? -0.337 : -0.37;
		carpus.sweep(
			ochre,
			14,
			[base, y - 0.101, 0.029, 0.023, 0.023],
			[base, y - 0.116, 0.03, 0.037, 0.032],
			[base + i * 0.006, y - 0.132, 0.035, 0.038, 0.033],
			[base + i * 0.015, tip + 0.012, 0.049, 0.029, 0.018],
			[base + i * 0.019, tip, 0.057, 0.02, 0.008],
		);
		carpus.sweep(
			umber,
			7,
			[base - 0.016, y - 0.118, 0.055, 0.003],
			[base - 0.013, y - 0.136, 0.067, 0.004],
			[base + i * 0.015, tip + 0.006, 0.062, 0.002],
		);
	}
	const little: P[] = [
		[-0.125, -0.006, -0.016],
		[-0.16, -0.066, -0.005],
		[-0.209, -0.113, 0.006],
		[-0.243, -0.155, 0.026],
		[-0.265, -0.184, 0.045],
		[-0.278, -0.211, 0.066],
	];
	for (let j = 0; j < 5; j++) {
		const a = little[j]!,
			b = little[j + 1]!;
		carpus.shaft(
			a,
			new T.Vector3(...a).lerp(new T.Vector3(...b), 0.976).toArray(),
			0.023 - j * 0.0031,
			1.23,
			-0.04,
			j % 2 ? ochre : ivory,
		);
	}
	const fingers = carpus.mesh(g);
	// The flattened first phalanx abuts the flared base of the curved spike.
	const spike = group(g, 0.119, -0.003, 0),
		pollex = new Fossil();
	pollex.sweep(
		ochre,
		12,
		[0, 0, 0, 0.042, 0.045],
		[0.018, -0.012, 0.003, 0.057, 0.052],
		[0.036, -0.022, 0.005, 0.047, 0.044],
	);
	pollex.sweep(
		0xe4a74f,
		16,
		[0.029, -0.019, 0.005, 0.043, 0.041],
		[0.043, -0.025, 0.006, 0.055, 0.05],
		[0.065, -0.034, 0.009, 0.05, 0.047],
		[0.099, -0.054, 0.014, 0.036, 0.036],
		[0.139, -0.073, 0.019, 0.023, 0.026],
		[0.168, -0.084, 0.021, 0.014, 0.016],
		[0.202, -0.093, 0.022, 0.003, 0.004],
	);
	pollex.sweep(
		0xbe813d,
		7,
		[0.055, -0.043, 0.052, 0.003],
		[0.086, -0.059, 0.055, 0.005],
		[0.119, -0.07, 0.048, 0.003],
		[0.166, -0.086, 0.035, 0.001],
	);
	pollex.mesh(spike);
	return { fingers, spike };
}
const palm = manus();
export function fossilHand(parent: T.Object3D, side: number) {
	const g = group(parent);
	g.scale.x = side;
	const spike = palm.spike.clone();
	g.add(palm.fingers.clone(), spike);
	return { g, spike };
}

// Shoulder is the pivot of the movable forelimb.
export function forelimb() {
	const arm = new T.Group(),
		bones = new Fossil();
	bones.shaft([0, 0, 0], [-0.285, -0.708, 0.031], 0.062, 1.77, 0.041);
	bones.sweep(
		ochre,
		8,
		[0.049, -0.034, 0.02, 0.04],
		[0.04, -0.158, 0.054, 0.061, 0.039],
		[-0.011, -0.283, 0.048, 0.048, 0.032],
		[-0.107, -0.411, 0.044, 0.016],
	);
	bones.sweep(
		ivory,
		10,
		[-0.359, -0.632, 0.046, 0.029, 0.03],
		[-0.342, -0.729, 0.053, 0.082, 0.056],
		[-0.271, -0.822, 0.056, 0.054, 0.043],
		[-0.167, -1.047, 0.043, 0.036, 0.039],
		[-0.081, -1.322, 0.006, 0.042, 0.041],
		[-0.055, -1.398, 0, 0.057, 0.046],
	);
	bones.shaft(
		[-0.214, -0.738, -0.025],
		[0.06, -1.411, -0.009],
		0.038,
		1.38,
		-0.025,
		ochre,
	);
	bones.mesh(arm);
	const wrist = fossilHand(arm, 1).g;
	wrist.position.set(0.016, -1.425, 0);
	wrist.rotation.y = -1.24;
	return arm;
}

function thigh(step: number) {
	const f = new Fossil();
	const hip: P = [0.035, 2.106, 0.36],
		knee: P = [0.51 + step, 1.18, 0.41];
	f.shaft(hip, knee, 0.093, 1.45, 0.029);
	// Head, fourth trochanter and paired condyles on the femur.
	f.sweep(
		ochre,
		10,
		[-0.055, 2.037, 0.351, 0.047, 0.075],
		[0.01, 2.085, 0.328, 0.107, 0.145],
		[0.091, 2.061, 0.366, 0.079, 0.12],
		[0.154, 1.935, 0.375, 0.048, 0.081],
	);
	f.sweep(
		ochre,
		8,
		[0.118 + step * 0.26, 1.85, 0.35, 0.034],
		[0.131 + step * 0.35, 1.7, 0.36, 0.063, 0.038],
		[0.193 + step * 0.47, 1.565, 0.372, 0.03],
	);
	for (const z of [0.34, 0.478])
		f.sweep(
			ochre,
			9,
			[knee[0] - 0.095, 1.324, z, 0.036],
			[knee[0] - 0.053, 1.206, z, 0.108, 0.071],
			[knee[0] - 0.028, 1.122, z, 0.077, 0.062],
		);
	return f;
}
// The two feet are planted one step apart. Below the knee, both
// legs have the same bend, so they can use the same surface.
export function hindlimbs() {
	const pair = new T.Group(),
		step = 0.17;
	for (const s of [-1, 1]) thigh(step * s).mesh(pair).scale.z = s;
	const f = new Fossil(),
		knee = 0.51 + step,
		heel: P = [-0.037 + step, 0.413, 0.398];
	f.shaft([knee, 1.116, 0.399], heel, 0.072, 1.62, -0.033);
	f.shaft(
		[knee + 0.003, 1.131, 0.529],
		[heel[0] + 0.037, 0.41, 0.487],
		0.025,
		1.56,
		-0.055,
		ochre,
	);
	for (const toe of [-1, 0, 1]) {
		const base = 0.078 + step,
			z = 0.396 + toe * 0.102;
		f.shaft(
			[heel[0] + 0.01, 0.42, 0.396 + 0.072 * toe],
			[base, 0.126, z],
			0.044,
			1.23,
			0.023,
		);
		const count = 3 + toe;
		for (let j = 0; j < count; j++) {
			const t = j / count,
				u = (j + 1) / count,
				span = toe ? 0.255 : 0.337;
			const at = (v: number): P => [
				base + span * v,
				0.105 - 0.046 * v,
				z + 0.079 * v * toe,
			];
			if (j < count - 1)
				f.shaft(
					at(t),
					at(u - 0.018),
					0.051 - 0.009 * t,
					1.17,
					-0.026,
					ochre,
					8,
				);
			else {
				const [x, , w] = at(t);
				f.sweep(
					ivory,
					10,
					[x, 0.071, w, 0.04, 0.051],
					[x + 0.031, 0.059, w + 0.012 * toe, 0.057, 0.061],
					[x + 0.081, 0.041, w + 0.025 * toe, 0.039, 0.054],
					[x + 0.12, 0.025, w + 0.035 * toe, 0.02, 0.033],
				);
			}
		}
	}
	const near = f.mesh(pair),
		far = near.clone();
	far.scale.z = -1;
	far.position.x = -step * 2;
	pair.add(far);
	return pair;
}
