/** Outdoor work areas. Set back from the paths between court, field and boat. */
import { board, bar, turned, frame, within, type Frame } from "../house/pieces";
import { randomOf } from "../random";
import {
	batch,
	finish,
	bowl,
	hamper,
	hanging,
	line,
	loop,
	pot,
	tint,
	timber,
	reed,
	stone,
	type Batch,
} from "./craft";
import { net, firewood } from "./household";
import { bank, pier, milling, type Town } from "./index";

const cord = tint("cloth", [0.69, 0.563, 0.339]);
function upright(b: Batch, f: Frame, x: number, z: number, h: number) {
	turned(
		b.shape,
		f,
		[x, -0.04, z],
		[
			[0.072, 0],
			[0.058, h],
			[0, h],
		],
		{ ...timber, seed: finish.post },
		8,
	);
	for (let j = 0; j < 4; j++)
		turned(
			b.shape,
			f,
			[x, h - 0.24 + j * 0.035, z],
			[
				[0.07, 0],
				[0.07, 0.03],
			],
			cord,
			9,
		);
}
// Ears hung from a pair of rails, with the husks tied back.
function rack(b: Batch, f: Frame, r: () => number) {
	for (const s of [-1, 1]) {
		upright(b, f, s * 1.14, 0, 1.98);
		bar(
			b.shape,
			f,
			[s * 1.13, 0.015, 0.5],
			[s * 1.13, 0.98, 0],
			0.056,
			0.057,
			reed,
		);
	}
	for (const h of [0.89, 1.81]) {
		const skip = Math.floor(r() * 13);
		bar(b.shape, f, [-1.3, h, 0], [1.3, h, 0], 0.09, 0.087, timber);
		for (let i = 0; i < 11; i++) {
			if (i === skip || r() < 0.08) continue;
			const x = -1 + i * 0.192,
				drop = 0.11 + r() * 0.22;
			bar(
				b.shape,
				f,
				[x, h + 0.027, 0.055],
				[x, h - drop, 0.055],
				0.017,
				0.021,
				cord,
				[0, 0, 1],
			);
			for (const s of [-1, 1]) {
				const ear = tint(
					"earth",
					r() < 0.34 ? [0.602, 0.233, 0.094] : [0.863, 0.595, 0.206],
					0.83 + r() * 0.25,
				);
				const a = [
					x + s * 0.049,
					h - drop - 0.26 * r() * 0.42,
					0.058 + r() * 0.052,
				] as const;
				turned(
					b.shape,
					f,
					a,
					[
						[0, -0.23],
						[0.026, -0.205],
						[0.043, -0.049],
						[0.038, 0],
						[0, 0.037],
					],
					ear,
					7,
				);
				bar(
					b.shape,
					f,
					[x, h - drop + 0.055, 0.055],
					a,
					0.033,
					0.022,
					cord,
					[0, 0, 1],
				);
			}
		}
	}
}
function shore(b: Batch, t: Town) {
	const r = randomOf(t.seed, 733);
	for (const s of [-1, 1]) {
		const f = frame([s * 16.21, bank, 14.02], 0);
		// A reed awning over stored jars. Three curves across the mat keep it taut.
		for (const end of [-1, 1]) {
			upright(b, f, 1.72 * end, 0, 2.73);
			upright(b, f, 1.72 * end, 1.91, 2.36);
			bar(
				b.shape,
				f,
				[1.72 * end, 2.59, -0.12],
				[1.72 * end, 2.19, 2.1],
				0.087,
				0.099,
				timber,
			);
		}
		for (const z of [0, 1.91])
			bar(
				b.shape,
				f,
				[-1.97, 2.54 - z * 0.2, z],
				[1.97, 2.54 - z * 0.2, z],
				0.089,
				0.1,
				timber,
			);
		for (let j = 0; j < 42; j++) {
			const x = -1.89 + j * 0.09;
			bar(
				b.shape,
				f,
				[x, 2.67, -0.14],
				[x, 2.23, 2.18 + r() * 0.08],
				0.092,
				0.043,
				tint("timber", [0.68, 0.497, 0.297], 0.78 + r() * 0.34),
			);
		}
		if (s === 1) {
			net(b, f, 3.39, 2.12);
			for (let j = -2; j <= 2; j++)
				hamper(b, f, j * 0.604, 0, 0.67, 0.239, 0.43 + 0.24 * r(), j % 2 === 0);
			continue;
		}
		for (let j = 0; j < 6; j++)
			pot(
				b,
				f,
				-1.37 + j * 0.55,
				0,
				0.42,
				0.55 + 0.28 * r(),
				0.72 + r() * 0.43,
			);
		for (let j = 0; j < 3; j++)
			pot(b, f, -1.31 + j * 0.6, 0, 0.94, 0.34 + r() * 0.28);
	}
	// Tied rolls laid in a pyramid. Leave the middle of the quay clear.
	for (const x of [-8.15, 9.25, 14.8]) {
		const f = frame([x, bank, 20.09]);
		if (x === 9.25) {
			hamper(b, f, -0.37, 0, -0.14, 0.253, 0.544, true);
			hamper(b, f, 0.19, 0, 0.07, 0.231, 0.464, false);
			coil(b, f, 0.57, -0.23, 0.16);
			continue;
		}
		for (let j = 0; j < 3; j++)
			for (let k = 0; k < 3 - j; k++) {
				const z = (k - 1 + j * 0.5) * 0.259,
					y = 0.137 + j * 0.225;
				for (let i = 0; i < 18; i++) {
					const a = (i * Math.PI) / 9,
						u = y + 0.104 * Math.cos(a),
						v = z + 0.104 * Math.sin(a);
					bar(
						b.shape,
						f,
						[-0.68 - r() * 0.08, u, v],
						[0.68 + r() * 0.08, u, v],
						0.044,
						0.039,
						tint("timber", [0.659, 0.496, 0.298], 0.71 + r() * 0.43),
					);
				}
				for (const side of [-1, 1]) {
					for (let m = 0; m < 14; m++) {
						const a = (m * Math.PI) / 7,
							u = a + Math.PI / 7;
						const at = (k: number) =>
							[
								side * 0.43,
								y + 0.126 * Math.cos(k),
								z + 0.126 * Math.sin(k),
							] as const;
						bar(b.shape, f, at(a), at(u), 0.022, 0.068, cord, [1, 0, 0]);
					}
				}
			}
	}
	for (const x of [-6.9, 6.7, 20.7]) {
		const f = frame([x, bank, 14.1]);
		if (x < 0) {
			for (const k of [-1, 1]) upright(b, f, k * 1.16, 0, 2.07);
			line(b, f, [-1.29, 1.91, 0], [1.29, 1.91, 0], 0.091, timber);
			net(b, f, 2.54, 1.91);
			hamper(b, f, -0.73, 0, 0.31, 0.204, 0.363, true);
			coil(b, f, 0.54, 0.31, 0.216);
			continue;
		}
		rack(b, f, r);
	}
}
function coil(b: Batch, f: Frame, x: number, z: number, radius: number) {
	for (let j = 0; j < 4; j++) {
		const k = radius - 0.018 * j;
		loop(
			b,
			f,
			[x + j * 0.007, 0.017 + 0.027 * j, z + Math.sin(j) * 0.012],
			k,
			0.031,
			cord,
		);
		loop(b, f, [x, 0.017 + 0.027 * j, z], k - 0.039, 0.03, cord);
	}
}
export function moorings() {
	const b = batch();
	// Cargo sits below the thwarts, clear of the paddle.
	const boat = frame([pier, 0, 21.63]);
	hamper(b, boat, -1.083, -0.058, 0, 0.176, 0.335, true);
	hamper(b, boat, -0.58, -0.075, -0.064, 0.142, 0.232, false);
	// The cords land on the mooring posts and the stems of the boat.
	for (const s of [-1, 1]) {
		const post = frame([pier + s * 2.46, 0, 21.19]);
		const ledge = within(post, [s * 0.319, bank, -0.772]);
		coil(b, ledge, 0, 0, 0.241);
		line(b, ledge, [0.06, 0.097, 0.17], [-s * 0.215, 0.09, 0.505], 0.029);
		line(b, ledge, [-s * 0.215, 0.09, 0.505], [-s * 0.31, 0.121, 0.755], 0.029);
		for (let j = 0; j < 4; j++)
			loop(b, post, [0, 0.865 + 0.031 * j, 0], 0.106, 0.028, cord);
		bar(
			b.shape,
			frame([pier, 0, 21.19]),
			[s * 2.46, 0.934, 0],
			[s * 2.31, 0.263, 0.43],
			0.024,
			0.024,
			cord,
		);
	}
	return b.shape;
}
// A plaited tray for preparing maize beside the grinding stone.
function meal(b: Batch, f: Frame, r: () => number) {
	for (let i = 0; i < 22; i++) {
		const x = -0.46 + i * 0.042;
		board(
			b.shape,
			f,
			[x, 0, -0.343],
			[x + 0.041, 0.021, 0.343],
			i % 5 === 0 ? timber : reed,
		);
	}
	for (const s of [-1, 1])
		for (let j = 0; j < 3; j++)
			line(
				b,
				f,
				[-0.46, 0.022, s * (0.25 + 0.031 * j)],
				[0.46, 0.022, s * (0.25 + 0.031 * j)],
				0.021,
				j === 1 ? timber : cord,
			);
	bowl(b, f, 0.19, 0.025, -0.095, 0.191, true);
	hamper(b, f, -0.237, 0.025, -0.104, 0.16, 0.229, false);
	for (let j = 0; j < 5; j++) {
		const x = -0.368 + j * 0.086;
		line(
			b,
			f,
			[x, 0.058, 0.109],
			[x + 0.034, 0.06, 0.307],
			0.062,
			tint("earth", [0.847, 0.523, 0.165], 0.81 + r() * 0.25),
		);
		line(
			b,
			f,
			[x - 0.013, 0.095, 0.111],
			[x + 0.015, 0.072, 0.226],
			0.023,
			cord,
		);
	}
	bowl(b, f, 0.221, 0.025, 0.21, 0.1, false);
}
export function work(b: Batch, t: Town) {
	const v = t.values;
	if (v.site === "mexica") shore(b, t);
	if (v.site === "ceren")
		for (const c of t.courts) {
			const r = randomOf(t.seed, 131, c.id);
			const s = Math.sign(c.x);
			const f = frame([s * 5.67, 0, c.z - 1.33]);
			rack(b, f, r);
			if (c.id % 3 === 0) firewood(b, within(f, [0, 0, 0.36]), 1.36, 0.43, r);
			else if (c.id % 3 === 1) {
				hamper(b, f, -0.49, 0, 0.345, 0.283, 0.45, true);
				bowl(b, f, 0.17, 0, 0.31, 0.201, true);
			} else
				for (let j = 0; j < 3; j++)
					pot(b, f, -0.9 + j * 0.45, 0, 0.34, 0.27 + r() * 0.19);
			const place = milling(c);
			meal(b, frame([place.x, 0.004, place.z], 0.026), r);
			const rail = frame([s * 3.25, 0, c.z - 5]);
			for (let i = 0; i < 7; i++) upright(b, rail, 0, i - 3, 0.83 + r() * 0.21);
			for (const y of [0.32, 0.69])
				bar(b.shape, rail, [0, y, -3.2], [0, y, 3.2], 0.045, 0.06, reed);
		}
	if (v.site === "ollantaytambo")
		for (const c of t.courts) {
			const f = frame([c.x, c.y, c.z]);
			// Ground stone and low shelves parallel to the house wall.
			for (const s of [-1, 1]) {
				const x = s * 4.92;
				board(b.shape, f, [x - 0.65, 0, -5.39], [x + 0.65, 0.22, -4.91], stone);
				if ((c.id + s + 1) % 3 === 0)
					firewood(
						b,
						within(f, [x, 0.22, -5.15]),
						1.21,
						0.43,
						randomOf(c.id, 91, s),
					);
				else {
					pot(b, f, x - 0.376, 0.22, -5.15, 0.42, 0.93);
					hamper(b, f, x + 0.042, 0.22, -5.15, 0.184, 0.356, s === 1);
					bowl(b, f, x + 0.446, 0.22, -5.15, 0.157, s < 0);
				}
			}
			// A cloth and dipping bowls beside the row of storage jars.
			const rack = within(f, [Math.sign(c.x) * 4.96, 0, 5.4], Math.PI);
			hanging(b, rack, 0, 1.819, 0.166, 1.01, 1.017, c.id + 3);
			board(b.shape, rack, [-0.571, 0, 0.073], [0.571, 0.216, 0.497], stone);
			bowl(b, rack, -0.306, 0.216, 0.297, 0.183, false);
			pot(b, rack, 0.178, 0.216, 0.293, 0.41, 0.78);
			for (const p of t.props)
				if (
					p.name === "urpu" &&
					Math.abs(p.z - c.z) < 6 &&
					Math.sign(c.x) === Math.sign(p.x)
				) {
					for (let j = 0; j < 4; j++)
						loop(
							b,
							f,
							[p.x - c.x, 0.019 + 0.034 * j, p.z - c.z],
							0.118 + j * 0.026,
							0.041,
							cord,
						);
				}
		}
}
