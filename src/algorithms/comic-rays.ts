import { both, counted, positive, within } from "./limits";
import { hash, randomOf } from "./random";
import { type Point, type Ring, face } from "./comic-clip";

export type Stroke = {
	aim: number;
	span: number;
	groups: number;
	perGroup: number;
	gap: number;
	jitter: number;
	holeAngle: number;
	spacing: "arc" | "angle";
	reach: number;
	vary: number;
	shortRatio: number;
	direction: "in" | "out";
	density: number;
	densityMode: "round" | "fade";
	grow: number;
	opacity: number;
	width: number;
	rim: number;
	power: number;
	rough: number;
	waves: number;
	taper: Point;
};
export const defaults: Stroke = {
	aim: 0,
	span: Math.PI * 2,
	groups: 24,
	perGroup: 3,
	gap: 0.4,
	jitter: 0.2,
	holeAngle: 0,
	spacing: "angle",
	reach: 0.65,
	vary: 0.18,
	shortRatio: 1,
	direction: "in",
	density: 1,
	densityMode: "round",
	grow: 1,
	opacity: 1,
	width: 0.003,
	rim: 0,
	power: 1.5,
	rough: 0,
	waves: 3,
	taper: [0, 1],
};
export type Rays = {
	kind: "rays";
	id: string;
	at: Point;
	hole: Point;
	whole?: boolean;
} & Partial<Stroke> &
	({ edge: true; size?: never } | { edge: false; size: number });
type Values = Rays & Stroke;
const tau = 2 * Math.PI;
export function check(item: Rays, short: number): Values {
	const v = { ...defaults, ...item };
	const name = (key: string) => item.id + "." + key;
	for (const key of Object.keys(item)) {
		if (
			!Object.hasOwn(defaults, key) &&
			!["kind", "id", "at", "hole", "edge", "size", "whole"].includes(key)
		)
			throw new RangeError(name(key));
	}
	if (
		v.kind !== "rays" ||
		typeof v.edge !== "boolean" ||
		(v.whole !== undefined && typeof v.whole !== "boolean")
	)
		throw new RangeError(name("kind/edge/whole"));
	both(name("at"), v.at, -1e9, 1e9);
	both(name("hole"), v.hole, 1e-6, 1e9);
	if (!v.edge) {
		positive(name("size"), v.size);
		if (v.size <= Math.max(...v.hole))
			throw new RangeError(name("size must exceed both radii"));
	} else if (v.size !== undefined) throw new RangeError(name("size with edge"));
	checkStroke(v, short);
	within(name("span"), v.span, Number.MIN_VALUE, tau);
	within(name("holeAngle"), v.holeAngle, -tau, tau);
	if (
		!["angle", "arc"].includes(v.spacing) ||
		!["in", "out"].includes(v.direction)
	)
		throw new RangeError(name("spacing/direction"));
	return v;
}

export function checkStroke(v: Stroke & { id: string }, short: number) {
	const name = (key: string) => v.id + "." + key;
	counted(name("groups"), v.groups, 1, 256);
	counted(name("perGroup"), v.perGroup, 1, 12);
	counted(name("lines"), v.groups * v.perGroup, 1, 512);
	counted(name("waves"), v.waves, 1, 12);
	for (const k of [
		"jitter",
		"vary",
		"shortRatio",
		"reach",
		"grow",
		"opacity",
		"density",
	] as const)
		within(name(k), v[k], 0, 1);
	within(name("width"), v.width, 1e-6, short * 0.05);
	within(name("rim"), v.rim, 0, v.width / 2);
	within(name("gap"), v.gap, 0, 0.95);
	within(name("power"), v.power, 0.25, 4);
	within(name("rough"), v.rough, 0, 0.5);
	within(name("aim"), v.aim, -tau, tau);
	both(name("taper"), v.taper, 0, 1);
	if (!["round", "fade"].includes(v.densityMode))
		throw new RangeError(name("densityMode"));
}

/** Equal distance around an ellipse, including arcs that cross the angle seam. */
function along(v: Values, error: number) {
	const [a, b] = v.hole;
	const start = v.aim - v.span / 2;
	const param = (angle: number) =>
		Math.atan2(
			a * Math.sin(angle - v.holeAngle),
			b * Math.cos(angle - v.holeAngle),
		);
	const begin = param(start);
	const end = param(start + v.span);
	const sweep =
		v.span === tau ? tau : end > begin ? end - begin : end + tau - begin;
	const n = Math.max(
		2,
		Math.ceil(sweep / Math.sqrt((8 * error) / Math.max(a, b))),
	);
	if (n > 8192) throw new RangeError(v.id + ".arc");
	const lengths = [0];
	const step = sweep / n;
	for (let i = 1; i <= n; i++) {
		const t = begin + (i - 0.5) * step;
		lengths.push(
			lengths[i - 1]! +
				2 * Math.sin(step / 2) * Math.hypot(a * Math.sin(t), b * Math.cos(t)),
		);
	}
	return (p: number) => {
		const s = lengths[n]! * p;
		let lo = 0,
			hi = n;
		while (hi - lo > 1) {
			const mid = (lo + hi) >> 1;
			if (lengths[mid]! < s) lo = mid;
			else hi = mid;
		}
		const t =
			begin + (lo + (s - lengths[lo]!) / (lengths[hi]! - lengths[lo]!)) * step;
		return v.holeAngle + Math.atan2(b * Math.sin(t), a * Math.cos(t));
	};
}

/** Rank all candidates before hiding any. Changing density leaves the other angles intact. */
export function candidates(v: Stroke & { id: string }, seed: number) {
	const id = hash(...Array.from(v.id, (c) => c.codePointAt(0)!));
	const total = v.groups * v.perGroup;
	const all = Array.from({ length: total }, (_, k) => {
		const g = Math.floor(k / v.perGroup),
			j = k % v.perGroup;
		const random = (field: number) => randomOf(seed, id, g, j, field)();
		const q = (j + 0.5 + 0.45 * v.jitter * (2 * random(0) - 1)) / v.perGroup;
		const p = (g + v.gap / 2 + (1 - v.gap) * q) / v.groups;
		return {
			k,
			g,
			j,
			p,
			fraction:
				v.reach *
				(1 - v.vary * random(1)) *
				v.grow *
				(k % 2 ? v.shortRatio : 1),
			noise: (i: number) => 2 * randomOf(seed, id, g, j, 3, i)() - 1,
			rank: random(2),
			alpha: v.opacity,
		};
	});
	if (v.density < 1) {
		const x = total * v.density;
		all
			.toSorted((a, b) => a.rank - b.rank || a.k - b.k)
			.forEach((r, i) => {
				r.alpha *=
					v.densityMode === "round"
						? Number(i < Math.floor(x + 0.5))
						: Math.max(0, Math.min(1, x - i));
			});
	}
	return all;
}
export function rays(v: Values, seed: number, error: number) {
	const angle =
		v.spacing === "arc"
			? along(v, error)
			: (p: number) => v.aim + v.span * (p - 0.5);
	return candidates(v, seed).map((candidate) => {
		const theta = angle(candidate.p);
		const r = theta - v.holeAngle;
		return {
			...candidate,
			theta,
			inner: 1 / Math.hypot(Math.cos(r) / v.hole[0], Math.sin(r) / v.hole[1]),
		};
	});
}
export type Brush = Pick<
	Stroke,
	"width" | "rim" | "power" | "rough" | "waves" | "taper"
>;
type Sample = { u: number; at: Point; width: number };
/** A straight stroke with variable width and optional lateral displacement. */
export function stroke(
	v: Brush,
	start: Point,
	end: Point,
	noise: (k: number) => number,
	error: number,
) {
	const dx = end[0] - start[0],
		dy = end[1] - start[1],
		length = Math.hypot(dx, dy);
	if (!(length > 1e-10)) return;
	const nx = -dy / length,
		ny = dx / length;
	const samples = profile(
		v,
		(u, shift) => [
			start[0] + u * dx + nx * shift,
			start[1] + u * dy + ny * shift,
		],
		noise,
		error,
	);
	if (!samples) return;
	const points = samples;
	function outline(rim: number) {
		const left: Ring = [],
			right: Ring = [];
		for (const p of points) {
			const [x, y] = p.at,
				w = p.width / 2 + rim;
			right.push([x - nx * w, y - ny * w]);
			if (w > 0) left.push([x + nx * w, y + ny * w]);
		}
		return face(right.concat(left.reverse()));
	}
	return { points, outline };
}

/** Sample both edges to the same error bound, including every corner. */
export function profile(
	v: Brush,
	point: (u: number, shift: number) => Point,
	noise: (k: number) => number,
	error: number,
	corners: readonly number[] = [],
) {
	const amplitude = v.rough * v.width,
		waves = v.waves;
	const bound =
		(amplitude * (Math.PI ** 2 + 6 * Math.PI * waves + 12 * waves ** 2)) / 8;
	const width = (u: number) =>
		v.width *
		(1 -
			(1 - v.taper[0]) * Math.max(0, 1 - 2 * u) ** v.power -
			(1 - v.taper[1]) * Math.max(0, 2 * u - 1) ** v.power);
	function at(u: number): Sample {
		let shift = 0;
		if (amplitude) {
			const i = Math.floor(waves * u),
				t = waves * u - i;
			const s = t * t * (3 - 2 * t);
			shift =
				amplitude *
				Math.sin(Math.PI * u) *
				((1 - s) * noise(i) + s * noise(i + 1));
		}
		return { u, at: point(u, shift), width: width(u) };
	}
	const points = [at(0)];
	function divide(a: Sample, b: Sample, depth: number): boolean {
		const h = b.u - a.u;
		let deviation = bound * h * h;
		// On either half of the taper, the largest gap is where slope equals secant.
		if (v.power !== 1 && a.width !== b.width) {
			const side = b.u <= 0.5 ? -1 : 1;
			const factor = 1 - v.taper[side === -1 ? 0 : 1];
			const t =
				Math.abs((b.width - a.width) / (2 * h * v.width * v.power * factor)) **
				(1 / (v.power - 1));
			const u = (1 + side * t) / 2;
			if (u > a.u && u < b.u)
				deviation +=
					Math.abs(width(u) - a.width - ((b.width - a.width) * (u - a.u)) / h) /
					2;
		}
		if (deviation <= error) {
			points.push(b);
			return true;
		}
		if (depth >= 12 || points.length > 16384) return false;
		const mid = at((a.u + b.u) / 2);
		return divide(a, mid, depth + 1) && divide(mid, b, depth + 1);
	}
	const breaks = amplitude
		? Array.from({ length: waves }, (_, i) => (i + 1) / waves)
		: [1];
	for (const u of [...new Set([...breaks, ...corners, 0.5])].sort(
		(a, b) => a - b,
	)) {
		if (!divide(points.at(-1)!, at(u), 0)) return;
	}
	return points;
}
