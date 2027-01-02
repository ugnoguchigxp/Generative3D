import {
	arc,
	bezier,
	curved,
	distance,
	polyline,
	reverses,
	rimmed,
} from "./comic-curves";
import { face, inStrip, type Face, type Point, type Ring } from "./comic-clip";
import {
	candidates,
	checkStroke,
	defaults,
	stroke,
	type Stroke,
} from "./comic-rays";
import { both, counted, listed, positive, within } from "./limits";

type Item<Kind extends string> = {
	kind: Kind;
	id: string;
	at: Point;
	whole?: boolean;
} & Partial<Stroke>;
export type Parallel = Item<"parallel"> & { size: number; band: number };
export type Trail = Item<"trail"> & {
	points: readonly Point[];
	clearance: number;
	band: number;
};
export type Shiver = Item<"shiver"> & {
	radii: Point;
	span: number;
	amplitude: number;
};
const marks = {
	sweat: { spread: 0.25, bulge: 0.45, skew: 0.08 },
	tear: { spread: 0.41, bulge: 0.64, skew: 0.03 },
	anger: { gap: 0.18, bend: 0.23 },
	star: { tips: 4, inner: 0.27, aspect: 0.78, bend: 0.22 },
	gloom: {},
	dizzy: { turns: 1.65, stars: 0, phase: 0, aspect: 0.62 },
	question: { bend: 0.29, dot: 0.075, gap: 0.12 },
	exclaim: { dot: 0.075, gap: 0.12 },
};
export type MarkName = keyof typeof marks;
type MarkOptions = Partial<
	Record<
		| "spread"
		| "bulge"
		| "skew"
		| "gap"
		| "bend"
		| "tips"
		| "inner"
		| "aspect"
		| "turns"
		| "stars"
		| "phase"
		| "dot",
		number
	>
>;
export type Mark = Item<"mark"> & {
	mark: MarkName;
	size: number;
	shape?: MarkOptions;
	mirror?: boolean;
};
export type Extra = Parallel | Trail | Shiver | Mark;
type Values = Extra & Stroke;

export function checkExtra(item: Extra, short: number): Values {
	const fields = {
		parallel: ["size", "band"],
		trail: ["points", "clearance", "band"],
		shiver: ["radii", "amplitude"],
		mark: ["mark", "size", "shape", "mirror"],
	};
	const name = (key: string) => item.id + "." + key;
	if (!Object.hasOwn(fields, item.kind)) throw new RangeError(name("kind"));
	const v = { ...defaults, ...item };
	for (const key of Object.keys(item))
		if (
			!Object.hasOwn(defaults, key) &&
			!["kind", "id", "at", "whole", ...fields[item.kind]].includes(key)
		)
			throw new RangeError(name(key));
	both(name("at"), item.at, -1e9, 1e9);
	if (item.whole !== undefined && typeof item.whole !== "boolean")
		throw new RangeError(name("whole"));
	checkStroke(v, short);
	switch (v.kind) {
		case "parallel":
			positive(name("size"), v.size);
			positive(name("band"), v.band);
			break;
		case "trail":
			listed(name("points"), v.points, 0, 16);
			for (const point of v.points) both(name("points"), point, -1e9, 1e9);
			within(name("clearance"), v.clearance, 0, 1e9);
			within(name("band"), v.band, 0, 1e9);
			break;
		case "shiver":
			both(name("radii"), v.radii, 1e-6, 1e9);
			within(name("span"), v.span, 1e-6, 2 * Math.PI);
			within(name("amplitude"), v.amplitude, 0, 0.5);
			break;
		case "mark": {
			positive(name("size"), v.size);
			if (!Object.hasOwn(marks, v.mark)) throw new RangeError(name("mark"));
			if (v.mirror !== undefined && typeof v.mirror !== "boolean")
				throw new RangeError(name("mirror"));
			if (
				v.shape !== undefined &&
				(!v.shape || typeof v.shape !== "object" || Array.isArray(v.shape))
			)
				throw new RangeError(name("shape"));
			for (const [key, value] of Object.entries(v.shape ?? {})) {
				const field = name("shape." + key);
				if (!Object.hasOwn(marks[v.mark], key)) throw new RangeError(field);
				switch (key) {
					case "tips":
						counted(field, value, 3, 12);
						break;
					case "stars":
						counted(field, value, 0, 8);
						break;
					case "turns":
						within(field, value, 0.75, 3);
						break;
					case "skew":
						within(field, value, -0.4, 0.4);
						break;
					case "phase":
						within(field, value, -2 * Math.PI, 2 * Math.PI);
						break;
					case "bend":
						within(field, value, 0, 0.45);
						break;
					case "dot":
						within(field, value, 0.025, 0.13);
						break;
					case "gap":
						within(field, value, 0.05, 0.3);
						break;
					default:
						within(field, value, 0.06, 1);
				}
			}
		}
	}
	return v;
}

export function extraCount(v: Values) {
	if (v.kind !== "mark" || v.mark === "gloom") return v.groups * v.perGroup;
	if (v.mark === "anger") return 4;
	if (v.mark === "question" || v.mark === "exclaim") return 2;
	if (v.mark === "dizzy") return v.shape?.stars || 1;
	return 1;
}

export type Geometry = {
	k: number;
	g: number;
	j: number;
	theta: number;
	length: number;
	opacity: number;
	points?: { at: Point; u: number; width: number }[];
	outline: (rim: number) => Face;
	strip?: (mask: Ring) => Ring;
	hole?: Ring;
	checkOutline?: boolean;
};

const still: (i: number) => number = () => 0;
const polar = (radius: number, angle: number): Point => [
	radius * Math.cos(angle),
	radius * Math.sin(angle),
];

function glyphs(v: Values & Mark, error: number) {
	const {
		at: [x, y],
		size,
		aim,
		opacity,
	} = v;
	const c = Math.cos(aim),
		s = Math.sin(aim);
	const local = (points: Ring) =>
		points.map(([x0, b]): Point => {
			const a = v.mirror ? -x0 : x0;
			return [x + size * (a * c - b * s), y + size * (a * s + b * c)];
		});
	const curveError = error / size / 4;
	const brush = v;
	const shape = { ...marks[v.mark], ...v.shape } as Required<MarkOptions>;
	const result: (Geometry | number)[] = [];
	function line(points: Ring | undefined, k: number, taper: Point = v.taper) {
		const path = points && local(points);
		const made = path && curved({ ...brush, taper }, path, still, error / 2);
		result.push(
			made
				? {
						k,
						g: k,
						j: 0,
						theta: aim,
						length: polyline(path).length,
						opacity,
						...made,
						checkOutline: path.length > 2,
					}
				: k,
		);
	}
	function fill(points: Ring | undefined, k: number) {
		if (!points) {
			result.push(k);
			return;
		}
		const ink = face(local(points));
		result.push({
			k,
			g: k,
			j: 0,
			theta: aim,
			length: 0,
			opacity,
			checkOutline: true,
			outline: (rim) => (rim ? rimmed(ink.outer, rim) : ink),
		});
	}
	function star(
		at: Point,
		radius: number,
		tips: number,
		inner: number,
		aspect: number,
		bend: number,
	) {
		const corners = Array.from({ length: tips * 2 }, (_, i): Point => {
			const [x, y] = polar(
				i % 2 ? radius * inner : radius,
				Math.PI / 2 + (i * Math.PI) / tips,
			);
			return [at[0] + x * aspect, at[1] + y];
		});
		if (!bend) return corners;
		const sides: Ring = [];
		for (const [i, a] of corners.entries()) {
			const b = corners[(i + 1) % corners.length]!;
			const control = (t: number): Point => [
				at[0] + (1 - bend) * (a[0] * (1 - t) + b[0] * t - at[0]),
				at[1] + (1 - bend) * (a[1] * (1 - t) + b[1] * t - at[1]),
			];
			const side = bezier(a, control(1 / 3), control(2 / 3), b, curveError);
			if (!side) return;
			sides.push(...side.slice(0, -1));
		}
		return sides;
	}
	if (v.mark === "sweat" || v.mark === "tear") {
		const top: Point = [shape.skew, 0.5],
			bottom: Point = [0, -0.5];
		const w = shape.spread,
			b = shape.bulge - 0.5;
		const a = bezier(top, [w, b], [w, -0.5], bottom, curveError);
		const z = bezier(bottom, [-w, -0.5], [-w, b], top, curveError);
		fill(a && z && [...a.slice(0, -1), ...z.slice(0, -1)], 0);
	} else if (v.mark === "anger") {
		const gap = shape.gap,
			bend = shape.bend;
		for (let k = 0; k < 4; k++) {
			const curve = bezier(
				[gap, 0.5],
				[gap, bend],
				[bend, gap],
				[0.5, gap],
				curveError,
			);
			line(
				curve?.map(([x, y]) =>
					k === 0 ? [x, y] : k === 1 ? [-y, x] : k === 2 ? [-x, -y] : [y, -x],
				),
				k,
				[0.65, 0.65],
			);
		}
	} else if (v.mark === "star") {
		fill(
			star([0, 0], 0.5, shape.tips, shape.inner, shape.aspect, shape.bend),
			0,
		);
	} else if (v.mark === "dizzy") {
		if (shape.stars) {
			for (let i = 0; i < shape.stars; i++) {
				const [x, y] = polar(
					0.39,
					shape.phase + (i * 2 * Math.PI) / shape.stars,
				);
				fill(star([x, y * shape.aspect], 0.105, 5, 0.48, 1, 0), i);
			}
		} else {
			const sweep = shape.turns * Math.PI * 2;
			// Bound the second derivative of r(t) × (cos(t), sin(t)).
			const steps = Math.ceil(
				sweep * Math.sqrt((0.5 + 0.74 / sweep) / (8 * curveError)),
			);
			const points =
				steps <= 4096
					? Array.from({ length: steps + 1 }, (_, i): Point => {
							const [x, y] = polar(
								0.13 + (0.37 * i) / steps,
								shape.phase + (sweep * i) / steps,
							);
							return [x, y * shape.aspect];
						})
					: undefined;
			line(points, 0, [0.12, 0.75]);
		}
	} else {
		const bottom = -0.5 + 2 * shape.dot + shape.gap;
		if (v.mark === "question") {
			const w = shape.bend;
			const a = bezier(
				[-w, 0.27],
				[-w, 0.58],
				[w, 0.58],
				[w, 0.29],
				curveError,
			);
			const b = bezier([w, 0.29], [w, 0.1], [0, 0.16], [0, bottom], curveError);
			line(a && b && a.concat(b.slice(1)), 0, [0.85, 0.65]);
		} else
			line(
				[
					[0, 0.5],
					[0, bottom],
				],
				0,
				[1, 0.16],
			);
		fill(
			arc(
				[0, -0.5 + shape.dot],
				[shape.dot, shape.dot],
				0,
				2 * Math.PI,
				curveError,
			)?.slice(0, -1),
			1,
		);
	}
	return result;
}

/** Oldest to newest. Split a doubled-back trajectory into separate strokes. */
function trailStrokes(points: Ring) {
	const pieces: Ring[] = [];
	let start = 0;
	for (let i = 1; i < points.length - 1; i++) {
		if (!reverses(points[i - 1]!, points[i]!, points[i + 1]!)) continue;
		pieces.push(points.slice(start, i + 1));
		start = i;
	}
	pieces.push(points.slice(start));
	return pieces;
}

export function* extraGeometry(
	v: Values,
	seed: number,
	error: number,
): Generator<Geometry | number> {
	if (v.kind === "mark" && v.mark !== "gloom") {
		yield* glyphs(v, error);
		return;
	}
	const [x, y] = v.at;
	const history = v.kind === "trail" ? polyline(v.points) : undefined;
	const end = v.kind === "trail" && history ? history.length - v.clearance : 0;
	if (history && end <= 1e-10) return;
	for (const candidate of candidates(v, seed)) {
		const { k, g, j, p, alpha: opacity, fraction, noise } = candidate;
		if (!opacity || !fraction) continue;
		const theta = v.kind === "mark" ? v.aim - Math.PI / 2 : v.aim;
		const info = { k, g, j, theta, opacity };
		if (v.kind === "parallel" || v.kind === "mark") {
			const dx = Math.cos(theta),
				dy = Math.sin(theta);
			const band =
				v.kind === "mark" ? v.size * (v.mirror ? -0.78 : 0.78) : v.band;
			const shift = (p - 0.5) * band;
			const length = v.size * fraction;
			const start: Point =
				v.kind === "mark"
					? [
							x - dy * shift - (dx * v.size) / 2,
							y + dx * shift - (dy * v.size) / 2,
						]
					: [x - dy * shift - dx * length, y + dx * shift - dy * length];
			const path = stroke(
				v,
				start,
				[start[0] + dx * length, start[1] + dy * length],
				noise,
				error / 2,
			);
			if (path) {
				const half = v.width * (0.5 + v.rough) + v.rim + error;
				const strip = (mask: Ring) => inStrip(mask, ...start, -dy, dx, half);
				yield { ...info, length, strip, ...path };
			} else if (length > 1e-10) yield k;
			continue;
		}
		let lines: Ring[] | undefined;
		if (v.kind === "shiver") {
			// A short arc in each candidate's own lane leaves space between the arcs.
			const sweep = (v.span * fraction * (1 - v.gap)) / (v.groups * v.perGroup);
			const angle = v.aim + v.span * (p - 0.5);
			const path = arc(v.at, v.radii, angle - sweep / 2, sweep, error / 4);
			lines = path && [path];
		} else if (history) {
			const shift = (p - 0.5) * v.band;
			const a = history.points.at(-2)!,
				b = history.points.at(-1)!;
			const d = distance(a, b);
			const length = end * fraction;
			if (length <= 1e-10) continue;
			const path = history
				.slice(end - length, end)
				.map(([x, y]): Point => [
					x + (shift * (a[1] - b[1])) / d,
					y + (shift * (b[0] - a[0])) / d,
				]);
			lines = trailStrokes(polyline(path).points);
		}
		if (!lines) {
			yield k;
			continue;
		}
		for (const points of lines) {
			const length = polyline(points).length;
			if (length <= 1e-10) continue;
			const path = curved(
				v.kind === "shiver" ? { ...v, rough: v.amplitude } : v,
				points,
				noise,
				error / 2,
			);
			yield path
				? { ...info, length, ...path, checkOutline: points.length > 2 }
				: k;
		}
	}
}
