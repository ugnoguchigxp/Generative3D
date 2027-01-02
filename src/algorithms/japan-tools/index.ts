/** Layout of small implements. Lengths are metres, angles are radians. */
import { randomOf } from "../random";
import type { V } from "../vector";

/** The same bamboo tips and scoop on a tea room shelf and in a hand. */
export function whiskTip(j: number, a: number): V {
	return [
		0.015 + (j % 2 ? 0.015 : -0.009) * Math.sin(2.12 * a) - 0.006 * a ** 12,
		0.051 + 0.053 * a,
		0,
	];
}
export const scoopPoint = (j: number): V => [
	j * 0.009,
	0.024 * (j / 20) ** 10,
	0,
];

/** Each leaf turns on the same pin. Adjacent leaves alternate front and back on the paper fan. */
export function fanLeaves(count: number, open: number, paper: boolean) {
	const span = 0.045 + open * (paper ? 2.51 : 1.92),
		step = span / (count - 1);
	return Array.from({ length: count }, (_, i) => {
		const a = i * step - span / 2;
		return {
			a,
			at: (r: number, w = 0): V => [
				r * Math.sin(a) + w * Math.cos(a),
				r * Math.cos(a) - w * Math.sin(a),
				paper
					? (i % 2 ? 1 : -1) * r * (1 - open * 0.6) * 0.042
					: (i - count / 2) * 0.0014,
			],
		};
	});
}

/** Conserve the length of the blind: stack the slats from the lower edge around a bottom rail. */
export function blindDrop(height: number, lifted: number) {
	const n = Math.ceil(height / 0.023),
		step = height / n,
		wound = Math.round((n - 1) * lifted);
	const radius = Math.sqrt(0.016 ** 2 + (wound * step * 0.004) / Math.PI);
	return {
		radius,
		step,
		drop: (n - wound) * step,
		slats: Array.from({ length: n - wound }, (_, i) => (i + 0.5) * step),
	};
}

/** Paper travels between rollers of constant core radius. Spread and reading position are independent. */
export function scrollWidth(open: number, read: number) {
	const spread = 0.035 + open * 0.49;
	const stock = 1.75 - spread;
	const radius = (length: number) =>
		Math.sqrt(0.013 ** 2 + (length * 0.00082) / Math.PI);
	return {
		spread,
		left: radius(stock * (1 - read)),
		right: radius(stock * read),
		offset: stock * read,
	};
}

/** Points equally spaced by arc length on a circular string of cash. */
export function strungCash(count: number, sag: number) {
	const step = 0.0048,
		turn = 0.02 + 1.44 * sag,
		radius = (step * count) / turn;
	return Array.from({ length: count }, (_, i) => {
		const a = turn * ((i + 0.5) / count - 0.5);
		return { a, x: radius * Math.sin(a), y: radius * (1 - Math.cos(a)) };
	});
}

/** The stems converge at the tie, then droop under their grains. */
export function gatheredRice(count: number, seed: number) {
	const rand = randomOf(seed);
	return Array.from({ length: count }, (_, i) => {
		const t = i * 2.39996,
			r = 0.032 * Math.sqrt((i + 1) / count),
			h = 0.19 + rand() * 0.066;
		return (u: number): V => {
			const d = r * ((u - 0.29) * 2 + Math.max(0, u - 0.62) ** 2 * 12);
			return [
				d * Math.cos(t),
				h * (u - 3 * Math.max(0, u - 0.74) ** 2),
				d * Math.sin(t),
			];
		};
	});
}
