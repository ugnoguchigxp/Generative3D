import { listed, within } from "../limits";

/** Left-to-right station (-1 to 1), followed by signed valley-side shifts of each bank. */
export type FieldOutline = readonly (readonly [
	across: number,
	front: number,
	back: number,
])[];
type Contour = {
	wide: number;
	deep: number;
	bow: number;
	outline?: FieldOutline;
};

export function checkOutline(outline: FieldOutline, deep: number) {
	listed("terrace outline stations", outline, 2, 24);
	if (outline[0]?.[0] !== -1 || outline.at(-1)?.[0] !== 1)
		throw new RangeError("a terrace outline runs from -1 to 1");
	let last = -2;
	for (const station of outline) {
		listed("terrace outline station", station, 3, 3);
		const [at, front, back] = station;
		within("terrace outline station position", at, -1, 1);
		if (at <= last)
			throw new RangeError("terrace outline stations must increase");
		last = at;
		within("terrace front shift", front, -2 * deep, 2 * deep);
		within("terrace back shift", back, -2 * deep, 2 * deep);
		within(
			"terrace depth at outline station",
			deep + front - back,
			deep * 0.15,
			deep * 5,
		);
	}
}

export function outlineShift(
	outline: FieldOutline | undefined,
	across: number,
	side: 1 | 2,
) {
	if (!outline) return 0;
	if (across <= -1) return outline[0]![side];
	const next = outline.findIndex(([at]) => at > across);
	if (next < 0) return outline.at(-1)![side];
	const a = outline[next - 1]!;
	const b = outline[next]!;
	const u = (across - a[0]) / (b[0] - a[0]);
	return a[side] + (b[side] - a[side]) * u * u * (3 - 2 * u);
}

/** Local Z offset of a terrace with two parallel, bowed banks. */
export function fieldBend(
	{ wide, bow }: Pick<Contour, "wide" | "bow">,
	x: number,
) {
	return bow * Math.max(0, 1 - ((2 * x) / wide) ** 2);
}

/** Both banks can curve independently. Soil, plants and water share the same contour. */
export function fieldZ(field: Contour, x: number, z: number) {
	const bend = fieldBend(field, x);
	if (!field.outline) return z + bend;
	const across = (2 * x) / field.wide;
	const front = outlineShift(field.outline, across, 1);
	const back = outlineShift(field.outline, across, 2);
	const fromBack = Math.max(0, Math.min(1, z / field.deep + 0.5));
	return z + bend + back + (front - back) * fromBack;
}

export function fieldArea({ wide, deep, outline }: Contour) {
	let extra = 0;
	if (outline)
		for (let i = 1; i < outline.length; i++) {
			const [a, frontA, backA] = outline[i - 1]!;
			const [b, frontB, backB] = outline[i]!;
			extra += ((b - a) * (frontA - backA + frontB - backB)) / 4;
		}
	return wide * (deep + extra);
}

export type TerraceRim = {
	left: number;
	right: number;
	front: number;
	back: number;
	bow: number;
	profile?: { wide: number; stations: FieldOutline };
};

export function rimZ(rim: TerraceRim, x: number, side: 1 | 2) {
	const local = x - (rim.left + rim.right) / 2;
	const shift = rim.profile
		? outlineShift(rim.profile.stations, (2 * local) / rim.profile.wide, side)
		: 0;
	return side === 1
		? rim.front +
				fieldBend({ wide: rim.right - rim.left, bow: rim.bow }, local) +
				shift
		: rim.back + shift;
}
