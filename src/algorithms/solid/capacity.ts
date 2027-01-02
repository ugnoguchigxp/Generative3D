import { listed, placed, positive, within } from "../limits";
import { mix } from "../vector";
import type { Flat } from "./sections";

/** A round cavity, starting at the edge of its floor. Radii and heights in metres, volumes in mL. */
export function capacity(inside: readonly Flat[]) {
	listed("inside of a vessel", inside, 2, 1000);
	const volume = (a: number, b: number, h: number) =>
		(Math.PI * 1e6 * h * (a * a + a * b + b * b)) / 3;
	const sums = [0];
	for (const [i, [r, y]] of inside.entries()) {
		within("radius", r, 0, 1e9);
		placed("height", y);
		if (i === 0) continue;
		const [a, low] = inside[i - 1]!;
		positive("height of a band", y - low);
		positive("width of a band", a + r);
		sums.push(sums[i - 1]! + volume(a, r, y - low));
	}
	const bottom = inside[0]![1];
	const top = inside.at(-1)![1];
	const fullMl = sums.at(-1)!;

	function section(y: number) {
		within("height", y, bottom, top);
		const i = Math.max(
			1,
			inside.findIndex((row) => row[1] >= y),
		);
		const [a, low] = inside[i - 1]!;
		const [b, high] = inside[i]!;
		const r = mix(a, b, (y - low) / (high - low));
		return { radius: r, ml: sums[i - 1]! + volume(a, r, y - low) };
	}

	function heightAt(ml: number) {
		within("volume in mL", ml, 0, fullMl);
		const i = sums.findIndex((total) => total >= ml);
		if (sums[i] === ml) return inside[i]![1];
		const [a, low] = inside[i - 1]!;
		const [b, high] = inside[i]!;
		const share = (ml - sums[i - 1]!) / (sums[i]! - sums[i - 1]!);
		// On a taper, r³ varies linearly with volume. Factoring the difference
		// of cubes also gives the cylindrical case without dividing by b - a.
		const r = Math.cbrt(mix(a ** 3, b ** 3, share));
		return mix(
			low,
			high,
			(share * (a * a + a * b + b * b)) / (a * a + a * r + r * r),
		);
	}

	return { bottom, top, fullMl, heightAt, section };
}
