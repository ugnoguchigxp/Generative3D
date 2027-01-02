import { Group } from "three";
import { smooth, type V } from "../../algorithms/vector";
import { shape, type Shape } from "./mesh";

const ink = 0x332927;
const paw = 0xb3a091;

function ears(s: Shape, cat: boolean, at: V, fur: number) {
	const [x, y, z] = at;
	if (cat) {
		for (const sign of [-1, 1]) {
			const a = x + sign * 0.048;
			s.faces(
				[
					[a - 0.029, y, z],
					[a + 0.029, y, z],
					[a + sign * 0.009, y + 0.071, z - 0.011],
					[a, y, z - 0.054],
				],
				[0, 1, 2, 0, 2, 3, 3, 2, 1, 3, 1, 0],
				fur,
			);
			s.faces(
				[
					[a - 0.018, y + 0.01, z + 0.002],
					[a + 0.018, y + 0.01, z + 0.002],
					[a + sign * 0.006, y + 0.051, z - 0.004],
				],
				[0, 1, 2],
				0xbc9187,
			);
		}
	} else {
		for (const sign of [-1, 1]) {
			s.oval(
				[0.058, 0.113, 0.038],
				[x + sign * 0.113, y - 0.073, z - 0.022],
				0x624638,
				10,
				7,
				-0.24,
			);
		}
	}
}

function face(s: Shape, cat: boolean, at: V, fur: number, asleep: boolean) {
	const [x, y, z] = at;
	const r = cat ? 0.09 : 0.133;
	s.oval([r * 1.02, r * 0.87, r], at, fur);
	ears(s, cat, [x, y + r * 0.64, z], fur);
	s.oval(
		[r * 0.65, r * 0.39, r * (cat ? 0.44 : 0.73)],
		[x, y - r * 0.35, z + r * 0.76],
		paw,
	);
	s.oval(
		[r * 0.22, r * 0.14, r * 0.16],
		[x, y - r * 0.25, z + r * (cat ? 1.16 : 1.45)],
		cat ? 0x8a5c58 : ink,
		8,
		5,
	);
	for (const sign of [-1, 1]) {
		const eye: V = [x + sign * r * 0.45, y + r * 0.09, z + r * 0.876];
		if (asleep) {
			s.oval([r * 0.14, r * 0.025, r * 0.07], eye, ink, 8, 5);
		} else {
			s.oval([r * 0.14, r * 0.16, r * 0.07], eye, cat ? 0x9a9b5c : ink, 8, 5);
			if (cat)
				s.oval(
					[r * 0.042, r * 0.115, r * 0.043],
					[eye[0], eye[1], eye[2] + r * 0.048],
					ink,
					8,
					5,
				);
		}
		if (cat) {
			for (const k of [-1, 0, 1]) {
				s.rod(
					[x + sign * 0.048, y - 0.043, z + 0.093],
					[x + sign * 0.112, y - 0.044 + k * 0.013, z + 0.087],
					0.0013,
					0xd3c7b8,
					4,
				);
			}
		}
	}
}

export function pet(cat: boolean, pose: string, coat: string) {
	const fur =
		coat === "charcoal"
			? 0x514e53
			: coat === "cream"
				? 0xbca887
				: cat
					? 0xb48056
					: 0x8d654c;
	const asleep = pose === "sleep";
	const walking = pose === "walk";
	const seated = pose === "sit";
	const root = new Group();
	const trunk = new Group();
	root.add(trunk);
	const body = shape();
	const scale = cat ? 1 : 1.55;
	const high = asleep ? 0.104 * scale : (seated ? 0.192 : 0.239) * scale;
	const r = cat ? 0.102 : 0.158;
	body.oval(
		[r, asleep ? r * 0.86 : r, r * (asleep ? 1.45 : 1.9)],
		[0, high, asleep ? -0.01 : -0.12 * scale],
		fur,
		14,
		9,
	);
	const head: V = [
		0,
		asleep ? high * 1.2 : high + r * 0.9,
		asleep ? r * 1.35 : r * 0.87,
	];
	if (!asleep)
		body.rod([0, high - r * 0.22, 0.005], head, r * 0.74, fur, 10, r * 0.57);
	face(body, cat, head, fur, asleep);
	const legs: { leg: Group; side: number; fore: boolean }[] = [];
	for (const fore of [false, true]) {
		for (const side of [-1, 1]) {
			const z = r * (fore ? 0.76 : -2.13);
			const x = side * r * 0.59;
			if (asleep || (seated && !fore)) {
				body.oval([r * 0.42, r * 0.65, r * 0.82], [x, r * 0.65, z], fur, 10, 7);
				body.oval(
					[r * 0.32, r * 0.23, r * 0.5],
					[x, r * 0.23, z + r * 0.52],
					paw,
					8,
					6,
				);
				continue;
			}
			const leg = new Group();
			leg.position.set(x, high - r * 0.28, z);
			const low = r * 0.24 - leg.position.y;
			const s = shape();
			s.rod(
				[0, r * 0.25, 0],
				[0, low * 0.55, fore ? 0 : -r * 0.27],
				r * (fore ? 0.27 : 0.4),
				fur,
				9,
				r * 0.23,
			);
			s.rod(
				[0, low * 0.55, fore ? 0 : -r * 0.27],
				[0, low, r * 0.04],
				r * 0.23,
				fur,
				8,
				r * 0.19,
			);
			s.oval([r * 0.27, r * 0.24, r * 0.45], [0, low, r * 0.18], paw, 8, 6);
			s.attach(leg);
			trunk.add(leg);
			legs.push({ leg, side, fore });
		}
	}
	const tail = new Group();
	tail.position.set(0, high + r * 0.16, -(asleep ? 1.15 : 2.68) * r);
	const tailShape = asleep ? body : shape();
	const tailPoints: V[] = asleep
		? [
				[0, high * 0.83, -r * 1.22],
				[r * 0.84, high * 0.57, -r * 0.86],
				[r * 1.21, high * 0.48, 0],
				[r * 1.1, high * 0.41, r * 0.97],
				[r * 0.67, high * 0.38, r * 1.62],
			]
		: [
				[0, 0, 0],
				[0, r * 0.44, -r],
				[0, r * (cat ? 1.51 : 0.98), -r * 1.72],
				[0.1 * r, r * (cat ? 2.22 : 1.05), -r * 2.07],
				[r * 0.4, r * (cat ? 2.38 : 0.94), -r * 2.33],
			];
	for (let i = 1; i < tailPoints.length; i++) {
		const thickness = r * (cat ? 0.28 : 0.34) * (1 - (i - 1) * 0.15);
		tailShape.rod(
			tailPoints[i - 1]!,
			tailPoints[i]!,
			thickness,
			fur,
			8,
			thickness * 0.83,
		);
		tailShape.oval(
			[thickness * 0.83, thickness * 0.83, thickness * 0.83],
			tailPoints[i]!,
			fur,
			8,
			5,
		);
	}
	if (!asleep) {
		tailShape.attach(tail);
		trunk.add(tail);
	}
	body.attach(trunk);
	const runs = (
		_sinceOpen: number,
		second = 0,
		_ground?: (left: number, before: number) => number,
		time = second,
	) => {
		const elapsed = Math.max(0, time);
		const effort = walking
			? smooth(0, 0.4, elapsed) * (1 - smooth(2.55, 2.95, elapsed))
			: 0;
		const pace = elapsed * (cat ? 10 : 8);
		trunk.position.z = walking ? 1.85 * smooth(0, 3, elapsed) - 0.925 : 0;
		trunk.position.y = walking
			? 0.012 * effort * Math.abs(Math.sin(pace))
			: asleep
				? 0.002 * (1 + Math.sin(elapsed * 2.3))
				: 0;
		for (const { leg, side, fore } of legs) {
			const phase = pace + (side === (fore ? 1 : -1) ? Math.PI : 0);
			leg.rotation.x = 0.43 * effort * Math.sin(phase);
			leg.position.y =
				high - r * 0.28 + 0.035 * effort * Math.max(0, Math.cos(phase));
		}
		tail.rotation.y =
			(cat ? 0.25 : 0.64) * Math.sin(elapsed * (cat ? 2.6 : 7.5));
	};
	runs(0, 0);
	return { root, runs };
}

export function teddyBear() {
	const s = shape();
	const brown = 0x9a735b;
	const pale = 0xbb9b7d;
	s.oval([0.125, 0.151, 0.089], [0, 0.185, 0], brown);
	s.oval([0.087, 0.107, 0.033], [0, 0.179, 0.07], pale);
	s.oval([0.117, 0.109, 0.102], [0, 0.365, 0.015], brown);
	s.oval([0.06, 0.041, 0.038], [0, 0.337, 0.104], pale);
	s.oval([0.025, 0.015, 0.015], [0, 0.351, 0.138], ink, 9, 6);
	for (const side of [-1, 1]) {
		s.oval([0.045, 0.048, 0.028], [side * 0.091, 0.449, 0.012], brown, 10, 7);
		s.oval([0.032, 0.033, 0.014], [side * 0.091, 0.449, 0.035], pale, 10, 7);
		s.oval([0.011, 0.013, 0.008], [side * 0.044, 0.377, 0.104], ink, 8, 5);
		s.oval(
			[0.057, 0.087, 0.055],
			[side * 0.12, 0.225, 0.022],
			brown,
			10,
			7,
			-0.52,
		);
		s.oval([0.068, 0.054, 0.076], [side * 0.091, 0.054, 0.067], brown, 10, 7);
		s.oval([0.046, 0.034, 0.018], [side * 0.091, 0.057, 0.132], pale, 10, 7);
		s.oval(
			[0.043, 0.021, 0.013],
			[side * 0.034, 0.266, 0.098],
			0x7e4949,
			8,
			5,
			0.15 * side,
		);
	}
	const root = new Group();
	s.attach(root);
	return { root };
}
