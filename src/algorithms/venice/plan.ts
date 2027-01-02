import { seeded, within } from "../limits";
import { randomOf, hash } from "../random";
import type { P } from "../house/pieces";

export const districts = ["rio", "quay", "grand"] as const;
type District = (typeof districts)[number];
export const controls = {
	canal: [8, 14, "小運河の幅"],
	grand: [35, 55, "大運河の幅"],
	lane: [1.8, 3.6, "路地の幅"],
	quay: [0, 5, "東岸の岸道"],
	mansions: [0, 1, "館の割合"],
	tide: [-0.2, 0.25, "水位"],
} as const;
export type Values = { district: District } & Record<
	keyof typeof controls,
	number
>;
const defaults: Record<District, Values> = {
	rio: {
		district: "rio",
		canal: 8,
		grand: 38,
		lane: 2.25,
		quay: 0,
		mansions: 0.17,
		tide: 0,
	},
	quay: {
		district: "quay",
		canal: 12,
		grand: 42,
		lane: 3,
		quay: 4,
		mansions: 0.08,
		tide: 0,
	},
	grand: {
		district: "grand",
		canal: 10,
		grand: 46,
		lane: 2.6,
		quay: 2.5,
		mansions: 0.73,
		tide: 0,
	},
};
export const sectionHalf = 44;
export const paving = 0.9;
export type Rect = { x0: number; x1: number; z0: number; z1: number };
export type Use =
	| "home"
	| "palace"
	| "arcade"
	| "glass"
	| "fruit"
	| "passage"
	| "church"
	| "bell";
export type Lot = Rect & {
	use: Use;
	key: number;
	floors: number;
	turn: number;
	wet: boolean;
	near: boolean;
	left: boolean;
	right: boolean;
};
export type Span = {
	x: number;
	z: number;
	across: boolean;
	half: number;
	width: number;
	flat: number;
	end: number;
};
export const riser = 0.15,
	tread = 0.42,
	count = 14;
export function bridge(
	x: number,
	z: number,
	across: boolean,
	half: number,
	width: number,
): Span {
	const flat = half - 3;
	return { x, z, across, half, width, flat, end: flat + (count - 1) * tread };
}
export const under = (b: Span, x: number) => 2.675 - 2.495 * (x / b.half) ** 2;
export function deck(b: Span, x: number) {
	const down = Math.max(0, Math.ceil((Math.abs(x) - b.flat) / tread - 1e-9));
	return paving + riser * Math.max(0, count - down);
}
export type Bend = { slope: number; spur: number; section?: true };
export function skew(t: Bend, z: number) {
	if (t.section) return z > 20 ? t.slope : z < -20 ? t.spur : 0;
	return z > 7 && z < 44 ? t.slope : z < -30 && z > -65 ? t.spur : 0;
}
export function canalShift(t: Bend, z: number) {
	if (t.section)
		return t.slope * Math.max(0, z - 20) + t.spur * Math.min(0, z + 20);
	return (
		t.slope * Math.max(0, Math.min(z, 44) - 7) +
		t.spur * Math.min(0, Math.max(z, -65) + 30)
	);
}
export const streetPoint = (t: Bend, x: number, z: number): P => [
	x + canalShift(t, z),
	z,
];
export type Mooring = { x: number; z: number; turn: number; striped: boolean };

const rect = (x0: number, x1: number, z0: number, z1: number) => ({
	x0,
	x1,
	z0,
	z1,
});
export function rowsFor(v: Values, seed: number) {
	const lots: Lot[] = [];
	const east = Math.PI / 2,
		west = -east,
		north = Math.PI,
		south = 0;
	const put = (
		bounds: Rect,
		turn: number,
		use: Use,
		key: number,
		wet = false,
		near = true,
		left = true,
		right = true,
	) => {
		const random = randomOf(seed, key, 96);
		const floors =
			use === "arcade"
				? 4
				: use === "palace"
					? 3 + (random() > 0.7 ? 1 : 0)
					: 2 + Math.floor(random() * 3);
		lots.push({ ...bounds, turn, use, key, wet, near, left, right, floors });
	};
	// One shared division for both faces of a row. Keep shops and waterside doors attached to their lots.
	function row(
		id: number,
		turn: number,
		line: number,
		depth: number,
		from: number,
		to: number,
		wet = false,
		near = true,
		special?: Use,
	) {
		const rng = randomOf(seed, id);
		const tall = wet || special === "arcade";
		let place = from,
			k = 0;
		while (place < to - 0.001) {
			const key = hash(seed, id, k),
				left = to - place;
			let use: Use =
				special ??
				(tall && left >= 10 && rng() < v.mansions ? "palace" : "home");
			if (use === "palace" && left < 10) use = "home";
			const wide =
				use === "arcade"
					? 16 + rng() * 5
					: use === "palace"
						? 10 + rng() * 5
						: 5.2 + rng() * 3.3;
			const next =
				left - wide < (use === "arcade" ? 13 : 5) ? to : place + wide;
			const side = turn === east || turn === west;
			const a = line - (turn === south || turn === east ? depth : 0),
				b = a + depth;
			const rev = turn === east || turn === north;
			const low = k === 0,
				high = next === to;
			put(
				side ? rect(a, b, place, next) : rect(place, next, a, b),
				turn,
				use,
				key,
				wet,
				near,
				rev ? high : low,
				rev ? low : high,
			);
			k++;
			place = next;
		}
	}

	return { lots, put, row, east, west, north, south };
}
export function valuesFor(options: Partial<Values> = {}) {
	const district = options.district === undefined ? "rio" : options.district;
	if (!districts.includes(district))
		throw new RangeError("地区を選んでください");
	for (const key of Object.keys(options))
		if (key !== "district" && !Object.hasOwn(controls, key))
			throw new RangeError("不明な設定 " + key);
	const v = { ...defaults[district], ...options };
	for (const key of Object.keys(controls) as (keyof typeof controls)[]) {
		const [a, b] = controls[key];
		within(key, v[key], a, b);
	}
	if (v.quay !== 0 && v.quay < 1.5)
		throw new RangeError("岸道の幅は0か1.5 m以上です");

	return v;
}
export function venice(options: Partial<Values> = {}, seed = 41) {
	seeded(seed);
	const v = valuesFor(options),
		{ district } = v;
	const r = v.canal / 2,
		right = r + v.quay,
		lane = v.lane,
		gap = v.grand + 44;
	const chance = randomOf(seed, 71);
	const slope = (0.084 + 0.075 * chance()) * (chance() < 0.5 ? -1 : 1);
	const spur = (0.095 + 0.09 * chance()) * (chance() < 0.5 ? -1 : 1);
	const branch = -26,
		cross = r + 12 + chance() * 2;
	const bridges = [
		bridge(0, 0, true, r, 3.18),
		bridge(cross, branch, false, 4, 2.62),
	];
	const islands = [
		rect(-95, -r, -75, 44),
		rect(r, 95, -22, 44),
		rect(r, 95, -75, -30),
		rect(-105, 105, gap, gap + 36),
	];
	const { lots, put, row, east, west, north, south } = rowsFor(v, seed);
	const alley = -r - 12 - lane;
	const gate = 1.85;
	const split = 14 + chance() * 3;
	row(1, east, -r, 12, -65, -30, true);
	row(2, east, -r, 12, -30, -16, true);
	put(rect(-r - 12, -r, -16, -gate), east, "palace", 3, true);
	put(rect(-r - 12, -r - 4.2, -gate, gate), east, "passage", 4);
	row(5, east, -r, 12, gate, 7, true);
	row(51, east, -r, 12, 7, split, true);
	row(6, east, -r, 12, split + lane, 34, true);
	row(7, east, -r, 12, 34, 44, true);
	// Narrow lanes at the rear, with a cross lane and two blind courts.
	const corner = -8 - chance() * 4;
	row(8, east, alley, 12, -66, corner);
	row(9, east, alley, 12, corner + lane, 19);
	row(10, east, alley, 12, 19 + lane, 40);
	row(11, east, alley - 12 - lane, 11, -64, -6);
	row(12, east, alley - 12 - lane, 11, -6 + lane, 29);
	row(13, south, 44, 12, -73, alley - 12, true, district === "grand", "arcade");
	row(14, west, right, 11, 7, 21, !v.quay, true, "palace");
	row(15, west, right, 11, 21, 33, !v.quay);
	row(16, west, right, 11, 33, 44, !v.quay);
	const shop = right + 11 + lane;
	put(rect(shop, shop + 7, 7, 17), north, "fruit", 17);
	put(rect(shop + 7, shop + 14, 7, 17), north, "glass", 18);
	row(19, north, 7, 10, shop + 14, 76);
	row(20, north, 17 + lane, 9.4, shop, 70, false, false);
	row(21, south, 44, 12, shop, 74, true, district === "grand", "arcade");
	put(rect(r + 24, r + 46, -15, -1), west, "church", 22);
	put(rect(r + 25, r + 29.2, -20, -15.8), west, "bell", 23);
	row(24, west, r + 49, 14, -22, 5);
	row(25, south, -30, 11, r, cross - 3.2, true);
	row(26, south, -30, 11, cross + 3.2, r + 37, true);
	row(27, south, -30, 11, r + 37, 76, true, false);
	row(28, south, -41 - lane, 11, r, 70);
	row(29, west, r, 11, -66, -57, true);
	row(30, north, gap, 13, -84, -33, true, district === "grand");
	row(31, north, gap, 13, -33, 29, true, true, "arcade");
	row(32, north, gap, 13, 29, 84, true, district === "grand");
	// On the far side of each glimpse through a street or bend.
	for (let j = 0; j < 2; j++) {
		row(40 + j, south, -68, 7, j ? r : -79, j ? 79 : -r, false, false);
		row(42 + j, east, -78 + j * 14, 11, -65, 29, false, false);
	}
	row(44, south, -57, 9, r + 11 + lane, 77, false, false);
	row(45, west, 79, 12, -66, -30, false, false);
	row(46, west, 79, 12, -22, 44, false, false);
	row(47, north, gap + 16, 17, -98, 97, false, false);
	const well: P = [r + 12, -6.4];
	const pier = split + lane / 2;
	const moorings: Mooring[] = [
		{ x: -r + 1.94, z: -11.1, turn: Math.PI, striped: false },
		{ x: r - 1.94, z: 24, turn: 0, striped: true },
		{ x: r - 1.94, z: -48, turn: 0, striped: false },
		{ x: 12, z: gap - 1.98, turn: east, striped: true },
		{ x: -17, z: gap - 1.98, turn: west, striped: false },
		{ x: shop + 7, z: 45.98, turn: west, striped: true },
	];
	const bend = { slope, spur },
		way = (points: P[]) => points.map(([x, z]) => streetPoint(bend, x, z));
	const walk = way([
		[alley - 8, 19 + lane / 2],
		[alley + lane / 2, 19 + lane / 2],
		[alley + lane / 2, 7],
		[alley + lane / 2, 0],
		[-r - 4, 0],
		[0, 0],
		[r + 5, 0],
		[shop + 3.5, 3.2],
		[shop + 8, 3.4],
		[r + 19, -4],
		[r + 18, -10],
		[cross, -15],
		[cross, -26],
		[cross, -37],
	]);
	const sail = way([
		[0, 44 + Math.min(11, v.grand / 3)],
		[0, 44],
		[0, 7],
		[0, 0],
		[0, -30],
		[0, -53],
	]);
	return {
		seed,
		values: v,
		r,
		gap,
		alley,
		cross,
		shop,
		well,
		bridges,
		walk,
		sail,
		islands,
		lots,
		moorings,
		pier,
		...bend,
	};
}
export type Venice = ReturnType<typeof venice> & { section?: never };
export type DistrictPlan = Bend &
	Pick<
		Venice,
		| "values"
		| "r"
		| "lots"
		| "bridges"
		| "islands"
		| "moorings"
		| "walk"
		| "seed"
	> & { well?: P };
export function inside(b: Rect, x: number, z: number, pad = 0) {
	return (
		x >= b.x0 - pad && x <= b.x1 + pad && z >= b.z0 - pad && z <= b.z1 + pad
	);
}
export function veniceFloor(t: DistrictPlan, x: number, z: number) {
	if (!Number.isFinite(x) || !Number.isFinite(z)) return;
	x -= canalShift(t, z);
	for (const b of t.bridges) {
		const along = Math.abs(b.across ? x - b.x : z - b.z),
			side = Math.abs(b.across ? z - b.z : x - b.x);
		if (along <= b.end + 0.01 && side <= b.width / 2 + 0.23)
			return side < b.width / 2 - 0.33 ? deck(b, along) : undefined;
	}
	if (
		!t.islands.some((b) =>
			inside(
				b,
				x,
				t.section
					? Math.max(-sectionHalf + 0.35, Math.min(sectionHalf - 0.35, z))
					: z,
				-0.32,
			),
		) ||
		(t.well && Math.hypot(x - t.well[0], z - t.well[1]) < 1.42)
	)
		return;
	for (const a of t.lots) {
		if (a.use === "passage") continue;
		if (
			a.use === "church" &&
			x >= a.x0 - 1 &&
			x < a.x0 &&
			z >= a.z0 &&
			z < a.z1
		)
			return;
		if (inside(a, x, z, 0.36)) return;
		if (
			(a.use === "fruit" || a.use === "glass") &&
			(a.turn === Math.PI
				? x > a.x0 + 0.18 && x < a.x1 - 0.18 && z >= a.z0 - 1.14 && z < a.z0
				: x >= a.x0 - 1.24 && x < a.x0 && z > a.z0 - 0.1 && z < a.z1 + 0.1)
		)
			return;
	}
	return paving;
}
/** Axis of a touring boat on the centreline. Use both ends, so the bow swings before a bend. */
export function course(t: Venice, z: number) {
	const bow = canalShift(t, z - 5.515),
		stern = canalShift(t, z + 5.515);
	return Math.atan2(stern - bow, 11.03);
}
export function afloat(t: Venice, x: number, z: number) {
	if (
		!Number.isFinite(x) ||
		!Number.isFinite(z) ||
		z < -57 ||
		z > t.gap - 3 ||
		Math.abs(x) > 65
	)
		return false;
	if (z >= 46)
		return !t.moorings.some(
			(m) =>
				m.z > 44 &&
				Math.abs(m.z - z) < 1.36 &&
				Math.abs(m.x + canalShift(t, m.z) - x) < 6.43,
		);
	return (
		Math.abs(x - canalShift(t, z)) <=
		(Math.abs(z) < 2.1 ? Math.min(t.r - 3.27, t.r * 0.34) : t.r - 3.27)
	);
}
