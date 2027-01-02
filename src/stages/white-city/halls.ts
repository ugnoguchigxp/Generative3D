/** The halls round the court of honour, each after photographs of 1893, in the sizes of ./plan.ts. */
import { BufferAttribute, BufferGeometry } from "three";
import {
	bay,
	type Frame,
	frame,
	frontsOf,
	hipped,
	type Hole,
	joined,
	type Kit,
	part,
	Stuff,
	type V3,
	within,
} from "./kit";
import {
	administration,
	canals,
	CORNICE,
	halls,
	peristyle,
	type Rect,
	type Spot,
} from "./plan";

const { PI, cos, sin } = Math;
const SHADE = "#cfc8b9";
const GILT = "#b89a5c";
const SLATE = "#6b706d";
const GLASS = "#6d7674";
/** Pennants, in the colours of all lands, as they had faded by the summer. */
const CLOTHS = ["#8f5a52", "#56627a", "#b3a27c", "#c9c3b6", "#69796a"];

const inset = ([x0, z0, x1, z1]: Rect, by: number): Rect => [
	x0 + by,
	z0 + by,
	x1 - by,
	z1 - by,
];
/** Numbers evenly from one to the other, both of them too. */
const spread = (from: number, to: number, many: number) =>
	Array.from({ length: many }, (_, i) =>
		many < 2 ? (from + to) / 2 : from + ((to - from) * i) / (many - 1),
	);

function createHallTools(kit: Kit) {
	const { put, string } = kit;
	let flags = 0;
	function flag(f: Frame, x: number, y: number, z: number, high = 9) {
		put("pole", f, [x, y, z], [high, high, high], { tint: "#b9ad95" });
		put("cloth", f, [x, y + high * 0.86, z], [high * 0.42, high * 0.2, 1], {
			stuff: Stuff.cloth,
			// (The wind comes over the lake.)
			yaw: PI * 0.62 - f.yaw,
			tint: CLOTHS[flags++ % CLOTHS.length]!,
		});
	}
	const statue = (
		f: Frame,
		x: number,
		y: number,
		z: number,
		high = 4.2,
		tint?: string,
	) =>
		put("figure", f, [x, y, z], high, {
			yaw: 0.4 * sin(x * 3 + z),
			...(tint && { tint }),
		});
	/** Three of them, the one in the middle higher. */
	function group(f: Frame, x: number, y: number, z: number, high = 5) {
		put("box", f, [x, y, z], [high * 0.8, high * 0.16, high * 0.5]);
		for (const [dx, h] of [
			[-0.26, 0.72],
			[0, 1],
			[0.26, 0.72],
		] as const)
			statue(f, x + dx * high, y + high * 0.16, z, high * h);
	}
	/** Along the top of a front, from a to b: the frieze, the cornice and the balustrade on it, with a string of lamps. */
	function cornice(
		f: Frame,
		a: number,
		b: number,
		y = CORNICE,
		{ out = 0.9, rail = 1.5, lit = true, z = 0 } = {},
	) {
		const [mid, long] = [(a + b) / 2, b - a];
		put("box", f, [mid, y - 3, z + 0.12 - 0.5], [long, 0.35, 1.3], {
			tint: SHADE,
		});
		put(
			"box",
			f,
			[mid, y - 1.1, z + out * 0.3 - 0.5],
			[long + out * 0.6, 0.5, 1 + out * 0.6],
		);
		put(
			"box",
			f,
			[mid, y - 0.6, z + out / 2 - 0.5],
			[long + out * 2, 0.6, 1 + out],
		);
		if (rail)
			put("box", f, [mid, y, z - 0.35], [long, rail, 0.5], {
				stuff: Stuff.rail,
				each: 0.55,
			});
		for (const up of lit ? (rail ? [-0.2, rail + 0.1] : [-0.2]) : [])
			string(
				f,
				[a, b].map((x): V3 => [x, y + up, z + (up < 0 ? out + 0.1 : 0)]),
				0.8,
			);
	}
	/** So many alike side by side from a to b, made as wide as it takes; with half columns between them. */
	function row(
		f: Frame,
		[a, b]: Spot,
		many: number,
		name: string,
		wide: number,
		high: number,
		holes: readonly Hole[],
		{ z = 0, y = 0, column = 0, foot = 0, deep = 0.9 } = {},
	) {
		const each = (b - a) / many;
		for (let i = 0; i < many; i++)
			put(name, f, [a + (i + 0.5) * each, y, z], [each / wide, 1, 1], {}, () =>
				bay(wide, high, holes, deep),
			);
		if (column)
			for (let i = 0; i <= many; i++)
				put(
					"column",
					f,
					[a + i * each, y + foot, z + column * 0.55],
					[column, high - foot - 2.9, column],
				);
	}
	/** Lamps round an arch, and down to its foot. */
	const round = (
		f: Frame,
		x: number,
		w: number,
		foot: number,
		to: number,
		z = 0.4,
	) =>
		string(
			f,
			[
				[x - w / 2, foot, z],
				...Array.from({ length: 13 }, (_, i): V3 => {
					const a = PI - (i / 12) * PI;
					return [x + (w / 2) * cos(a), to + (w / 2) * sin(a), z];
				}),
				[x + w / 2, foot, z],
			],
			0.8,
		);
	const block = (
		[x0, z0, x1, z1]: Rect,
		high: number,
		y = 0,
		stuff: number = Stuff.plaster,
		tint?: string,
	) =>
		put(
			"box",
			frame((x0 + x1) / 2, (z0 + z1) / 2, 0, y),
			[0, 0, 0],
			[x1 - x0, high, z1 - z0],
			{
				stuff,
				...(tint && { tint }),
			},
		);
	const roof = (
		name: string,
		rect: Rect,
		line: readonly Spot[],
		stuff: number = Stuff.roof,
		tint = GLASS,
	) => kit.once(`${name}-roof`, () => hipped(rect, line, stuff), { tint });
	/** A round or eight-sided drum with a dome on it, and a lantern on that. */
	function cupola(
		f: Frame,
		[x, y, z]: V3,
		r: number,
		{
			drum = r * 0.6,
			high = r * 0.8,
			stuff = Stuff.gold as number,
			tint = GILT,
			top = true,
			lit = true,
		} = {},
	) {
		put("drum", f, [x, y, z], [r, drum, r]);
		put("drum", f, [x, y + drum - 0.5, z], [r * 1.07, 0.5, r * 1.07]);
		put("dome", f, [x, y + drum, z], [r * 0.96, high, r * 0.96], {
			stuff,
			tint,
			each: 16,
		});
		if (top) {
			put(
				"drum",
				f,
				[x, y + drum + high * 0.97, z],
				[r * 0.16, r * 0.3, r * 0.16],
			);
			put(
				"spire",
				f,
				[x, y + drum + high * 0.97 + r * 0.3, z],
				[r * 0.2, r * 0.45, r * 0.2],
				{ stuff, tint },
			);
		}
		if (!lit) return;
		const ring = (up: number, far: number): V3[] =>
			Array.from({ length: 25 }, (_, i): V3 => {
				const a = (i / 24) * 2 * PI;
				return [x + far * cos(a), up, z + far * sin(a)];
			});
		string(f, ring(y + drum + 0.1, r * 1.08), 0.8);
		for (let i = 0; i < 8; i++) {
			const a = (i / 8) * 2 * PI + 0.2;
			string(
				f,
				Array.from({ length: 7 }, (_, k): V3 => {
					const e = (k / 6) * PI * 0.47;
					return [
						x + r * cos(e) * cos(a),
						y + drum + high * sin(e) + 0.1,
						z + r * cos(e) * sin(a),
					];
				}),
				0.9,
			);
		}
	}
	/** An open belfry of columns with what is on it, on a square foot. */
	function belfry(
		f: Frame,
		x: number,
		y: number,
		z: number,
		w: number,
		high: number,
	) {
		for (const a of [-1, 1])
			for (const b of [-1, 1])
				put(
					"column",
					f,
					[x + a * w * 0.38, y, z + b * w * 0.38],
					[w * 0.09, high, w * 0.09],
				);
		put("box", f, [x, y, z], [w * 0.5, high, w * 0.5], { tint: "#a59f93" });
		put("box", f, [x, y + high, z], [w, 1, w]);
	}
	return {
		kit,
		put,
		string,
		flag,
		statue,
		group,
		cornice,
		row,
		round,
		block,
		roof,
		cupola,
		belfry,
	};
}
type HallTools = ReturnType<typeof createHallTools>;

export function buildHalls(kit: Kit) {
	const t = createHallTools(kit);
	buildAdministration(t);
	buildManufactures(t);
	buildAgriculture(t);
	buildMachinery(t);
	buildElectricity(t);
	buildMines(t);
	buildStationAndEnds(t);
	buildPeristyle(t);
	buildSouthColonnade(t);
}

// ---- The Administration Building, by Richard Morris Hunt.
function buildAdministration({
	kit,
	put,
	string,
	flag,
	statue,
	group,
	cornice,
	row,
	round,
	block,
	cupola,
}: HallTools) {
	const { at, wide, pavilion } = administration;
	const off = (wide - pavilion) / 2;
	const middle = frame(...at);
	for (let k = 0; k < 4; k++) {
		const f = within(middle, [0, 0, 0], (k * PI) / 2);
		const own = within(f, [off, 0, off]);
		const [px, pz] = [own.x, own.z];
		block([px - 11.7, pz - 11.7, px + 11.7, pz + 11.7], CORNICE - 0.2);
		for (let n = 0; n < 4; n++) {
			const g = within(frame(px, pz), [0, 0, 0], (n * PI) / 2);
			const face = within(g, [0, 0, pavilion / 2]);
			row(
				face,
				[-11, 11],
				3,
				"administration",
				7.4,
				CORNICE,
				[
					{ w: 1.6, from: 1, to: 2.6 },
					{ w: 4.2, from: 5.4, to: 11, arch: true },
				],
				{ column: 0.55, foot: 4.4 },
			);
			put("box", face, [0, 0, -0.2], [pavilion + 0.8, 4.2, 1.6], {
				tint: SHADE,
			});
			for (const g of [-1, 1])
				put("box", face, [g * 11.9, 0, -0.75], [1.9, CORNICE, 1.9]);
			cornice(face, -pavilion / 2, pavilion / 2);
		}
		for (const [a, b] of [
			[-1, 1],
			[1, 1],
			[1, -1],
		] as const)
			group(own, a * 10.4, CORNICE + 1, b * 10.4, 5.4);
		flag(own, 0, CORNICE, 0, 13);
		// The way in between two pavilions, under its great arch.
		const door = within(f, [0, 0, 31]);
		put("administration-door", door, [0, 0, 0], 1, {}, () =>
			bay(29, CORNICE + 1, [{ w: 11.6, from: 0, to: 8.4, arch: true }], 3),
		);
		round(door, 0, 12.2, 0.4, 8.4, 0.7);
		for (const x of [-9.4, -7.6, 7.6, 9.4])
			put("column", door, [x, 0.6, 1], [0.75, 14.4, 0.75]);
		cornice(door, -14.5, 14.5, CORNICE + 1, { out: 1.4 });
		for (const x of [-11, 11]) group(door, x, 0, 3.6, 6);
		for (const x of [-8.5, 8.5]) statue(door, x, CORNICE + 1.6, 0.6, 4.6);
		// The open colonnade over it, with a round stair under a dome of its own at each corner.
		const loggia = within(f, [0, 0, 22.5]);
		put("box", loggia, [0, 19.4, -3], [37, 3.6, 6]);
		for (const x of spread(-13.4, 13.4, 8))
			put("column", loggia, [x, 23, -1.6], [0.82, 12.6, 0.82]);
		for (const x of [-16.4, 16.4]) {
			put("box", loggia, [x, 19.4, -2.4], [4.2, 17, 4.8]);
			statue(loggia, x, 41, -2, 5.4);
		}
		cornice(loggia, -18.5, 18.5, 39.4, { out: 1.3, rail: 1.6 });
		put("box", loggia, [0, 35.6, -3], [37, 3.4, 6.4]);
		for (const x of spread(-14, 14, 9))
			put("spire", loggia, [x, 40.8, -0.6], [0.35, 2.6, 0.35], {
				stuff: Stuff.gold,
				tint: GILT,
			});
		const stair = within(f, [18.6, 0, 18.6]);
		put("drum", stair, [0, 19.4, 0], [5.3, 20, 5.3]);
		cupola(stair, [0, 39.4, 0], 4.6, {
			drum: 2,
			high: 3.8,
			top: false,
			lit: false,
		});
		for (const [a, b] of [
			[4.6, 0],
			[0, 4.6],
		] as const)
			statue(stair, a, 41, b, 5.6);
	}
	block([at[0] - 27.8, at[1] - 27.8, at[0] + 27.8, at[1] + 27.8], 19.6);
	put("eight", middle, [0, 19.4, 0], [19.4, 20, 19.4], { tint: "#88746a" });
	// The drum and the great dome, eight-sided, and ribbed.
	const wall = 20.6 / cos(PI / 8);
	put("eight", middle, [0, 39.6, 0], [wall + 0.7, 2.6, wall + 0.7]);
	put("eight", middle, [0, 42, 0], [wall, 12, wall]);
	put("eight", middle, [0, 52.6, 0], [wall + 0.8, 1.6, wall + 0.8]);
	kit.once("great-dome", () => ribbed(20.4, 54.2, administration.high - 1.6), {
		tint: GILT,
		stuff: Stuff.gold,
	});
	for (let k = 0; k < 8; k++) {
		const f = within(middle, [0, 0, 0], (k * PI) / 4);
		for (const x of spread(-5.4, 5.4, 3))
			put("drum", within(f, [x, 47.4, 20.5]), [0, 0, 0], [1.25, 0.24, 1.25], {
				tips: -PI / 2,
				stuff: Stuff.plain,
				tint: "#5b5148",
			});
		for (const x of spread(-7, 7, 5))
			put(
				"spire",
				within(f, [x * 0.42, administration.high - 1.7, 6.2]),
				[0, 0, 0],
				[0.5, 2.6, 0.5],
				{ stuff: Stuff.gold, tint: GILT },
			);
		string(
			f,
			[
				[-8.6, 54.4, 21.4],
				[8.6, 54.4, 21.4],
			],
			0.6,
		);
		string(
			f,
			[
				[-8.6, 42.2, 21.6],
				[8.6, 42.2, 21.6],
			],
			0.6,
		);
		string(
			f,
			[
				[-2.6, administration.high - 1, 6.4],
				[2.6, administration.high - 1, 6.4],
			],
			0.5,
		);
		for (const x of [-1, -1 / 3, 1 / 3])
			string(
				f,
				Array.from({ length: 11 }, (_, i): V3 => {
					const [r, y] = profile(i / 10, 20.4, 54.2, administration.high - 1.6);
					return [x * r * Math.tan(PI / 8), y, r + 0.7];
				}),
				0.6,
			);
	}
}

// ---- Manufactures and Liberal Arts, by George B. Post: the largest hall on earth.
function buildManufactures({
	put,
	string,
	flag,
	statue,
	group,
	cornice,
	row,
	round,
	block,
	roof,
}: HallTools) {
	const all = halls.manufactures;
	block(inset(all, 1), CORNICE - 0.1);
	for (const { f, long } of Object.values(frontsOf(all))) {
		const end = long / 2;
		const holes: Hole[] = [
			{ w: 4.9, from: 0, to: 6, dark: true },
			{ w: 5.1, from: 7.6, to: 11.8, arch: true },
		];
		const many = Math.round((end - 37) / 7.62);
		for (const g of [-1, 1]) {
			const [a, b] = [g * 18, g * (end - 19)].toSorted((p, q) => p - q) as [
				number,
				number,
			];
			row(f, [a, b], many, "manufactures", 7.62, CORNICE, holes);
			cornice(f, a, b);
			string(
				f,
				[
					[a, 7, 0.4],
					[b, 7, 0.4],
				],
				1.3,
			);
			for (let x = a + 15; x < b; x += 30.5) flag(f, x, CORNICE, -0.4, 10);
			// A corner, an arch to either side.
			const corner = within(f, [g * (end - 9), 0, 1.8]);
			put("manufactures-corner", corner, [0, 0, 0], 1, {}, () =>
				bay(20.5, 28, [{ w: 9, from: 0, to: 14.4, arch: true }], 3),
			);
			round(corner, 0, 9.6, 0.4, 14.4, 0.4);
			for (const x of [-7.6, 7.6]) {
				put("column", corner, [x, 0.4, 0.9], [0.95, 20.4, 0.95]);
				statue(corner, x, 22.6, 0.9, 4.2);
			}
			cornice(corner, -10.2, 10.2, 22.6, { rail: 0 });
			cornice(corner, -10.2, 10.2, 28.6);
			flag(corner, -9, 29, -1, 12);
		}
		// The great way in, as a triumphal arch.
		const gate = within(f, [0, 0, 3]);
		put("manufactures-gate", gate, [0, 0, 0], 1, {}, () =>
			bay(
				36,
				36,
				[
					{ w: 12.2, from: 0, to: 18.4, arch: true },
					{ x: -12.6, w: 4.4, from: 0, to: 8, arch: true, dark: true },
					{ x: 12.6, w: 4.4, from: 0, to: 8, arch: true, dark: true },
				],
				3.9,
			),
		);
		round(gate, 0, 13, 0.4, 18.4, 0.5);
		for (const x of [-16.4, -8.8, 8.8, 16.4]) {
			put("column", gate, [x, 1.6, 1.3], [1.15, 23.4, 1.15]);
			statue(gate, x, 28, 1.4, 5);
		}
		cornice(gate, -18, 18, 28, { out: 1.6, rail: 0 });
		cornice(gate, -18, 18, 37, { out: 1.4 });
		for (const x of [-15, 15]) {
			group(gate, x, 38, -2, 5.5);
			flag(gate, x, 38, -4, 14);
		}
		put("box", gate, [0, 0, -14], [36, 36, 12]);
	}
	for (const a of [0, 2])
		for (const b of [1, 3]) {
			const [x, z] = [
				all[a]! + (a ? -10.5 : 10.5),
				all[b]! + (b > 1 ? -10.5 : 10.5),
			];
			block([x - 9, z - 9, x + 9, z + 9], 28);
		}
	// A lower roof goes all round; out of the middle rises the great arched one of iron and glass.
	roof("manufactures-low", all, [
		[14, CORNICE - 0.2],
		[14, 25],
		[30, 33.5],
		[45, 25.6],
		[58, 25.6],
	]);
	roof("manufactures-high", all, [
		[56, 24],
		[56, 33],
		...Array.from({ length: 11 }, (_, i): Spot => {
			const a = ((i + 1) / 11) * PI * 0.5;
			return [56 + 48 * (1 - cos(a)), 33 + 34 * sin(a) ** 0.92];
		}),
		[104, 70.5],
		[108, 71.4],
	]);
}

// ---- Agriculture, by McKim, Mead and White.
function buildAgriculture({
	put,
	string,
	flag,
	statue,
	group,
	cornice,
	row,
	block,
	roof,
	cupola,
}: HallTools) {
	const all = halls.agriculture;
	block(inset(all, 1.2), CORNICE + 1.2);
	const three: Hole[] = [
		{ w: 5.4, from: 1.2, to: 4.6, dark: true },
		{ w: 5.8, from: 6.4, to: 10.6, arch: true },
		{ x: -4.1, w: 1.3, from: 6.4, to: 9.8 },
		{ x: 4.1, w: 1.3, from: 6.4, to: 9.8 },
	];
	for (const [name, { f, long }] of Object.entries(frontsOf(all))) {
		const [end, main] = [long / 2, name === "north" || name === "south"];
		for (const g of [-1, 1]) {
			const [a, b] = [g * 14, g * (end - 21)].toSorted((p, q) => p - q) as [
				number,
				number,
			];
			const many = Math.round((b - a) / 11);
			row(f, [a, b], many, "agriculture", 11, CORNICE + 1.4, three, {
				column: 0.95,
				foot: 0.6,
			});
			cornice(f, a, b, CORNICE + 1.4, { out: 1.6 });
			for (const x of spread(a, b, many + 1))
				statue(f, x, CORNICE + 2.6, 0.3, 4);
			for (const x of spread(a + 11, b - 11, 4))
				flag(f, x, CORNICE + 1, -3, 11);
			const corner = within(f, [g * (end - 9.8), 0, 1.6]);
			row(corner, [-10, 10], 1, "agriculture-corner", 20, CORNICE + 3, [
				{ w: 6, from: 0, to: 9, arch: true },
				{ x: -6.6, w: 2, from: 6, to: 10 },
				{ x: 6.6, w: 2, from: 6, to: 10 },
			]);
			for (const x of [-9, -4.4, 4.4, 9])
				put("column", corner, [x, 0.6, 1.1], [0.95, 16, 0.95]);
			cornice(corner, -10.4, 10.4, CORNICE + 3, { out: 1.7 });
			put("gable", corner, [0, CORNICE + 3.4, 0.2], [13, 3.4, 2]);
		}
		// The way in: a temple's front.
		const porch = within(f, [0, 0, main ? 8 : 4]);
		for (const x of spread(-12, 12, 8))
			put("column", porch, [x, 1.2, -1.2], [0.98, 15.2, 0.98]);
		put("box", porch, [0, 0, -5], [29, 1.2, 11], { tint: SHADE });
		put("box", porch, [0, 16.4, -5.4], [27.6, 3, 10.4]);
		cornice(porch, -13.8, 13.8, 20.2, { out: 1.4, rail: 0 });
		put("gable", porch, [0, 20.2, -5], [29.6, 6.2, 11.4]);
		string(
			porch,
			[
				[-14.6, 20.6, 1.2],
				[0, 26.6, 1.2],
				[14.6, 20.6, 1.2],
			],
			0.8,
		);
		put("box", porch, [0, 1.2, -9], [27, 15.4, 0.6], {
			stuff: Stuff.plain,
			tint: "#776e66",
		});
		for (const x of [-13, 0, 13]) group(porch, x, x ? 20.4 : 26, -0.8, 4.4);
	}
	for (const a of [0, 2])
		for (const b of [1, 3]) {
			const [x, z] = [
				all[a]! + (a ? -9.6 : 9.6),
				all[b]! + (b > 1 ? -9.6 : 9.6),
			];
			block([x - 9.4, z - 9.4, x + 9.4, z + 9.4], CORNICE + 2.8);
			cupola(frame(x, z), [0, CORNICE + 3, 0], 7.4, {
				drum: 3,
				high: 3.6,
				stuff: Stuff.slate,
				tint: "#a09f95",
				top: false,
			});
			put("dome", frame(x, z), [0, CORNICE + 11.4, 0], [1.7, 1.7, 1.7], {
				stuff: Stuff.gold,
				tint: GILT,
			});
			for (let k = 0; k < 4; k++)
				statue(frame(x, z, (k * PI) / 2), 0, CORNICE + 9, 1.5, 3.4);
		}
	// Behind the porch the great dome, with Diana on it, who came from Madison Square Garden.
	const rotunda = frame(all[2] - 25, (all[1] + all[3]) / 2);
	put("box", rotunda, [0, 18, 0], [36, 5, 36]);
	cupola(rotunda, [0, 23, 0], 15.4, {
		drum: 6.4,
		high: 11,
		stuff: Stuff.slate,
		tint: "#b3b09a",
		top: false,
	});
	put("drum", rotunda, [0, 39.6, 0], [2.2, 1.6, 2.2]);
	statue(rotunda, 0, 41, 0, 5, "#c9a95f");
	const nave: Rect = [all[0] + 18, -207, all[2] - 44, -162];
	for (const [name, r] of [
		["agriculture-nave", nave],
		["agriculture-aisle", [all[0] + 62, all[1] + 20, all[2] - 62, all[3] - 20]],
	] as const)
		roof(name, r as Rect, [
			[0, CORNICE],
			[0, 25],
			[2, 25.6],
			[(name.endsWith("nave") ? 45 : 28.4) / 2, 34],
		]);
	roof(
		"agriculture-low",
		all,
		[
			[3, CORNICE + 1],
			[16, 23],
			[60, 24],
		],
		Stuff.slate,
		SLATE,
	);
}

/** Two floors of open walks, one over the other, with corners under domes: Machinery Hall. */
function buildMachinery({
	put,
	string,
	statue,
	cornice,
	row,
	block,
	roof,
	cupola,
	belfry,
}: HallTools) {
	const all = halls.machinery;
	block(inset(all, 5), CORNICE - 0.4, 0, Stuff.plaster, "#b9b1a4");
	const { north, east, south } = frontsOf(all);
	for (const { f, long } of [north, east, south]) {
		const end = long / 2;
		for (const g of [-1, 1]) {
			const [a, b] = [g * 17, g * (end - 19)].toSorted((p, q) => p - q) as [
				number,
				number,
			];
			const many = Math.round((b - a) / 5.4);
			row(
				f,
				[a, b],
				many,
				"machinery",
				5.4,
				7.2,
				[{ w: 2.7, from: 0, to: 3.6, arch: true, dark: true }],
				{ deep: 1.2 },
			);
			put("box", f, [(a + b) / 2, 7.2, -2.4], [b - a, 0.7, 5.4]);
			for (const x of spread(a, b, many + 1))
				put("column", f, [x, 7.9, -0.6], [0.55, 7.6, 0.55]);
			put("box", f, [(a + b) / 2, 15.4, -2.4], [b - a, 2.6, 5]);
			cornice(f, a, b, CORNICE);
			string(
				f,
				[
					[a, 7.6, 0.4],
					[b, 7.6, 0.4],
				],
				1.1,
			);
			for (const x of spread(a + 9, b - 9, 6))
				statue(f, x, CORNICE + 1.4, -0.3, 3.8);
			const corner = within(f, [g * (end - 9), 0, 1.6]);
			row(
				corner,
				[-9.2, 9.2],
				3,
				"machinery-corner",
				6.1,
				CORNICE + 1.4,
				[
					{ w: 2.8, from: 0, to: 4.6, arch: true },
					{ w: 2.9, from: 8.4, to: 12.4 },
				],
				{ column: 0.62, foot: 7.6 },
			);
			cornice(corner, -9.6, 9.6, CORNICE + 1.4, { out: 1.3 });
		}
		// The way in, between two towers as on a church in Spain.
		const porch = within(f, [0, 0, 5]);
		put("machinery-porch", porch, [0, 0, -4], 1, {}, () =>
			bay(33, 25, [{ w: 12.6, from: 0, to: 13, arch: true }], 4),
		);
		cornice(porch, -16.5, 16.5, 25.6, { z: -4 });
		for (const a of spread(-PI * 0.42, PI * 0.42, 6))
			put(
				"column",
				porch,
				[9.4 * sin(a), 0.6, 8.6 * cos(a) - 4],
				[0.85, 14.2, 0.85],
			);
		put("drum", porch, [0, 14.8, -4], [10.6, 2.6, 9.8]);
		put("dome", porch, [0, 17.4, -4], [9, 4.4, 8.2], {
			stuff: Stuff.slate,
			tint: "#a09f95",
		});
		for (const g of [-1, 1]) {
			const tower = within(porch, [g * 14.2, 0, -8]);
			put("box", tower, [0, 0, 0], [8.6, 30, 8.6]);
			put("box", tower, [0, 29.4, 0], [9.6, 1, 9.6]);
			belfry(tower, 0, 30.4, 0, 8, 9);
			put("eight", tower, [0, 41, 0], [3.3, 1.4, 3.3]);
			belfry(tower, 0, 42.2, 0, 5, 5.4);
			put("spire", tower, [0, 48.6, 0], [2.4, 8.6, 2.4]);
			statue(tower, 0, 56.6, 0, 5);
			for (const [w, y] of [
				[4.9, 30],
				[4.1, 40.6],
				[2.7, 48.8],
			] as const)
				string(
					tower,
					[
						[-w, y, w],
						[w, y, w],
						[w, y, -w],
						[-w, y, -w],
						[-w, y, w],
					],
					0.6,
				);
			for (const x of [-4.4, 4.4])
				string(
					tower,
					[
						[x, CORNICE + 2, 4.5],
						[x, 30, 4.5],
					],
					0.8,
				);
		}
	}
	for (const x of [all[0] + 10.4, all[2] - 10.4])
		for (const z of [all[1] + 10.4, all[3] - 10.4]) {
			block([x - 9, z - 9, x + 9, z + 9], CORNICE + 1.2);
			cupola(frame(x, z), [0, CORNICE + 1.4, 0], 7.6, {
				drum: 4.4,
				high: 6.6,
				stuff: Stuff.slate,
				tint: "#a09f95",
			});
		}
	// Three arched roofs side by side, as over trains.
	for (const k of [-1, 0, 1]) {
		const x = (all[0] + all[2]) / 2 + k * 44;
		put(
			"vault",
			frame(x, (all[1] + all[3]) / 2, 0, 21),
			[0, 0, 0],
			[21.6, 14, all[3] - all[1] - 24],
			{ stuff: Stuff.roof, tint: GLASS },
		);
		block([x - 21.6, all[1] + 12, x + 21.6, all[3] - 12], 3.4, CORNICE - 0.4);
	}
	put(
		"vault",
		frame((all[0] + all[2]) / 2, -537, PI / 2, 21),
		[0, 0, 0],
		[15, 19, all[2] - all[0] - 26],
		{ stuff: Stuff.roof, tint: GLASS },
	);
	const more = halls.machineryAnnex;
	block(more, 13, 0, Stuff.windows);
	roof(
		"machinery-annex",
		more,
		[
			[0, 13],
			[4, 15],
			[70, 21],
		],
		Stuff.slate,
		SLATE,
	);
}

// ---- Electricity, by Van Brunt and Howe: ten towers, and Franklin under the arch.
function buildElectricity({
	put,
	string,
	flag,
	statue,
	cornice,
	row,
	round,
	block,
	roof,
	cupola,
	belfry,
}: HallTools) {
	const all = halls.electricity;
	block(inset(all, 1.2), CORNICE - 0.1);
	for (const [name, { f, long }] of Object.entries(frontsOf(all))) {
		const [end, main] = [long / 2, name === "south" || name === "north"];
		const half = main ? 16 : 9;
		for (const g of [-1, 1]) {
			const [a, b] = [g * half, g * (end - 9)].toSorted((p, q) => p - q) as [
				number,
				number,
			];
			const many = Math.round((b - a) / 7);
			row(
				f,
				[a, b],
				many,
				"electricity",
				7,
				CORNICE,
				[
					{ w: 3.6, from: 0, to: 7, dark: true },
					{ w: 4, from: 8.6, to: 11.4, arch: true },
				],
				{ column: 0.6, foot: 0.6 },
			);
			cornice(f, a, b);
			for (const x of spread(a + 7, b - 7, main ? 2 : 5))
				flag(f, x, CORNICE, -1, 8);
			const corner = within(f, [g * (end - 4.6), 0, 1]);
			row(corner, [-5, 5], 1, "electricity-corner", 10, CORNICE + 1.6, [
				{ w: 4, from: 8.6, to: 11.6, arch: true },
				{ w: 3.4, from: 0, to: 6, arch: true },
			]);
			cornice(corner, -5.2, 5.2, CORNICE + 1.6);
			if (main) continue;
			// (Those over the ways in at the long sides.)
			const tower = within(f, [g * 6.4, 0, -4]);
			put("box", tower, [0, 0, 0], [6.6, 29, 6.6]);
			belfry(tower, 0, 29, 0, 6, 8);
			cupola(tower, [0, 38, 0], 2.7, { drum: 1, high: 3 });
		}
		const gate = within(f, [0, 0, 2.4]);
		if (main) {
			put("electricity-gate", gate, [0, 0, 0], 1, {}, () =>
				bay(32, 31, [{ w: 17.6, from: 0, to: 14.6, arch: true }], 3.5),
			);
			round(gate, 0, 18.4, 0.4, 14.6, 0.5);
			for (const x of [-14, -11, 11, 14])
				put("column", gate, [x, 0.6, 1], [0.95, 17, 0.95]);
			cornice(gate, -16, 16, 26.2, { out: 1.4, rail: 0 });
			put("gable", gate, [0, 26.2, -4], [33.4, 6, 10]);
			string(
				gate,
				[
					[-16.4, 26.6, 1.3],
					[0, 32.6, 1.3],
					[16.4, 26.6, 1.3],
				],
				0.7,
			);
			put("box", gate, [0, 28, -9], [28, 12, 8]);
			cornice(gate, -14, 14, 40, { z: -5, out: 1 });
			put("box", gate, [0, 0, 0.6], [2.6, 3.4, 2.6]);
			statue(gate, 0, 3.4, 0.6, 5.4);
			put("box", gate, [0, 0, -13], [31, 28, 8]);
		} else
			put("electricity-side", gate, [0, 0, -1], 1, {}, () =>
				bay(20, 24, [{ w: 8, from: 0, to: 10, arch: true }], 2.5),
			);
	}
	for (const x of [all[0] + 5.6, all[2] - 5.6])
		for (const z of [all[1] + 5.6, all[3] - 5.6]) {
			const f = frame(x, z);
			put("box", f, [0, 0, 0], [8.8, CORNICE + 12, 8.8]);
			put("box", f, [0, CORNICE + 11.6, 0], [9.8, 0.9, 9.8]);
			belfry(f, 0, CORNICE + 12.4, 0, 7.6, 9);
			cupola(f, [0, CORNICE + 22.4, 0], 3.2, { drum: 1.4, high: 3.6 });
			for (const y of [CORNICE + 12, CORNICE + 22])
				string(
					f,
					[
						[-5, y, 5],
						[5, y, 5],
						[5, y, -5],
						[-5, y, -5],
						[-5, y, 5],
					],
					0.6,
				);
		}
	const mid = (all[1] + all[3]) / 2;
	roof(
		"electricity-nave",
		[all[0] + 14, mid - 17.5, all[2] - 14, mid + 17.5],
		[
			[0, CORNICE],
			[0, 27],
			[17.4, 35],
		],
	);
	const across = (all[0] + all[2]) / 2;
	roof(
		"electricity-across",
		[across - 17.5, all[1] + 10, across + 17.5, all[3] - 10],
		[
			[0, CORNICE],
			[0, 26],
			[17.4, 34],
		],
	);
	roof(
		"electricity-low",
		all,
		[
			[2, CORNICE],
			[36, 21],
		],
		Stuff.slate,
		SLATE,
	);
}

// ---- Mines and Mining, by Solon S. Beman.
function buildMines({
	put,
	flag,
	cornice,
	row,
	round,
	block,
	roof,
	cupola,
}: HallTools) {
	const all = halls.mines;
	block(inset(all, 1.6), CORNICE - 0.1);
	for (const { f, long } of Object.values(frontsOf(all))) {
		const end = long / 2;
		for (const g of [-1, 1]) {
			const [a, b] = [g * 10.6, g * (end - 20)].toSorted((p, q) => p - q) as [
				number,
				number,
			];
			row(
				f,
				[a, b],
				Math.max(2, Math.round((b - a) / 10.4)),
				"mines",
				10.4,
				CORNICE - 1,
				[
					{ w: 6.4, from: 0, to: 5.8, arch: true },
					{ x: -2.4, w: 2.4, from: 11, to: 14 },
					{ x: 2.4, w: 2.4, from: 11, to: 14 },
				],
				{ deep: 1.4 },
			);
			cornice(f, a, b, CORNICE - 0.6);
			const corner = within(f, [g * (end - 9.6), 0, 1.8]);
			row(corner, [-10, 10], 1, "mines-corner", 20, CORNICE + 2.6, [
				{ w: 7.4, from: 0, to: 9.4, arch: true },
				{ x: -7.4, w: 1.7, from: 4, to: 11 },
				{ x: 7.4, w: 1.7, from: 4, to: 11 },
			]);
			cornice(corner, -10.2, 10.2, CORNICE + 2.6, { out: 1.4 });
		}
		const gate = within(f, [0, 0, 2.6]);
		put("mines-gate", gate, [0, 0, 0], 1, {}, () =>
			bay(21, 27, [{ w: 9.8, from: 0, to: 16, arch: true }], 4),
		);
		put("box", gate, [0, 0, -9], [21, 27, 6]);
		round(gate, 0, 10.4, 0.4, 16, 0.4);
		cornice(gate, -10.5, 10.5, 27.6, { out: 1.4 });
		put("gable", gate, [0, 28, -2], [20, 4, 3]);
		for (const x of [-9, 9]) flag(gate, x, 28, -2, 11);
	}
	for (const x of [all[0] + 9, all[2] - 9])
		for (const z of [all[1] + 9, all[3] - 9]) {
			block([x - 9.4, z - 9.4, x + 9.4, z + 9.4], CORNICE + 2.4);
			cupola(frame(x, z), [0, CORNICE + 2.8, 0], 8, {
				drum: 2.6,
				high: 4.6,
				stuff: Stuff.slate,
				tint: "#a09f95",
			});
		}
	roof("mines", all, [
		[18, CORNICE - 0.2],
		[18, 23],
		[36, 27],
		[36, 30],
		[53, 34],
	]);
}

// ---- The station of the railways, and the halls at both ends of the peristyle.
function buildStationAndEnds({
	put,
	statue,
	cornice,
	row,
	block,
	roof,
}: HallTools) {
	const all = halls.station;
	block(inset(all, 1), CORNICE);
	const { east } = frontsOf(all);
	put("station", east.f, [0, 0, 2], 1, {}, () =>
		bay(
			62,
			25,
			[-19, 0, 19].map((x): Hole => ({
				x,
				w: 12.4,
				from: 0,
				to: 12,
				arch: true,
			})),
			2.9,
		),
	);
	cornice(east.f, -31, 31, 25.4, { z: 2, out: 1.6 });
	for (const x of [-28.4, -9.5, 9.5, 28.4]) {
		put("column", east.f, [x, 1, 3], [1.15, 18.4, 1.15]);
		statue(east.f, x, 26.6, 2, 4.4);
	}
	for (const [a, b] of [
		[-67, -31],
		[31, 67],
	] as const) {
		row(east.f, [a, b], 6, "palazzo", 5.6, CORNICE, palazzo, { z: 0 });
		cornice(east.f, a, b);
	}
	roof(
		"station",
		all,
		[
			[2, CORNICE],
			[6, 27],
			[30, 31],
		],
		Stuff.slate,
		SLATE,
	);
	for (const hall of [halls.musicHall, halls.casino]) {
		block(inset(hall, 1), CORNICE - 0.1);
		for (const { f, long } of Object.values(frontsOf(hall))) {
			const [end, many] = [long / 2, Math.round((long - 14) / 5.6)];
			row(f, [-end + 7, end - 7], many, "palazzo", 5.6, CORNICE, palazzo, {
				column: 0.5,
				foot: 6.2,
			});
			cornice(f, -end, end, CORNICE, { out: 1.3 });
			for (const g of [-1, 1]) {
				const corner = within(f, [g * (end - 3.4), 0, 1.2]);
				row(corner, [-3.6, 3.6], 1, "palazzo-corner", 7.2, CORNICE, palazzo);
			}
			for (const x of spread(-end + 1, end - 1, many))
				statue(f, x, CORNICE + 1.5, 0, 4);
		}
		roof(
			`palazzo-${hall[0]}`,
			hall,
			[
				[5, CORNICE],
				[5, 22],
				[20, 27],
			],
			Stuff.slate,
			SLATE,
		);
	}
}

// ---- The colonnade that shuts the south canal off, and the obelisk before it.
function buildSouthColonnade({ put, statue, group, cornice }: HallTools) {
	const [mid, x] = [(canals.from + canals.to) / 2, canals.south - 24];
	const f = frame(x, mid, PI / 2);
	for (const at of [...spread(-42, -11, 8), ...spread(11, 42, 8)])
		for (const z of [-3, 3]) put("column", f, [at, 5.4, z], [0.62, 9.6, 0.62]);
	for (const g of [-1, 1]) {
		put("box", f, [g * 26.5, 0, 0], [33, 5.4, 9]);
		put("box", f, [g * 26.5, 15, 0], [33, 2.4, 8.4]);
		cornice(f, g * 26.5 - 16.5, g * 26.5 + 16.5, CORNICE, { z: 4 });
		for (const at of spread(g * 26.5 - 15, g * 26.5 + 15, 5))
			statue(f, at, CORNICE + 1, 3.6, 3.6);
	}
	put("colonnade", f, [0, 0, 5], 1, {}, () =>
		bay(20, 23, [{ w: 8.4, from: 0, to: 11, arch: true, open: true }], 10),
	);
	cornice(f, -10, 10, 23.6, { z: 5, out: 1.4 });
	group(f, 0, 24, 2, 6);
	const stone = frame(canals.south + 9, mid);
	put("box", stone, [0, -4, 0], [7, 6.4, 7]);
	put("box", stone, [0, 2.4, 0], [3.4, 1.6, 3.4]);
	put("spire", stone, [0, 22, 0], [1.35, 2.2, 1.35]);
	put("obelisk", stone, [0, 4, 0], 1, {}, () => obelisk());
}

/** The colonnade between the court and the lake, and Columbus in his chariot on the arch over the water gate. */
function buildPeristyle({
	put,
	string,
	statue,
	group,
	cornice,
	round,
}: HallTools) {
	const { z, deep, arch, ends, columns } = peristyle;
	const f = frame(0, z);
	const each = columns / 4;
	for (const g of [-1, 1]) {
		const places = spread(g * (arch + 3), g * (ends - 2.4), each);
		const [a, b] = [g * arch, g * ends].toSorted((p, q) => p - q) as [
			number,
			number,
		];
		for (const out of [-1, 1]) {
			const side = within(f, [0, 0, (out * deep) / 2], out > 0 ? 0 : PI);
			for (const x of places) {
				put("column", side, [out * x, 0.5, -1.3], [0.82, 14.2, 0.82]);
				statue(side, out * x, CORNICE + 1.4, -0.4, 4.3);
				put("box", side, [out * x, CORNICE, -0.4], [1.5, 1.5, 1.5]);
			}
			const [from, to] = [out * a, out * b].toSorted((p, q) => p - q) as [
				number,
				number,
			];
			cornice(side, from, to, CORNICE, { out: 1.2 });
			string(
				side,
				[
					[from, 14.9, 0.2],
					[to, 14.9, 0.2],
				],
				0.9,
			);
		}
		put("box", f, [(a + b) / 2, 14.7, 0], [b - a, 3.2, deep - 0.6]);
		put("box", f, [(a + b) / 2, 0, 0], [b - a, 0.5, deep + 1.6], {
			tint: SHADE,
		});
	}
	for (const out of [0, PI]) {
		const face = within(f, [0, 0, 0], out);
		const front = within(face, [0, 0, 9.6]);
		put("peristyle-arch", front, [0, 0, 0], 1, {}, () =>
			bay(
				26,
				CORNICE + 2,
				[{ w: 9.4, from: 0, to: 11.4, arch: true, open: true }],
				9.6,
			),
		);
		round(front, 0, 10, 0.4, 11.4, 0.4);
		for (const x of [-11.4, -7.6, 7.6, 11.4]) {
			put("column", front, [x, 2.6, 1], [0.95, 13.6, 0.95]);
			put("box", front, [x, 0, 1], [2.7, 2.6, 2.4]);
			statue(front, x, CORNICE + 2.4, 0.8, 4.4);
		}
		for (const x of [-9.5, 9.5]) group(front, x, 0, 4.4, 7.4);
		cornice(front, -13, 13, CORNICE + 2, { out: 1.7, rail: 0 });
		cornice(within(face, [0, 0, 8]), -12, 12, 28.4, { rail: 0, out: 1.1 });
		put("box", within(face, [0, 0, 8]), [0, 22, 0.1], [12, 4, 0.3], {
			tint: SHADE,
		});
	}
	put("box", f, [0, CORNICE + 1.8, 0], [24, 8, 16]);
	for (const [i, w] of [20, 16.4, 13].entries())
		put("box", f, [0, 28.2 + i * 1.5, 0], [w, 1.6, w * 0.66]);
	// Four horses, two women who lead them, and a herald on either side; they come from the lake to the court.
	const team = within(f, [0, 32.6, 0], PI);
	for (const x of [-3.3, -1.1, 1.1, 3.3])
		put("beast", team, [x, 0, 1.6], [3, 3, 3.6]);
	for (const x of [-2.2, 2.2]) statue(team, x, 0, 3, 3.6);
	put("drum", team, [0, 0.5, -1.8], [1.4, 2, 1.6]);
	statue(team, 0, 1.6, -1.8, 5.2);
	for (const x of [-5.6, 5.6]) {
		put("beast", team, [x, 0, -1], [3, 3, 3.4]);
		statue(team, x, 2.2, -1.2, 3.2);
	}
}
const palazzo: readonly Hole[] = [
	{ w: 2.8, from: 0, to: 3.6, arch: true },
	{ w: 1.8, from: 7, to: 10 },
	{ w: 1.6, from: 11.6, to: 13.6 },
];
const obelisk = () => {
	const shape = new BufferGeometry();
	const [a, b, h] = [1.7, 1.1, 18];
	const at: number[] = [];
	const ring = (r: number, y: number): V3[] => [
		[-r, y, r],
		[r, y, r],
		[r, y, -r],
		[-r, y, -r],
	];
	const [low, high] = [ring(a, 0), ring(b, h)];
	for (let k = 0; k < 4; k++) {
		const n = (k + 1) % 4;
		for (const p of [low[k], low[n], high[n], low[k], high[n], high[k]])
			at.push(...p!);
	}
	shape.setAttribute("position", new BufferAttribute(Float32Array.from(at), 3));
	shape.computeVertexNormals();
	return part(shape, Stuff.stone);
};
/** How far out and how high the great dome is, so far up along it: steep at first, and flat where its crown sits. */
function profile(t: number, r: number, from: number, to: number): Spot {
	const a = t * PI * 0.405;
	return [r * cos(a) ** 0.86, from + ((to - from) * sin(a)) / sin(PI * 0.405)];
}
/** Eight sides that bend in as they go up, a broad rib on each edge and two on each side between. */
function ribbed(r: number, from: number, to: number) {
	const steps = 14;
	const [side, tan] = [[] as number[], Math.tan(PI / 8)];
	const quad = (a: V3, b: V3, c: V3, d: V3) => {
		for (const p of [a, b, c, a, c, d]) side.push(...p);
	};
	const ribs: number[] = [];
	const rib = (a: V3, b: V3, c: V3, d: V3) => {
		for (const p of [a, b, c, a, c, d]) ribs.push(...p);
	};
	for (let k = 0; k < 8; k++) {
		const [c, s] = [cos((k * PI) / 4), sin((k * PI) / 4)];
		const on = (x: number, y: number, z: number): V3 => [
			administration.at[0] + x * c + z * s,
			y,
			administration.at[1] - x * s + z * c,
		];
		for (let i = 0; i < steps; i++) {
			const [r0, y0] = profile(i / steps, r, from, to);
			const [r1, y1] = profile((i + 1) / steps, r, from, to);
			const [w0, w1] = [r0 * tan, r1 * tan];
			quad(on(-w0, y0, r0), on(w0, y0, r0), on(w1, y1, r1), on(-w1, y1, r1));
			for (const [at, half] of [
				[-0.96, 0.05],
				[-0.33, 0.03],
				[0.33, 0.03],
				[0.96, 0.05],
			] as const) {
				const [a0, b0] = [(at - half) * w0, (at + half) * w0];
				const [a1, b1] = [(at - half) * w1, (at + half) * w1];
				const [o0, o1] = [r0 + 0.6, r1 + 0.6];
				rib(on(a0, y0, o0), on(b0, y0, o0), on(b1, y1, o1), on(a1, y1, o1));
				rib(on(a0, y0, r0), on(a0, y0, o0), on(a1, y1, o1), on(a1, y1, r1));
				rib(on(b0, y0, o0), on(b0, y0, r0), on(b1, y1, r1), on(b1, y1, o1));
			}
		}
		const [re, ye] = profile(1, r, from, to);
		quad(
			on(-re * tan, ye, re),
			on(re * tan, ye, re),
			on(0, ye + 0.6, 0),
			on(0, ye + 0.6, 0),
		);
	}
	const shapeOf = (points: number[], lit: number) => {
		const shape = new BufferGeometry();
		shape.setAttribute(
			"position",
			new BufferAttribute(Float32Array.from(points), 3),
		);
		shape.computeVertexNormals();
		return part(shape, Stuff.gold, { lit });
	};
	return joined([shapeOf(side, 0.74), shapeOf(ribs, 1.12)]);
}
