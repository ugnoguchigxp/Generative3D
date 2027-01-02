import { sides } from "./index";
import { wall, well } from "./court";
import { lattice, doors } from "./halls";
import {
	Kit,
	beam,
	cedar,
	column,
	dye,
	metal,
	plaster,
	red,
	rope,
	stone,
	wood,
} from "./kit";
import { roof } from "./roof";
import { bale } from "./wares";
import {
	arms,
	basket,
	bench,
	drying,
	joinery,
	load,
	logs,
	tools,
} from "./work";
import { randomOf } from "../../random";

/** +z looks out on the road. Leave the forecourt in front of the column line open. */
function shed(
	k: Kit,
	bays: number,
	span: number,
	depth: number,
	eave: number,
	official = false,
	loft = false,
) {
	const w = bays * span,
		y = eave - 0.47;
	const c = official ? red : wood;
	const body = k.local(0, 0, -depth / 2);
	body.block(stone, 0, 0.074, 0, w + 0.41, 0.148, depth + 0.41);
	body.block(plaster, 0, 0.15 + y / 2, -depth / 2, w, y, 0.241);
	for (const i of sides) {
		body.block(
			plaster,
			(i * w) / 2,
			y / 2 + 0.096,
			-0.384,
			0.17,
			y,
			depth - 0.76,
		);
		body.block(beam, 0, y + 0.117, (i * depth) / 2, w + 0.82, 0.24, 0.264);
		body.block(cedar, (i * w) / 2, y / 2, -depth / 2, 0.24, y, 0.31);
		const flank = body.local(i * (w / 2 + 0.109), 0, -0.33, (i * Math.PI) / 2);
		lattice(flank, 0, 1.68, 0, depth * 0.5, 0.85);
		for (const j of sides)
			flank.block(beam, depth * j * 0.32, y * 0.5, 0, 0.12, y, 0.115);
		flank.block(wood, 0, 0.422, 0, depth - 0.73, 0.162, 0.08);
	}
	for (let i = 0; i <= bays; i++) {
		const x = i * span - w / 2;
		column(k, x, 0, 0.148, y, 0.228, c);
		body.block(c, x, y + 0.195, 0, 0.21, 0.185, depth + 1.11);
		body.block(beam, x, y / 2, -depth / 2 + 0.125, 0.205, y, 0.256);
		if (i === bays) continue;
		const f = k.local(x + span / 2, 0, -depth + 0.16);
		for (const sign of sides)
			k.rod(
				cedar,
				[x + span * 0.5 + sign * (span * 0.5 - 0.19), y - 0.56, 0],
				[x + span * 0.5 + sign * (span * 0.5 - 0.817), y + 0.034, 0],
				0.076,
			);
		if (i === 1) doors(f.local(0, 0.148, 0.084), span * 0.81, 2.291);
		else lattice(f, 0, 1.71, 0, span * 0.69, 1.19);
	}
	body.block(beam, 0, eave - 0.209, 0, w + 0.891, 0.26, depth + 0.93);
	if (loft) {
		// Skirt around a smaller raised storey, open grille below its own deep eaves.
		const span = w - 2.19,
			deep = depth - 1.23;
		roof(body, w + 1.93, depth + 1.89, eave, 0.71, span, deep);
		const upper = body.local(0, eave + 0.71, 0);
		upper.block(plaster, 0, 0.839, 0, span, 1.68, deep);
		for (let j = 0; j < 4; j++) {
			const f = upper.local(0, 0, 0, (j * Math.PI) / 2);
			const len = j % 2 ? deep : span,
				z = (j % 2 ? span : deep) / 2,
				n = j % 2 ? 1 : 4;
			f.block(wood, 0, 0.227, z, len + 0.1, 0.135, 0.181);
			f.block(beam, 0, 1.566, z, len + 0.47, 0.258, 0.271);
			for (let t = 0; t < n; t++) {
				const u = len * (t / n - 0.5);
				f.block(wood, u, 0.842, z, 0.186, 1.685, 0.197);
				lattice(
					f,
					u + (len / n) * 0.5,
					0.928,
					z + 0.049,
					(len / n) * 0.74,
					0.83,
				);
			}
		}
		upper.block(beam, 0, 1.733, 0, span + 0.7, 0.193, deep + 0.65);
		roof(upper, span + 1.75, deep + 1.53, 1.881, 1.24, span - 2.836);
	} else
		roof(
			body,
			w + 1.93,
			depth + 1.89,
			eave,
			depth * 0.34,
			w - depth * (official ? 0.39 : 0.79),
		);
}
function guard(k: Kit) {
	shed(k, 3, 2.61, 4.1, 3.67, true);
	arms(k.local(-2.54, 0.148, -0.49));
	const desk = bench(k.local(0.03, 0.148, -0.611));
	for (let j = 0; j < 18; j++) {
		desk.block(rope, -0.84 + 0.051 * j, 0.012, 0.02, 0.049, 0.024, 0.426);
	}
	for (const i of sides)
		desk.block(beam, -0.4, 0.025, i * 0.14, 0.956, 0.012, 0.01);
	desk.prop("ewer", [0.704, 0, 0.108]);
	for (let i = 0; i < 2; i++) load(k.local(2.49, 0.148 + i * 0.724, -0.73));
	for (const i of sides) {
		const f = k.local(3.94 * i, 0, 0.21);
		f.pole(beam, [0, 2.836, 0], [0, 2.836, 1.1], 0.065);
		for (const side of sides)
			f.rod(
				rope,
				[0, 2.842, 0.633 + side * 0.276],
				[0, 2.6, 0.633 + side * 0.276],
				0.021,
			);
		f.local(0, 0, 0.647, Math.PI / 2).block(
			dye(0x813b2f, "cloth", 17),
			0,
			1.926,
			0,
			0.735,
			1.362,
			0.027,
		);
		for (const y of [1.29, 2.56])
			f.block(rope, 0, y, 0.647, 0.03, 0.046, 0.741);
	}
}
function warehouse(k: Kit) {
	shed(k, 4, 2.83, 5.03, 3.42, false, true);
	for (let j = 0; j < 4; j++) {
		const f = k.local((j - 1.5) * 2.83, 0.148, 0);
		for (let i = 0; i < 2; i++) {
			const back = i === 0;
			const count = back ? 3 : 1 + (j % 2);
			for (let n = 0; n < count; n++)
				load(f.local(0.51, n * 0.724, -0.55 - i * 1.08, 0.024 * j));
			for (const x of [-0.89, -0.296]) bale(f, x, 0, -0.351 - i * 0.66, 1.32);
		}
	}
	const pallet = k.local(1.399, 0, 1.084);
	for (const i of sides)
		pallet.block(beam, i * 0.84, 0.107, 0, 0.183, 0.214, 1.13);
	for (let j = 0; j < 6; j++)
		pallet.block(cedar, 0, 0.235, (j - 2.5) * 0.185, 2.4, 0.055, 0.178);
	load(pallet.local(-0.42, 0.2625, 0, -0.07));
	basket(pallet.local(0.641, 0.2625, 0), 0.395, true);
	for (const j of [-1, 0, 1]) bale(k, -2.12 + 0.68 * j, 0, 0.89, 1.55);
}
function carpenter(k: Kit) {
	shed(k, 3, 3.03, 4.69, 3.16);
	joinery(k.local(0, 0.148, -0.34));
	for (let j = 0; j < 8; j++) {
		const x = -3.92 + 0.241 * j;
		k.rod(
			j % 2 ? cedar : wood,
			[x, 0.168, -0.47],
			[x - 0.106, 1.86 + 0.15 * (j % 4), -1.22],
			0.198,
			0.071,
		);
	}
	k.block(beam, -3.21, 1.36, -0.941, 3.387, 0.12, 0.141);
	for (const x of [-4.34, -1.673])
		k.block(wood, x, 0.761, -0.95, 0.113, 1.24, 0.116);
	logs(k.local(2.47, 0.148, -0.355));
	tools(k.local(3.899, 0.148, -0.35));
	basket(k.local(-1.47, 0, 0.693), 0.31);
}
function dyer(k: Kit) {
	shed(k, 3, 3.42, 4.38, 3.484);
	drying(k.local(0, 0, 0.994));
	for (const i of sides) {
		const f = k.local(i * 3.435, 0.148, -0.721);
		f.lathe(
			wood,
			[0, 0, 0],
			[
				[0.505, 0],
				[0.62, 0.796],
				[0.57, 0.791],
				[0.53, 0.54],
			],
			22,
		);
		for (const h of [0.159, 0.667])
			f.lathe(
				metal,
				[0, h, 0],
				[
					[0.51 + 0.145 * h, 0],
					[0.517 + 0.145 * h, 0.054],
				],
				22,
			);
		f.lathe(
			dye(i > 0 ? 0x364656 : 0x753627, "paint"),
			[0, 0.699, 0],
			[
				[0.57, 0],
				[0, 0],
			],
			24,
		);
		f.pole(cedar, [0.18, 0.692, 0.078], [0.51, 1.37, 0.181], 0.049);
		for (let j = 0; j < 3; j++) f.prop("jar", [j * 0.584 - 0.7, 0, -1.134], j);
	}
	basket(k.local(2.761, 0, 0.707), 0.35);
}
function wellYard(k: Kit) {
	well(k);
	for (const i of sides) {
		k.prop("jar", [1.55 * i, 0, 0.082], 0.6 * i);
		basket(k.local(2.4 * i, 0, 0.33, 0.37), 0.283, i === 1);
	}
	for (let j = 0; j < 7; j++)
		k.block(
			stone,
			(j - 3) * 0.49,
			0.027,
			1.34 + 0.054 * Math.cos(j),
			0.478,
			0.075,
			0.64,
		);
	tools(k.local(2.82, 0, -4.681));
}
function farm(k: Kit) {
	shed(k, 2, 3.37, 4.05, 2.99);
	tools(k.local(0.84, 0.148, -0.154));
	for (let j = 0; j < 4; j++)
		basket(k.local(-2.756 + j * 0.691, 0.148, -0.235, j), 0.314, j % 3 !== 0);
	for (let j = 0; j < 2; j++)
		logs(k.local(2.398, 0.148, -0.389 - j * 0.941), 4);
	for (let i = 0; i < 6; i++) bale(k, -2.688 + i * 0.48, 0.148, -1.33, 1.113);
}

export function avenue() {
	const k = new Kit();
	guard(k.local(103, 0, -6.83));
	warehouse(k.local(93, 0, 7.645, Math.PI));
	wellYard(k.local(81, 0, -7.756));
	carpenter(k.local(57.67, 0, -6.94));
	dyer(k.local(56, 0, 7.68, Math.PI));
	farm(k.local(80.5, 0, 6.47, Math.PI));
	// The yards open to the cross street. Recess fences behind the work, not in front of it.
	for (const side of sides) {
		const f = k.local(70, 0, side * 17);
		wall(f.local(21.24, 0, 0), 34.73, 2.09);
		wall(f.local(-13.274, 0, 0), 18.8, 1.77);
		for (const x of [-22.46, 38.398, -4.031, 4.031])
			wall(f.local(x, 0, -side * 4.47, Math.PI / 2), 8.68, 1.84);
	}
	wall(k.local(70, 0, 23.4), 12, 1.64);
	wall(k.local(81, 0, -12.751), 9.05, 1.645);
	wall(k.local(92, 0, -8.923), 11.56, 2.287);
	tools(k.local(89, 0, -8.676));
	logs(k.local(90.706, 0, -8.201));
	for (let i = 0; i < 3; i++)
		load(k.local(92.84 + (i % 2) * 1.421, Math.floor(i / 2) * 0.724, -8.209));
	for (let i = 0; i < 5; i++) k.prop("jar", [95.13 + 0.585 * i, 0, -8.114], i);
	return k.part;
}

/** Seeded clumps of broad and narrow leaves, gravel and cut stalks. */
export function verge() {
	const k = new Kit(),
		rand = randomOf(29, 356);
	const colors = [0x74763e, 0x686537, 0x858146, 0x536036, 0x93834a].map((c) =>
		dye(c, "leaves"),
	);
	for (let i = 0; i < 19; i++) {
		const f = k.local(
			(rand() - 0.5) * 2.08,
			0,
			(rand() - 0.5) * 0.48,
			rand() * 6.28,
		);
		const h = 0.07 + 0.26 * rand();
		for (let j = 0; j < 8; j++) {
			const leaf = f.local(0, 0, 0, 2.4 * j),
				a = h * (0.47 + rand() * 0.79);
			leaf.face(
				colors[(i + j) % 5]!,
				[-0.019, 0, 0],
				[0.019, 0, 0],
				[0.017, a * 0.63, 0.064],
				[0, a, 0.095 + rand() * 0.074],
			);
		}
		if (i % 2 === 0)
			f.lathe(
				stone,
				[0.11, 0, 0],
				[
					[0.066, 0],
					[0.037, 0.04],
					[0, 0.043],
				],
				5,
			);
	}
	return k.part;
}

/** A closed service entrance on the north lane. The lane centre stays clear. */
export function serviceGate(style: number) {
	const k = new Kit();
	const width = style === 0 ? 2.24 : 2.63;
	const y = 2.41 + style * 0.22;
	doors(k.local(0, 0.052, 0.242), width, y - 0.18);
	for (const i of sides) {
		column(
			k,
			i * (width / 2 + 0.126),
			0.309,
			0,
			y,
			0.171,
			style === 2 ? red : wood,
		);
		k.block(beam, i * (width / 2 + 0.102), y / 2, 0.104, 0.28, y, 0.261);
	}
	k.block(beam, 0, y + 0.101, 0.221, width + 0.939, 0.23, 0.83);
	k.block(wood, 0, y - 0.113, 0.277, width + 0.22, 0.21, 0.21);
	k.block(stone, 0, 0.052, 0.36, width + 0.24, 0.104, 0.751);
	roof(k.local(0, 0, 0.222), width + 1.58, 1.93, y + 0.29, 0.653, width - 0.41);
	if (style === 0) tools(k.local(-2.336, 0, 0.217));
	if (style === 1) {
		logs(k.local(2.576, 0, 0.476), 4);
		basket(k.local(-2.327, 0, 0.45), 0.268);
	}
	if (style === 2) for (const i of sides) k.prop("jar", [i * 2.115, 0, 0.461]);
	return k.part;
}
