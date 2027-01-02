import { sides } from "./index";
import {
	Kit,
	column,
	red,
	beam,
	stone,
	wood,
	cedar,
	rust,
	brass,
	metal,
	dark,
	ring,
	rope,
	plaster,
	dye,
} from "./kit";
import { roof } from "./roof";

export function doors(k: Kit, width: number, height: number, open = false) {
	for (const i of sides) {
		const f = k.local((i * width) / 2, 0, 0, open ? (i * Math.PI) / 2 : 0);
		const w = width / 2;
		for (let j = 0; j < 7; j++)
			f.block(
				j % 2 ? rust : dye(0x823723),
				(-i * (j + 0.5) * w) / 7,
				height / 2,
				0,
				w / 7 - 0.005,
				height,
				0.105,
			);
		for (let j = 0; j < 3; j++) {
			const y = (0.12 + 0.39 * j) * height;
			f.block(red, (-i * w) / 2, y, 0.078, w, 0.121, 0.055);
			for (let n = 0; n < 6; n++) {
				const x = (-i * (n + 0.5) * w) / 6;
				f.pole(brass, [x, y, 0.1], [x, y, 0.125], 0.048);
			}
			f.block(metal, -i * 0.147, y, 0.11, 0.294, 0.168, 0.03);
		}
		f.block(beam, -i * (w - 0.046), height / 2, 0.065, 0.092, height, 0.054);
		f.block(metal, -i * (w - 0.25), 1.34, 0.084, 0.235, 0.255, 0.077);
		f.block(brass, -i * (w - 0.25), 1.34, 0.131, 0.07, 0.052, 0.06);
		ring(f, -i * (w - 0.25), 1.25, 0.153, 0.096);
	}
}
export function lattice(
	k: Kit,
	x: number,
	y: number,
	z: number,
	w: number,
	h: number,
) {
	k.block(dark, x, y, z, w, h, 0.065);
	const n = Math.round(w / 0.122);
	for (let j = 1; j < n; j++)
		k.block(cedar, x + w * (j / n - 0.5), y, z + 0.05, 0.035, h, 0.049);
	for (const i of sides) {
		k.block(beam, x + (i * w) / 2, y, z + 0.048, 0.08, h, 0.091);
		k.block(beam, x, y + (i * h) / 2, z + 0.052, w + 0.15, 0.095, 0.11);
		k.block(wood, x, y + i * h * 0.275, z + 0.076, w, 0.047, 0.044);
	}
}
function balustrade(k: Kit) {
	for (let i = 0; i < 4; i++) {
		const f = k.local(0, 0, 0, (i * Math.PI) / 2);
		const h = i % 2 ? 2.665 : 3.1,
			z = i % 2 ? 3.1 : 2.665;
		for (let j = -12; j <= 12; j++) {
			const x = (h * j) / 12;
			if (!(j % 4)) {
				f.block(red, x, 5.68, z, 0.117, 0.96, 0.117);
				f.block(beam, x, 6.177, z, 0.148, 0.062, 0.148);
				f.block(brass, x, 6.215, z, 0.09, 0.026, 0.09);
			} else f.block(rust, x, 5.663, z, 0.047, 0.518, 0.055);
		}
		for (const y of [5.408, 5.942]) f.block(red, 0, y, z, 2 * h, 0.088, 0.09);
		f.block(beam, 0, 6.007, z, 2 * h + 0.11, 0.054, 0.118);
	}
}
export function marketTower() {
	const k = new Kit().local(0, 0, 0, -Math.PI / 2);
	k.block(stone, 0, 0.218, 0, 8, 0.436, 7);
	k.block(beam, 0, 0.358, 0, 8.02, 0.042, 7.02);
	k.block(stone, 0, 0.442, 0, 8.1, 0.116, 7.1);
	for (let i = 0; i < 3; i++)
		k.block(stone, 0, 0.125 + i * 0.15, 4.415 - i * 0.35, 3, 0.15, 0.35);
	k.block(plaster, 0, 1.945, -0.68, 6.78, 2.89, 4.74);
	doors(k.local(0, 0.5, 1.78), 3.04, 2.64);
	k.block(beam, 0, 3.168, 1.82, 3.41, 0.185, 0.267);
	for (const i of sides) {
		lattice(k, i * 2.435, 2, 1.73, 1.29, 1.16);
		k.block(red, i * 1.565, 1.82, 1.784, 0.13, 2.64, 0.21);
		if (i === -1) k.block(beam, 0, 0.745, -3.055, 6.77, 0.18, 0.1);
		k.block(red, 0, 3.31, i * 3, 8.37, 0.265, 0.36);
		k.block(red, i * 3.45, 3.313, 0, 0.365, 0.264, 7.27);
		for (const x of [-3.45, -1.36, 1.36, 3.45])
			column(k, x, 3 * i, 0.5, 3.18, 0.318);
		for (const z of [-1.12, 1.12]) column(k, i * 3.45, z, 0.5, 3.18, 0.318);
		for (const z of [-1.77, 0, 1.77]) {
			if (i === 1) k.block(beam, 0, 3.51, z, 9, 0.23, 0.24);
			lattice(
				k.local(i * 3.39, 0, z, (i * Math.PI) / 2),
				0,
				1.985,
				0,
				1.41,
				1.31,
			);
		}
	}
	k.block(beam, 0, 3.574, 0, 8.53, 0.248, 7.39);
	roof(k, 10.2, 9.2, 3.77, 1.23, 6.1, 5.25, true);
	k.block(rust, 0, 4.93, 0, 6.52, 0.443, 5.714);
	k.block(cedar, 0, 5.182, 0, 6.59, 0.096, 5.73);
	balustrade(k);
	// Allow a sightline over the west rail to the bottom of the drum.
	const top = k.local(0, 0.24, 0);
	for (const i of sides) {
		top.block(red, 0, 8.018, i * 2.26, 6.5, 0.29, 0.32);
		top.block(red, i * 2.62, 8.02, 0, 0.32, 0.29, 5.71);
		for (const x of [-2.62, -1.19, 1.19, 2.62])
			column(k, x, i * 2.26, 5.23, 8.12, 0.271);
	}
	for (const x of [-2.62, -1.19, 1.19, 2.62])
		top.block(beam, x, 8.24, 0, 0.24, 0.182, 6.17);
	top.block(wood, 0, 8.327, 0, 7.09, 0.18, 6.28);
	roof(top, 8.3, 7.42, 8.44, 1.85, 2.75, 0, true);
	top.block(beam, 0, 7.93, 1.925, 3, 0.194, 0.42);
	top.prop("drum", [0, 6.9, 1.924]);
	for (const i of sides) {
		top.pole(rope, [i * 0.31, 7.697, 1.924], [i * 0.43, 7.85, 1.924], 0.053);
		for (let j = 0; j < 4; j++)
			top.block(
				rope,
				i * (0.402 + j * 0.023),
				7.922,
				1.925,
				0.018,
				0.224,
				0.443,
			);
	}
	return k.part;
}
export function marketGate(east: boolean) {
	const k = new Kit().local(0, 0, 0, east ? Math.PI / 2 : -Math.PI / 2);
	for (const i of sides) {
		for (const z of [-0.88, 0.88]) column(k, i * 2.19, z, 0, 3.46, 0.34);
		k.block(plaster, i * 2.7, 1.758, 0, 0.846, 3.516, 1.8);
		k.block(stone, i * 2.7, 0.28, 0, 0.93, 0.56, 1.91);
		k.block(beam, i * 2.18, 3.62, 0, 0.32, 0.32, 3.61);
		k.block(red, 0, 3.586, i * 0.888, 6.35, 0.31, 0.365);
		const front = k.local(0, 0, 0, i === 1 ? 0 : Math.PI);
		front.plaque(0, 3.604, 1.104, 2.21, 0.477, east ? 5 : 4);
		for (let n = -3; n <= 3; n++)
			front.block(
				brass,
				n * 0.216 + i * 1.998,
				3.592,
				1.089,
				0.066,
				0.065,
				0.07,
			);
	}
	k.block(wood, 0, 3.877, 0, 6.72, 0.23, 3.65);
	doors(k.local(0, 0.074, -1.01), 3.92, 3.29, true);
	roof(k, 7.52, 4.58, 4, 1.17, 3.4, 0, true);
	return k.part;
}
