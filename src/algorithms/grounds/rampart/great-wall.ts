import { randomOf } from "../../random";
import { noise2 } from "../../value-noise";
import type { Options } from "./types";

/** A continuous range, so the wall may continue past either end. The line of
 * high ground crosses the X axis at the passes, every 180 metres. */
function mountains(seed: number) {
	const roll = randomOf(seed, 520);
	const bend = 30 + roll() * 12,
		skew = roll() * 14 - 7,
		phase = roll() * Math.PI * 2;
	return (x: number, z: number) => {
		const u = (x * Math.PI) / 180;
		const crest = bend * Math.sin(u) + skew * Math.sin(2 * u);
		const d = z - crest;
		// Ease the grade near the three road crossings. Only this generated
		// landscape has level passes. Caller-supplied heights are never changed.
		const v = u - 0.5 * Math.sin(2 * u),
			along = (v * 180) / Math.PI;
		const rise =
			67 +
			14 * Math.sin(v + phase) +
			5 * Math.cos(2 * v) +
			8 * noise2(along / 90, 0, seed);
		const foothills =
			26 * noise2(x / 95, z / 66, seed + 10) +
			8 * noise2(x / 28, z / 22, seed + 5);
		const ridge = 1 / (1 + (d / 88) ** 2);
		return (
			rise * ridge +
			foothills * (1 - ridge) +
			1.3 * noise2(along / 16, z / 17, seed + 11)
		);
	};
}

export function greatWallOptions(
	{ path, land, ...rest }: Partial<Omit<Options, "style">>,
	seed: number,
): Options {
	const range = !land && !path;
	return {
		style: "great-wall",
		walk: true,
		towerSpacing: 90,
		land: range
			? mountains(seed)
			: (land ?? (path?.kind === "ridge" ? "ridge" : "flat")),
		path: path ?? {
			kind: "ridge",
			from: [-360, 0],
			to: [360, 0],
			via: range
				? [
						[-180, 0],
						[0, 0],
						[180, 0],
					]
				: [],
		},
		...rest,
	};
}
