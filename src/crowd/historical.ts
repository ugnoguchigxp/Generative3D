/** Equipment for the distant ranks. Head pieces turn with the head. Both hands
 * and the weapons use the same grip points in the chest's frame. */
import { Color, Vector3 } from "three";
import type { Tools } from "./equipment";
import type { Look } from "./people";
import type { Ring } from "./shape";

type Kit = Tools & {
	left: Vector3;
	right: Vector3;
	body(h: number, w: number, d: number): Ring;
	strap(c: Color, x: number, to: number, w: number): void;
};
const chest = "spine_3";
const point = (x: number, y: number, z: number) => new Vector3(x, y, z);
const brass = new Color("#cfaa63"),
	steel = new Color("#acb4b7"),
	iron = new Color("#43454a"),
	black = new Color("#292931"),
	red = new Color("#a3352c"),
	linen = new Color("#e6d6af"),
	leather = new Color("#55382b"),
	wood = new Color("#885738");

/** A flared coat or armour replaces the top of the trousers. */
export function coatHem({ equipment, coat }: Look) {
	switch (equipment) {
		case "ancient-china":
			return iron;
		case "ashigaru":
			return black;
		case "mongol":
		case "scythian":
		case "qing":
		case "islamic":
		case "viking":
		case "russian":
			return coat;
	}
}

// The raised brim has its foremost corner over the nose.
export function tricorn({ loft, ring }: Tools, binding = brass) {
	loft(black, 8, [ring(0.104, 0.117, 0.135), ring(0.237, 0.097, 0.106)]);
	loft(black, 3, [ring(0.092, 0.253, 0.246), ring(0.19, 0.279, 0.268)]);
	loft(binding, 3, [ring(0.185, 0.282, 0.27), ring(0.202, 0.282, 0.27)]);
	loft(black, 3, [ring(0.2, 0.263, 0.249), ring(0.205, 0.263, 0.249)]);
}

/** Early war field grey helmet with a short peak and metal spike. */
export function pickelhaube({ loft, ring }: Tools, felt: Color) {
	loft(felt, 10, [
		ring(0.077, 0.126, 0.154, -0.017),
		ring(0.124, 0.118, 0.139),
		ring(0.204, 0.094, 0.106),
		ring(0.238, 0.048, 0.054),
	]);
	loft(iron, 10, [ring(0.092, 0.124, 0.168, 0.019), ring(0.117, 0.121, 0.143)]);
	loft(steel, 6, [
		ring(0.226, 0.065, 0.069),
		ring(0.26, 0.032, 0.035),
		ring(0.385, 0.005, 0.005),
	]);
}

export function ushanka({ loft, ring, patch }: Tools) {
	const fur = new Color("#594e45");
	loft(iron, 8, [ring(0.068, 0.119, 0.132), ring(0.226, 0.118, 0.125)]);
	loft(fur, 8, [ring(0.097, 0.134, 0.15), ring(0.19, 0.139, 0.153)]);
	for (const side of [-1, 1]) {
		const flap = (h: number, d: number): Ring => [
			ring(h, 0, 0, -0.022)[0].add(point(side * 0.106, 0, 0)),
			0.033,
			d,
			"head",
		];
		loft(fur, 6, [flap(-0.036, 0.051), flap(0.123, 0.091)]);
	}
	const badge = ring(0.144, 0, 0, 0.157)[0];
	const star = (i: number, r: number) =>
		badge
			.clone()
			.add(
				point(
					-r * Math.sin((i * Math.PI) / 5),
					r * Math.cos((i * Math.PI) / 5),
					0,
				),
			);
	for (let i = 0; i < 10; i += 2)
		patch(
			red,
			"head",
			badge,
			star(i - 1, 0.013),
			star(i, 0.035),
			star(i + 1, 0.013),
		);
}

function polearm({ equipment }: Look, { left, right, loft }: Kit) {
	const axis = left.clone().sub(right).normalize();
	const shaft = (s: number, r: number, x = 0, d = r): Ring => [
		right
			.clone()
			.addScaledVector(axis, s)
			.add(point(x, 0, 0)),
		r,
		d,
		chest,
	];
	loft(wood, 5, [shaft(-0.81, 0.018), shaft(1.39, 0.018)], axis);
	loft(
		steel,
		4,
		[shaft(1.36, 0.021), shaft(1.43, 0.04), shaft(1.62, 0.002)],
		axis,
	);
	if (equipment === "ancient-china") {
		// A transverse bronze blade below the point of the ji.
		loft(
			brass,
			4,
			[
				shaft(1.29, 0.1, -0.06, 0.018),
				shaft(1.36, 0.194, -0.11, 0.017),
				shaft(1.4, 0.104, -0.032, 0.01),
			],
			axis,
		);
	} else if (equipment === "qing") {
		loft(red, 6, [shaft(1.16, 0.061, 0.033), shaft(1.35, 0.029)], axis);
	}
}

function archer(look: Look, kit: Kit) {
	if (!look.free) bowAndArrow(look, kit);
	quiver(kit);
}
function bowAndArrow({ equipment }: Look, { loft, left, right }: Kit) {
	const scythian = equipment === "scythian";
	// The recurved tips and the string lie in one plane, clear of the forearm.
	const bow = (h: number, retreat: number, r: number): Ring => [
		left
			.clone()
			.add(
				point(0.12 * h - retreat, h * (scythian ? 0.77 : 1), -0.72 * retreat),
			),
		r,
		r,
		chest,
	];
	const limb = (s: number) => [
		bow(s * 0.079, 0, 0.019),
		bow(s * 0.226, -0.049, 0.023),
		bow(s * 0.345, -0.023, 0.023),
		bow(s * 0.463, 0.059, 0.02),
		bow(s * 0.55, 0.145, 0.016),
		bow(s * 0.64, 0.124, 0.01),
	];
	loft(scythian ? leather : wood, 4, [...limb(-1).reverse(), ...limb(1)]);
	loft(linen, 3, [bow(-0.55, 0.145, 0.005), bow(0.55, 0.145, 0.005)]);
	const axis = point(-0.27, 1, 0.28).normalize();
	const arrow = (s: number, r: number): Ring => [
		right.clone().addScaledVector(axis, s),
		r,
		r,
		chest,
	];
	loft(wood, 4, [arrow(-0.25, 0.009), arrow(0.51, 0.009)], axis);
	loft(steel, 4, [arrow(0.49, 0.028), arrow(0.58, 0.001)], axis);
}
/** A slung quiver with three feathered ends above the shoulder. */
function quiver({ loft, body }: Kit) {
	const at = body(0.23, 0, 0)[0].add(point(0.092, 0, -0.166));
	const back = (s: number, r: number, offset = 0): Ring => [
		at.clone().add(point(-0.62 * s + offset, s, -0.04 * s)),
		r,
		r * 0.83,
		chest,
	];
	loft(leather, 6, [back(0, 0.054), back(0.44, 0.086)]);
	for (const i of [-1, 0, 1])
		loft(linen, 3, [
			back(0.44, 0.01, i * 0.04),
			back(0.586 - i * 0.031, 0.021, i * 0.052),
		]);
}

function sabreAndShield({ coat }: Look, { loft, left, right }: Kit) {
	const blade = (h: number, x: number, w: number, d: number): Ring => [
		right.clone().add(point(x, h, h * 0.45)),
		w,
		d,
		chest,
	];
	loft(leather, 5, [
		blade(-0.133, 0, 0.023, 0.023),
		blade(0.102, 0, 0.023, 0.023),
	]);
	loft(brass, 4, [blade(0.08, 0, 0.114, 0.025), blade(0.111, 0, 0.092, 0.021)]);
	loft(steel, 4, [
		blade(0.104, 0, 0.027, 0.013),
		blade(0.46, 0, 0.033, 0.012),
		blade(0.686, -0.049, 0.042, 0.011),
		blade(0.829, -0.137, 0.001, 0.002),
	]);
	const disc = (z: number, r: number): Ring => [
		left.clone().add(point(0, 0, z)),
		r,
		r,
		chest,
	];
	const front = point(0, 0, 1);
	loft(brass, 12, [disc(0.037, 0.272), disc(0.071, 0.273)], front);
	loft(coat, 12, [disc(0.069, 0.248), disc(0.14, 0.085)], front);
	loft(brass, 8, [disc(0.133, 0.105), disc(0.184, 0.057)], front);
}

// A sashimono on a back pole, with the same lozenge visible from either side.
function banner({ coat }: Look, { body, loft, patch }: Kit) {
	const base = body(0.15, 0, 0)[0].add(point(0.025, 0, -0.26));
	const at = (x: number, y: number, z = 0) =>
		base.clone().add(point(x, y, -0.32 * x + z));
	loft(leather, 5, [
		[base, 0.015, 0.015, chest],
		[at(0, 1.41), 0.015, 0.015, chest],
	]);
	// The bracket behind the cuirass holds the pole clear of the hat brim.
	loft(black, 4, [
		[at(0, 0, 0.083), 0.058, 0.112, chest],
		[at(0, 0.34, 0.083), 0.058, 0.112, chest],
	]);
	loft(
		leather,
		4,
		[
			[at(0, 1.36), 0.011, 0.011, chest],
			[at(0.336, 1.36), 0.011, 0.011, chest],
		],
		point(1, 0, -0.32),
	);
	const cloth = [at(0, 0.79), at(0.315, 0.79), at(0.315, 1.36), at(0, 1.36)];
	for (const side of [-1, 1]) {
		const face = (c: Color, points: Vector3[]) =>
			patch(c, chest, ...(side < 0 ? points.toReversed() : points));
		face(coat, cloth);
		const z = side * 0.003;
		face(linen, [
			at(0, 1.285, z),
			at(0.315, 1.285, z),
			at(0.315, 1.33, z),
			at(0, 1.33, z),
		]);
		face(linen, [
			at(0.156, 0.932, z),
			at(0.264, 1.06, z),
			at(0.156, 1.188, z),
			at(0.048, 1.06, z),
		]);
	}
}

export function historical(look: Look, kit: Kit) {
	const { equipment, coat, hair, bottom } = look;
	const { loft, ring, body, patch } = kit;
	const qin = equipment === "ancient-china",
		ashigaru = equipment === "ashigaru";
	const armored = qin || ashigaru;
	const plates = qin ? iron : black;
	if (armored) {
		loft(plates, 8, [
			body(0.18, 0.185, 0.138),
			body(0.67, 0.205, 0.152),
			body(0.926, 0.239, 0.125),
			body(1.01, 0.113, 0.092),
		]);
		for (const h of [0.41, 0.61, 0.81]) {
			const w = 0.174 + h * 0.067;
			loft(ashigaru ? red : brass, 8, [
				body(h, w, 0.154),
				body(h + 0.026, w, 0.154),
			]);
		}
	}
	loft(armored ? coat : leather, 8, [
		body(0.12, 0.193, 0.153),
		body(0.237, 0.185, 0.144),
	]);

	if (equipment === "mongol" || equipment === "scythian") {
		if (equipment === "mongol") {
			loft(leather, 8, [body(0.88, 0.208, 0.125), body(1.068, 0.102, 0.095)]);
			loft(iron, 8, [
				ring(-0.065, 0.144, 0.096, -0.076),
				ring(0.124, 0.117, 0.104, -0.038),
			]);
			loft(steel, 8, [
				ring(0.115, 0.134, 0.145),
				ring(0.19, 0.106, 0.114),
				ring(0.287, 0.023, 0.024),
			]);
			loft(leather, 8, [ring(0.082, 0.143, 0.155), ring(0.144, 0.14, 0.151)]);
			loft(red, 5, [
				ring(0.272, 0.025, 0.023),
				ring(0.352, 0.044, 0.042, -0.048),
			]);
		} else {
			loft(bottom, 8, [
				ring(0.08, 0.123, 0.14),
				ring(0.212, 0.097, 0.113, -0.008),
				ring(0.352, 0.052, 0.064, -0.043),
				ring(0.452, 0.008, 0.013, -0.145),
			]);
			loft(linen, 8, [ring(0.096, 0.125, 0.142), ring(0.126, 0.122, 0.136)]);
			loft(bottom, 8, [body(0.893, 0.169, 0.122), body(1.064, 0.093, 0.092)]);
		}
		kit.strap(leather, 0.124, -0.115, 0.058);
		archer(look, kit);
		return;
	}
	if (equipment === "islamic") {
		loft(iron, 10, [
			ring(0.089, 0.122, 0.139),
			ring(0.187, 0.143, 0.152),
			ring(0.259, 0.1, 0.104),
			ring(0.343, 0.015, 0.016),
		]);
		loft(linen, 10, [
			ring(0.083, 0.146, 0.16),
			ring(0.132, 0.16, 0.176),
			ring(0.171, 0.142, 0.154),
		]);
		loft(brass, 6, [ring(0.301, 0.06, 0.063), ring(0.393, 0.008, 0.008)]);
		sabreAndShield(look, kit);
		return;
	}
	if (qin) {
		loft(hair, 8, [
			ring(0.109, 0.099, 0.12),
			ring(0.187, 0.075, 0.09),
			ring(0.212, 0.033, 0.046),
		]);
		loft(hair, 6, [
			ring(0.173, 0.041, 0.051, -0.034),
			ring(0.265, 0.057, 0.069, -0.05),
			ring(0.292, 0.032, 0.037, -0.05),
		]);
		loft(red, 6, [
			ring(0.213, 0.054, 0.065, -0.041),
			ring(0.237, 0.055, 0.065, -0.041),
		]);
	} else if (ashigaru) {
		loft(black, 10, [
			ring(0.081, 0.214, 0.218),
			ring(0.104, 0.217, 0.221),
			ring(0.238, 0.035, 0.038),
		]);
		banner(look, kit);
	} else {
		loft(linen, 10, [
			ring(0.093, 0.188, 0.193),
			ring(0.134, 0.162, 0.167),
			ring(0.22, 0.074, 0.076),
		]);
		loft(red, 10, [ring(0.135, 0.17, 0.174), ring(0.249, 0.027, 0.028)]);
		loft(brass, 6, [ring(0.239, 0.029, 0.031), ring(0.288, 0.023, 0.025)]);
		const badge = body(0.629, 0, 0)[0];
		patch(
			linen,
			chest,
			...Array.from({ length: 10 }, (_, i) => {
				const a = (Math.PI * i) / 5;
				return badge
					.clone()
					.add(point(0.115 * Math.cos(a), 0.115 * Math.sin(a), 0.143));
			}),
		);
		const braid = (h: number, z: number, r: number): Ring => [
			body(h, 0, 0)[0].add(point(0, 0, z)),
			r,
			r,
			chest,
		];
		loft(hair, 5, [
			braid(0.366, -0.175, 0.012),
			braid(0.92, -0.156, 0.024),
			ring(0.064, 0.024, 0.026, -0.113),
		]);
	}
	polearm(look, kit);
}
