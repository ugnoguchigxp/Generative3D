/** Clear dimensions between the inner faces of the jambs, in metres. */
export const standard = {
	base: 2.7,
	top: 2.22,
	height: 2.25,
	timber: 0.18,
	first: 1,
	spacing: 1.2,
	track: 1.44,
	ties: 0.72,
	rail: 0.15,
	clay: 3.2,
	dip: 0.25,
	reach: 12,
	through: false,
};
export type Section = typeof standard;
export function width(p: Section, y: number) {
	return p.base + ((p.top - p.base) * y) / p.height;
}
export function section(options: Partial<Section>): Section {
	const p = { ...standard, ...options };
	for (const [name, x] of Object.entries(p)) {
		if (name !== "through" && !Number.isFinite(x)) throw RangeError(name);
	}
	if (
		p.height < 1.7 ||
		p.height > 6 ||
		p.top < 1 ||
		p.base < p.top ||
		p.base > 8 ||
		p.timber < 0.08 ||
		p.timber > 0.4
	)
		throw RangeError("坑道の断面");
	if (
		p.first < p.timber ||
		p.spacing < 2 * p.timber ||
		p.spacing > 3 ||
		p.first > 3 ||
		p.ties < 0.28 ||
		p.ties > 2 ||
		p.rail < 0.11 ||
		p.rail > 0.3 ||
		p.track < 0.4 ||
		p.track + 0.56 > width(p, p.rail)
	)
		throw RangeError("坑道の木枠・軌道");
	if (p.reach < 4 || p.reach > 100) throw RangeError("坑道の見通し");
	if (Math.abs(p.dip) >= Math.PI / 2 || p.clay < 0)
		throw RangeError("地層の傾き・粘土の範囲");
	return p;
}
// The light is above a load. Its guard can project 20 cm past the post.
export function checkLoad(p: Section, wide: number, high: number) {
	if (!(wide > 0 && high > 0)) throw RangeError("荷の寸法");
	const clear = (width(p, high) - wide) / 2;
	if (high > p.height)
		throw RangeError(`梁の下で高さが ${(high - p.height).toFixed(3)} m 不足`);
	if (clear < 0)
		throw RangeError(`柱の間で幅が ${(-2 * clear).toFixed(3)} m 不足`);
	if (high > p.height - 0.53 && clear < 0.21)
		throw RangeError(`灯具の横で ${(0.21 - clear).toFixed(3)} m 不足`);
	return clear;
}
// The integer coordinates, not the order of construction, select a detail.
export function hash(seed: number, i: number, j: number) {
	let k = seed ^ Math.imul(i, 0x27d4eb2d) ^ Math.imul(j, 0x165667b1);
	k = Math.imul(k ^ (k >>> 16), 0x7feb352d);
	k = Math.imul(k ^ (k >>> 15), 0x846ca68b);
	return ((k ^ (k >>> 16)) >>> 0) / 4294967296;
}
export function noise(
	seed: number,
	x: number,
	y: number,
	period = 0,
	vertical = period,
) {
	const i = Math.floor(x),
		j = Math.floor(y);
	const a = x - i,
		b = y - j;
	const s = a * a * (3 - 2 * a),
		t = b * b * (3 - 2 * b);
	const one = (u: number, v: number) =>
		hash(
			seed,
			period ? u & (period - 1) : u,
			vertical ? v & (vertical - 1) : v,
		);
	const row = (v: number) => one(i, v) * (1 - s) + one(i + 1, v) * s;
	return row(j) * (1 - t) + row(j + 1) * t;
}

/** Lamps alternate sides on every fifth frame. */
export function lamp(p: Section, n: number) {
	const side = n % 2 === 0 ? -1 : 1;
	const y = p.height - 0.34;
	return {
		x: side * (width(p, y) / 2 - 0.109),
		y,
		s: p.first + (5 * n + 1) * p.spacing,
		side,
	};
}
