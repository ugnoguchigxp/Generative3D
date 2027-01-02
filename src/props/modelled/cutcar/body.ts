/** A saloon opened on the audience side. Its floor is a separate skin above the removable pack. */
import { skinned } from "../../../algorithms/car/whole";
import { block, post, type Solid } from "../../../algorithms/solid";
import { carLooks } from "../../../parts/cars/kinds";

export type Finish = (
	colour: number,
	metal?: number,
	opacity?: number,
) => Solid;
export const axle = 1.37;
export const radius = 0.34;
const floor = 0.39;

/** Turn +z to the left and take a strip out of the middle of the cabin to fit the section stand.
 * Keep the original thickness of the outer panels and wheels. */
export function body(put: Finish, showMotors: boolean) {
	const car = skinned({
		long: 4.32,
		wide: 1.8,
		high: 1.47,
		between: axle * 2,
		front: 2.16 - axle,
		tyre: radius * 2,
		clear: 0.22,
		cowl: 0.17,
		boot: 0.28,
		rake: 57,
		back: 62,
		grille: "none",
		lamp: "swept",
		tail: "band",
		wheel: "turbine",
		eye: 0.72,
		round: 0.67,
		paint: "sky",
	});
	for (const { name, stuff, shape, on } of car.parts) {
		if (
			on === "door1.L" ||
			on === "door2.L" ||
			name.startsWith("pillar.L") ||
			name === "floor" ||
			// The section is two-sided and has its own continuous lining.
			name === "backs" ||
			name === "lining" ||
			name.startsWith("mirror")
		)
			continue;
		if (
			showMotors &&
			(on === "front.L" || on === "rear.L") &&
			!name.endsWith("tyre")
		)
			continue;
		const look = carLooks[stuff];
		const colour =
			stuff === "paint"
				? 0x6796a1
				: name === "seats"
					? 0xbd8058
					: stuff === "seat"
						? 0x566475
						: stuff === "glass"
							? 0x64919c
							: look.colour;
		const out = put(
			colour,
			Math.min(0.48, look.metal ?? 0),
			stuff === "glass" ? 0.48 : look.hides,
		);
		const { position: p, normal: n, index } = shape;
		const start = out.position.length / 3;
		// Trim the sill between the wheel arches and the foot of the console to the new floor.
		const sill = /^(body|clad|wing\.[LR])( seam)?$/.test(name);
		const cut = (i: number) =>
			name === "dash" || (sill && Math.abs(p[i + 2]!) < axle - radius);
		for (let i = 0; i < p.length; i += 3) {
			const across = p[i]!;
			const depth = across - Math.min(0.251, Math.max(-0.251, across * 0.5));
			const high = cut(i) ? Math.max(floor, p[i + 1]!) : p[i + 1]!;
			out.position.push(-p[i + 2]!, high, depth);
			const nz = n[i]! * (Math.abs(across) < 0.502 ? 2 : 1),
				nx = -n[i + 2]!,
				ny = n[i + 1]!;
			const length = Math.hypot(nx, ny, nz);
			out.normal.push(nx / length, ny / length, nz / length);
		}
		for (let i = 0; i < index.length; i += 3) {
			const a = index[i]!,
				b = index[i + 1]!,
				c = index[i + 2]!;
			if (
				(sill || name === "dash") &&
				[a, b, c].every((j) => cut(3 * j) && p[3 * j + 1]! <= floor)
			)
				continue;
			out.index.push(a + start, b + start, c + start);
		}
	}
	// The two local sections in the wheels reveal the motors. The brake discs remain when a motor is removed.
	if (showMotors) {
		for (const x of [-axle, axle]) {
			post(
				put(0x515d68, 0.27),
				[x, radius, 0.308],
				[x, radius, 0.35],
				[0.48, 0.48],
				{ sides: 48 },
			);
			post(put(0x252c35), [x, radius, 0.35], [x, radius, 0.36], [0.36, 0.36], {
				sides: 40,
			});
			post(
				put(0x88939c, 0.28),
				[x, radius, 0.36],
				[x, radius, 0.38],
				[0.097, 0.097],
				{ sides: 24 },
			);
		}
	}
	const trim = put(0x333b43),
		silver = put(0xb5c2c5, 0.4);
	block(trim, [-1.05, floor, -0.52], [1.05, 0.432, 0.54], 0.008);
	block(silver, [-1.01, floor, 0.54], [1.01, 0.406, 0.55], 0.003);
	// The inner faces of the doors and the end of the passenger compartment.
	const pad = put(0x485362);
	block(pad, [-0.46, 1.322, -0.335], [0.695, 1.388, 0.338], 0.027);
	block(pad, [0.99, 0.425, -0.45], [1.17, 0.955, 0.32], 0.045);
	block(pad, [-1.15, 0.42, -0.43], [-0.978, 0.832, 0.38], 0.025);
	for (const x of [-0.42, 0.44]) {
		block(pad, [x - 0.29, 0.693, -0.56], [x + 0.25, 0.763, -0.4], 0.026);
		block(silver, [x - 0.22, 0.85, -0.515], [x - 0.06, 0.872, -0.425], 0.008);
	}
	// Switch panel above the console and a bright strip in the dashboard.
	block(trim, [-0.85, 0.85, -0.11], [-0.8, 1.018, 0.11], 0.012);
	block(put(0x6d9aa6), [-0.8, 0.885, -0.098], [-0.793, 1.004, 0.098], 0.002);
	block(silver, [-1.07, 0.8, 0.464], [-0.774, 0.814, 0.468], 0.001);
	// Slides, feet and releases on the two seats.
	for (const x of [-0.28, 0.57]) {
		block(trim, [x - 0.22, 0.43, -0.29], [x + 0.21, 0.46, 0.3], 0.009);
		block(silver, [x - 0.18, 0.438, 0.302], [x + 0.18, 0.453, 0.315], 0.004);
		post(
			trim,
			[x + 0.18, 0.526, 0.33],
			[x + 0.18, 0.526, 0.397],
			[0.071, 0.071],
			{ sides: 20 },
		);
		post(
			silver,
			[x + 0.18, 0.526, 0.397],
			[x + 0.18, 0.526, 0.402],
			[0.038, 0.038],
		);
	}
}
