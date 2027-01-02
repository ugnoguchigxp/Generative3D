/** Where a castle is put, and the yards it is made of: grown over the ground, or drawn with a line and a peg. */
import { mix } from "../vector";
import type { Told } from "../landmark/kit";
import {
	areaOf,
	awayFrom,
	filling,
	gap,
	grown,
	N,
	offRim,
	onSide,
	outlineOf,
	type P,
	placeOf,
	sidesOf,
	SIZE,
	type Squares,
	squareOf,
	STEP,
	waysFrom,
	widened,
} from "./ground";
import type { Idea } from "./ideas";
import type { Age, Land } from "./values";

export type Role = "inner" | "motte" | "ring" | "outer";
export type Ward = {
	role: Role;
	/** Its outline: who walks along it has the outside to the left. */
	rim: P[];
	/** How high its ground lies. */
	level: number;
	/** Whose ideas its walls follow. */
	age: Age;
};
export type Site = {
	h: Float32Array;
	wet: (k: number) => boolean;
	/** The square the castle is built round. */
	core: number;
	/** The square where the road comes in from the world. */
	town: number;
	/** How easily each square is reached by those who do not come by the gate. */
	threat: Float64Array;
};

/** High, level for as far as the ward is wide, and away from the edge of what is known. */
export function siteOf(
	h: Float32Array,
	water: number,
	land: Land,
	area: number,
	r: () => number,
): Site {
	const wet = (k: number) => h[k]! < water + 0.4;
	const wide = Math.max(12, Math.sqrt(area) * 0.42);
	const level = land === "flat" || land === "lake";
	const stray: P =
		land === "lake"
			? [(r() - 0.5) * 40, 12 + r() * 26]
			: level
				? [(r() - 0.5) * 60, (r() - 0.7) * 50]
				: [0, -12];
	let [core, best] = [squareOf([0, 0]), -Infinity];
	for (let j = 45; j < N - 45; j += 2)
		for (let i = 45; i < N - 45; i += 2) {
			const k = j * N + i;
			const p = placeOf(k);
			let [rough, wets] = [0, 0];
			for (let a = 0; a < 8; a++) {
				const q = squareOf([
					p[0] + wide * Math.cos(a * 0.785),
					p[1] + wide * Math.sin(a * 0.785),
				]);
				rough += Math.abs(h[q]! - h[k]!);
				if (wet(q)) wets++;
			}
			const score =
				h[k]! - rough * 0.35 - wets * 9 - gap(p, stray) * (level ? 0.3 : 0.06);
			if (score > best) [core, best] = [k, score];
		}
	const rim: number[] = [];
	for (let i = 0; i < N; i++)
		rim.push(i, (N - 1) * N + i, i * N, i * N + N - 1);
	const dry = rim.filter((k) => !wet(k));
	const threat = waysFrom(h, dry, (k) => !wet(k)).cost;
	// (Where water lies all round, the town is on the shore that the visitor comes to.)
	const out = waysFrom(h, [core], (k) => !wet(k)).cost;
	const shore = !dry.some((k) => Number.isFinite(out[k]!));
	const cost = (k: number) => {
		const [x, z] = placeOf(k);
		return (shore ? Math.abs(x) : out[k]!) - z * (shore ? 4 : 0.9);
	};
	const town = dry
		.filter((k) => shore || Number.isFinite(out[k]!))
		.reduce((a, b) => (cost(b) < cost(a) ? b : a));
	return { h, wet, core, town, threat };
}

/** Two thirds of its ground lie no higher. */
function levelOf(h: Squares, isIn: Uint8Array) {
	const all: number[] = [];
	for (let k = 0; k < SIZE; k++) if (isIn[k]) all.push(h[k]!);
	all.sort((a, b) => a - b);
	return all[Math.floor(all.length * 0.6)] ?? 0;
}

/** `added`: later owners have put a stronger wall round it, or before it. */
export function wardsOf(
	site: Site,
	idea: Idea,
	age: Age,
	added: boolean,
	told: Told,
): Ward[] {
	const { h, wet, core, town } = site;
	const wards: Ward[] = [];
	const middle = placeOf(core);
	/** The shortest side that a gate or two towers have room on. */
	const least = idea.thick ? idea.thick * 2 + 5 : 6.5;
	const [cos, sin] = [Math.cos(idea.turn), Math.sin(idea.turn)];
	/** How far off a place is, for one who counts in the yard's own measure. */
	const measure = ([x, z]: P, [cx, cz]: P) => {
		const [dx, dz] = [x - cx, z - cz];
		const u = Math.abs(dx * cos - dz * sin) / Math.sqrt(idea.long);
		const v = Math.abs(dx * sin + dz * cos) * Math.sqrt(idea.long);
		return mix(Math.hypot(u, v), Math.max(u, v) * 1.13, idea.straight);
	};
	const scored = (seat: P, level: number, not?: Float64Array, apart = 0) => {
		const out = new Float32Array(SIZE);
		for (let k = 0; k < SIZE; k++)
			out[k] =
				wet(k) || (not && not[k]! < apart)
					? Infinity
					: measure(placeOf(k), seat) +
						5.5 * Math.max(0, level - h[k]! - 2.5) +
						2.5 * Math.max(0, h[k]! - level - 5);
		return out;
	};
	/** An outline with a line and a peg, if the land lets one: less of it if there is less room. */
	const drawn = (sides: number, area: number, seat: P) => {
		for (const part of [1, 0.85, 0.7]) {
			const wide = Math.sqrt(
				(area * part) / (sides * 0.5 * Math.sin((2 * Math.PI) / sides)),
			);
			const lengthen = Math.sqrt(sides === 4 || sides === 6 ? idea.long : 1);
			const rim = Array.from({ length: sides }, (_, i): P => {
				// (A side of it, not a corner, looks towards the visitor.)
				const a = ((i + 0.5) / sides) * 2 * Math.PI + Math.PI / 2;
				const [u, v] = [
					Math.cos(a) * wide * lengthen,
					(Math.sin(a) * wide) / lengthen,
				];
				return [seat[0] + u * cos + v * sin, seat[1] - u * sin + v * cos];
			});
			const isIn = filling(areaOf(rim) < 0 ? rim.reverse() : rim);
			const level = levelOf(h, isIn);
			let fits = true;
			for (let k = 0; k < SIZE && fits; k++)
				if (isIn[k]) fits = !wet(k) && Math.abs(h[k]! - level) < 5.5;
			if (fits) return rim;
		}
		return undefined;
	};
	const put = (role: Role, rim: P[], own = age) => {
		if (rim.length < 3) return false;
		wards.push({ role, rim, level: levelOf(h, filling(rim)), age: own });
		return true;
	};
	const taken = () => {
		const all = new Uint8Array(SIZE);
		for (const { rim } of wards)
			for (const [k, v] of filling(rim).entries()) if (v) all[k] = 1;
		return all;
	};

	if (idea.layout === "motte") {
		const wide = Math.sqrt(idea.area / Math.PI);
		const rim = Array.from({ length: 9 }, (_, i): P => {
			const a = (i / 9) * 2 * Math.PI;
			return [middle[0] + Math.cos(a) * wide, middle[1] + Math.sin(a) * wide];
		});
		put("motte", rim);
		// (Thrown up from what is dug out round it.)
		wards[0]!.level = h[core]! + 5.5 + wide * 0.28;
	} else {
		const own = idea.sides ? drawn(idea.sides, idea.area, middle) : undefined;
		if (idea.sides && !own)
			told.push(
				`its outline follows the land: ${idea.sides} straight sides do not fit there`,
			);
		const isIn = () =>
			grown(core, scored(middle, h[core]!), idea.area / STEP ** 2);
		if (
			!put(
				"inner",
				own ?? outlineOf(isIn(), mix(5.2, 4.4, idea.straight), least),
			)
		)
			throw new RangeError("the land has no room for a castle");
		if (idea.layout === "ring") ringed(own !== undefined, age);
		else if (added && idea.layout === "one")
			ringed(own !== undefined, "concentric");
	}
	function ringed(drawnOne: boolean, own: Age) {
		const inner = wards[0]!;
		const apart = Math.max(idea.apart, 14.5);
		if (drawnOne) {
			const rim = widened(inner.rim, apart);
			if (rim.every((p) => !wet(squareOf(p)))) return put("ring", rim, own);
		}
		const away = awayFrom(filling(inner.rim));
		const score = away.map((d, k) =>
			wet(k) || d + 1.4 * Math.max(0, inner.level - h[k]! - 8) > apart
				? Infinity
				: d,
		);
		const rim = outlineOf(
			grown(core, Float32Array.from(score), SIZE),
			5.4,
			least + 2,
		);
		const room = sidesOf(rim).reduce((low, side) => {
			for (let t = 0; t < side.long; t += 3)
				low = Math.min(low, offRim(inner.rim, onSide(side, t)));
			return low;
		}, Infinity);
		if (rim.length > 3 && room > 9) return put("ring", rim, own);
		// On a narrow ridge it stands on ground that is built up for it.
		const built = widened(inner.rim, apart);
		const falls = (p: P) =>
			wet(squareOf(p)) || inner.level - h[squareOf(p)]! > 24;
		if (!built.some(falls)) return put("ring", built, own);
		told.push("no second wall goes round it: the land falls away too near");
		return false;
	}
	const before = added && idea.layout !== "one";
	const rows = idea.rows + (before ? 1 : 0);
	const cost = rows
		? waysFrom(h, [town], (k) => !wet(k)).cost
		: new Float64Array();
	for (let n = 0; n < rows; n++) {
		const late = before && n === rows - 1;
		const last = wards.at(-1)!;
		const from = awayFrom(filling(last.rim));
		const all = awayFrom(taken());
		const area =
			idea.area *
			(idea.layout === "motte"
				? 4.6
				: idea.layout === "ring"
					? 0.8
					: late
						? 1.7
						: 1.1);
		const apart =
			idea.layout === "motte" && !n
				? (last.level - h[core]!) / 0.62 + 5
				: idea.apart;
		const half = Math.sqrt(area / Math.PI) * 0.85;
		// It lies on the way that a visitor comes, and as high as may be.
		const floor = idea.layout === "motte" && !n ? h[core]! : last.level;
		const seats: number[] = [];
		for (let k = 0; k < SIZE; k++) {
			const [x, z] = placeOf(k);
			if (Math.abs(x) > 124 || Math.abs(z) > 124 || wet(k)) continue;
			// (Stairs lead from one to the next.)
			if (Math.abs(h[k]! - floor) > 6.5 + apart * 0.5) continue;
			if (all[k]! > apart + half * 0.8 && from[k]! < apart + half * 1.15)
				seats.push(k);
		}
		const steep = 1.9 + 1.3 * idea.straight;
		const score = (k: number) => {
			let wets = 0;
			for (let a = 0; a < 8; a++) {
				const [x, z] = placeOf(k);
				if (
					wet(
						squareOf([
							x + half * Math.cos(a * 0.785),
							z + half * Math.sin(a * 0.785),
						]),
					)
				)
					wets++;
			}
			return (
				(Number.isFinite(cost[k]!)
					? cost[k]! * 0.35
					: 150 - placeOf(k)[1] * 2.2) +
				steep * Math.abs(h[k]! - floor) +
				wets * 22
			);
		};
		const seat = seats.reduce(
			(a, b) => (score(b) < score(a) ? b : a),
			seats[0] ?? -1,
		);
		const isIn =
			seat < 0
				? undefined
				: grown(
						seat,
						scored(placeOf(seat), h[seat]!, all, apart),
						area / STEP ** 2,
					);
		const rim = isIn ? outlineOf(isIn, 5.2, least) : [];
		if (rim.length < 4 || Math.abs(areaOf(rim)) < area * 0.4) {
			told.push(
				`it has ${wards.length} wards, not ${wards.length + rows - n}: there is no room for more`,
			);
			break;
		}
		put("outer", rim, late ? "concentric" : age);
	}
	return wards;
}
