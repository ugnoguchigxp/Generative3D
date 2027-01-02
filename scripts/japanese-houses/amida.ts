/** bun scripts/japanese-houses/amida.ts — seated image, in metres, facing +Z.
 * The lotus throne and mandorla are fitted to it by the hall. */
import { join } from "node:path";
import { Document, NodeIO } from "@gltf-transform/core";
import {
	EXTMeshGPUInstancing,
	EXTMeshoptCompression,
	KHRMeshQuantization,
} from "@gltf-transform/extensions";
import { meshopt, prune, weld } from "@gltf-transform/functions";
import { validateBytes } from "gltf-validator";
import { MeshoptEncoder } from "meshoptimizer";
import {
	add,
	cross,
	sub,
	unit,
	across,
	smooth,
	type V,
} from "../../src/algorithms/vector";
import { keep } from "../models/keep";

const tau = 2 * Math.PI,
	{ sin, cos, sqrt, pow, exp } = Math;
const doc = new Document(),
	buffer = doc.createBuffer(),
	scene = doc.createScene("Amida");
const mesh = doc.createMesh("Seated Amida");
scene.addChild(doc.createNode("Amida").setMesh(mesh));
const gold = material("Burnished gilt", [0.674, 0.413, 0.129], 0.55, 0.425);
const cloth = material("Aged gold leaf", [0.196, 0.132, 0.081], 0.35, 0.635);
const pearl = material("Crystal", [0.92, 0.844, 0.69], 0.26, 0.22);
const edge = material("Robe border", [0.439, 0.27, 0.108], 0.4, 0.54);
const curls = material("Blackened bronze", [0.022, 0.032, 0.035], 0.31, 0.61);
const umber = material("Incised details", [0.037, 0.016, 0.013], 0.12, 0.68);
function material(name: string, rgb: V, metal: number, rough: number) {
	return {
		position: [] as number[],
		index: [] as number[],
		mat: doc
			.createMaterial(name)
			.setBaseColorFactor([...rgb, 1])
			.setDoubleSided(true)
			.setMetallicFactor(metal)
			.setRoughnessFactor(rough),
	};
}
type Metal = ReturnType<typeof material>;
type Row = readonly [y: number, width: number, depth: number, z: number];
// Sample rings from foot to head. Angle zero is the middle of the front.
function rings(
	m: Metal,
	n: number,
	count: number,
	pt: (j: number, a: number) => V,
) {
	const start = m.position.length / 3;
	for (let j = 0; j < count; j++)
		for (let i = 0; i < n; i++) {
			m.position.push(...pt(j, (tau * i) / n));
			if (j) {
				const a = start + (j - 1) * n + i,
					b = start + (j - 1) * n + ((i + 1) % n);
				m.index.push(a, b, b + n, a, b + n, a + n);
			}
		}
}
function body(
	m: Metal,
	rows: Row[],
	n: number,
	shape: (p: V, a: number, t: number) => V = (p) => p,
) {
	rings(m, n, rows.length, (i, a) => {
		const [y, x, r, z] = rows[i]!;
		return shape([sin(a) * x, y, z + cos(a) * r], a, i / (rows.length - 1));
	});
}
function egg(m: Metal, p: V, w: number, h: number, d: number, n = 9, rows = 6) {
	rings(m, n, rows, (i, a) => {
		const t = Math.PI * (i / (rows - 1) - 0.5),
			r = Math.max(0.012, cos(t));
		return add(p, [w * sin(a) * r, h * sin(t), d * cos(a) * r]);
	});
}
type Disc = readonly [x: number, y: number, z: number, r: number];
function stroke(m: Metal, path: Disc[], n = 7, flat = 1) {
	let right: V | undefined;
	const pts: V[] = path.map(([x, y, z]) => [x, y, z]);
	const axes = pts.map((p, i) => {
		const dir = unit(sub(pts[i + 1] ?? p, pts[i - 1] ?? p));
		const up: V = right ? unit(cross(dir, right)) : across(dir)[0];
		right = unit(cross(up, dir));
		return { up, right };
	});
	rings(m, n, path.length, (i, a) => {
		const { right, up } = axes[i]!,
			r = path[i]![3];
		return add(add(pts[i]!, right, cos(a) * r), up, sin(a) * r * flat);
	});
}

// Round cheeks and sloping, half-open eyes. Incline the whole head together, including the ears.
function incline([x, y, z]: V): V {
	const h = y - 1.29;
	return [
		x * 0.959,
		1.324 + 0.858 * h - 0.198 * z,
		0.022 + 0.218 * h + 0.898 * z,
	];
}
const square = (v: number) => v * v;
const fall = (x: number, y: number) => exp(-square(x) - square(y));
const sides = [-1, 1];
// Inset sockets, continuous bridge from the forehead to the nose.
const head: Row[] = [
	[1.029, 0.041, 0.078, 0.042],
	[1.044, 0.09, 0.114, 0.033],
	[1.067, 0.13, 0.14, 0.025],
	[1.096, 0.156, 0.16, 0.017],
	[1.122, 0.172, 0.171, 0.013],
	[1.142, 0.18, 0.178, 0.009],
	[1.166, 0.19, 0.185, 0.007],
	[1.18, 0.194, 0.188, 0.005],
	[1.204, 0.199, 0.188, 0.003],
	[1.226, 0.201, 0.189, 0.002],
	[1.245, 0.203, 0.19, 0.001],
	[1.268, 0.205, 0.193, 0],
	[1.293, 0.21, 0.194, -0.003],
	[1.321, 0.21, 0.192, -0.006],
	[1.351, 0.209, 0.19, -0.006],
	[1.386, 0.2, 0.186, -0.01],
	[1.423, 0.172, 0.171, -0.016],
	[1.47, 0.116, 0.121, -0.014],
	[1.5, 0.023, 0.021, -0.02],
];
body(gold, head, 40, ([x, y, z], a) => {
	const u = Math.abs(x);
	if (cos(a) > 0) {
		const nose =
			0.039 * fall(x / 0.03, (y - 1.198) / 0.068) +
			0.026 * fall(x / 0.024, (y - 1.174) / 0.019);
		const cheek = 0.026 * fall((u - 0.105) / 0.057, (y - 1.18) / 0.07);
		const eye = -0.013 * fall((u - 0.083) / 0.055, (y - 1.248) / 0.029);
		const brow = 0.009 * fall((u - 0.074) / 0.081, (y - 1.292) / 0.019);
		z +=
			nose + cheek + eye + brow + 0.014 * fall(x / 0.066, (y - 1.11) / 0.055);
	}
	return [x * (1 + 0.048 * fall((y - 1.12) / 0.073, 0)), y, z];
});
egg(gold, [0, 1.175, 0.231], 0.026, 0.016, 0.023, 12);
for (const s of sides) {
	egg(gold, [s * 0.027, 1.167, 0.208], 0.017, 0.012, 0.018);
	egg(umber, [s * 0.022, 1.161, 0.223], 0.009, 0.003, 0.007, 7, 4);
	// Fluting around the ear descends into a long smooth lobe.
	egg(gold, [s * 0.202, 1.194, 0.007], 0.036, 0.097, 0.048);
	stroke(gold, [
		[s * 0.188, 1.225, 0.036, 0.014],
		[s * 0.198, 1.272, 0.041, 0.016],
		[s * 0.227, 1.284, 0.036, 0.014],
		[s * 0.241, 1.263, 0.031, 0.012],
		[s * 0.232, 1.2, 0.038, 0.015],
		[s * 0.219, 1.155, 0.055, 0.018],
		[s * 0.212, 1.093, 0.068, 0.022],
		[s * 0.204, 1.062, 0.084, 0.017],
		[s * 0.197, 1.068, 0.092, 0.008],
	]);
	stroke(
		cloth,
		[
			[s * 0.205, 1.254, 0.047, 0.007],
			[s * 0.22, 1.259, 0.05, 0.01],
			[s * 0.215, 1.222, 0.055, 0.01],
			[s * 0.202, 1.192, 0.058, 0.005],
		],
		6,
	);

	const white: Disc[] = [],
		eye: Disc[] = [],
		lid: Disc[] = [],
		brow: Disc[] = [],
		rim: Disc[] = [];
	for (let i = 0; i <= 10; i++) {
		const u = i / 10,
			v = sin(Math.PI * u),
			x = 0.031 + u * 0.126,
			y = 1.231 + 0.011 * v - 0.006 * u;
		const z = 0.191 * sqrt(1 - square(x / 0.212)) + 0.005 + 0.005 * v;
		eye.push([s * x, y, z + 0.001, 0.0008 + 0.0025 * v]);
		lid.push([s * x, y + 0.003 + 0.008 * v, z - 0.008, 0.001 + 0.013 * v]);
		rim.push([s * x, y - 0.016 * v, z - 0.003, 0.001 + 0.007 * v]);
		white.push([s * x, y - 0.007 * v, z, 0.0005 + 0.0059 * v]);
		const bx = 0.019 + 0.146 * u;
		brow.push([
			s * bx,
			1.269 + 0.031 * v - 0.003 * u,
			0.208 * sqrt(1 - square(bx / 0.225)),
			0.001 + 0.003 * v,
		]);
	}
	stroke(pearl, white, 6);
	egg(umber, [s * 0.087, 1.231, 0.187], 0.017, 0.007, 0.0068, 9, 5);
	stroke(umber, eye, 5);
	stroke(gold, lid, 6);
	stroke(gold, rim, 5);
	stroke(umber, brow, 5);
	stroke(
		gold,
		[
			[0, 1.135, 0.205, 0.007],
			[s * 0.018, 1.137, 0.205, 0.011],
			[s * 0.04, 1.133, 0.198, 0.008],
			[s * 0.064, 1.127, 0.181, 0.001],
		],
		6,
	);
	stroke(
		umber,
		[
			[0, 1.127, 0.211, 0.0025],
			[s * 0.021, 1.127, 0.212, 0.003],
			[s * 0.048, 1.126, 0.201, 0.002],
			[s * 0.062, 1.126, 0.189, 0.001],
		],
		5,
	);
}
egg(gold, [0, 1.117, 0.201], 0.047, 0.011, 0.012, 10, 5);
egg(pearl, [0, 1.302, 0.202], 0.012, 0.012, 0.01, 9, 5);

// Hair cap follows the temples, leaving a broad forehead and descending behind the ears.
const cap: Row[] = [
	[1.366, 0.212, 0.21, -0.016],
	[1.39, 0.219, 0.213, -0.016],
	[1.43, 0.21, 0.201, -0.016],
	[1.464, 0.19, 0.181, -0.018],
	[1.496, 0.154, 0.15, -0.018],
	[1.523, 0.141, 0.14, -0.018],
	[1.552, 0.118, 0.118, -0.018],
	[1.579, 0.091, 0.097, -0.018],
	[1.592, 0.066, 0.066, -0.018],
	[1.598, 0.001, 0.001, -0.018],
];
function hair(i: number, a: number): V {
	const [y, w, d, z] = cap[i]!;
	const t = i / 9,
		side = sin(a),
		back = 1 - cos(a);
	return [
		w * side,
		y -
			(0.106 * back +
				0.038 * side * side +
				0.035 * fall((Math.abs(a) - 1.19) / 0.25, 0)) *
				Math.max(0, 1 - 2.21 * t),
		d * cos(a) + z,
	];
}
rings(curls, 26, cap.length, (i, a) => hair(i, a > Math.PI ? a - tau : a));
for (const m of [gold, cloth, curls, umber, pearl]) {
	const p = m.position;
	for (let i = 0; i < p.length; i += 3)
		p.splice(i, 3, ...incline([p[i]!, p[i + 1]!, p[i + 2]!]));
}
const knots: number[] = [];
for (let i = 0; i < 9; i++) {
	const row = cap[i]!,
		next = cap[i + 1]!;
	const m = Math.ceil((tau * row[1]) / 0.0308);
	for (let j = 0; j < m; j++) {
		const a = tau * ((((j + 0.42 * i) / m) % 1) - 0.5),
			v = hair(i, a),
			w = hair(i + 1, a);
		const count = Math.max(
			1,
			Math.round(Math.hypot(w[1] - v[1], row[1] - next[1]) / 0.029),
		);
		for (let k = 0; k < count; k++) {
			const angle = a + (k * 0.49 * tau) / m;
			const from = hair(i, angle),
				to = hair(i + 1, angle);
			const point = incline(add(from, sub(to, from), k / count));
			knots.push(...point.map((n) => Math.round(n * 1000) / 1000));
		}
	}
}
knots.push(...incline([0, 1.598, -0.018]));

// The shoulders roll forwards into a full chest, with three incised lines below the chin.
body(
	gold,
	[
		[0.31, 0.273, 0.167, -0.046],
		[0.515, 0.252, 0.181, -0.042],
		[0.65, 0.26, 0.209, -0.048],
		[0.721, 0.286, 0.22, -0.049],
		[0.758, 0.299, 0.223, -0.045],
		[0.829, 0.317, 0.232, -0.044],
		[0.907, 0.292, 0.222, -0.048],
		[0.955, 0.269, 0.197, -0.046],
		[1.003, 0.219, 0.167, -0.048],
		[1.034, 0.169, 0.143, -0.041],
		[1.048, 0.137, 0.133, -0.028],
		[1.058, 0.135, 0.129, -0.022],
		[1.064, 0.131, 0.124, -0.021],
		[1.076, 0.134, 0.132, -0.019],
		[1.089, 0.128, 0.124, -0.017],
		[1.101, 0.132, 0.129, -0.014],
		[1.116, 0.124, 0.12, -0.011],
		[1.131, 0.131, 0.128, -0.008],
		[1.181, 0.119, 0.112, -0.008],
	],
	24,
	([x, y, z], a) => [
		x,
		y,
		z +
			0.078 * Math.max(0, -cos(a)) * (1 - smooth(0.86, 1.049, y)) +
			0.006 *
				Math.max(0, cos(a)) *
				fall((Math.abs(x) - 0.132) / 0.083, (y - 0.838) / 0.064),
	],
);
// A single draped silhouette, widest at the knees. The front hem spills into the gap
// between the shins, with the ridges sweeping from the raised knee toward the ankle.
const skirt: Row[] = [
	[0, 0.006, 0.006, 0],
	[0, 0.607, 0.34, 0.019],
	[0.009, 0.702, 0.384, 0.043],
	[0.044, 0.752, 0.41, 0.059],
	[0.073, 0.773, 0.423, 0.07],
	[0.118, 0.792, 0.426, 0.076],
	[0.159, 0.796, 0.421, 0.077],
	[0.208, 0.781, 0.405, 0.071],
	[0.252, 0.748, 0.382, 0.065],
	[0.28, 0.688, 0.359, 0.055],
	[0.292, 0.607, 0.333, 0.052],
	[0.306, 0.542, 0.314, 0.048],
	[0.323, 0.462, 0.291, 0.043],
	[0.343, 0.387, 0.251, 0.031],
	[0.355, 0.292, 0.222, 0.018],
	[0.337, 0.193, 0.158, 0.014],
	[0.323, 0.013, 0.014, 0.02],
];
body(cloth, skirt, 70, ([x, y, z], a, t) => {
	const front = Math.max(0, cos(a)),
		leg = sin(a),
		v = sin(Math.PI * t);
	const overlap = fall((x + 0.09) / 0.249, (t - 0.689) / 0.17);
	const pleat =
		cos(x * 32 - 7 * t + 1.73 * sin(a * 2)) + 0.39 * sin(53 * x + 12 * t);
	const parallel = cos(t * 36 + 6 * leg + 0.94 * sin(8 * a));
	const center = front * fall(x / 0.275, 0);
	const knee = fall((Math.abs(leg) - 0.844) / 0.39, (t - 0.533) / 0.2);
	const drape = (0.024 * pleat + 0.014 * parallel) * v * front;
	return [
		x + 0.009 * leg * v * sin(32 * t + 9 * sin(a)),
		Math.max(
			0,
			y +
				0.047 * knee +
				0.028 * overlap +
				0.66 * drape -
				0.03 * front * v * leg +
				0.018 * center * v * parallel,
		),
		z +
			front * (0.099 * leg * leg * v + drape + 0.014 * parallel * center) +
			0.116 * knee,
	];
});
// A wide, folded fall of fabric between the knees, layered into the hem.
for (let i = 0; i < 3; i++) {
	const lip: Disc[] = [];
	for (let j = 0; j <= 16; j++) {
		const u = j / 8 - 1;
		lip.push([
			u * (0.33 + i * 0.04),
			0.021 +
				i * 0.033 +
				(0.095 + 0.026 * i) * u * u +
				0.023 * u +
				0.008 * sin(8 * u),
			0.482 + 0.017 * i - 0.098 * u * u + 0.019 * sin(u * 7 + i),
			0.004 + 0.007 * (1 - u * u),
		]);
	}
	stroke(cloth, lip, 5);
}
// The kashaya crosses low under the right breast and climbs over the left shoulder.
function wrap(a: number, t: number): V {
	const l = Math.max(0, sin(a)),
		front = Math.max(0, cos(a)),
		gather = sin(Math.PI * t),
		pull = pow(t, 2.14),
		x = sin(a);
	const back = smooth(0, 0.64, -cos(a));
	const end =
		(0.781 + 0.151 * x + 0.089 * l - 0.079 * front) * (1 - back) +
		(1.042 - 0.042 * x * x) * back;
	const fold =
		0.014 * cos(32 * t + 0.73 * cos(4 * a)) * (0.65 + 0.35 * gather) +
		0.006 * sin(16 * t + 4 * a);
	const w =
		0.369 -
		0.061 * gather -
		0.084 * pull * l -
		0.047 * pull * Math.max(-x, 0) +
		back * (0.057 - 0.131 * pow(t, 9));
	const d =
		0.284 -
		0.042 * gather -
		0.066 * pull +
		0.033 * pull * front +
		back * (0.052 - 0.084 * pow(t, 10));
	return [
		(w + fold) * x,
		0.234 + 0.342 * t + (end - 0.576) * pull - 0.018 * gather * front,
		(d + fold) * cos(a) - 0.03,
	];
}
rings(cloth, 32, 24, (i, a) => {
	if (i < 23) return wrap(a, i / 22);
	const [x, y, z] = wrap(a, 1);
	return [x * 0.72, y - 0.037, z * 0.78];
});
for (const t of [1, 0.936]) {
	const lip: Disc[] = [];
	for (let i = 0; i <= 26; i++) {
		const a = -1.46 + (3.45 * i) / 26;
		const [x, y, z] = wrap(a, t);
		lip.push([x, y, z + 0.004 * cos(a), t === 1 ? 0.01 : 0.006]);
	}
	stroke(t === 1 ? edge : cloth, lip, 6);
}
// Draped sleeves, one drawn up high and the other falling to the lap. The folds
// bank to one side as they pass the elbow instead of circling the arm.
for (const s of sides) {
	const left = s > 0;
	const shoulder: Row[] = [
		[0.311, 0.121, 0.147, 0.06],
		[0.355, 0.137, 0.158, 0.067],
		[0.399, 0.13, 0.147, 0.052],
		[0.462, 0.115, 0.13, 0.019],
		[0.57, 0.108, 0.127, -0.01],
		[0.687, 0.113, 0.119, -0.022],
		[0.791, 0.122, 0.139, -0.046],
		[0.861, 0.126, 0.144, -0.047],
		[0.919, 0.108, 0.135, -0.043],
		[0.962, 0.093, 0.127, -0.043],
		[0.996, 0.074, 0.11, -0.038],
		[1.021, 0.051, 0.083, -0.044],
		[1.028, 0.024, 0.043, -0.05],
		[1.002, 0.037, 0.061, -0.055],
	];
	const offsets = [
		0.376, 0.383, 0.394, 0.393, 0.391, 0.382, 0.358, 0.332, 0.307, 0.279, 0.244,
		0.21, 0.182, 0.135,
	];
	const upper = left ? shoulder : shoulder.slice(4);
	const rim: Disc[] = [];
	body(cloth, upper, 18, ([x, y, z], a, t) => {
		const j = Math.round(t * (upper.length - 1)) + (left ? 0 : 4);
		const front = Math.max(0, cos(a));
		const fold =
			0.012 * cos(5 * a - 6 * t) * sin(Math.PI * t) +
			0.008 * sin(13 * t + 2 * a);
		const cut = left ? 0 : (0.118 * front + 0.059 * sin(a)) * (1 - t) ** 3;
		const point: V = [
			s * offsets[j]! + x + fold * sin(a),
			y + cut,
			z + fold * cos(a),
		];
		if (!left && j === 4) rim.push([...point, 0.005]);
		return point;
	});
	if (left) {
		// A broad strip of the robe doubles back from behind the shoulder, with a raised selvedge.
		const paths: Disc[][] = [[], [], []];
		const folds: Row[] = [
			[0.455, 0.034, 0.028, 0.148],
			[0.58, 0.076, 0.049, 0.146],
			[0.682, 0.086, 0.039, 0.135],
			[0.786, 0.101, 0.054, 0.107],
			[0.892, 0.101, 0.054, 0.091],
			[0.972, 0.095, 0.069, 0.048],
			[1.02, 0.077, 0.071, -0.011],
			[1.035, 0.044, 0.058, -0.068],
			[1.005, 0.064, 0.064, -0.115],
			[0.923, 0.104, 0.063, -0.158],
			[0.77, 0.109, 0.061, -0.167],
			[0.564, 0.09, 0.056, -0.139],
		];
		const cx = [
			0.104, 0.164, 0.219, 0.252, 0.265, 0.247, 0.209, 0.195, 0.195, 0.202,
			0.218, 0.216,
		];
		rings(cloth, 16, folds.length, (i, a) => {
			const [h, rx, rz, z] = folds[i]!;
			const theta = (i / (folds.length - 1)) * Math.PI;
			const rise = Math.max(0, cos(a)) * 0.012 * cos(7 * a - 0.5 * i);
			const r = rz * cos(a) + rise;
			const pt: V = [
				cx[i]! + rx * sin(a),
				h + r * sin(theta) ** 4,
				z + r * cos(theta),
			];
			const k = Math.round((a * 16) / tau);
			if (i >= 2 && i < 7 && (k === 0 || k === 12 || k === 14))
				paths[k === 0 ? 0 : k === 12 ? 1 : 2]!.push([...pt, 0.005]);
			return pt;
		});
		for (const path of paths) if (path.length > 1) stroke(edge, path, 5);
	} else {
		rings(cloth, 18, 2, (j, a) => {
			const [x, y, z] = rim[Math.round((a * 18) / tau)]!;
			return j === 1
				? [x, y, z]
				: [-0.39 + (x + 0.39) * 0.46, y + 0.008, z * 0.44];
		});
		stroke(edge, [...rim, rim[0]!], 5);
	}
	if (!left) {
		stroke(
			gold,
			[
				[-0.36, 0.763, -0.031, 0.07],
				[-0.39, 0.588, -0.008, 0.076],
				[-0.399, 0.479, 0.017, 0.08],
				[-0.407, 0.421, 0.048, 0.079],
				[-0.379, 0.394, 0.123, 0.079],
				[-0.309, 0.38, 0.211, 0.074],
			],
			13,
		);
	} else {
		// Return the larger sleeve below the forearm, meeting the wrist in a rolled cuff.
		const sleeve: Disc[] = [
			[0.407, 0.52, -0.011, 0.102],
			[0.411, 0.439, 0.022, 0.119],
			[0.394, 0.406, 0.088, 0.131],
			[0.359, 0.396, 0.154, 0.12],
			[0.329, 0.391, 0.21, 0.122],
			[0.302, 0.385, 0.245, 0.115],
			[0.284, 0.388, 0.27, 0.117],
			[0.267, 0.39, 0.282, 0.105],
			[0.28, 0.389, 0.27, 0.077],
		];
		stroke(cloth, sleeve, 18, 1.05);
	}
	stroke(
		gold,
		[
			[s * 0.373, 0.396, 0.138, 0.076],
			[s * 0.328, 0.389, 0.204, 0.075],
			[s * 0.272, 0.384, 0.264, 0.069],
			[s * 0.207, 0.379, 0.314, 0.058],
			[s * 0.154, 0.378, 0.339, 0.047],
			[s * 0.12, 0.381, 0.361, 0.045],
		],
		13,
	);
	// The two index fingers stand upright behind the tips of the touching thumbs.
	stroke(
		gold,
		[
			[s * 0.177, 0.377, 0.326, 0.048],
			[s * 0.123, 0.374, 0.361, 0.047],
			[s * 0.091, 0.368, 0.377, 0.043],
			[s * 0.061, 0.358, 0.393, 0.034],
			[s * 0.029, 0.354, 0.406, 0.028],
			[s * 0.015, 0.36, 0.41, 0.022],
		],
		10,
		1.24,
	);
	for (let j = 0; j < 3; j++) {
		const y = 0.343 + j * 0.012,
			z = 0.407 - j * 0.028;
		stroke(
			gold,
			[
				[s * 0.107, y + 0.009, z - 0.024, 0.011],
				[s * 0.071, y, z, 0.014],
				[s * 0.032, y, z + 0.009, 0.012],
				[s * 0.006, y + 0.004, z + 0.011, 0.007],
			],
			6,
		);
	}
	stroke(
		gold,
		[
			[s * 0.133, 0.395, 0.377, 0.029],
			[s * 0.104, 0.424, 0.414, 0.023],
			[s * 0.079, 0.445, 0.429, 0.019],
			[s * 0.042, 0.453, 0.436, 0.017],
			[s * 0.011, 0.459, 0.44, 0.015],
			[s * 0.001, 0.459, 0.441, 0.009],
		],
		8,
	);
	stroke(
		gold,
		[
			[s * 0.057, 0.363, 0.407, 0.021],
			[s * 0.029, 0.366, 0.421, 0.021],
			[s * 0.015, 0.384, 0.426, 0.017],
			[s * 0.014, 0.411, 0.425, 0.015],
			[s * 0.013, 0.433, 0.427, 0.012],
			[s * 0.012, 0.441, 0.431, 0.006],
		],
		8,
	);
}

// Keep the finely spaced coils as instances of one fluted casting. Instance
// translations are in metres, independent of the quantisation of the statue.
function cast({ position, index, mat }: Metal, target: typeof mesh) {
	const normals = new Float32Array(position.length);
	const point = (i: number): V => [
		position[3 * i]!,
		position[3 * i + 1]!,
		position[3 * i + 2]!,
	];
	for (let i = 0; i < index.length; i += 3) {
		const ids = index.slice(i, i + 3),
			a = point(ids[0]!);
		const normal = cross(sub(point(ids[1]!), a), sub(point(ids[2]!), a));
		for (const id of ids)
			for (let k = 0; k < 3; k++)
				normals[id * 3 + k] = normals[id * 3 + k]! + normal[k]!;
	}
	for (let i = 0; i < normals.length; i += 3)
		normals.set(unit([normals[i]!, normals[i + 1]!, normals[i + 2]!]), i);
	const attr = (a: Float32Array<ArrayBuffer>) =>
		doc.createAccessor().setType("VEC3").setArray(a).setBuffer(buffer);
	target.addPrimitive(
		doc
			.createPrimitive()
			.setMaterial(mat)
			.setAttribute("POSITION", attr(new Float32Array(position)))
			.setAttribute("NORMAL", attr(normals))
			.setIndices(
				doc
					.createAccessor()
					.setType("SCALAR")
					.setArray(new Uint16Array(index))
					.setBuffer(buffer),
			),
	);
}

for (const m of [gold, cloth, curls, umber, pearl, edge]) cast(m, mesh);
await MeshoptEncoder.ready;
const io = new NodeIO()
	.registerExtensions([
		EXTMeshGPUInstancing,
		EXTMeshoptCompression,
		KHRMeshQuantization,
	])
	.registerDependencies({ "meshopt.encoder": MeshoptEncoder });
await doc.transform(
	weld(),
	prune({ keepAttributes: true }),
	meshopt({
		encoder: MeshoptEncoder,
		level: "high",
		quantizePosition: 13,
		quantizeNormal: 8,
	}),
);

const coil = material("Patinated coils", [0.027, 0.032, 0.035], 0.34, 0.59);
rings(coil, 9, 7, (j, a) => {
	const angle = (j * Math.PI) / 6,
		r = 0.0153 * Math.max(0.02, sin(angle)) * (1 + 0.1 * sin(a * 3 + j * 2));
	return [r * sin(a), -0.017 * cos(angle), r * cos(a)];
});
const tuft = doc.createMesh("Curl");
cast(coil, tuft);
const instancing = doc.createExtension(EXTMeshGPUInstancing).setRequired(true);
const locations = doc
	.createAccessor()
	.setType("VEC3")
	.setArray(new Float32Array(knots))
	.setBuffer(buffer);
const batch = instancing
	.createInstancedMesh()
	.setAttribute("TRANSLATION", locations);
scene.addChild(
	doc
		.createNode("Curls")
		.setMesh(tuft)
		.setExtension("EXT_mesh_gpu_instancing", batch),
);
const bytes = await io.writeBinary(doc);
const { issues } = await validateBytes(bytes);
const faults = issues.messages
	.filter((m) => m.severity === 0)
	.map((m) => [m.code, m.pointer].join(" "));
if (bytes.length > 75000) faults.push("Over 75,000 bytes");
console.log(bytes.length, "bytes");
if (
	!keep("amida", bytes, faults, {
		assets: join(import.meta.dir, "../../src/parts/edo/assets"),
		aside: join(
			import.meta.dir,
			"../../verification-reports/japanese-houses-2026-12-29/draft",
		),
	})
)
	process.exitCode = 1;
