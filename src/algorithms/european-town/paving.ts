import { canalOf } from "./quay";
import { corner, frame, type Built, type Of, type Rgb } from "../house/pieces";
import { cross, sub, unit, type V } from "../vector";
import { portico, type Site } from "./index";

type Course = { face: Of; scale: number; angle: number };
const course = (
	stuff: Of["stuff"],
	tint: Rgb,
	scale = 1,
	angle = 0,
): Course => ({
	face: { stuff, tint, seed: 174 },
	scale,
	angle,
});
const worn = course("rubble", [0.48, 0.46, 0.42], 1.33);
const setts = course("ashlar", [0.405, 0.397, 0.38], 1.58);
const curb = course("ashlar", [0.49, 0.455, 0.41], 0.74, Math.PI / 2);
const flags = course("paving", [0.53, 0.505, 0.46], 0.77);
const arcs: Course = {
	face: { stuff: "ashlar", tint: setts.face.tint, seed: 225 },
	scale: 1,
	angle: 0,
};
const granite = course("ashlar", [0.326, 0.355, 0.354], 1.87);
const york = course("paving", [0.627, 0.608, 0.542], 0.585, Math.PI / 2);
const inlay = course("tile", [0.871, 0.749, 0.553]);
const sand = course("earth", [0.61, 0.505, 0.397]);
const fired = course("brick", [0.55, 0.346, 0.26], 0.78, Math.PI / 4);
const limestone = course("ashlar", [0.57, 0.498, 0.386], 0.92);
function finish(site: Site): [Course, Course] {
	const { region, seen, district } = site;
	if (region === "madrid" && district === "square") return [sand, sand];
	if (
		(district === "square" && seen >= 1650) ||
		(district === "avenue" && seen >= 1860)
	)
		return [arcs, flags];
	if (region === "madrid") return [worn, limestone];
	if (region === "amsterdam") return [setts, fired];
	if (region === "london") return [granite, york];
	if (region === "paris" && seen === 1750) return [setts, limestone];
	if (seen < 1650) return [worn, site.colour % 2 === 1 ? sand : worn];
	if (district === "court") return [setts, limestone];
	return [
		site.colour % 2 === 0 && seen < 1850 ? worn : setts,
		seen >= 1800 ? flags : curb,
	];
}

/** One uninterrupted course per lane. Its texture coordinates are measured along the
 * road, even through a bend or a change of grade. The edges darken at the gutter. */
export function pave(
	shape: Built,
	site: Site,
	pointAt: (s: number, t: number) => V,
) {
	const { region, district, bend, from, to } = site;
	const length = to - from;
	const width = bend
		? Math.min(39, 0.94 / Math.abs(bend))
		: Math.max(39, site.right + 12, site.left + 12);
	const cellar = region === "london" && !bend && district !== "fork";
	const left = cellar ? -site.left - 0.46 : -width;
	const right = cellar ? site.right + 0.46 : width;
	const [street, walk] = finish(site);
	const arcade = portico(site);
	const broad = district === "court" || district === "square";
	const band = arcade
		? 1.78
		: Math.min(
				district === "avenue" ? (site.seen === 1890 ? 1.46 : 5) : 2.85,
				Math.min(site.left, site.right) * 0.61,
			);
	const canal = canalOf(site);
	// The carriageway falls away from its crown, then rises sharply at
	// the kerbstone. Ease the section back to level at every junction.
	const kerbed =
		!broad && !arcade && !canal && district !== "avenue" && site.seen >= 1700;
	const sides = broad ? [] : [band, band + 0.2];
	if (kerbed) sides.push(band - 0.032, band - 0.255);
	const stripe =
		region === "budapest" &&
		site.seen === 1890 &&
		(district === "court" || district === "avenue" || district === "row");
	const start = broad ? 1.46 : band + 0.31;
	if (stripe) sides.push(start, start + 0.56);
	const edges = [
		...new Set([
			left,
			...sides.flatMap((a) => [-a, a]),
			...(canal ? [canal.middle - canal.half, canal.middle + canal.half] : []),
			0,
			-site.left,
			site.right,
			Math.min(0, 1.1 - site.left),
			Math.max(0, site.right - 1.1),
			right,
		]),
	].sort((a, b) => a - b);
	const n = Math.ceil(length / (bend ? 1 : 2));
	const cuts = Array.from({ length: n + 1 }, (_, i) => (length * i) / n);
	if (canal) {
		for (const end of [canal.start, canal.end])
			if (!cuts.includes(end)) cuts.push(end);
		cuts.sort((a, b) => a - b);
	}
	const origin = frame([0, 0, 0]);
	for (let j = 0; j + 1 < edges.length; j++) {
		const l = edges[j]!,
			r = edges[j + 1]!;
		const mid = Math.abs((l + r) / 2);
		const gutter = !broad && mid > band && mid < band + 0.2;
		const border = stripe && mid > start && mid < start + 0.56;
		const channel = kerbed && mid > band - 0.255 && mid < band;
		const { face, angle, scale } = border
			? inlay
			: channel
				? granite
				: broad || mid <= band
					? street
					: gutter
						? curb
						: walk;
		const c = Math.cos(angle) * scale,
			sn = Math.sin(angle) * scale;
		for (let i = 0; i + 1 < cuts.length; i++) {
			const a = cuts[i]!,
				b = cuts[i + 1]!;
			const water =
				canal &&
				a >= canal.start &&
				b <= canal.end &&
				Math.abs((l + r) * 0.5 - canal.middle) < canal.half;
			const surface = (s: number, t: number): V => {
				if (water) return [s, canal.surface, t];
				const at = pointAt(s, t);
				if (!kerbed || Math.abs(t) >= band) return at;
				const offset = Math.abs(t);
				const drop =
					offset <= band - 0.255 ? (0.044 * offset) / (band - 0.255) : 0.074;
				return [
					at[0],
					at[1] - drop * Math.min(1, s / 2, (length - s) / 2),
					at[2],
				];
			};
			const p = surface(a, r),
				q = surface(b, r),
				v = surface(a, l);
			const normal = unit(cross(sub(q, p), sub(v, p)));
			function add(at: V, s: number, t: number) {
				const u = (from % 900) + s;
				return corner(
					shape,
					origin,
					at,
					normal,
					water ? { stuff: "water", tint: [0.105, 0.224, 0.218] } : face,
					water
						? [s, t]
						: border
							? [u, t - Math.sign(t) * start]
							: [c * u - sn * t, sn * u + c * t],
					Math.min(
						channel ? 0.47 : gutter ? 0.82 : 1,
						0.12 +
							0.88 *
								Math.min(
									1,
									Math.max(0, Math.min(t + site.left, site.right - t) / 1.1),
								),
					),
				);
			}
			const k = add(p, a, r);
			add(q, b, r);
			add(surface(b, l), b, l);
			add(v, a, l);
			shape.index.push(k, k + 1, k + 2, k, k + 2, k + 3);
		}
	}
}
