/** In the cutaway the high voltage plug, its socket and its cover share a centre. */
import { block, line, post, swept, type V } from "../../../algorithms/solid";
import { axle, radius, type Finish } from "./body";
const socket: V = [-0.742, 0.248, 0.566];
const steel = 0xa0afbc,
	black = 0x29303a,
	orange = 0xe47d35;

export function pack(put: Finish) {
	const box = put(0x485566),
		lip = put(steel, 0.36),
		slots = put(black),
		cell = put(0xd9a465, 0.22);
	block(box, [-0.971, 0.15, -0.475], [0.971, 0.331, 0.525], 0.025);
	for (const y of [0.15, 0.312])
		block(lip, [-0.986, y, -0.495], [0.986, y + 0.019, 0.548], 0.005);
	block(slots, [-0.62, 0.18, 0.525], [0.93, 0.301, 0.536], 0.004);
	for (let i = 0; i < 10; i++) {
		const x = -0.61 + i * 0.152;
		block(cell, [x, 0.192, 0.535], [x + 0.126, 0.29, 0.548], 0.006);
		block(lip, [x + 0.134, 0.176, 0.537], [x + 0.142, 0.309, 0.555], 0.002);
	}
	const [x, y, z] = socket;
	post(lip, [x, y, 0.52], [x, y, z - 0.005], [0.132, 0.132], { sides: 32 });
	post(slots, [x, y, z - 0.005], socket, [0.105, 0.105], { sides: 32 });
}

export function mat(put: Finish) {
	// Sewn channels leave the wadding raised between the seams.
	const wool = put(0xf4eddb);
	block(wool, [-0.95, 0.331, -0.452], [0.95, 0.361, 0.52], 0.008);
	for (let k = 0; k < 16; k++) {
		const x = (k - 7.5) * 0.118;
		block(wool, [x - 0.058, 0.345, -0.449], [x + 0.058, 0.389, 0.517], 0.019);
	}
}

export function motor(put: Finish, x: number) {
	const rotor = put(steel, 0.4),
		stator = put(0xd48a50, 0.25),
		dark = put(black);
	const face = (z: number): V => [x, radius, z];
	post(dark, face(-0.46), face(0.4), [0.29, 0.29], { sides: 32 });
	post(rotor, face(0.38), face(0.49), [0.392, 0.39], {
		sides: 36,
		bevel: 0.01,
	});
	post(dark, face(0.49), face(0.5), [0.35, 0.35], { sides: 36 });
	for (let i = 0; i < 18; i++) {
		const a = (i * Math.PI) / 9;
		const winding = (r: number): V => [
			x + r * Math.cos(a),
			radius + r * Math.sin(a),
			0.502,
		];
		post(stator, winding(0.103), winding(0.158), [0.027, 0.038], { sides: 8 });
	}
	post(rotor, face(0.5), face(0.53), [0.177, 0.16], { sides: 28 });
	post(dark, face(0.53), face(0.548), [0.079, 0.079], { sides: 20 });
}

export function wire(put: Finish) {
	const cable = put(orange);
	const [x, y] = socket;
	swept(
		cable,
		line([
			[-axle + 0.12, 0.418, 0.53],
			[-1.12, 0.4, 0.615],
			[-1.04, 0.31, 0.62],
			[-0.955, y, 0.62],
			[x, y, 0.62],
		]),
		[0.046, 0.046],
		{ rows: 24, sides: 12 },
	);
	post(cable, socket, [x, y, 0.65], [0.104, 0.098], {
		sides: 24,
		bevel: 0.008,
	});
	post(put(black), [x - 0.108, y, 0.62], [x - 0.044, y, 0.62], [0.062, 0.072]);
}

export function cover(put: Finish) {
	const [x, y, z] = socket;
	block(
		put(0xb5c3c9, 0.34),
		[x - 0.085, y - 0.07, z],
		[x + 0.085, y + 0.07, z + 0.022],
		0.008,
	);
	for (const dx of [-0.064, 0.064])
		for (const dy of [-0.05, 0.05])
			post(
				put(black),
				[x + dx, y + dy, z + 0.022],
				[x + dx, y + dy, z + 0.028],
				[0.017, 0.017],
				{ sides: 6 },
			);
}

export function microphone(put: Finish) {
	const stand = put(black),
		silver = put(steel, 0.4);
	const p = (y: number): V => [-0.35, y, -0.18];
	post(stand, p(0.58), p(0.623), [0.142, 0.102]);
	post(stand, p(0.61), p(1.071), [0.026, 0.025]);
	post(silver, p(1.05), p(1.18), [0.071, 0.085], { sides: 18 });
	post(stand, p(1.097), p(1.225), [0.11, 0.108], { bevel: 0.032, sides: 20 });
}
