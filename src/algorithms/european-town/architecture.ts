import { toned, type Of, type Rgb } from "../house/pieces";
import { randomOf } from "../random";
import type { Site } from "./index";
import type { Lot } from "./lots";

// Select the fabric once per plot. The same building, including its roofline,
// must survive a change of viewing distance.
const colours = {
	london: [
		[0.51, 0.346, 0.245],
		[0.603, 0.414, 0.291],
		[0.448, 0.355, 0.282],
		[0.65, 0.538, 0.389],
	],
	paris: [
		[0.85, 0.785, 0.644],
		[0.797, 0.718, 0.601],
		[0.861, 0.828, 0.733],
		[0.766, 0.679, 0.549],
	],
	vienna: [
		[0.896, 0.745, 0.457],
		[0.785, 0.764, 0.62],
		[0.898, 0.811, 0.67],
		[0.864, 0.655, 0.551],
	],
	budapest: [
		[0.759, 0.56, 0.381],
		[0.714, 0.607, 0.392],
		[0.633, 0.35, 0.223],
		[0.584, 0.361, 0.273],
	],
	madrid: [
		[0.779, 0.448, 0.31],
		[0.843, 0.632, 0.357],
		[0.716, 0.32, 0.242],
		[0.84, 0.7, 0.536],
	],
	amsterdam: [
		[0.443, 0.238, 0.18],
		[0.365, 0.273, 0.222],
		[0.576, 0.305, 0.218],
		[0.371, 0.195, 0.153],
	],
} satisfies Record<Site["region"], Rgb[]>;

const buda: Rgb[] = [
	[0.835, 0.741, 0.571],
	[0.864, 0.774, 0.635],
	[0.736, 0.479, 0.36],
	[0.698, 0.742, 0.613],
];
const finishes: Record<Site["region"], Rgb[]> = {
	madrid: [
		[0.328, 0.183, 0.109],
		[0.256, 0.343, 0.261],
	],
	amsterdam: [
		[0.442, 0.132, 0.102],
		[0.073, 0.204, 0.195],
		[0.073, 0.204, 0.195],
	],
	london: [
		[0.22, 0.133, 0.131],
		[0.124, 0.223, 0.193],
	],
	paris: [
		[0.339, 0.423, 0.48],
		[0.348, 0.412, 0.397],
	],
	budapest: [[0.319, 0.184, 0.113]],
	vienna: [[0.362, 0.404, 0.331]],
};
const spacing = {
	london: 2.06,
	amsterdam: 1.92,
	paris: 2.83,
	madrid: 2.62,
	vienna: 2.57,
	budapest: 2.57,
};
function cover(site: Site, lot: Lot) {
	switch (site.region) {
		case "amsterdam":
			return lot.width >= 10
				? "tile"
				: !lot.refit
					? "steps"
					: lot.key % 2
						? "bell"
						: "neck";
		case "london":
			return "parapet";
		case "paris":
			return site.seen === 1750 ? "mansard" : "steep";
		case "vienna":
			return "hip";
		case "budapest":
			return site.seen === 1890 ? "pavilion" : "tile";
		case "madrid":
			return site.district === "square" ? "slate" : "tile";
	}
}
export function architecture(site: Site, lot: Lot) {
	const { region, seen } = site;
	const { key, width, role } = lot;
	const r = randomOf(key, 604);
	const selection = (site.colour + Math.floor(r() * 4)) % 4;
	const red = region === "paris" && seen === 1600 && key % 3 === 0;
	const pest = region === "budapest" && seen === 1890;
	const ring = region === "vienna" && seen === 1890;
	const plaza = region === "madrid" && site.district === "square";
	const brick =
		red ||
		region === "amsterdam" ||
		region === "london" ||
		(pest && selection >= 2);
	const local = seen === 1750 ? buda : colours.vienna;
	const wall: Of = {
		stuff: brick
			? "brick"
			: region === "paris" || (ring && selection === 1)
				? "ashlar"
				: "plaster",
		tint: red
			? [0.652, 0.378, 0.293]
			: plaza
				? [0.694, 0.321, 0.23]
				: region === "budapest" && !pest
					? local[selection]!
					: toned(colours[region][selection]!, 0.952 + r() * 0.115),
		seed: key % 256,
	};
	const rim: Of =
		region === "amsterdam" || region === "london"
			? { stuff: "paint", tint: [0.895, 0.86, 0.762] }
			: region === "vienna"
				? { stuff: "plaster", tint: [0.958, 0.902, 0.779] }
				: {
						stuff: "ashlar",
						tint: pest
							? [0.858, 0.743, 0.54]
							: region === "madrid"
								? [0.715, 0.637, 0.535]
								: [0.866, 0.808, 0.699],
					};
	const finish = finishes[region];
	const paint: Of = { stuff: "paint", tint: finish[key % finish.length]! };
	const roof = cover(site, lot);
	const pitch = pest ? 2.73 : spacing[region];
	const bays =
		role === "gate"
			? Math.max(1, Math.floor(width / 3))
			: region === "london" && width >= 5 && width < 8.4
				? 3
				: Math.max(1, Math.round(width / pitch));
	return { region, seen, wall, rim, paint, ring, pest, plaza, roof, bays };
}
export type Architecture = ReturnType<typeof architecture>;

export function windowSize(
	style: Architecture,
	lot: Lot,
	l: number,
	bay: number,
	balcony: boolean,
	gallery: boolean,
) {
	const { region, seen, pest } = style;
	const last = l === lot.floors - 1 && l > 1;
	const tall = l === 1 && !last;
	const arch = pest && !gallery && l === 1 && lot.role !== "gate";
	const dimensions: Record<Site["region"], [width: number, height: number]> = {
		london: [1.058, last ? 1.24 : tall ? 2.016 : 1.725],
		amsterdam: [bay * 0.684, last ? 1.486 : 2.138],
		paris: [1.476, seen === 1600 ? 2.319 : last ? 2.139 : 2.748],
		madrid: balcony ? [1.193, 2.298] : [1.01, 1.669],
		budapest: pest ? [1.46, arch ? 2.441 : 1.94] : [1.045, 1.528],
		vienna: [1.26, last ? 1.562 : tall ? 1.919 : 1.737],
	};
	const [width, height] = dimensions[region];
	const sill =
		lot.role === "gate"
			? Math.max(0.93, 4.03 - l * lot.level)
			: balcony
				? 0.145
				: gallery
					? 0.374
					: region === "paris" && l > 0
						? 0.481
						: region === "amsterdam"
							? 0.559
							: tall
								? 0.609
								: 0.842;
	return {
		ww: Math.min(bay * 0.705, width),
		wh: Math.min(
			lot.level - sill - (balcony ? 0.41 : 0.514),
			balcony ? Math.max(2.28, height) : height,
		),
		sill,
		arch,
	};
}
