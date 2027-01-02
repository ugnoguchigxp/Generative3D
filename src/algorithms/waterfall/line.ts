import type { Place } from "./kinds";

/** One place on a line: `u` metres along it, and the way that the water falls there, square to it. */
export type Along = { u: number; x: number; z: number; nx: number; nz: number };

/** A round line through `places`, by Catmull and Rom: a place on it every `step` metres or a little less, with both ends. */
export function rounded(places: readonly Place[], step: number): Along[] {
	const at = (i: number): Place => {
		const last = places.length - 1;
		if (i < 0)
			return [
				2 * places[0]![0] - places[1]![0],
				2 * places[0]![1] - places[1]![1],
			];
		if (i > last)
			return [
				2 * places[last]![0] - places[last - 1]![0],
				2 * places[last]![1] - places[last - 1]![1],
			];
		return places[i]!;
	};
	const close: Place[] = [];
	const FINE = 24;
	for (let i = 0; i + 1 < places.length; i++) {
		const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
		for (let k = 0; k < FINE; k++) {
			const t = k / FINE;
			const on = (n: 0 | 1) =>
				0.5 *
				(2 * b[n] +
					(c[n] - a[n]) * t +
					(2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t +
					(3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t);
			close.push([on(0), on(1)]);
		}
	}
	close.push(places.at(-1)!);
	const lengths = [0];
	for (let i = 1; i < close.length; i++)
		lengths.push(
			lengths[i - 1]! +
				Math.hypot(
					close[i]![0] - close[i - 1]![0],
					close[i]![1] - close[i - 1]![1],
				),
		);
	const long = lengths.at(-1)!;
	const many = Math.max(2, Math.ceil(long / step));
	let k = 0;
	const even = Array.from({ length: many + 1 }, (_, i): Place => {
		const u = (long * i) / many;
		while (k + 2 < close.length && lengths[k + 1]! < u) k++;
		const t = (u - lengths[k]!) / (lengths[k + 1]! - lengths[k]! || 1);
		const [a, b] = [close[k]!, close[k + 1]!];
		return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
	});
	return even.map(([x, z], i) => {
		const a = even[Math.max(0, i - 1)]!;
		const b = even[Math.min(many, i + 1)]!;
		const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
		const far = Math.hypot(dx, dz) || 1;
		return { u: (long * i) / many, x, z, nx: -dz / far, nz: dx / far };
	});
}

/** The place `u` metres along a line, between two of its own; at its ends it stays. */
export function placeAt(line: readonly Along[], u: number): Along {
	const last = line.length - 1;
	const k = Math.min(
		last - 1,
		Math.max(0, Math.floor((u / line[last]!.u) * last)),
	);
	const [a, b] = [line[k]!, line[k + 1]!];
	const t = Math.min(1, Math.max(0, (u - a.u) / (b.u - a.u)));
	const of = (key: keyof Along) => a[key] + (b[key] - a[key]) * t;
	return { u, x: of("x"), z: of("z"), nx: of("nx"), nz: of("nz") };
}
