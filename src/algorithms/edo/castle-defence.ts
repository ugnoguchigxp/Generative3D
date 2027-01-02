import { quad, toned, type Of } from "../house/pieces";
import { boss, windowBays } from "../landmark/castle-trim";
import { hipAndGable, sag } from "../landmark/eaves";
import { HOME, steps, type Work } from "../landmark/kit";
import { looks, stones, storeys } from "../landmark/tenshu";
import {
	builder,
	iron,
	roof,
	soot,
	stone,
	tiles,
	wood,
	type Builder,
} from "./build";
import { riser, tread, type Court } from "./castle-layout";
import { brass, gallery, lantern, plaster } from "./palace";

const rightAngle = Math.PI / 2;
const cut: Of = { stuff: "concrete", tint: [0.54, 0.532, 0.503] };

/** Local x runs along the crest. The outside of the wall faces local +z. */
export function parapet(work: Work, b: Builder, w: number) {
	const a = w / 2;
	b.box(-a, a, 0, 0.53, -0.72, 0.06, stone);
	const n = Math.max(1, Math.floor(w / 1.85));
	const holes = Array.from({ length: n }, (_, k) => ({
		x: w * ((k + 0.5) / n - 0.5),
		y: 1.23,
		wide: 0.245,
		high: 0.377,
		head: k % 3 === 1 ? ("pointed" as const) : ("flat" as const),
		deep: 0.59,
		fill: "dark" as const,
	}));
	windowBays(work, b.f, w, 0.53, 2.52, holes, plaster);
	b.box(-a, a, 0.53, 2.46, -0.7, -0.595, plaster);
	b.box(-a, a, 2.24, 2.52, -0.78, 0.088, soot);
	for (let i = 0; i < n; i += 2) {
		const x = -a + (i * w) / n;
		b.box(x - 0.071, x + 0.071, 0.48, 2.53, -0.77, 0.055, plaster);
	}
	roof(b, w, 0.7, 2.58, 0.54, 0.36, tiles, plaster, false);
}

/** The same ironwork is visible from the street when the two leaves are closed. */
export function gateLeaf(work: Work, leaf: Builder, s: number) {
	leaf.box(-1.18, 1.18, 0.044, 3.34, -0.08, 0.129, {
		stuff: "planks",
		tint: [0.366, 0.253, 0.18],
	});
	for (const x of [-1.046, 1.046])
		leaf.box(x - 0.089, x + 0.089, 0.05, 3.34, 0.114, 0.182, iron);
	for (const y of [0.31, 1.52, 2.09, 3.12]) {
		leaf.box(-1.18, 1.18, y - 0.108, y + 0.108, 0.121, 0.193, iron);
		for (let k = -3; k <= 3; k++)
			boss(work, leaf.f, k * 0.345, y, 0.194, 0.052, brass);
	}
	boss(work, leaf.f, -s * 0.718, 1.78, 0.143, 0.194, brass);
}

/** Open leaves lie along the passage. Iron straps are on the face seen by
 * someone passing between the posts, including at the right-angled gate. */
export function gate(
	work: Work,
	b: Builder,
	upper: boolean,
	dark: boolean,
	moving = false,
) {
	for (const s of [-1, 1]) {
		const post = b.here([s * 2.69, 0, 0]);
		post.box(-0.31, 0.31, 0, 4.22, -0.78, 0.11, soot);
		post.box(-0.33, 0.33, 0, 0.56, -0.83, 0.156, iron);
		post.box(-0.25, 0.25, 0, 3.68, -3.34, -2.88, soot);
		post.box(-0.161, 0.161, 3.07, 3.39, -3.63, 0.19, wood);
		post.box(-0.33, 0.33, 3.46, 3.71, -3.77, 0.23, soot);
		for (const y of [0.92, 2.77, 3.41]) {
			post.box(-0.327, 0.327, y, y + 0.13, -0.793, 0.14, iron);
			for (const x of [-0.19, 0.19])
				boss(work, post.f, x, y + 0.065, 0.145, 0.043, brass);
		}
		if (!moving)
			gateLeaf(work, b.here([s * 2.29, 0, -1.57], -s * rightAngle), s);
		if (upper) {
			const side = b.here([s * 5.48, 0, -0.1]);
			side.box(-2.48, 2.48, 0, 4.22, -5.54, 0, stone);
		} else
			roof(
				post.here([0, 0, -2], rightAngle),
				4.14,
				1.36,
				3.78,
				0.56,
				0.25,
				tiles,
				wood,
				false,
			);
	}
	b.box(-3.17, 3.17, 3.36, 4.25, upper ? -5.58 : -0.76, 0.205, soot);
	b.box(-3.39, 3.39, 3.88, 4.12, -0.83, 0.32, wood);
	b.box(-0.89, 0.89, 3.47, 4.14, 0.32, 0.38, iron);
	for (const x of [-0.53, 0, 0.53])
		boss(work, b.f, x, 3.81, 0.39, 0.177, brass);
	if (!upper) {
		roof(b.here([0, 0, 0.57]), 7.79, 1.78, 4.37, 0.67, 0.53, tiles, soot);
		return;
	}
	gallery(b.here([0, 4.2, -2.83]), 16, 5.61, dark ? "dark" : "white", false);
	hipAndGable(
		work,
		b.here([0, 0, -2.83]).f,
		{
			out: [9.34, 4.02],
			eaves: 7.71,
			rise: sag(0.597, 4.02),
			lift: 0.58,
			over: 1.22,
		},
		{ tile: tiles, ridge: iron, under: soot, fittings: brass },
		plaster,
		soot,
	);
}

/** The first court has one way out, through the side of the gatehouse. */
export function entranceCourt(work: Work, c: Court, moving = false) {
	const {
		front,
		entrance: x,
		turn,
		portal,
		stair,
		lip,
		stairWidth,
		rise,
		run,
	} = c;
	const b = builder(work.out, HOME);
	gate(work, b.here([x, 0, front]), false, false, moving);
	gate(work, b.here([portal, 0, turn], -rightAngle), true, false);
	// The rear and left ramparts meet at the far corner of the square.
	const high = 4.1;
	stones(work, HOME, [x, turn - 10.8], 29, 5.4, high, 0.114, true);
	gallery(b.here([x, high, turn - 10.8]), 29, 5, "white");
	stones(work, HOME, [x - 11.6, turn + 1.46], 5.1, 17.88, high, 0.114, true);
	parapet(work, b.here([x - 9.12, high, turn + 1.46], rightAngle), 18.17);
	parapet(work, b.here([portal, 0, front - 1.58], rightAngle), 3.18);
	// A broad stair with a stone cheek and a lantern on either side.
	const top = b.here([stair, rise, lip]);
	const half = stairWidth / 2;
	steps(
		b.out,
		b.here([stair, 0, lip]).f,
		[-half, half],
		rise,
		{ rise: riser, tread },
		cut,
	);
	for (const s of [-1, 1]) {
		const at = stair + s * (half + 0.34);
		for (let j = 0; j < Math.round(rise / riser) - 1; j++) {
			const height = rise - (j + 1) * riser;
			b.box(
				at - 0.37,
				at + 0.37,
				0,
				height + 0.43,
				lip + j * tread,
				lip + (j + 1) * tread,
				stone,
			);
			b.box(
				at - 0.421,
				at + 0.421,
				height + 0.42,
				height + 0.55,
				lip + j * tread,
				lip + (j + 1) * tread,
				cut,
			);
		}
		lantern(b.here([at, 0, lip + run + 1.3]));
	}
	gate(work, top, false, false);
}

export function turret(
	work: Work,
	x: number,
	z: number,
	y: number,
	floors: number,
	dark: boolean,
	small = false,
) {
	const w = small ? 7.3 : floors === 3 ? 11.48 : 9.65;
	const d = w * 0.908;
	const level = y + (small ? 0 : 1.48);
	if (!small)
		stones(
			work,
			builder(work.out, HOME).here([0, -7, 0]).f,
			[x, z],
			w + 3.94,
			d + 3.94,
			level + 7,
			0.239,
			true,
		);
	storeys(
		{ ...work, detail: 1 },
		{
			at: [x, z],
			low: [w, d],
			top: [w * 0.665, d * 0.665],
			floors,
			from: level,
			to: level + floors * 4.29 + 3.19,
			pitch: 0.535,
			gables: floors - 1,
			balcony: false,
			look: dark ? looks.black : looks.white,
			curvedTop: dark && floors === 3,
			fittings: iron,
		},
	);
}

/** The four edges are split at the towers and the two entrances. */
export function defences(work: Work, c: Court) {
	const b = builder(work.out, HOME);
	const {
		left,
		right,
		front,
		back,
		side,
		lip,
		east,
		stair,
		rise,
		style,
		entrance,
	} = c;
	const edge = (
		x: number,
		y: number,
		z: number,
		angle: number,
		length: number,
		covered: boolean,
	) => {
		const at = b.here([x, y, z], angle);
		if (covered) gallery(at.here([0, 0, -2.19]), length, 4.35, "white");
		else parapet(work, at, length);
	};
	const frontWall = (
		l: number,
		r: number,
		z: number,
		y: number,
		covered = false,
	) => edge((l + r) / 2, y, z, 0, r - l, covered);
	for (const a of [left + 6.35, right - 6.35]) {
		turret(work, a, front - 5.83, 0, a < 0 ? c.watch : 2, false);
		turret(work, a, back + 5.81, 0, 2, false);
	}
	const waist = (back + front) / 2 - 5;
	for (const sign of [-1, 1]) {
		const x = sign > 0 ? right : left;
		turret(work, x - sign * 5.94, waist, 0, 2, false);
		for (const [i, [a, z]] of (
			[
				[back + 10.1, waist - 4.25],
				[waist + 4.25, front - 10.1],
			] as const
		).entries()) {
			edge(
				x,
				0,
				(a + z) / 2,
				sign * rightAngle,
				z - a,
				sign < 0 ? i === 0 : i === 1,
			);
		}
	}
	const rearGate = -10;
	for (const [a, d] of [
		[left + 11, rearGate - 3],
		[rearGate + 3, right - 11],
	] as const)
		edge((a + d) / 2, 0, back, Math.PI, d - a, false);
	gate(work, b.here([rearGate, 0, back], Math.PI), false, false);
	frontWall(left + 11, entrance - 14, front, 0, style === "edo");
	frontWall(entrance - 14, entrance - 3, front, 0);
	frontWall(entrance + 3, entrance + 10, front, 0);
	frontWall(entrance + 10, right - 11, front, 0, true);
	// Inner ward, including the parapets overlooking the stone stair.
	for (const corner of [-1, 1]) {
		turret(work, -side + 4.47, corner * (lip - 4.3), rise, 2, false, true);
		turret(work, east - 4.47, corner * (lip - 4.3), rise, 2, false, true);
	}
	edge(-side, rise, 0, -rightAngle, 2 * lip - 14.8, false);
	edge(east, rise, 0, rightAngle, 2 * lip - 14.8, false);
	edge((east - side) / 2, rise, -lip, Math.PI, east + side - 16.2, false);
	const opening = 2.99;
	frontWall(-side + 8.04, stair - opening, lip, rise, false);
	frontWall(stair + opening, east - 8.04, lip, rise);
	// Service entrance to the keep, separated from the formal forecourt.
	const cross = lip - 8;
	edge(side, rise, -lip * 0.5, rightAngle, lip, style === "edo");
	edge(side, rise, (cross - 3) / 2, rightAngle, cross - 3, false);
	edge(side, rise, lip - 2.49, rightAngle, 5, false);
	gate(work, b.here([side, rise, cross], rightAngle), false, false);
}

/** Stone bands at the edges and broken joints in the middle of the walk. */
export function paving(b: Builder, width: number, length: number) {
	b.box(-width / 2, width / 2, 0.015, 0.031, -length, 0, iron);
	const n = Math.ceil(length / 0.88),
		half = width / 2;
	for (const side of [-1, 1]) {
		const x = side * (half + 0.12);
		b.box(x - 0.11, x + 0.11, 0.012, 0.064, -length, 0, cut);
	}
	for (let j = 0; j < n; j++) {
		const z = (-length * j) / n;
		const count = j % 2 ? 4 : 5;
		for (let k = 0; k < count; k++) {
			const x = -half + (width * k) / count,
				v = x + width / count - 0.028;
			const y = 0.047 + ((k + j) % 3) * 0.001;
			quad(
				b.out,
				b.f,
				[
					[x, y, z],
					[v, y, z],
					[v, y, z - length / n + 0.028],
					[x, y, z - length / n + 0.028],
				],
				{
					...cut,
					tint: toned(cut.tint, 0.88 + 0.021 * ((7 * k + 3 * j) % 11)),
					seed: (k + 7 * j) % 255,
				},
			);
		}
	}
}
