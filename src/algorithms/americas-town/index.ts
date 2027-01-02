/** Metres, north edge at z=0. The street, floor and builder read the same rectangles. */
import { deckOf } from "../bridge";
import { seeded } from "../limits";
import { randomOf } from "../random";
import { understood, type Asked } from "../values";
import type { P } from "../house/pieces";

const range = (means: string, usual: number, least: number, most: number) => ({
	means,
	usual,
	least,
	most,
});
export const controls = {
	ceren: {
		pathWidth: range("白い道の幅", 1.86, 1.51, 2.14),
		eave: range("軒の出", 0.7, 0.5, 0.8),
	},
	mexica: {
		canal: range("幹線の幅", 6, 4, 8),
		bedWidth: range("畑の幅", 5, 2, 8),
		ditch: range("畑の間の水路", 1.5, 1, 2),
	},
	ollantaytambo: {
		lane: range("路地の幅", 3.2, 2.6, 4),
		grade: range("水路の勾配", 0.01, 0.005, 0.02),
	},
};
export type Site = keyof typeof controls;
type Values = { [K in Site]: { site: K } & Asked<(typeof controls)[K]> }[Site];
export type Options = {
	[K in Site]: { site: K } & Partial<Asked<(typeof controls)[K]>>;
}[Site];
function settings({ site, ...rest }: Options): Values {
	switch (site) {
		case "ceren":
			return { site, ...understood(controls[site], rest) };
		case "mexica":
			return { site, ...understood(controls[site], rest) };
		case "ollantaytambo":
			return { site, ...understood(controls[site], rest) };
		default:
			throw new RangeError("site needs ceren, mexica or ollantaytambo");
	}
}
export type Rect = { x: number; z: number; w: number; d: number };
type Use = "home" | "kitchen" | "store" | "weaving" | "harvest" | "fishing";
type Fitting = {
	kind:
		| "loom"
		| "yarn"
		| "firewood"
		| "shelf"
		| "grains"
		| "net"
		| "paddles"
		| "seat"
		| "tools"
		| "vessels";
	x: number;
	width: number;
	depth: number;
};
export type Wing = Rect & {
	use: Use;
	fittings: Fitting[];
	turn: number;
	roof: "hip" | "round" | "flat" | "gable";
	height: number;
};
/** The same door offsets govern the openings, the worn ground and the planting. */
export function faceOf(wing: Wing) {
	const sin = Math.round(Math.sin(wing.turn)),
		cos = Math.round(Math.cos(wing.turn));
	const width = cos ? wing.w : wing.d,
		depth = cos ? wing.d : wing.w;
	const count = wing.roof !== "gable" ? 1 : width > 10 ? 3 : 2;
	const doors = Array.from(
		{ length: count },
		(_, i) => width * ((i + 0.5) / count - 0.5),
	);
	const at = (x: number, out: number): P => [
		wing.x + cos * x + sin * (depth / 2 + out),
		wing.z - sin * x + cos * (depth / 2 + out),
	];
	return { width, depth, doors, sin, cos, at };
}
export type Court = {
	id: number;
	x: number;
	z: number;
	y: number;
	entry: P;
	wings: Wing[];
	path: P[];
};
type Prop = {
	name: "metate" | "maizeBasket" | "acalli" | "urpu";
	x: number;
	y: number;
	z: number;
	turn: number;
};
type Floor = Rect & { y: number; slope: number };
export type Town = {
	values: Values;
	seed: number;
	courts: Court[];
	fields: Rect[];
	trees: { x: number; y: number; z: number; high: number; turn: number }[];
	props: Prop[];
	route: P[];
	floors: Floor[];
	solid: Rect[];
};
export const bank = 0.8,
	branch = 4,
	pier = -12,
	landing = 4.8;
const rect = (x: number, z: number, w: number, d: number) => ({ x, z, w, d });
function floor(
	t: Town,
	x: number,
	z: number,
	w: number,
	d: number,
	y = 0,
	slope = 0,
) {
	t.floors.push({ x, z, w, d, y, slope });
}
function garden(t: Town, x: number, z: number, y: number, path: P[]) {
	const c: Court = {
		id: t.courts.length,
		x,
		z,
		y,
		entry: path[0]!,
		wings: [],
		path,
	};
	t.courts.push(c);
	return c;
}
/** Keep the activities of one household together. In the highlands two wings have three doors. */
function furnishings(t: Town, c: Court, w: number, roof: Wing["roof"]) {
	const i = c.wings.length;
	const roll = randomOf(t.seed, 34, c.id);
	const swap = roll() < 0.5;
	const highland = roof === "gable";
	let use: Use;
	if (highland) {
		const northLoom = c.id === 2 || (c.id !== 0 && swap);
		use =
			i === 0 || i === 2
				? (i === 0) === northLoom
					? "weaving"
					: "store"
				: (i === 1) === swap
					? "home"
					: "kitchen";
	} else if (t.values.site === "mexica") {
		use =
			i === 0
				? c.id === 2 || c.id === 1
					? "fishing"
					: "home"
				: (i === 1) === swap
					? "kitchen"
					: c.id === 1 || c.id === 2
						? "home"
						: "store";
	} else {
		use =
			i === 2
				? "kitchen"
				: i === 3
					? c.wings.some((a) => a.use === "store")
						? "harvest"
						: "store"
					: (i === 0) === (c.id === 1 || swap)
						? "home"
						: c.id % 2 || roll() > 0.48
							? "store"
							: "harvest";
	}
	const fittings: Fitting[] = [];
	function fit(kind: Fitting["kind"], x: number, width: number, depth: number) {
		fittings.push({ kind, x, width, depth });
	}
	if (roof !== "round") {
		if (highland && w > 10) {
			fit(use === "weaving" ? "loom" : "grains", 1.86, 1.56, 0.65);
			fit(use === "weaving" ? "yarn" : "vessels", -1.86, 1.46, 0.62);
		} else if (use === "fishing") {
			fit("net", 1.85, 2, 0.56);
			fit("paddles", -1.66, 1.48, 0.57);
			fit("shelf", 4.02, 1.55, 0.64);
		} else {
			const x = highland ? 0 : w > 4 ? 1.52 : use === "kitchen" ? -1.12 : 1.15;
			fit(
				use === "kitchen"
					? "firewood"
					: use === "home"
						? "seat"
						: use === "store"
							? "grains"
							: "tools",
				x,
				highland || w > 4 ? 1.34 : 0.81,
				highland ? 0.44 : 0.49,
			);
			// The side wings have two doors. Use the southern end, clear of the gate approach.
			const kind = use === "home" ? "shelf" : "vessels";
			if (highland) fit(kind, (i === 1 ? -1 : 1) * (w / 2 - 0.75), 1.4, 0.59);
			else if (w > 4) fit(kind, -1.75, 1.53, 0.59);
		}
	}
	return { use, fittings };
}
function wing(
	t: Town,
	c: Court,
	dx: number,
	dz: number,
	w: number,
	d: number,
	quarter: number,
	roof: Wing["roof"],
	height: number,
) {
	const shape = rect(
		c.x + dx,
		c.z + dz,
		quarter % 2 ? d : w,
		quarter % 2 ? w : d,
	);
	const { use, fittings } = furnishings(t, c, w, roof);
	const building: Wing = {
		...shape,
		turn: (quarter * Math.PI) / 2,
		roof,
		height,
		use,
		fittings,
	};
	c.wings.push(building);
	t.solid.push(shape);
	const face = faceOf(building);
	for (const { x, width, depth } of fittings) {
		const [a, b] = face.at(x, depth / 2);
		t.solid.push(
			rect(a, b, face.cos ? width : depth, face.cos ? depth : width),
		);
	}
}
function prop(
	t: Town,
	name: Prop["name"],
	x: number,
	y: number,
	z: number,
	turn: number,
) {
	t.props.push({ name, x, y, z, turn });
	if (name !== "acalli")
		t.solid.push(rect(x, z, name === "metate" ? 0.82 : 0.48, 0.55));
}
function tree(t: Town, x: number, z: number, y: number, high: number) {
	t.trees.push({
		x,
		y,
		z,
		high,
		turn: randomOf(t.seed, x * 100, z * 100)() * 6.28,
	});
}
/** A cleared patch extends farther on the field side than on the path side. */
export function clearing(c: Court) {
	return rect(c.x + Math.sign(c.x) * 1.5, c.z + 0.01, 14, 15.68);
}
export function milling(c: Court) {
	return rect(
		c.x - 1.88,
		c.z + (c.wings[2]?.roof === "round" ? 2.35 : 2.8),
		0.94,
		0.72,
	);
}
function ceren(t: Town, width: number) {
	floor(t, 0, 30, width - 0.6, 59, 0.21);
	for (const s of [-1, 1]) {
		for (let row = 0; row < 3; row++) {
			const r = randomOf(t.seed, 10, s, row);
			const x = s * (10.5 + r()),
				z = 10 + 20 * row + (r() - 0.5) * 1.8;
			const c = garden(t, x, z, 0, [
				[0, z],
				[x, z],
			]);
			const round = s === -1 && row === 1;
			wing(t, c, 0, -5.4, 3.6 + r() * 0.34, 3.55, 0, "hip", 2.18 + r() * 0.36);
			wing(
				t,
				c,
				s * 5.85,
				0,
				3.5 + r() * 0.35,
				3.45,
				-s,
				"hip",
				2.15 + r() * 0.25,
			);
			wing(
				t,
				c,
				0,
				5.45,
				round ? 4.5 : 3.55,
				round ? 4.5 : 3.45,
				2,
				round ? "round" : "hip",
				2.17,
			);
			if (r() > 0.45) wing(t, c, s * 6.5, 5.9, 3.2, 3.1, 2, "hip", 2.1);
			// The raised path crosses both ditches. A short ramp joins it to the yard.
			const start = width / 2 + 0.55;
			floor(t, (s * start) / 2, z, start, 0.98, 0.21);
			floor(t, s * (start + 0.65), z, 1.3, 0.98, 0);
			floor(
				t,
				(s * (Math.abs(x) + start + 1.3)) / 2,
				z,
				Math.abs(x) - start - 1.3,
				1.18,
			);
			floor(t, x, z, 7, 7);
			prop(t, "maizeBasket", x + s * 3.28, 0, z + 1.97, r() * 3);
			prop(t, "metate", x - 0.95, 0, z + (round ? 2.36 : 2.85), 0.27);
			t.solid.push(milling(c));
			t.fields.push(
				rect(s * 24.8, z, 7 + r() * 1.5, 14 + r() * 3),
				rect(s * 5.6, z - 5, 4.1, 6.2),
			);
			tree(t, s * 5.5, z + 3.8, 0, 5 + r() * 3);
			tree(t, s * 16, z - 6, 0, 6 + r() * 3);
			for (let i = 0; i < 5; i++)
				tree(t, s * (31 + r() * 6), z + 4 * i - 8, -0.014, 5 + r() * 10);
		}
	}
	const home = t.courts[1]!;
	t.route = [[0, 57], ...home.path, [home.x, home.z + 1.5]];
}
function mexica(t: Town, canal: number, w: number, gap: number) {
	const deck = deckOf("plank", branch, 0);
	floor(t, 0, 18, 2 * deck.long, 2.65, bank + deck.at(0));
	for (const s of [-1, 1]) {
		floor(t, 15.95 * s, 15.95, 26.9, 3.1, bank);
		t.solid.push(rect(s * 16.21, 14.51, 3.6, 1.33));
		for (const k of [-1, 1])
			t.solid.push(rect(s * 16.21 + 1.72 * k, 15.93, 0.15, 0.15));
		floor(t, s * 6, 18, 6.8, 4.4, bank);
		for (let i = 0; i < 2; i++) {
			const r = randomOf(t.seed, 20, s, i);
			const x = s * (9.4 + i * 13.4),
				z = 8.3;
			const c = garden(t, x, z, bank, [
				[x, 16],
				[x, z],
			]);
			wing(
				t,
				c,
				0,
				-5.35,
				11.7,
				4,
				0,
				i === 1 ? "flat" : "hip",
				2.64 + r() * 0.65,
			);
			for (const side of [-1, 1])
				wing(
					t,
					c,
					side * 4.42,
					1.45,
					7.5,
					3.06,
					-side,
					r() > 0.45 ? "flat" : "hip",
					2.38 + r() * 0.36,
				);
			floor(t, x, 10.9, 5.25, 11.4, bank);
			tree(t, x - 1.6, z - 1.7, bank, 4 + r() * 2);
			t.solid.push(rect(x - 1.6, z - 1.7, 0.45, 0.45));
			prop(t, "maizeBasket", x + 1.83, bank, z + 0.33, r() * 2);
		}
		for (const x of [18.6, 26.8]) {
			tree(t, s * x, 19.6, bank, 5 + randomOf(t.seed, s, x)() * 3);
			t.solid.push(rect(s * x, 19.6, 0.54, 0.54));
		}
	}
	for (const x of [-6.9, 6.7, 20.7]) t.solid.push(rect(x, 14.36, 2.64, 0.6));
	floor(t, 16, 18.94, 25.8, 3.48, bank);
	floor(t, -21.9, 18.94, 14.65, 3.48, bank);
	floor(t, pier, 17.46, 3.58, 0.88, bank);
	for (let i = 0; i < 4; i++)
		floor(t, pier, 17.9 + 0.16 + 0.32 * i, 3.58, 0.32, bank - 0.16 * (i + 1));
	prop(t, "acalli", pier, -0.14, 21.63, Math.PI / 2);
	for (const x of [-8.15, 9.25, 14.8]) t.solid.push(rect(x, 20.09, 1.62, 0.89));
	for (let i = 0; i < 3; i++)
		prop(t, "maizeBasket", -15.35 - 0.68 * i, bank, 18.8 + 0.4 * (i % 2), i);
	const count = Math.floor((60 + gap) / (w + gap)),
		length = Math.min(30, 37 - canal);
	for (let i = 0; i < count; i++) {
		const x = (i - (count - 1) / 2) * (w + gap);
		t.fields.push(rect(x, 22 + canal + length / 2, w, length));
		if (i % 2 === 0)
			tree(
				t,
				x - w / 2 + 0.28,
				23 + canal,
				0.39,
				3.7 + randomOf(t.seed, i)() * 2,
			);
	}
	t.route = [
		...t.courts[3]!.path.toReversed(),
		[5, 18],
		[-5, 18],
		[-8, 16],
		[pier, 16],
		[pier, 18.95],
	];
}
export function level(z: number, grade: number) {
	return (30 - z) * grade;
}
function inca(t: Town, lane: number, grade: number) {
	const edge = lane / 2;
	floor(t, -0.175, 30, lane - 0.35 - 0.6, 53, 0, grade);
	for (const s of [-1, 1])
		for (let i = 0; i < 2; i++) {
			const top = 8 + 22 * i,
				gate = top + 4.85,
				z = top + 11,
				x = s * (edge + 12.5),
				y = level(gate, grade);
			const turn = s * (edge + 3.3);
			const c = garden(t, x, z, y, [
				[0, gate],
				[turn, gate],
				[turn, top + 6.25],
				[s * (edge + 6.25), top + 6.25],
				[s * (edge + 6.25), top + 7.3],
				[s * (edge + 7.8), top + 8.75],
				[s * (edge + 7.8), z],
				[x, z],
			]);
			for (const k of [-1, 1]) {
				wing(t, c, 0, k * 7.9, 11.2, 5, k < 0 ? 0 : 2, "gable", 2.76);
				wing(t, c, k * 9.4, 0, 8.2, 5, -k, "gable", 2.65);
			}
			floor(t, x, z, 23.2, 20.2, y);
			for (const k of [-1, 1])
				t.solid.push(rect(x + 4.92 * k, z - 5.15, 1.3, 0.48));
			t.solid.push(rect(x + s * 4.96, z + 5.12, 1.16, 0.47));
			floor(t, s * (edge + 0.3), gate, 2.3, 0.54, y);
			const r = randomOf(t.seed, 30, s, i);
			for (let j = 0; j < 3; j++)
				prop(
					t,
					"urpu",
					x + s * (j === 0 ? 4.57 : j === 1 ? 5.23 : 4.84),
					y - 0.083,
					z + (j === 2 ? 3.788 : 4.413) - r() * 0.119,
					r() * 6,
				);
		}
	t.route = [[0, 55], ...t.courts[2]!.path];
}
export function americasTown(options: Options, seed = 41): Town {
	seeded(seed);
	const values = settings(options);
	const t: Town = {
		values,
		seed,
		courts: [],
		trees: [],
		fields: [],
		props: [],
		route: [],
		floors: [],
		solid: [],
	};
	switch (values.site) {
		case "ceren":
			ceren(t, values.pathWidth);
			break;
		case "mexica":
			mexica(t, values.canal, values.bedWidth, values.ditch);
			break;
		case "ollantaytambo":
			inca(t, values.lane, values.grade);
	}
	// Thickets behind the far plots conceal the boundary of the walkable district.
	const r = randomOf(seed, 677);
	for (let i = 0; i < 38; i++) {
		const s = i % 2 === 0 ? -1 : 1;
		if (values.site === "ollantaytambo")
			tree(t, s * (30 + r() * 9), 9 + r() * 42, -0.32, 5 + r() * 7);
		else if (values.site === "mexica")
			tree(t, s * (4 + r() * 42), -7 - r() * 12, 0.8, 4 + r() * 8);
		else
			tree(
				t,
				s * (2 + r() * 35),
				i % 4 < 2 ? -9 - r() * 14 : 70 + r() * 12,
				0,
				5 + r() * 11,
			);
	}
	return t;
}
const inside = (r: Rect, x: number, z: number, pad = 0) =>
	Math.abs(x - r.x) <= r.w / 2 + pad + 1e-7 &&
	Math.abs(z - r.z) <= r.d / 2 + pad + 1e-7;
export function americasFloor(t: Town, x: number, z: number) {
	if (t.solid.some((r) => inside(r, x, z, 0.3))) return;
	const v = t.values;
	if (
		v.site === "ceren" &&
		t.courts.some((c) => x * c.x > 0 && Math.abs(z - c.z) <= 0.49)
	) {
		const u = Math.abs(x) - v.pathWidth / 2 - 0.55;
		if (u > 0 && u < 1.3) return 0.232 * (1 - u / 1.3);
	}
	const f = t.floors.find((r) => inside(r, x, z));
	if (!f) return;
	if (v.site === "ceren" && f.y > 0)
		return 0.21 + 0.022 * Math.min(1, (Math.abs(x) * 2) / v.pathWidth);
	return f.y + (f.z - z) * f.slope;
}
