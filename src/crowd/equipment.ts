/** Silhouettes for distant infantry. All parts are vertices of the same skin. */
import { Color, Vector3 } from "three";
import { carryOf, gripsAt } from "./carry";
import { historical, pickelhaube, tricorn, ushanka } from "./historical";
import { warrior } from "./viking";
import type { Look } from "./people";
import type { Ring } from "./shape";

export type Tools = {
	loft(
		c: Color,
		n: number,
		rows: Ring[],
		axis?: Vector3,
		shape?: undefined,
		caps?: "both" | "top" | "base" | "none",
	): void;
	ring(y: number, w: number, d: number, z?: number): Ring;
	patch(c: Color, bone: string, ...points: Vector3[]): void;
};
const chest = "spine_3";
const point = (x: number, y: number, z: number) => new Vector3(x, y, z);
const brass = new Color("#c6a267"),
	leather = new Color("#392f31"),
	steel = new Color("#93999b"),
	iron = new Color("#373635"),
	wood = new Color("#6e4934"),
	linen = new Color("#ded2b7"),
	scarlet = new Color("#a2473c");
const front = point(0, 0, 1);

export function equip(look: Look, hips: number, tall: number, tools: Tools) {
	const { equipment, coat, bottom, trim, width } = look;
	const { loft, ring, patch } = tools;
	const carry = carryOf(equipment);
	if (!carry) return;
	const { left, right } = gripsAt(hips, carry, look.mounted);
	const shade = coat.clone().multiplyScalar(0.62);
	const body = (h: number, w: number, d: number): Ring => [
		point(0, hips + h * tall, 0.008),
		w * width,
		d * width,
		chest,
	];
	// Pack, belt pouches and cartridge boxes. Keep the corners square.
	function box(
		c: Color,
		x: number,
		h: number,
		z: number,
		w: number,
		height: number,
		d: number,
	) {
		const at = (a: number, b: number, k: number) =>
			point(
				x + (a * w) / 2,
				hips + h * tall + (b * height) / 2,
				z + (k * d) / 2,
			);
		const face = (k: number) => [
			at(-1, -1, k),
			at(1, -1, k),
			at(1, 1, k),
			at(-1, 1, k),
		];
		const a = face(-1),
			b = face(1);
		patch(c, chest, ...b);
		for (let i = 0; i < 4; i++) {
			const j = (i + 1) % 4;
			patch(c, chest, a[i]!, a[j]!, b[j]!, b[i]!);
		}
		patch(c, chest, ...a.reverse());
	}
	// A stripe laid over the front of the coat, rising from belt to shoulder.
	function strap(c: Color, x: number, to: number, w: number, over = 0) {
		const along = (s: number, h: number, z: number) =>
			point(
				x + (to - x) * h + (s * w) / 2,
				hips + (0.19 + 0.77 * h) * tall,
				z * width + over,
			);
		for (const [a, b] of [
			[0, 0.55],
			[0.55, 1],
		] as const) {
			const z = (h: number) => (h === 0.55 ? 0.156 : 0.127);
			patch(
				c,
				chest,
				along(-1, a, z(a)),
				along(1, a, z(a)),
				along(1, b, z(b)),
				along(-1, b, z(b)),
			);
		}
	}
	if (equipment === "viking") {
		warrior(look, tools, left, right);
		loft(leather, 8, [body(0.117, 0.192, 0.153), body(0.222, 0.184, 0.142)]);
		return;
	}
	if (carry === "pole" || carry === "bow" || equipment === "islamic") {
		historical(look, { ...tools, left, right, body, strap });
		return;
	}
	if (carry === "shield") {
		equipShield(look, hips, left, right, tools, body);
		return;
	}
	const musket = carry === "musket",
		continental = equipment === "continental",
		german = equipment === "ww1-german",
		russian = equipment === "russian",
		modern = carry === "modern";
	const web = musket
		? linen
		: russian || german
			? leather
			: modern
				? shade
				: new Color("#aa9569");
	if (continental) {
		tricorn(tools, linen);
		loft(scarlet, 8, [body(0.94, 0.114, 0.098), body(1.1, 0.081, 0.078)]);
		// A light waistcoat between red facings, and a separate shoulder belt.
		strap(linen, 0, 0, 0.105);
		for (const side of [-1, 1])
			strap(scarlet, side * 0.071, side * 0.087, 0.059, 0.002);
		strap(leather, 0.131, -0.127, 0.043, 0.005);
	} else if (equipment === "line-infantry") {
		tricorn(tools);
		loft(bottom, 8, [body(0.94, 0.112, 0.095), body(1.1, 0.081, 0.078)]);
	} else if (musket) {
		// Tall shako, plume and contrasting collar.
		loft(iron, 10, [
			ring(0.099, 0.128, 0.161, 0.023),
			ring(0.118, 0.126, 0.146),
			ring(0.318, 0.136, 0.153),
		]);
		loft(brass, 10, [ring(0.275, 0.138, 0.155), ring(0.296, 0.139, 0.156)]);
		loft(scarlet, 6, [
			ring(0.299, 0.025, 0.023, 0.114),
			ring(0.399, 0.041, 0.041, 0.109),
			ring(0.438, 0.017, 0.018, 0.109),
		]);
		loft(scarlet, 8, [body(0.95, 0.105, 0.085), body(1.115, 0.083, 0.078)]);
	} else if (russian) {
		ushanka(tools);
		loft(shade, 8, [body(0.89, 0.168, 0.123), body(1.12, 0.111, 0.102)]);
		strap(leather, -0.135, 0.125, 0.044);
	}
	if (musket && !continental) {
		for (const side of [-1, 1])
			strap(linen, side * 0.135, -side * 0.133, 0.047);
	} else if (german) {
		pickelhaube(tools, shade);
		for (const side of [-1, 1]) {
			strap(leather, side * 0.089, side * 0.125, 0.036);
			for (const x of [0.052, 0.1, 0.148])
				box(leather, x * side, 0.262, 0.134, 0.044, 0.107, 0.066);
		}
	} else if (equipment === "ww1") {
		// Low, broad steel brim and two braces over khaki.
		loft(shade, 10, [
			ring(0.096, 0.179, 0.186),
			ring(0.127, 0.174, 0.183),
			ring(0.142, 0.119, 0.133),
			ring(0.211, 0.084, 0.096),
			ring(0.227, 0.036, 0.042),
		]);
		for (const side of [-1, 1]) strap(web, side * 0.112, side * 0.083, 0.039);
	} else if (modern) {
		// Close fitting helmet, vest and its magazine pouches.
		loft(coat, 10, [
			ring(0.07, 0.129, 0.142, -0.013),
			ring(0.121, 0.132, 0.157),
			ring(0.203, 0.098, 0.116),
			ring(0.237, 0.057, 0.074),
		]);
		loft(shade, 10, [ring(0.104, 0.134, 0.159), ring(0.134, 0.133, 0.159)]);
		loft(shade, 8, [
			body(0.25, 0.197, 0.156),
			body(0.8, 0.205, 0.159),
			body(0.98, 0.158, 0.104),
		]);
		for (let i = -1; i <= 1; i++)
			box(coat, i * 0.088, 0.42, 0.166, 0.078, 0.128, 0.055);
	}
	loft(web, 8, [body(0.147, 0.18, 0.14), body(0.242, 0.18, 0.137)]);
	if (!german)
		for (const side of [-1, 1])
			box(
				musket ? leather : web,
				side * 0.125,
				0.243,
				0.104,
				0.094,
				0.09,
				0.072,
			);
	box(
		musket ? leather : shade,
		0,
		0.619,
		-0.156,
		0.308,
		modern ? 0.377 : 0.32,
		0.172,
	);
	if (continental || german) {
		const roll = (x: number): Ring => [
			point(x, hips + 0.938 * tall, -0.196),
			0.083,
			0.083,
			chest,
		];
		loft(
			continental ? bottom : coat,
			8,
			[roll(-0.218), roll(0.218)],
			point(1, 0, 0),
		);
	} else box(musket ? trim : web, 0, 0.879, -0.19, 0.325, 0.085, 0.135);
	// A single simplified profile along the line through both palms.
	const axis = left.clone().sub(right).normalize();
	const across = point(-axis.y, axis.x, 0).normalize();
	const section = (along: number, r: number, h = 0): Ring => [
		right.clone().addScaledVector(axis, along).addScaledVector(across, h),
		r,
		r,
		chest,
	];
	const length = musket ? 1.06 : modern ? 0.5 : 0.796;
	loft(
		modern ? iron : wood,
		5,
		[
			section(-0.309, 0.061, -0.029),
			section(-0.08, 0.032),
			section(0.07, 0.05),
			section(length - 0.113, 0.029),
		],
		axis,
	);
	loft(
		iron,
		5,
		[section(0.035, 0.02, 0.032), section(length, 0.015, 0.032)],
		axis,
	);
	if (musket)
		loft(
			steel,
			4,
			[
				section(length - 0.04, 0.019, 0.032),
				section(length + 0.306, 0.003, 0.032),
			],
			axis,
		);
	if (modern) {
		loft(
			iron,
			4,
			[section(0.092, 0.042, -0.156), section(0.118, 0.042, -0.018)],
			across,
		);
		loft(
			iron,
			5,
			[section(-0.063, 0.025, 0.081), section(0.071, 0.025, 0.081)],
			axis,
		);
	}
}

function equipShield(
	look: Look,
	hips: number,
	left: Vector3,
	right: Vector3,
	tools: Tools,
	body: (h: number, w: number, d: number) => Ring,
) {
	const { equipment, coat, bottom, trim, width } = look;
	const { loft, ring, patch } = tools;
	if (
		equipment === "greek" ||
		equipment === "bronze" ||
		equipment === "woven"
	) {
		const woven = equipment === "woven";
		const metal = woven ? new Color("#aa905f") : brass;
		loft(woven ? bottom : brass, 10, [
			ring(0.105, 0.105, 0.134),
			ring(0.163, 0.111, 0.126),
			ring(0.215, 0.067, 0.074),
		]);
		if (!woven)
			loft(coat, 6, [
				ring(0.173, 0.025, 0.114, -0.024),
				ring(0.242, 0.031, 0.135, -0.043),
				ring(0.277, 0.021, 0.071, -0.03),
			]);
		const disk = (z: number, r: number): Ring => [
			left.clone().add(point(0, 0, z)),
			r * (woven ? 0.85 : 1),
			r * (woven ? 1.56 : 1),
			"spine_3",
		];
		const edge = woven ? leather : coat;
		loft(edge, 12, [disk(0.034, 0.365), disk(0.078, 0.365)], front);
		loft(
			metal,
			12,
			[disk(0.074, 0.333), disk(woven ? 0.09 : 0.148, 0.12)],
			front,
		);
	} else {
		const roman = equipment === "roman";
		if (roman) {
			// Neck guard, cheek pieces and bands of iron over a short tunic.
			loft(steel, 10, [
				ring(0.066, 0.137, 0.132, -0.05),
				ring(0.105, 0.117, 0.133),
				ring(0.171, 0.104, 0.112),
				ring(0.222, 0.048, 0.055),
			]);
			loft(brass, 10, [ring(0.102, 0.119, 0.137), ring(0.127, 0.117, 0.136)]);
			for (const side of [-1, 1]) {
				const at = (x: number, y: number, z: number) =>
					ring(y, 0, 0, z)[0].add(point(side * x, 0, 0));
				const cheek = [
					at(0.065, -0.017, 0.084),
					at(0.098, 0.014, 0.049),
					at(0.101, 0.107, 0.064),
					at(0.067, 0.11, 0.106),
				];
				patch(steel, "head", ...(side === 1 ? cheek : cheek.reverse()));
			}
			loft(steel, 8, [
				body(0.24, 0.174, 0.137),
				body(0.63, 0.206, 0.15),
				body(0.89, 0.229, 0.126),
				body(1.02, 0.123, 0.093),
			]);
			for (const y of [0.39, 0.55])
				loft(iron, 8, [body(y, 0.205, 0.153), body(y + 0.027, 0.205, 0.153)]);
		} else {
			// Mail around the neck, a pointed helm and a long surcoat.
			loft(iron, 8, [
				ring(-0.087, 0.155, 0.126, -0.032),
				ring(0.012, 0.11, 0.086, -0.038),
				ring(0.115, 0.112, 0.11, -0.025),
			]);
			loft(steel, 10, [
				ring(0.098, 0.122, 0.142),
				ring(0.167, 0.113, 0.128),
				ring(0.303, 0.014, 0.019),
			]);
			loft(iron, 10, [ring(0.091, 0.125, 0.145), ring(0.124, 0.123, 0.144)]);
			loft(coat, 8, [
				[point(0, hips - 0.14, 0), 0.232 * width, 0.183 * width, "hips"],
				[point(0, hips + 0.084, 0), 0.182 * width, 0.154 * width, "hips"],
			]);
			loft(leather, 8, [body(0.14, 0.194, 0.16), body(0.215, 0.18, 0.137)]);
		}
		// The Roman shield is rectangular. The medieval shield tapers to one point.
		const outline = roman
			? ([
					[-0.23, -0.47],
					[0.23, -0.47],
					[0.282, -0.414],
					[0.282, 0.395],
					[0.23, 0.45],
					[-0.23, 0.45],
					[-0.282, 0.395],
					[-0.282, -0.414],
				] as const)
			: ([
					[0, -0.58],
					[0.225, -0.252],
					[0.316, 0.063],
					[0.31, 0.33],
					[0, 0.389],
					[-0.31, 0.33],
					[-0.316, 0.063],
					[-0.225, -0.252],
				] as const);
		const onShield = (x: number, y: number, z: number) =>
			left.clone().add(point(x, y, z));
		const face = (z: number, k: number) =>
			outline.map(([x, y]) => onShield(k * x, k * y, z));
		const rim = roman ? brass : steel;
		const back = face(0.04, 1),
			edge = face(0.085, 1);
		for (let i = 0; i < edge.length; i++) {
			const j = (i + 1) % edge.length;
			patch(rim, chest, back[i]!, back[j]!, edge[j]!, edge[i]!);
		}
		patch(leather, chest, ...back.reverse());
		patch(rim, chest, ...edge);
		patch(coat, chest, ...face(0.087, 0.92));
		for (const side of [-1, 1]) {
			if (roman) {
				for (const sign of [-1, 1]) {
					const ray = [
						onShield(0, sign * 0.048, 0.09),
						onShield(side * 0.22, sign * 0.328, 0.09),
						onShield(side * 0.081, sign * 0.09, 0.09),
					];
					patch(brass, chest, ...(side * sign < 0 ? ray : ray.reverse()));
				}
				continue;
			}
			const mark = [
				onShield(0, -0.045, 0.09),
				onShield(0.23 * side, -0.196, 0.09),
				onShield(0.23 * side, -0.07, 0.09),
				onShield(0, 0.09, 0.09),
			];
			patch(linen, chest, ...(side === 1 ? mark : mark.reverse()));
		}
		if (roman)
			loft(
				brass,
				8,
				[
					[onShield(0, 0, 0.088), 0.112, 0.112, chest],
					[onShield(0, 0, 0.156), 0.059, 0.059, chest],
				],
				front,
			);
	}
	// Carry the point high enough to clear the back of the man ahead.
	const axis = point(0, 1, 0.24).normalize();
	const pole = (d: number, r: number): Ring => [
		right.clone().addScaledVector(axis, d),
		r,
		r,
		"spine_3",
	];
	loft(leather, 5, [pole(-0.93, 0.017), pole(1.38, 0.017)], axis);
	loft(
		trim,
		4,
		[pole(1.36, 0.019), pole(1.42, 0.044), pole(1.62, 0.002)],
		axis,
	);
}
