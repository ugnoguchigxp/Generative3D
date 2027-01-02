import { plate, type V } from "../solid";
import { sub } from "../vector";
import { Kit, circle, pi, skin, type Paint } from "./kit";
import { blanket, panel, pipe } from "./exterior";

export function cargo(k: Kit, r: number, y: number, d: number, seed: number) {
	// Coordinates across the deck, along the bay, up from the floor.
	const at = (x: number, t: number, z: number): V => [r * x, y + t * d, r * z];
	const tube = (v: number, w: number, diameter: number, paint: Paint) =>
		k.rod(paint, at(0, v, 0.213), at(0, w, 0.213), diameter * r);
	tube(0.108, 0.445, 1.34, "satin");
	tube(0.082, 0.108, 1.04, "pearl");
	tube(0.445, 0.473, 1.04, "pearl");
	for (const t of [0.118, 0.196, 0.288, 0.384, 0.428])
		tube(t, t + 0.009, 1.371, "bright");
	for (const s of [-1, 1]) {
		k.rod(
			"steel",
			at(s * 0.856, 0.005, 0.076),
			at(s * 0.856, 0.99, 0.076),
			0.074 * r,
		);
		if (k.detail)
			for (let j = 0; j < 13; j++) {
				const v = (j + 0.5) / 13;
				k.box(
					"ivory",
					at(s * 0.795, v - 0.012, 0.045),
					at(s * 0.894, v + 0.012, 0.11),
				);
				k.box(
					"dark",
					at(s * 0.84, v - 0.005, 0.111),
					at(s * 0.875, v + 0.005, 0.146),
				);
			}
	}
	if (k.detail) {
		for (let j = 0; j < 5; j++) {
			const t = 0.493 + j * 0.064;
			k.box("blanket", at(-0.758, t, 0.02), at(0.758, t + 0.061, 0.106));
			if (k.detail === 2)
				blanket(
					k,
					at(-0.74, t, 0.109),
					[r * 1.48, 0, 0],
					[0, d * 0.061, 0],
					r * 0.015,
					seed + j,
					false,
				);
		}
		for (const s of [-1, 1]) {
			pipe(
				k,
				"ivory",
				[
					at(0.63 * s, 0.03, 0.099),
					at(0.75 * s, 0.093, 0.24),
					at(0.756 * s, 0.43, 0.24),
					at(0.606 * s, 0.47, 0.097),
				],
				0.059 * r,
				2,
			);
			k.rod(
				"satin",
				at(0.6 * s, 0.826, 0.042),
				at(0.45 * s, 0.92, 0.453),
				0.069 * r,
			);
		}
		// Docking collar and the folded manipulator.
		for (const [z, end, diameter, paint] of [
			[0.042, 0.34, 1.11, "tile"],
			[0.34, 0.42, 0.961, "bright"],
			[0.42, 0.673, 0.807, "steel"],
			[0.673, 0.717, 0.96, "bright"],
			[0.717, 0.729, 0.654, "dark"],
			[0.729, 0.735, 0.482, "satin"],
		] as const) {
			k.rod(paint, at(0, 0.884, z), at(0, 0.884, end), diameter * r);
		}
		if (k.detail === 2)
			for (const a of circle(12)) {
				const x = 0.412 * Math.sin(a),
					t = 0.884 + ((0.412 * r) / d) * Math.cos(a);
				k.rod("dark", at(x, t, 0.703), at(x, t, 0.733), 0.051 * r);
			}
	}
	// Shoulder on the port longeron. Segment origins stay on their pins.
	const pins = [
		at(-0.747, 0.066, 0.26),
		at(-0.738, 0.52, 0.306),
		at(-0.705, 0.849, 0.359),
		at(-0.625, 0.94, 0.355),
	];
	k.rod("steel", at(-0.747, 0.066, 0.014), pins[0]!, r * 0.14);
	const names = ["arm", "elbow", "wrist"];
	for (const [i, id] of names.entries()) {
		const piece = new Kit(k.detail),
			end = sub(pins[i + 1]!, pins[i]!);
		piece.rod("dark", [-0.08 * r, 0, 0], [0.08 * r, 0, 0], r * 0.17);
		pipe(piece, "ivory", [[0, 0, 0], end], r * 0.109, 2);
		if (i === 2)
			piece.rod("seam", [end[0], end[1] - 0.125 * r, end[2]], end, 0.158 * r);
		k.put(
			id,
			piece.surfaces(),
			i ? sub(pins[i]!, pins[i - 1]!) : pins[i]!,
			0,
			{ hinge: [1, 0, 0], turn: [0.99, -1.35, 0.76][i]!, follow: i > 0 },
			undefined,
			names[i - 1] ?? null,
		);
	}
}

// Gear folds along the airframe. Each truck counter-rotates about its pin.
export function gear(k: Kit, r: number, h: number) {
	for (const side of [-1, 0, 1]) {
		const nose = side === 0,
			id = "gear-" + (nose ? "nose" : side < 0 ? "left" : "right");
		const direction = nose ? -1 : 1,
			tyre = r * (nose ? 0.138 : 0.178);
		const axis: V = nose ? [1, 0, 0] : [Math.sqrt(0.75), 0, -side * 0.5];
		const turn = (-direction * pi) / 2;
		const z = nose ? -0.604 : -0.39,
			len = (1.74 * r - tyre + z * r) / axis[0];
		const pivot: V = [side * 0.525 * r, h * (nose ? 0.794 : 0.336), z * r];
		const end: V = [0, direction * len, 0],
			leg = new Kit(k.detail);
		leg.rod("pearl", [0, 0, 0], [0, end[1] * 0.76, 0], 0.129 * r);
		leg.rod("bright", [0, end[1] * 0.72, 0], end, 0.079 * r);
		for (const f of [0.1, 0.48, 0.75])
			leg.rod(
				"seam",
				[0, end[1] * f, 0],
				[0, end[1] * (f + 0.047), 0],
				0.157 * r,
			);
		for (const a of [-1, 1])
			leg.rod("satin", [a * 0.16 * r, 0, 0], [0, end[1] * 0.67, 0], 0.037 * r);
		k.put(id, leg.surfaces(), pivot, 0, { hinge: axis, turn });
		const truck = new Kit(k.detail);
		const axle = (paint: Paint, x: number, b: number, d: number, top = d) =>
			truck.rod(
				paint,
				[x * tyre, 0, 0],
				[b * tyre, 0, 0],
				d * tyre,
				top * tyre,
			);
		axle("satin", -0.85, 0.85, 0.55);
		for (const a of [-1, 1]) {
			axle("black", a * 0.2, a * 0.28, 1.76, 2);
			axle("tile", a * 0.28, a * 0.78, 2);
			axle("black", a * 0.78, a * 0.87, 2, 1.76);
			axle("satin", a * 0.865, a * 0.896, 1.13);
			axle("dark", a * 0.895, a * 0.91, 0.7);
			axle("bright", a * 0.909, a * 0.96, 0.37);
		}
		k.put(
			id + "-wheels",
			truck.surfaces(),
			end,
			0,
			{ hinge: axis, turn: -turn, follow: true },
			undefined,
			id,
		);
	}
}

export function radiator(
	door: Kit,
	r: number,
	d: number,
	start: number,
	end: number,
) {
	if (!door.detail) return;
	const edge = (angle: number, t: number): V => [
		0.938 * r * Math.sin(angle),
		t * d,
		0.938 * r * Math.cos(angle),
	];
	for (let i = 0; i < 4; i++) {
		const bottom = 0.009 + i * 0.246,
			top = bottom + 0.237;
		skin(
			door.get(i % 2 ? "pearl" : "satin"),
			[
				[0.939 * r, d * bottom],
				[0.939 * r, d * top],
			],
			start + 0.029,
			end - 0.029,
			door.sides / 4,
			true,
		);
		for (const t of [bottom, top])
			skin(
				door.get("dark"),
				[
					[0.931 * r, d * t],
					[0.931 * r, d * (t + 0.003)],
				],
				start,
				end,
				door.sides / 4,
				true,
			);
	}
	for (const angle of [start + 0.022, end - 0.022]) {
		pipe(door, "steel", [edge(angle, 0.002), edge(angle, 0.998)], r * 0.038, 6);
	}
	if (door.detail === 2)
		for (let i = 1; i < 16; i++) {
			const a = start + ((end - start) * i) / 16;
			skin(
				door.get("seam"),
				[
					[0.933 * r, 0.017 * d],
					[0.933 * r, 0.979 * d],
				],
				a,
				a + 0.004,
				1,
				true,
			);
		}
}

export function wingPanels(k: Kit, r: number, h: number, s: number) {
	const p = (x: number, y: number, z = -0.466): V => [s * r * x, y * h, z * r];
	const rear = (x: number) => 0.115 + x * 0.0056;
	const hinge = (x: number) => 0.164 + x * 0.0041;
	for (const [x1, x2] of [
		[1.22, 3.075],
		[3.105, 4.712],
	] as const) {
		panel(
			k,
			"blanket",
			p(x1, rear(x1)),
			p(x2, rear(x2)),
			p(x2, hinge(x2)),
			p(x1, hinge(x1)),
			[0, 0, 1],
			0.022 * r,
		);
		k.rod(
			"tile",
			p(x1, hinge(x1), -0.458),
			p(x2, hinge(x2), -0.458),
			0.047 * r,
		);
		if (k.detail)
			for (let i = 0; i < 9; i++) {
				const x = x1 + ((x2 - x1) * (i + 0.5)) / 9;
				k.rod(
					"seam",
					p(x, hinge(x), -0.459),
					p(x, hinge(x) + 0.014, -0.459),
					0.014 * r,
				);
			}
	}
	pipe(
		k,
		"tile",
		[p(3.087, 0.136), p(3.087, 0.227), p(2.805, 0.344)],
		r * 0.056,
	);
	if (k.detail === 2) {
		for (let i = 0; i < 8; i++) {
			const x = 1.27 + i * 0.412,
				y =
					x < 1.87
						? 0.415 + (0.95 - (x - 1)) * 0.196
						: 0.419 - (x - 1.87) * 0.082;
			k.rod("pearl", p(x, 0.195, -0.476), p(x, y, -0.476), r * 0.009);
		}
		for (let i = 0; i < 7; i++) {
			const v = 0.184 + 0.039 * i;
			k.rod(
				"carbon",
				p(1.08, v, -0.656),
				p(Math.min(4.75, 4.7 - 11.86 * (v - 0.2)), v, -0.656),
				r * 0.011,
			);
		}
	}
}

export function cabin(k: Kit, r: number, h: number) {
	// Six panes across the eyebrows, two upper windows, nose cap, and small ports.
	for (const s of [-1, 1]) {
		const on = (x: number, y: number, z: number): V => [
			s * x * r,
			y * h,
			z * r,
		];
		panel(
			k,
			"glass",
			on(0.044, 0.766, 1.147),
			on(0.257, 0.766, 1.126),
			on(0.275, 0.784, 1.198),
			on(0.064, 0.784, 1.223),
			[0, -0.3, 1],
			0.034 * r,
		);
		for (const v of [0.25, 0.465]) {
			k.rod(
				"dark",
				on(v, 0.916, 0.256),
				on(v, 0.93, 0.391 - 0.45 * v),
				r * 0.094,
			);
		}
		// RCS port group at the tail.
		for (const x of [0.686, 0.861, 1.036])
			for (const y of [0.082, 0.101]) {
				k.rod("tile", on(x, y, 0.884), on(x, y, 1.136), r * 0.106);
			}
	}
	const collar = [
		[-0.38 * r, 0.941 * h],
		[0.38 * r, 0.941 * h],
		[0.306 * r, 0.956 * h],
		[-0.306 * r, 0.956 * h],
	] as const;
	plate(k.get("tile"), collar, "z", [0.213 * r, 0.308 * r]);
	for (const s of [-1, 1])
		k.box(
			"pearl",
			[s * 0.22 * r, h * 0.945, r * 0.307],
			[s * 0.31 * r, h * 0.952, r * 0.316],
		);
	if (k.detail === 2)
		for (let i = 0; i < 36; i++) {
			const y = h * (0.246 + 0.013 * i);
			skin(
				k.get("carbon"),
				[
					[1.002 * r, y],
					[1.002 * r, y + r * 0.009],
				],
				pi * 0.51,
				pi * 1.49,
				k.sides / 2,
			);
		}
}
