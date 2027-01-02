import { Group } from "three";
import type { V } from "../../algorithms/vector";
import { shape, type Shape } from "./mesh";

const porcelain = 0xd6d5ce;
const steel = 0x9ca9ab;
const netColour = 0xbfbfba;

function ribbon(s: Shape, a: V, b: V, half: number) {
	const delta = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
	const x =
		Math.abs(delta[0]!) > Math.abs(delta[1]!) + Math.abs(delta[2]!) ? 0 : half;
	const y = x ? 0 : half;
	s.faces(
		[
			[a[0] - x, a[1] - y, a[2]],
			[a[0] + x, a[1] + y, a[2]],
			[b[0] + x, b[1] + y, b[2]],
			[b[0] - x, b[1] - y, b[2]],
		],
		[0, 1, 2, 0, 2, 3],
		netColour,
	);
}

export function soccerGoal() {
	const root = new Group();
	const s = shape();
	const w = 3.66,
		h = 2.44,
		back = -1.64;
	s.box([2 * w + 0.12, 0.12, 0.12], [0, h - 0.06, 0], porcelain);
	for (const side of [-1, 1]) {
		const x = side * w;
		s.box([0.12, h, 0.12], [x, h * 0.5, 0], porcelain);
		s.rod([x, h - 0.068, -0.035], [x, 0.04, back], 0.03, steel);
		s.rod([x, 0.027, -0.035], [x, 0.027, back], 0.028, steel);
		for (let i = 1; i < 13; i++) {
			const t = i / 13;
			s.rod([x, h * t, -0.03], [x, h * t, back * (1 - t)], 0.006, netColour, 4);
		}
	}
	for (let i = 0; i <= 45; i++) {
		const x = -w + (2 * w * i) / 45;
		ribbon(s, [x, h - 0.08, -0.06], [x, 0.03, back], 0.0065);
	}
	for (let i = 1; i <= 19; i++) {
		const t = i / 20;
		const y = h * t;
		const z = back + (-0.06 - back) * t;
		ribbon(s, [-w, y, z], [w, y, z], 0.0065);
	}
	s.attach(root, true);
	return { root };
}

export function basketballHoop() {
	const root = new Group();
	const s = shape();
	const orange = 0xae654c;
	s.box([0.18, 3.31, 0.18], [0, 1.655, -0.95], steel);
	s.rod([0, 2.78, -0.94], [0, 3.36, -0.1], 0.065, steel);
	s.box([1.8, 1.05, 0.07], [0, 3.41, -0.065], porcelain);
	s.box([0.58, 0.013, 0.007], [0, 3.48, -0.025], orange);
	s.box([0.58, 0.013, 0.007], [0, 3.03, -0.025], orange);
	for (const x of [-0.285, 0.285])
		s.box([0.013, 0.45, 0.007], [x, 3.257, -0.025], orange);
	s.box([0.17, 0.08, 0.06], [0, 3.04, 0.012], orange);
	s.ring(0.225, 0.011, [0, 3.05, 0.252], orange, "y", 28);
	const point = (i: number, y: number, r: number): V => [
		r * Math.cos((i * Math.PI) / 6),
		y,
		0.252 + r * Math.sin((i * Math.PI) / 6),
	];
	for (let i = 0; i < 12; i++) {
		const high = point(i, 3.043, 0.225);
		const middle = point(i + 0.5, 2.826, 0.15);
		const low = point(i, 2.655, 0.126);
		s.rod(high, middle, 0.005, netColour, 5);
		s.rod(middle, low, 0.005, netColour, 5);
		s.rod(middle, point(i + 1, 3.043, 0.225), 0.005, netColour, 5);
		s.rod(middle, point(i + 1, 2.655, 0.126), 0.005, netColour, 5);
	}
	s.attach(root);
	return { root };
}

export function cake() {
	const root = new Group();
	const s = shape();
	const cream = 0xe3d3b5;
	const pink = 0xc78380;
	s.lathe(
		[
			[0, 0],
			[0.151, 0],
			[0.164, 0.011],
			[0.162, 0.018],
			[0, 0.019],
		],
		[0, 0.002, 0],
		porcelain,
	);
	s.lathe(
		[
			[0, 0.018],
			[0.133, 0.018],
			[0.138, 0.023],
			[0.138, 0.123],
			[0.134, 0.137],
			[0.119, 0.142],
			[0, 0.142],
		],
		[0, 0, 0],
		cream,
		32,
	);
	for (const y of [0.041, 0.079]) {
		s.lathe(
			[
				[0.139, y],
				[0.139, y + 0.008],
			],
			[0, 0, 0],
			pink,
			32,
		);
	}
	for (let i = 0; i < 8; i++) {
		const angle = (i * Math.PI) / 4;
		const at: V = [0.101 * Math.sin(angle), 0.157, 0.101 * Math.cos(angle)];
		s.oval([0.017, 0.018, 0.016], at, 0xa95550, 10, 7);
		s.oval([0.01, 0.003, 0.009], [at[0], 0.171, at[2]], 0x637754, 8, 5);
	}
	s.oval([0.028, 0.016, 0.023], [0, 0.153, 0], pink);
	s.attach(root);
	return { root };
}

export function brokenPlate() {
	const root = new Group();
	const s = shape();
	// The blue bands and thin raised rim continue across the split.
	const ceramic = 0xdfdbcd;
	const blue = 0x647e8d;
	for (const [turn, angle, x, z] of [
		[0.04, 2.21, 0.033, 0.036],
		[2.27, 2.79, -0.043, -0.023],
		[5.12, 0.64, -0.013, 0.01],
		[5.8, 0.39, 0.068, 0.018],
	] as const) {
		s.lathe(
			[
				[0, 0.01],
				[0.081, 0.01],
				[0.106, 0.016],
				[0.124, 0.031],
				[0.124, 0.038],
				[0.104, 0.028],
				[0.081, 0.021],
				[0, 0.021],
			],
			[x, 0, z],
			ceramic,
			Math.ceil(angle * 5),
			angle,
			turn,
		);
		s.lathe(
			[
				[0.106, 0.029],
				[0.114, 0.033],
			],
			[x, 0.0007, z],
			blue,
			Math.ceil(angle * 5),
			angle,
			turn,
		);
	}
	// Central shards with angular profiles make the break readable at close range.
	s.faces(
		[
			[-0.02, 0.01, 0.023],
			[0.016, 0.012, 0.052],
			[0.026, 0.021, 0.012],
			[-0.02, 0.018, -0.016],
		],
		[0, 1, 2, 0, 2, 3],
		ceramic,
	);
	s.attach(root, true);
	return { root };
}

export function beerMug() {
	const root = new Group();
	const s = shape();
	s.lathe(
		[
			[0, 0.015],
			[0.048, 0.015],
			[0.052, 0.02],
			[0.055, 0.111],
			[0, 0.111],
		],
		[0, 0, 0],
		0xb98b48,
	);
	s.lathe(
		[
			[0.055, 0.108],
			[0.056, 0.12],
			[0.051, 0.128],
			[0, 0.129],
		],
		[0, 0, 0],
		0xe4d7b9,
	);
	s.attach(root);
	const glass = shape();
	glass.lathe(
		[
			[0, 0],
			[0.052, 0],
			[0.06, 0.006],
			[0.064, 0.148],
			[0.059, 0.148],
			[0.052, 0.013],
			[0, 0.013],
		],
		[0, 0, 0],
		0xdce8e4,
	);
	glass.ring(0.044, 0.009, [0.073, 0.073, 0], 0xdce8e4, "z", 20);
	const mesh = glass.attach(root, true);
	mesh.material.transparent = true;
	mesh.material.opacity = 0.28;
	mesh.material.depthWrite = false;
	mesh.material.roughness = 0.14;
	mesh.castShadow = false;
	return { root };
}

export function toothbrush() {
	const root = new Group();
	const s = shape();
	const handle = 0x57828a;
	s.oval([0.009, 0.006, 0.064], [0, 0.006, -0.032], handle, 10, 12);
	s.rod([0, 0.006, 0.014], [0, 0.009, 0.063], 0.0057, handle, 10, 0.0046);
	s.oval([0.0078, 0.0048, 0.021], [0, 0.009, 0.075], handle, 12, 8);
	for (const x of [-0.004, 0, 0.004]) {
		for (let i = 0; i < 6; i++) {
			const z = 0.06 + i * 0.0054;
			s.rod(
				[x, 0.012, z],
				[x, 0.021 + (i % 2) * 0.0018, z],
				0.0019,
				i < 2 ? 0xa6c7c0 : porcelain,
				6,
				0.0016,
			);
		}
	}
	s.attach(root);
	return { root };
}

export function omelette() {
	const root = new Group();
	const s = shape();
	const iron = 0x464748;
	s.box([0.145, 0.01, 0.174], [0, 0.009, -0.049], iron);
	for (const x of [-0.072, 0.072])
		s.box([0.006, 0.027, 0.182], [x, 0.019, -0.049], iron);
	for (const z of [-0.139, 0.041])
		s.box([0.15, 0.027, 0.006], [0, 0.019, z], iron);
	s.rod([0, 0.026, 0.042], [0, 0.048, 0.075], 0.008, steel, 10);
	s.rod([0, 0.048, 0.075], [0, 0.056, 0.182], 0.011, 0x72594b, 10, 0.013);
	for (let i = 0; i < 3; i++) {
		s.box(
			[0.121, 0.016, 0.082 - 0.004 * i],
			[0, 0.023 + 0.0155 * i, -0.06],
			[0xbd8f4b, 0xd3ab58, 0xe0bb66][i]!,
		);
	}
	s.attach(root);
	return { root };
}
