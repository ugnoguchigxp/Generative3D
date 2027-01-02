import {
	HALF,
	SIZE,
	STEP,
	N,
	between,
	gap,
	offLine,
	onSide,
	placeOf,
	squareOf,
	wayTo,
	waysFrom,
	type P,
	type Side,
} from "../../castle/ground";
import { castleValues } from "../../castle/values";
import { heightAt } from "../../field";
import { landOf } from "../../terrain/wide";
import { both, counted, listed, seeded, within } from "../../limits";
import { rectangle, wallSides } from "./sections";
import {
	enemyTower,
	styles,
	type Options,
	type Path,
	type Site,
} from "./types";

const check = (p: P) => both("wall point", p, -1e6, 1e6);

export function terrain(o: Options, seed: number): Site {
	seeded(seed);
	if (!Object.hasOwn(styles, o.style)) throw new RangeError("wall style");
	within("wall height", o.height ?? styles[o.style].height, 3, 18);
	within("tower spacing", o.towerSpacing ?? 60, 12, 2000);
	for (const g of [...(o.gates ?? []), ...(o.crossings ?? [])]) {
		if ("at" in g) check(g.at);
		else {
			check(g.from);
			check(g.to);
			within("crossing", gap(g.from, g.to), 0.1, 20000);
		}
		within("gate width", g.width ?? 4, 1.5, 16);
	}
	for (const p of o.towers ?? []) check(p);
	const { land = "flat" } = o;
	let water = -Infinity;
	const read = () => {
		if (typeof land === "function") return land;
		if (typeof land === "object") {
			counted("field cells", land.cells, 2, 65536);
			within("field metres", land.metres, 0.01, 1e7);
			if (
				land.height.length !== land.cells ** 2 ||
				!land.height.every(Number.isFinite)
			)
				throw new RangeError("invalid height field");
			return (x: number, z: number) => heightAt(land, x, z);
		}
		if (!castleValues.land.of.includes(land)) throw new RangeError("land");
		if (land === "flat") return () => 0;
		const g = landOf(land, 1, seed);
		if (land === "lake") water = g.water;
		return g.height;
	};
	const h = read();
	if (o.water !== undefined) {
		within("water", o.water, -1e6, 1e6);
		water = o.water;
	}
	return {
		ground(x, z) {
			const y = h(x, z);
			if (!Number.isFinite(y)) throw new RangeError("ground height");
			return y;
		},
		water,
		blocked: o.blocked ?? (() => false),
		told: [],
		faults: [],
	};
}

/** Intersection distance along the first segment, including shared endpoints. */
export function crossing({ a, on, long }: Side, p: P, q: P) {
	const u = q[0] - p[0],
		v = q[1] - p[1],
		x = p[0] - a[0],
		z = p[1] - a[1];
	const k = on[0] * v - on[1] * u;
	if (Math.abs(k) < 1e-9) return;
	const s = (x * v - z * u) / k,
		t = (x * on[1] - z * on[0]) / k;
	if (t >= 0 && t <= 1 && s >= 0 && s <= long) return s;
}

export function validate(sides: Side[], closed: boolean) {
	let length = 0;
	for (const [i, s] of sides.entries()) {
		length += s.long;
		within("length", length, 0.1, 20000);
		within("section", s.long, 0.1, 20000);
		for (let j = 0; j < i - 1; j++) {
			if (closed && j === 0 && i === sides.length - 1) continue;
			const t = sides[j]!;
			if (
				crossing(t, s.a, s.b) !== undefined ||
				Math.min(
					offLine(t.a, s.a, s.b),
					offLine(t.b, s.a, s.b),
					offLine(s.a, t.a, t.b),
					offLine(s.b, t.a, t.b),
				) < 1e-6
			)
				throw new RangeError("wall crosses itself");
		}
	}
	return length;
}

/** Move each face out only as far as needed. Never shrink the town inside it. */
function enclosure(
	p: Extract<Path, { kind: "enclose" }>,
	site: Site,
	foot: number,
	crossings: Options["crossings"],
) {
	const { centre, width, depth } = p;
	check(centre);
	within("width", width, 12, 4000);
	within("depth", depth, 12, 4000);
	const rim = rectangle(centre, width, depth);
	const sides = wallSides(rim, true);
	const extra = sides.map((s) => {
		let score = Infinity,
			best = 0;
		for (let d = 0; d <= 32; d += 2) {
			const side = { ...s, a: onSide(s, 0, d) };
			if (
				crossings?.some(
					(c) =>
						crossing(s, c.from, c.to) !== undefined &&
						crossing(side, c.from, c.to) === undefined,
				)
			)
				break;
			const openings = crossings
				?.filter((c) => c.kind === "water")
				.map((c) => ({
					t: crossing(side, c.from, c.to),
					r: (c.width ?? 4) / 2,
				}));
			let cost = d;
			let prev = site.ground(...side.a);
			for (let t = 0; t <= s.long; t += 1) {
				if (
					openings?.some((h) => h.t !== undefined && Math.abs(t - h.t) <= h.r)
				)
					continue;
				const at = (v: number) => onSide(side, t, v);
				const y = site.ground(...at(0));
				const a = site.ground(...at(-foot)),
					b = site.ground(...at(foot));
				if (
					Math.min(a, b, y) <= site.water ||
					[-foot, 0, foot].some((v) => site.blocked(...at(v)))
				)
					cost += 500;
				cost +=
					Math.max(
						0,
						Math.abs(y - prev) - 0.3,
						Math.abs(a - b) / (2 * foot) - 0.6,
					) * 10;
				prev = y;
			}
			if (cost < score) {
				score = cost;
				best = d;
			}
			if (score <= d) break;
		}
		return best;
	});
	if (extra.some(Boolean))
		site.told.push(
			"enclosure expanded (south, east, north, west): " + extra.join(", "),
		);
	return rim.map(([x, z], i): P => [
		x + (i === 1 || i === 2 ? extra[1]! : -extra[3]!),
		z + (i < 2 ? extra[0]! : -extra[2]!),
	]);
}

/** Search in a frame along the chord. Scale both run and elevation, so that
 * grade costs are independent of the size and world position of the grid. */
function ridge(a: P, b: P, site: Site, foot: number): P[] {
	const length = gap(a, b);
	within("ridge length", length, 0.1, 20000);
	const radius = HALF - 10 * STEP,
		scale = length / (2 * radius);
	const mid = between(a, b, 0.5),
		c = (b[0] - a[0]) / length,
		s = (b[1] - a[1]) / length;
	const world = (k: number): P => {
		const [x, z] = placeOf(k);
		return [mid[0] + scale * (c * x - s * z), mid[1] + scale * (s * x + c * z)];
	};
	const h = new Float64Array(SIZE),
		open = new Uint8Array(SIZE);
	for (let k = 0; k < SIZE; k++) {
		const [x, z] = world(k),
			y = site.ground(x, z);
		h[k] = y / scale;
		if (
			y > site.water &&
			!site.blocked(x, z) &&
			[-foot, foot].every((d) => {
				const a = x - d * s,
					b = z + d * c;
				return site.ground(a, b) > site.water && !site.blocked(a, b);
			})
		)
			open[k] = 1;
	}
	// Prefer a local crest to climbing a sheer face to the highest point.
	const near = Math.max(1, Math.min(24, Math.round(24 / (STEP * scale))));
	const dear = (k: number) => {
		const j = Math.floor(k / N);
		const l = h[k - Math.min(j, near) * N]!,
			r = h[k + Math.min(N - 1 - j, near) * N]!;
		const rise = (h[k]! - Math.max(l, r)) / (STEP * near);
		return 1 + 2 / (1 + Math.exp(9 * (rise - 0.08)));
	};
	const start = squareOf([-radius, 0]),
		end = squareOf([radius, 0]);
	const way = waysFrom(h, [start], (k) => !!open[k], { steep: 0.48, dear });
	const points = wayTo(way, end).map(world);
	if (!points.length) {
		site.faults.push({ section: 0, at: a, reason: "no ridge route" });
		return [a, b];
	}
	points[0] = a;
	points[points.length - 1] = b;
	// Remove grid zigzags, but keep a bend required to clear an obstacle.
	const smooth = (i: number, j: number): P[] => {
		const p = points[i]!,
			q = points[j]!;
		if (j <= i + 1) return [p];
		let far = 0,
			split = i;
		for (let k = i + 1; k < j; k++) {
			const d = offLine(points[k]!, p, q);
			if (d > far) {
				far = d;
				split = k;
			}
		}
		if (far <= Math.max(foot * 0.85, STEP * scale)) {
			const n = Math.ceil(gap(p, q));
			let clear = true;
			for (let k = 1; k < n; k++) {
				const at = between(p, q, k / n);
				if (
					[-foot, 0, foot].some(
						(d) =>
							site.ground(at[0] - d * s, at[1] + d * c) <= site.water ||
							site.blocked(at[0] - d * s, at[1] + d * c),
					)
				) {
					clear = false;
					break;
				}
			}
			if (clear || split === i) return [p];
		}
		return [...smooth(i, split), ...smooth(split, j)];
	};
	return [...smooth(0, points.length - 1), b];
}

export function route(o: Options, site: Site, foot: number) {
	const p = o.path;
	if (p.kind === "enclose") return enclosure(p, site, foot, o.crossings);
	if (p.kind === "line") {
		listed("wall points", p.points, p.closed ? 3 : 2, 2048);
		p.points.forEach(check);
		return p.points.slice();
	}
	const via = [p.from, ...(p.via ?? []), p.to];
	listed("waypoints", via, 2, 128);
	via.forEach(check);
	// Keep a straight, level stretch through a pass. Approaching a gate
	// from two independent searches could otherwise put a kink in its opening.
	const result: P[] = [p.from];
	const leg = (to: P) => {
		const from = result.at(-1)!;
		const first = site.faults.length;
		result.push(...ridge(from, to, site, foot).slice(1));
		if (site.faults.length > first)
			site.faults[first]!.section = result.indexOf(from);
	};
	for (let i = 1; i < via.length - 1; i++) {
		const q = via[i]!,
			prev = via[i - 1]!,
			next = via[i + 1]!;
		const g = o.gates?.find((g) => gap(g.at, q) < 0.01);
		const post =
			o.style === "great-wall" && o.towers?.some((at) => gap(at, q) < 0.01);
		if (!g && !post) {
			leg(q);
			continue;
		}
		const reach = foot + (g ? (g.width ?? 4) / 2 : enemyTower.radius) + 2;
		if (
			Math.min(gap(prev, q), gap(next, q)) <= 2 * reach ||
			gap(prev, next) < 1e-6
		) {
			leg(q);
			continue;
		}
		const side = (s: number): P => [
			q[0] + s * (next[0] - prev[0]),
			q[1] + s * (next[1] - prev[1]),
		];
		const d = reach / gap(prev, next);
		leg(side(-d));
		result.push(side(d));
	}
	leg(p.to);
	return result;
}
