/** Local metres, east and south. No floating point coordinate is ever measured from the world's origin. */
import { hash, randomOf } from "../random";
import { oblong, sidesOf, type At } from "./ground";
import { mosqueSize, type Medina, type Plot } from "./plan";
import { measures, settled, type MedinaOptions } from "./styles";

export const size = 128;
export const profiles = {
	yazd: "ヤズド",
	jeddah: "ジッダ",
	sanaa: "サナア",
	samarkand: "サマルカンド・15世紀",
	maragha: "マラーゲ・13世紀",
	upper: "上メソポタミア・1200年頃",
	damascus: "ダマスクス・13世紀",
	cairo: "カイロ・13世紀",
	fatimid: "カイロ・11世紀",
} as const;
export type Profile = keyof typeof profiles;
export type Address = { ix: bigint; iz: bigint };
export const origin: Address = { ix: 0n, iz: 0n };
export const keyOf = ({ ix, iz }: Address) => ix + "," + iz;
export const offset = ({ ix, iz }: Address, x: number, z: number): Address => ({
	ix: ix + BigInt(x),
	iz: iz + BigInt(z),
});
export const directions = {
	east: [1, 0],
	south: [0, 1],
	west: [-1, 0],
	north: [0, -1],
} as const;
export type Direction = keyof typeof directions;
export const opposite = {
	east: "west",
	west: "east",
	north: "south",
	south: "north",
} as const;
export const adjacent = (a: Address, d: Direction) =>
	offset(a, directions[d][0], directions[d][1]);
export function local(a: Address, [x, z]: At) {
	const u = Math.floor(x / size),
		v = Math.floor(z / size);
	if (!Number.isSafeInteger(u) || !Number.isSafeInteger(v))
		throw new RangeError("街区内の位置が不正です");
	return { at: offset(a, u, v), point: [x - u * size, z - v * size] as At };
}
export function integer(s: string) {
	if (typeof s !== "string" || !/^(?:0|-?[1-9]\d*)$/.test(s))
		throw new RangeError("番地と種は十進整数で指定してください");
	return BigInt(s);
}
function words(n: bigint) {
	const sign = n < 0n ? 1 : 0,
		digits: number[] = [];
	if (sign) n = -n;
	do {
		digits.push(Number(n & 0xffffffffn));
		n >>= 32n;
	} while (n);
	return [sign, digits.length, ...digits];
}
export function world(
	profile: Profile = "yazd",
	seed = 7n,
	options: MedinaOptions = {},
) {
	if (!Object.hasOwn(profiles, profile) || typeof seed !== "bigint")
		throw new RangeError("町と年代を確認してください");
	const style = profile === "sanaa" || profile === "jeddah" ? profile : "yazd";
	const values = settled({
		...options,
		style,
		...(profile !== style ? { crowns: 0 } : {}),
	});
	return {
		profile,
		seed,
		values,
		key: hash(...words(seed), ...Array.from(profile, (c) => c.charCodeAt(0))),
	};
}
export type World = ReturnType<typeof world>;
export function seedAt(w: World, { ix, iz }: Address, part = 0) {
	return hash(w.key, part, ...words(ix), ...words(iz));
}
/** Both sides address a cut by the western or northern owner, measured from north or west. */
export function edge(w: World, a: Address, d: Direction) {
	const horizontal = d === "west" || d === "east";
	const owner = d === "west" || d === "north" ? adjacent(a, d) : a;
	const n = randomOf(seedAt(w, owner, horizontal ? 1 : 2));
	const along = 64 + (n() - 0.5) * 29 * w.values.crooked;
	const width = n() < 0.36 ? w.values.street : w.values.lane;
	return { along, width };
}
export type Rect = readonly [
	left: number,
	top: number,
	right: number,
	bottom: number,
];
export type Landmark =
	"academy" | "observatory" | "hospital" | "workshop" | "darkroom";
export type Court = {
	name: string;
	box: Rect;
	x: number;
	z: number;
	gate: number;
	back: boolean;
	basin?: Rect;
	room: Rect;
	landmark?: Landmark;
	height: number;
};
export type Block = {
	at: Address;
	town: Medina;
	ports: Record<Direction, At>;
	centre: At;
	streets: [At, At][];
	walls: Rect[];
	courts: Court[];
	plots: Rect[];
	market: At;
	lane: At;
	blind: At[];
	quarter: number;
};
export const middle = ([l, t, r, b]: Rect): At => [(l + r) / 2, (t + b) / 2];
export function landmarkOf(profile: Profile, a: Address): Landmark | undefined {
	if (a.iz !== 0n) return;
	if (a.ix === 1n && profile === "samarkand") return "observatory";
	if (a.ix !== 0n) return;
	switch (profile) {
		case "samarkand":
			return "academy";
		case "maragha":
			return "observatory";
		case "upper":
			return "workshop";
		case "damascus":
		case "cairo":
			return "hospital";
		case "fatimid":
			return "darkroom";
	}
}
export function gallery(c: Court) {
	const [l, t, , b] = c.box;
	const count = Math.round((b - 7) / 4 - t / 4);
	return Array.from({ length: count + 1 }, (_, i): Rect => {
		const z = t + 3.3 + ((b - t - 7.6) * i) / count;
		return [l + 5.3, z - 0.28, l + 5.86, z + 0.28];
	});
}
export function district(w: World, at: Address = origin): Block {
	const seed = seedAt(w, at),
		random = randomOf(seed, 19);
	const { values } = w,
		{ lane, street, style, crooked } = values;
	const territory = seedAt(w, { ix: at.ix >> 2n, iz: at.iz >> 2n }, 3);
	const quarter = territory % 4;
	const trades = ["copper", "cloth", "spice", "clay"] as const;
	// An entire stretch of stalls shares a trade. Keep this seed separate from openings and roof heights.
	const specialty = trades[quarter]!;
	const n = edge(w, at, "north"),
		s = edge(w, at, "south"),
		e = edge(w, at, "east"),
		west = edge(w, at, "west");
	const ports: Block["ports"] = {
		north: [n.along, 0],
		south: [s.along, size],
		west: [0, west.along],
		east: [size, e.along],
	};
	const special = landmarkOf(w.profile, at);
	const cx = special ? 69 : 64 + (random() - 0.5) * 11 * crooked,
		cz = special ? 69 : 64 + (random() - 0.5) * 11 * crooked;
	const L = 14 + random() * 5,
		R = 109 + random() * 5,
		T = 14 + random() * 5,
		B = 109 + random() * 5;
	const g = lane / 2,
		m = street / 2;
	const town: Medina = {
		seed,
		values,
		plots: [],
		stands: [],
		spans: [],
		square: { x: cx, z: cz, wide: 26, deep: 24 },
	};
	const streets: Block["streets"] = [],
		walls: Rect[] = [],
		plots: Rect[] = [],
		courts: Court[] = [],
		blind: At[] = [];
	const road = (a: At, b: At) => streets.push([a, b]);
	// The service lanes behind the houses absorb the stagger between adjoining streets.
	for (const x of [L, cx, R]) road([x, T], [x, B]);
	for (const z of [T, cz, B]) road([L, z], [R, z]);
	road(ports.west, [L, west.along]);
	road(ports.east, [R, e.along]);
	road(ports.north, [n.along, T]);
	road(ports.south, [s.along, B]);
	const dimensions = measures[style];
	function house(
		rect: Rect,
		code: number,
		front: number,
		market = -1,
		use: Plot["use"] = "house",
	) {
		const [x0, z0, x1, z1] = rect;
		const line = oblong(...rect).line,
			key = hash(seed, code),
			chance = randomOf(key, 9);
		const sides = sidesOf(line).map(([a, b], i) => ({
			a,
			b,
			room: i === market ? street : lane,
			next: -1,
			market: i === market,
			...(i === market && hash(key, 705) % 4 !== 0 ? { trade: specialty } : {}),
		}));
		const storeys =
			values.low + Math.floor(chance() * (values.high - values.low + 1));
		const high =
			dimensions.first +
			(storeys - 1) * dimensions.storey +
			dimensions.parapet +
			(chance() - 0.5) * 0.4;
		const side = sides[front]!;
		const along =
			Math.hypot(side.b[0] - side.a[0], side.b[1] - side.a[1]) *
			(0.36 + 0.28 * chance());
		town.plots.push({
			id: plots.length,
			key,
			use,
			line,
			sides,
			middle: middle(rect),
			near: true,
			area: (x1 - x0) * (z1 - z0),
			storeys,
			high,
			door: { side: front, along },
		});
		walls.push(rect);
		// The ground display stands up to 0.7 m out, unlike the bays and cloth above the street.
		if (market === 0) walls.push([x0, z1, x1, z1 + 0.7]);
		if (market === 2) walls.push([x0, z0 - 0.7, x1, z0]);
		plots.push(rect);
	}
	// A row facing a lane. Interior party walls are marked after the plots have been cut.
	function row(
		[x0, z0, x1, z1]: Rect,
		front: number,
		id: number,
		market = false,
	) {
		const alongX = front % 2 === 0,
			start = alongX ? x0 : z0,
			end = alongX ? x1 : z1;
		const chance = randomOf(seed, id, 11);
		const count = Math.max(
			1,
			Math.round((end - start) / (style === "yazd" ? 13 : 10)),
		);
		let prev = start;
		for (let i = 1; i <= count; i++) {
			const next =
				i === count
					? end
					: start + ((end - start) * (i + (chance() - 0.5) * 0.28)) / count;
			const shop =
				market && (chance() < (quarter === 1 ? 0.95 : 0.68) || i === 1);
			const face = shop ? (front + 1) % 4 : front;
			house(
				alongX ? [prev, z0, next, z1] : [x0, prev, x1, next],
				id * 32 + i,
				face,
				shop ? front : -1,
			);
			prev = next;
		}
	}
	row([0, 0, L - g, west.along - west.width / 2], 1, 1);
	row([0, west.along + west.width / 2, L - g, size], 1, 2);
	row([R + g, 0, size, e.along - e.width / 2], 3, 3);
	row([R + g, e.along + e.width / 2, size, size], 3, 4);
	row([L - g, 0, n.along - n.width / 2, T - g], 0, 5);
	row([n.along + n.width / 2, 0, R + g, T - g], 0, 6);
	row([L - g, B + g, s.along - s.width / 2, size], 2, 7);
	row([s.along + s.width / 2, B + g, R + g, size], 2, 8);
	function court(box: Rect, id: number, landmark?: Landmark) {
		const [l, t, r, b] = box,
			[x, z] = middle(box);
		const gate = x + (random() - 0.5) * 3,
			back = !!landmark || random() > 0.36;
		const room: Rect = [r - 8, z - 5, r - 0.4, z + 5];
		const basin: Rect | undefined =
			landmark === "hospital" ||
			(!landmark && random() < 0.64) ||
			landmark === "academy"
				? [x - 8, z - 3, x - 4, z + 3]
				: undefined;
		const height =
			landmark === "academy"
				? 9
				: landmark === "workshop"
					? 7
					: 4.6 + random() * 1.6;
		const c: Court = {
			box,
			name: "yard/" + id,
			x,
			z,
			gate,
			room,
			back,
			basin,
			landmark,
			height,
		};
		courts.push(c);
		// Clear openings through both faces of a covered entrance, and into the study to the east.
		walls.push(
			[l, t, l + 3, b],
			[r - 8, t, r, z - 5],
			[r - 8, z + 5, r, b],
			[r - 0.4, z - 5, r, z + 5],
			[r - 8.16, z - 5, r - 8, z - 0.6],
			[r - 8.16, z + 0.6, r - 8, z + 5],
			[r - 8, z - 5, r - 0.4, z - 4.45],
			[l + 3, b - 4, gate - 1.7, b],
			[gate + 1.7, b - 4, r - 8, b],
		);
		if (back)
			walls.push([l + 3, t, gate - 1.7, t + 3], [gate + 1.7, t, r - 8, t + 3]);
		else walls.push([l + 3, t, r - 8, t + 3]);
		walls.push([r - 8, z + 0.44, r - 6.87, z + 0.57]);
		if (basin) walls.push(basin);
		if (landmark === "observatory" || landmark === "workshop")
			walls.push([x - 9, z - 11, x - 5, z + 11]);
		for (const pillar of gallery(c)) walls.push(pillar);
		if (values.green > 0.1) walls.push([x - 4.8, b - 7.8, x - 3.2, b - 6.2]);
		const south = b > cz ? B : cz;
		road([gate, south], [gate, z]);
		road([gate, z], [r - 4, z]);
		if (back) road([gate, z], [gate, t > cz ? cz : T]);
	}
	function homes([l, t, r, b]: Rect, id: number, top: boolean) {
		const midX = (l + r) / 2 + (random() - 0.5) * 4,
			midZ = (t + b) / 2 + (random() - 0.5) * 5;
		const pass = random() > 0.58;
		const gap = lane / 2;
		if (top || pass) {
			row([l, t, midX - gap, midZ], 2, id, !top);
			row([midX + gap, t, r, midZ], 2, id + 1, !top);
			road([midX, top ? T : cz], [midX, midZ - 1]);
		} else row([l, t, r, midZ], 2, id, true);
		if (!top || pass) {
			row([l, midZ, midX - gap, b], 0, id + 2, top);
			row([midX + gap, midZ, r, b], 0, id + 3, top);
			road([midX, top ? midZ - 1 : midZ + 1], [midX, top ? cz : B]);
		} else row([l, midZ, r, b], 0, id + 2, true);
		if (pass) road([midX, midZ - 1], [midX, midZ + 1]);
		else blind.push([midX, midZ + (top ? -1 : 1)]);
	}
	const nw: Rect = [L + g, T + g, cx - m, cz - m],
		ne: Rect = [cx + m, T + g, R - g, cz - m];
	const sw: Rect = [L + g, cz + m, cx - m, B - g],
		se: Rect = [cx + m, cz + m, R - g, B - g];
	const site = special ? 0 : Math.floor(random() * 2);
	if (site === 0) court(nw, 0, special);
	else homes(nw, 10, true);
	if (site === 1) court(ne, 1);
	else homes(ne, 20, true);
	homes(sw, 30, false);
	const [mw, md] = mosqueSize[style];
	if (
		!special &&
		w.profile === style &&
		((at.ix === 0n && at.iz === 0n) || seed % 11 === 0) &&
		se[2] - se[0] > mw + 1 &&
		se[3] - se[1] > md + 1
	) {
		const [x, z] = middle(se);
		house(
			[x - mw / 2, z - md / 2, x + mw / 2, z + md / 2],
			49,
			0,
			-1,
			"mosque",
		);
	} else if (random() < 0.33) court(se, 3);
	else homes(se, 40, false);
	// Never decorate a shared wall, even when it abuts two shorter ones.
	for (const plot of town.plots)
		for (const [i, side] of plot.sides.entries()) {
			const x = (side.a[0] + side.b[0]) / 2,
				z = (side.a[1] + side.b[1]) / 2;
			const u = x + [0, 0.01, 0, -0.01][i]!,
				v = z + [0.01, 0, -0.01, 0][i]!;
			if (u < 0 || u > size || v < 0 || v > size) {
				side.room = 0;
				continue;
			}
			const next = plots.findIndex(
				([l, t, r, b]) => u >= l && u <= r && v >= t && v <= b,
			);
			if (next >= 0 && next !== plot.id) {
				side.next = next;
				side.room = 0;
			}
		}
	for (const [i, x] of [L, R].entries()) {
		for (const z of [T + 11, B - 12]) {
			if (random() > values.spans) continue;
			const sides = plots.flatMap(([l, t, r, b], j) =>
				z - t > 4 && b - z > 4 && (l === x + g || r === x - g)
					? [town.plots[j]!.high]
					: [],
			);
			if (
				sides.length !== 2 ||
				Math.min(...sides) < (style === "yazd" ? 3.1 + g : 7)
			)
				continue;
			town.spans.push({
				a: [x - g, z],
				b: [x + g, z],
				way: [1, 0],
				market: false,
				key: hash(seed, i, Math.floor(z)),
				low: Math.min(...sides),
			});
		}
	}
	for (const [i, x] of [L + 10, cx - 10, cx + 11, R - 9].entries()) {
		if (random() > values.shade) continue;
		const pair = plots
			.map((p, j) => ({ p, high: town.plots[j]!.high }))
			.filter(
				({ p }) => p[0] < x && p[2] > x && (p[1] === cz + m || p[3] === cz - m),
			);
		if (pair.length === 2)
			town.spans.push({
				a: [x, cz - m],
				b: [x, cz + m],
				way: [0, 1],
				market: true,
				key: hash(seed, 800 + i),
				low: Math.min(...pair.map((it) => it.high)),
			});
	}
	// Choose the stretch with the most working shopfronts, never a blank court wall.
	const shops: [number, number] = [0, 0];
	for (const plot of town.plots)
		if (plot.sides.some((side) => side.market))
			shops[plot.middle[0] > cx ? 1 : 0]++;
	return {
		at,
		town,
		centre: [cx, cz],
		streets,
		walls,
		courts,
		ports,
		plots,
		blind,
		quarter,
		market: [(cx + (shops[0] > shops[1] ? L : R)) / 2, cz],
		lane: [L, (T + cz) / 2],
	};
}
