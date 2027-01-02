import { Group } from "three";
import { smooth, type V } from "../../algorithms/vector";
import { shape, type Shape } from "./mesh";

const white = 0xdedbd0;
const asphalt = 0x4a4b4d;
const iron = 0x454d51;
const aluminium = 0xb4babb;
const tyre = 0x363536;
const yellow = 0xb99652;

export function crosswalk() {
	const root = new Group();
	const s = shape();
	for (let i = -4; i <= 4; i++) {
		s.faces(
			[
				[i * 0.75 - 0.225, 0.006, -1.65],
				[i * 0.75 - 0.225, 0.006, 1.65],
				[i * 0.75 + 0.225, 0.006, 1.65],
				[i * 0.75 + 0.225, 0.006, -1.65],
			],
			[0, 1, 2, 0, 2, 3],
			white,
		);
	}
	const mesh = s.attach(root);
	mesh.castShadow = false;
	return { root };
}

export function trafficSignal(phase: string) {
	const root = new Group();
	const s = shape();
	s.rod([-0.79, 0, -0.12], [-0.79, 3.64, -0.12], 0.059, iron, 10);
	s.rod([-0.79, 3.55, -0.12], [0.63, 3.55, -0.12], 0.033, iron, 8);
	s.box([1.1, 0.38, 0.19], [0.12, 3.48, 0.04], iron);
	const lamps = [
		{ x: -0.23, name: "green", colour: 0x6cbaa0 },
		{ x: 0.12, name: "amber", colour: 0xe6b86a },
		{ x: 0.47, name: "red", colour: 0xd87972 },
	];
	for (const { x, name, colour } of lamps) {
		s.rod([x, 3.48, 0.12], [x, 3.48, 0.17], 0.123, asphalt, 18);
		s.rod(
			[x, 3.48, 0.17],
			[x, 3.48, 0.177],
			0.105,
			phase === name ? colour : 0x464849,
			18,
		);
		for (let i = 0; i < 8; i++) {
			const a = (i * Math.PI) / 8;
			const b = ((i + 1) * Math.PI) / 8;
			const edge = (t: number, z: number): V => [
				x + 0.129 * Math.cos(t),
				3.48 + 0.129 * Math.sin(t),
				z,
			];
			s.faces(
				[edge(a, 0.139), edge(b, 0.139), edge(b, 0.21), edge(a, 0.21)],
				[0, 1, 2, 0, 2, 3],
				iron,
			);
		}
	}
	s.attach(root, true);
	return { root };
}

export function railwayBarrier(mode: string) {
	const root = new Group();
	const s = shape();
	s.box([0.41, 0.18, 0.47], [-1.55, 0.09, 0], asphalt);
	s.box([0.31, 0.76, 0.34], [-1.55, 0.52, 0], yellow);
	s.box([0.34, 0.24, 0.37], [-1.55, 0.99, 0], iron);
	s.rod([-1.61, 0.82, -0.05], [-1.61, 2.89, -0.05], 0.045, yellow, 8);
	for (let i = 0; i < 7; i++) {
		const y = 1.2 + i * 0.21;
		s.rod([-1.61, y, -0.05], [-1.61, y + 0.105, -0.05], 0.047, asphalt, 8);
	}
	for (const dx of [-1, 1]) {
		s.rod(
			[-1.61 - dx * 0.23, 2.97, 0],
			[-1.61 + dx * 0.23, 2.58, 0],
			0.043,
			yellow,
			4,
		);
		s.rod(
			[-1.61 + dx * 0.22, 2.3, -0.03],
			[-1.61 + dx * 0.22, 2.3, 0.09],
			0.111,
			asphalt,
			12,
		);
	}
	s.attach(root);
	const lamps = [-1, 1].map((dx) => {
		const lens = shape();
		lens.rod(
			[-1.61 + dx * 0.22, 2.3, 0.089],
			[-1.61 + dx * 0.22, 2.3, 0.104],
			0.089,
			0xe47765,
			14,
		);
		const g = new Group();
		lens.attach(g);
		root.add(g);
		return g;
	});
	const arm = new Group();
	arm.position.set(-1.46, 1.01, 0.13);
	const strip = shape();
	for (let i = 0; i < 13; i++) {
		strip.box(
			[0.24, 0.068, 0.061],
			[0.12 + i * 0.24, 0, 0],
			i % 2 ? asphalt : yellow,
		);
	}
	strip.attach(arm);
	root.add(arm);
	const runs = (
		_sinceOpen: number,
		second = 0,
		_ground?: (left: number, before: number) => number,
		time = second,
	) => {
		const moving = mode === "lower";
		const lowered = mode === "down" ? 1 : moving ? smooth(0.7, 3.2, time) : 0;
		arm.rotation.z = (1 - lowered) * Math.PI * 0.48;
		const blink = Math.floor(time * 2) % 2;
		lamps.forEach((lamp, i) => {
			lamp.visible = (moving || mode === "down") && blink === i;
		});
	};
	runs(0, 0);
	return { root, runs };
}

export function wheelchair() {
	const s = shape();
	const root = new Group();
	const navy = 0x45556a;
	for (const sign of [-1, 1]) {
		const x = sign * 0.296;
		const y = 0.32;
		const z = -0.142;
		s.ring(0.292, 0.024, [x, y, z], tyre, "x", 32);
		s.ring(0.268, 0.01, [x, y, z], aluminium, "x", 32);
		s.ring(0.243, 0.01, [x + sign * 0.045, y, z], aluminium, "x", 32);
		s.rod([x - 0.024, y, z], [x + 0.024, y, z], 0.031, iron);
		for (let i = 0; i < 12; i++) {
			const a = (i * Math.PI) / 6;
			s.rod(
				[x, y, z],
				[x, y + 0.269 * Math.cos(a), z + 0.269 * Math.sin(a)],
				0.0028,
				aluminium,
				4,
			);
		}
		const side = sign * 0.241;
		s.rod([side, 0.32, -0.2], [side, 0.92, -0.28], 0.016, aluminium);
		s.rod([side, 0.9, -0.27], [side, 0.92, -0.384], 0.021, tyre);
		s.rod([side, 0.22, -0.2], [side, 0.22, 0.26], 0.018, aluminium);
		s.rod([side, 0.5, -0.23], [side, 0.5, 0.2], 0.018, aluminium);
		s.rod([side, 0.64, -0.21], [side, 0.64, 0.12], 0.023, tyre);
		s.rod([side, 0.51, 0.12], [side, 0.63, 0.12], 0.015, aluminium);
		s.rod([side, 0.51, 0.19], [side, 0.095, 0.42], 0.014, aluminium);
		s.box([0.176, 0.023, 0.143], [side - sign * 0.068, 0.1, 0.424], iron);
		s.rod(
			[side - 0.022, 0.072, 0.268],
			[side + 0.022, 0.072, 0.268],
			0.067,
			tyre,
			16,
		);
		s.rod([side, 0.072, 0.268], [side, 0.228, 0.268], 0.011, aluminium);
	}
	s.box([0.477, 0.035, 0.467], [0, 0.501, -0.012], navy);
	s.box([0.476, 0.328, 0.034], [0, 0.706, -0.251], navy);
	s.attach(root);
	return { root };
}

function roof(s: Shape, half: number, y: number, depth: number) {
	const from = [0, depth * 0.19, depth * 0.37, depth * 0.6];
	const heights = [1.02, 0.56, 0.25, 0] as const;
	for (const side of [-1, 1]) {
		for (let i = 1; i < from.length; i++) {
			const left = (k: number): V => [
				-half * (k === 3 ? 1.04 : 1),
				y + heights[k]!,
				from[k]! * side,
			];
			const right = (k: number): V => [-left(k)[0], left(k)[1], left(k)[2]];
			s.faces(
				[left(i - 1), right(i - 1), right(i), left(i)],
				[0, 1, 2, 0, 2, 3],
				0x514e49,
			);
		}
		const z = depth * 0.6 * side;
		s.box([half * 2.1, 0.1, 0.105], [0, y, z], 0x514e49);
	}
	for (const side of [-1, 1]) {
		const x = side * half;
		s.faces(
			[
				[x, y, -depth * 0.6],
				[x, y + 1.02, 0],
				[x, y, depth * 0.6],
			],
			[0, 1, 2],
			0x8e6e54,
		);
	}
	s.box([half * 1.88, 0.17, 0.26], [0, y + 1.02, 0], 0x55514d);
}

export function shrine(hall: boolean) {
	const root = new Group();
	const s = shape();
	const wood = 0x9d5345;
	const roofColour = 0x494a46;
	if (!hall) {
		for (const x of [-1.29, 1.29]) {
			s.rod([x, 0, 0], [x * 0.94, 3.15, 0], 0.139, wood, 12, 0.107);
			s.rod([x, 0, 0], [x * 0.996, 0.32, 0], 0.144, roofColour, 12);
		}
		s.box([3.43, 0.203, 0.21], [0, 2.57, 0], wood);
		s.box([0.29, 0.28, 0.136], [0, 2.79, 0], wood);
		s.box([3.51, 0.19, 0.28], [0, 3.091, 0], wood);
		for (const x of [-1, 1]) {
			s.rod([x * 1.52, 3.2, 0], [x * 1.99, 3.3, 0], 0.17, roofColour, 4, 0.133);
		}
		s.box([3.11, 0.14, 0.35], [0, 3.22, 0], roofColour);
	} else {
		s.box([4.5, 0.22, 3.5], [0, 0.11, 0], 0x827b70);
		s.box([4.35, 0.17, 3.35], [0, 0.28, 0], 0x7e6855);
		for (const x of [-1.92, -0.71, 0.71, 1.92]) {
			for (const z of [-1.45, 1.46])
				s.box([0.18, 2.47, 0.19], [x, 1.57, z], wood);
		}
		for (const x of [-1.35, 1.35])
			s.box([1.19, 1.92, 0.09], [x, 1.39, 1.14], 0x806954);
		s.box([1.16, 1.96, 0.07], [0, 1.412, 1.11], 0x4d3f34);
		for (let i = -9; i <= 9; i++) {
			s.box([0.024, 1.6, 0.039], [i * 0.052, 1.39, 1.158], wood);
		}
		s.box([3.86, 2.11, 0.09], [0, 1.42, -1.43], 0x9c8364);
		for (const x of [-1.92, 1.92])
			s.box([0.09, 2.1, 2.81], [x, 1.42, -0.03], 0x9c8364);
		for (let i = 0; i < 3; i++) {
			s.box(
				[1.62, (i + 1) * 0.112, 0.22],
				[0, (i + 1) * 0.056, 2.13 - i * 0.2],
				0x867f70,
			);
		}
		for (const z of [-1.46, 1.46])
			s.box([4.38, 0.19, 0.21], [0, 2.81, z], wood);
		roof(s, 2.58, 2.91, 3.66);
	}
	s.attach(root, hall);
	return { root };
}
