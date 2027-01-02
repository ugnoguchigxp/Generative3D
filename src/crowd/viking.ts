/** Norse rowers keep their hands free. Warriors carry an axe and shield. */
import { Color, Vector3 } from "three";
import type { Tools } from "./equipment";
import type { Look } from "./people";
import type { Ring } from "./shape";

const brass = new Color("#c99d5c"),
	leather = new Color("#4a3228"),
	steel = new Color("#7b858c"),
	edge = new Color("#363e45"),
	dark = new Color("#372e2a");
export function seaDress(
	{ hair, coat, beard, width, headwear, tie, trim }: Look,
	y: number,
	tall: number,
	{ loft, ring, patch }: Tools,
) {
	const head = (x: number, h: number, z: number) =>
		ring(h, 0, 0, z)[0].add(new Vector3(x, 0, 0));
	const body = (h: number, w: number, d: number, joint: string): Ring => [
		new Vector3(0, y + tall * h, 0.011),
		width * w,
		width * d,
		joint,
	];
	const chest = "spine_3";
	loft(leather, 10, [
		body(0.095, 0.18, 0.131, "hips"),
		body(0.184, 0.174, 0.122, "spine_1"),
	]);
	const mid = y + 0.135 * tall;
	patch(
		brass,
		"hips",
		...[
			[-1, -1],
			[1, -1],
			[1, 1],
			[-1, 1],
		].map(
			([a, b]) =>
				new Vector3(0.032 * a!, mid + 0.02 * b!, width * 0.132 + 0.014),
		),
	);
	loft(trim, 10, [
		body(0.911, 0.156, 0.104, chest),
		body(0.968, 0.115, 0.093, chest),
		body(1.04, 0.076, 0.076, chest),
	]);
	loft(coat.clone().multiplyScalar(0.61), 10, [
		body(0.96, 0.126, 0.095, chest),
		body(1.047, 0.081, 0.08, chest),
	]);
	// A pin fastening the coloured neck binding, off centre.
	loft(
		brass,
		7,
		[
			[new Vector3(-0.071, y + 0.932 * tall, 0.098), 0.018, 0.018, chest],
			[new Vector3(-0.071, y + 0.932 * tall, 0.113), 0.015, 0.015, chest],
		],
		new Vector3(0, 0, 1),
	);
	const brow = hair.clone().lerp(dark, 0.6);
	for (const s of [-1, 1]) {
		const x = s * 0.034;
		for (const [at, span, c] of [
			[0.061, 0.012, dark],
			[0.079, 0.021, brow],
		] as const) {
			const tip = (a: number, b: number) =>
				head(
					x + a * span,
					at + b * 0.005 + s * a * 0.003,
					0.093 - s * a * span * 0.46,
				);
			patch(c, "head", tip(-1, -1), tip(1, -1), tip(1, 1), tip(-1, 1));
		}
		if (beard !== "none") {
			loft(hair, 6, [
				[head(s * 0.039, -0.004, 0.097), 0.014, 0.012, "head"],
				[head(s * 0.016, 0.021, 0.107), 0.016, 0.013, "head"],
			]);
		}
	}
	if (beard === "long" || beard === "short") {
		const long = beard === "long";
		loft(hair, 10, [
			ring(
				long ? -0.123 : -0.049,
				long ? 0.026 : 0.048,
				0.032,
				long ? 0.091 : 0.068,
			),
			ring(-0.026, 0.074, 0.057, 0.066),
			ring(0.007, 0.085, 0.068, 0.039),
			ring(0.036, 0.083, 0.055, 0.02),
		]);
		if (long)
			loft(brass, 8, [
				ring(-0.104, 0.039, 0.041, 0.087),
				ring(-0.091, 0.044, 0.046, 0.084),
			]);
	}
	if (headwear === "iron") ironHelmet({ loft, ring, patch }, 12);
	else if (headwear === "wool") {
		loft(tie, 10, [
			ring(0.105, 0.115, 0.135),
			ring(0.177, 0.113, 0.127, -0.006),
			ring(0.223, 0.073, 0.084, -0.036),
			ring(0.24, 0.034, 0.061, -0.056),
		]);
		loft(trim, 10, [ring(0.107, 0.118, 0.139), ring(0.134, 0.118, 0.139)]);
	}
}

function ironHelmet({ loft, ring, patch }: Tools, sides: number) {
	const head = (x: number, h: number, z: number) =>
		ring(h, 0, 0, z)[0].add(new Vector3(x, 0, 0));

	loft(steel, sides, [
		ring(0.105, 0.111, 0.132),
		ring(0.161, 0.103, 0.119),
		ring(0.21, 0.067, 0.084),
		ring(0.238, 0.016, 0.026),
	]);
	loft(edge, sides, [ring(0.095, 0.116, 0.136), ring(0.122, 0.115, 0.136)]);
	loft(brass, sides, [ring(0.103, 0.117, 0.137), ring(0.11, 0.117, 0.137)]);
	// Nose guard and the narrow band across the crown.
	const band = [
		[0.026, 0.133, 0.011],
		[0.116, 0.14, 0.015],
		[0.165, 0.122, 0.012],
		[0.214, 0.087, 0.011],
		[0.241, 0.022, 0.008],
	] as const;
	for (let j = 1; j < band.length; j++) {
		const a = band[j - 1]!,
			b = band[j]!;
		patch(
			edge,
			"head",
			head(-a[2], a[0], a[1]),
			head(a[2], a[0], a[1]),
			head(b[2], b[0], b[1]),
			head(-b[2], b[0], b[1]),
		);
	}
}

/** A shorter beard and fewer sides on the crew's helmet leave room for the
 * shield and axe in the same skin. Both weapons use the existing shield pose. */
export function warrior(
	{ coat, hair }: Look,
	tools: Tools,
	left: Vector3,
	right: Vector3,
) {
	const { loft, ring, patch } = tools;
	ironHelmet(tools, 8);
	loft(hair, 8, [
		ring(-0.107, 0.031, 0.034, 0.083),
		ring(-0.022, 0.079, 0.059, 0.06),
		ring(0.023, 0.084, 0.077, 0.032),
	]);
	const chest = "spine_3";
	const boss = (z: number, r: number): Ring => [
		left.clone().add(new Vector3(0, 0, z)),
		r,
		r,
		chest,
	];
	const front = new Vector3(0, 0, 1);
	loft(edge, 12, [boss(0.035, 0.37), boss(0.074, 0.37)], front);
	// Four alternating quarters of a painted wooden disc.
	const rim = (i: number) => {
		const a = (Math.PI * i) / 6;
		return left
			.clone()
			.add(new Vector3(0.339 * Math.cos(a), 0.339 * Math.sin(a), 0.077));
	};
	const centre = left.clone().add(new Vector3(0, 0, 0.077));
	for (let i = 0; i < 12; i += 3)
		patch(
			i % 6 ? brass : coat,
			chest,
			centre,
			rim(i),
			rim(i + 1),
			rim(i + 2),
			rim(i + 3),
		);
	loft(
		steel,
		8,
		[boss(0.076, 0.104), boss(0.146, 0.066), boss(0.164, 0.026)],
		front,
	);

	const at = (x: number, y: number, z = 0) =>
		right.clone().add(new Vector3(x, y, z + 0.38 * y));
	loft(
		leather,
		5,
		[
			[at(0, -0.2), 0.019, 0.019, chest],
			[at(0, 0.56), 0.019, 0.019, chest],
		],
		new Vector3(0, 1, 0.38),
	);
	// The beard of the blade hangs below its socket, away from the arm.
	const blade = (y: number, from: number, to: number): Ring => [
		at((from + to) / 2, y),
		(to - from) / 2,
		0.034,
		chest,
	];
	loft(steel, 4, [
		blade(0.327, -0.198, -0.16),
		blade(0.45, -0.229, 0.05),
		blade(0.531, -0.217, 0.048),
		blade(0.573, -0.203, -0.167),
	]);
}
