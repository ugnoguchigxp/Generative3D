/** The ledges of rock that carry the city: how far each stands out from under its floor, and where it ends. */
import { clamp, smooth } from "../vector";
import { fbm2, noise2 } from "../value-noise";
import type { Plan } from "./plan";
import {
	bySquares,
	inside,
	offOf,
	outsideOf,
	type Point,
	slopeOn,
	type Tract,
} from "./tracts";
import type { Puts } from "./yard";

/** Water that goes over an edge there wears a cleft for itself. */
export type Fall = Puts["falls"][number];
export type Solid = Exclude<Tract, { kind: "span" }>;
/** A face leans back by so much for each metre up, and its blocks stand out so far at most. */
export const LEAN = 0.11;
export const STANDS = 2.2;
/** No ledge is wider, nor asks what lies farther off. */
const REACH = 19;

/** Along it from the lip, and aside of it. */
export const byFall = ({ at, out }: Fall, x: number, z: number): Point => {
	const [dx, dz] = [x - at[0], z - at[2]];
	return [dx * out[0] + dz * out[2], Math.abs(dx * out[2] - dz * out[0])];
};
/** 1 where water falls, and beside it; 0 some metres off. */
export const worn = (falls: readonly Fall[], x: number, z: number) => {
	let most = 0;
	for (const fall of falls) {
		const [along, aside] = byFall(fall, x, z);
		if (along < -4 || along > 22) continue;
		most = Math.max(
			most,
			1 -
				smooth(
					fall.half + 1.5,
					fall.half + 3.6,
					aside + 1.1 * (noise2(x / 2.3, z / 2.3, 77) - 0.5),
				),
		);
	}
	return most;
};

export function ledgesOf(plan: Plan, seed: number, falls: readonly Fall[]) {
	const solids = plan.tracts.filter((it): it is Solid => it.kind !== "span");
	const spans = plan.tracts.filter((it) => it.kind === "span");
	const wide = (tract: Solid, x: number, z: number) => {
		const rough = fbm2(x / 13, z / 13, seed + 5);
		const shelf = smooth(0.42, 0.74, noise2(x / 17, z / 17, seed + 21));
		// (Round a court it stands out here and there as a shelf that one could plant.)
		const own =
			tract.kind !== "floor" || tract.what === "way"
				? // (By the great stairs there is room for a row of trees.)
					(tract.half > 2 ? 2.7 : 0.6) + rough * 1.6
				: 1.3 + rough * 2 + (tract.what === "court" ? 10 : 6.5) * shelf;
		return own + (0.25 - own) * worn(falls, x, z);
	};
	const topOf = (tract: Solid, x: number, z: number, off: number) =>
		slopeOn(tract, x, z) - tract.wall - 0.25 * Math.max(0, off);
	/** Those whose rock could reach there. */
	const about = bySquares(solids, (tract) => {
		const along = (tract.to - tract.from) / 2;
		const [x, z] = outsideOf(tract, 0, tract.from + along);
		return [x, z, Math.hypot(tract.half, along) + REACH];
	});
	const near = (x: number, z: number) => {
		const own: { tract: Solid; off: number }[] = [];
		for (const tract of about(x, z)) {
			const off = offOf(tract, x, z);
			if (off < REACH) own.push({ tract, off });
		}
		return own;
	};
	/** Metres past the edge of its ledge; less than 0 on it. It keeps clear of every floor that lies lower. */
	const past = (
		{ tract, off }: { tract: Solid; off: number },
		x: number,
		z: number,
		round: ReturnType<typeof near>,
	) => {
		let out = off - wide(tract, x, z);
		const top = topOf(tract, x, z, off);
		for (const other of round) {
			if (other.tract === tract) continue;
			const over = top - slopeOn(other.tract, x, z);
			if (over > 0.4) out = Math.max(out, STANDS + LEAN * over - other.off);
		}
		return out;
	};
	/** Nothing of it may come higher there: under the floors, and under the bridges. */
	const ceiling = (x: number, z: number, round: ReturnType<typeof near>) => {
		let least = Infinity;
		for (const { tract, off } of round)
			least = Math.min(
				least,
				slopeOn(tract, x, z) - 0.5 + 6 * Math.max(0, off - 0.25),
			);
		for (const tract of spans) {
			const [a, b] = inside(tract, x, z);
			const off = Math.max(
				Math.abs(a) - tract.half,
				Math.abs(b) - tract.span / 2 + 0.4,
			);
			least = Math.min(least, tract.y - 4.6 + 5 * Math.max(0, off));
		}
		return least;
	};
	/** The ground on its ledge there. */
	const groundOn = (tract: Solid, x: number, z: number, off: number) =>
		topOf(tract, x, z, off) +
		0.6 * (noise2(x / 4.3, z / 4.3, seed + 3) - 0.5) * smooth(0.6, 3, off);
	return { solids, near, past, groundOn, ceiling };
}
export type Ledges = ReturnType<typeof ledgesOf>;

/** Places round its edge, about so many metres from each other, each with the way out from there. */
export function round(tract: Solid, each: number) {
	const own: { at: Point; way: Point }[] = [];
	const { half, from, to } = tract;
	const origin = outsideOf(tract, 0, 0);
	const put = (aside: number, along: number, turn: number) => {
		const [u, v] = [Math.sin(turn), Math.cos(turn)];
		const tip = outsideOf(tract, u, v);
		own.push({
			at: outsideOf(tract, aside, along),
			way: [tip[0] - origin[0], tip[1] - origin[1]],
		});
	};
	const quarter = Math.PI / 2;
	const sides = [
		{ a: [-half, to], b: [half, to], turn: 0 },
		{ a: [half, to], b: [half, from], turn: quarter },
		{ a: [half, from], b: [-half, from], turn: 2 * quarter },
		{ a: [-half, from], b: [-half, to], turn: 3 * quarter },
	] as const;
	for (const { a, b, turn } of sides) {
		const many = Math.max(
			1,
			Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / each),
		);
		for (let k = 0; k <= many; k++) {
			const t = k / many;
			put(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, turn);
		}
		for (const k of [0.25, 0.5, 0.75]) put(b[0], b[1], turn + quarter * k);
	}
	return own;
}
/** How far out from there its ledge ends; undefined where it has none. */
export function endOf(
	ledges: Ledges,
	tract: Solid,
	{ at, way }: { at: Point; way: Point },
) {
	const most = 17;
	let last = 0;
	for (let w = 0; w <= most; w += 0.3) {
		const [x, z] = [at[0] + way[0] * w, at[1] + way[1] * w];
		const all = ledges.near(x, z);
		const off = offOf(tract, x, z);
		const out = ledges.past({ tract, off }, x, z, all);
		if (out > 0) return w ? clamp(w - 0.3 * (out / (out - last)), 0, w) : 0;
		last = out;
	}
	return most;
}

/** What one sees on top of a ledge: from under its floor out to its rim. `green`: how much may grow there. */
export function topsOf(ledges: Ledges) {
	const position: number[] = [];
	const index: number[] = [];
	const green: number[] = [];
	for (const tract of ledges.solids) {
		const edge = round(tract, 1.5);
		const ends = edge.map((it) => endOf(ledges, tract, it));
		const rows = Math.max(3, Math.ceil(Math.max(...ends) / 1.3) + 2);
		const first = position.length / 3;
		edge.forEach(({ at, way }, k) => {
			const end = ends[k]!;
			for (let j = 0; j <= rows; j++) {
				const w = -0.3 + ((end + 0.5) * j) / rows;
				const [x, z] = [at[0] + way[0] * w, at[1] + way[1] * w];
				const off = Math.max(0, offOf(tract, x, z));
				const y = Math.min(
					ledges.groundOn(tract, x, z, off),
					ledges.ceiling(x, z, ledges.near(x, z)),
				);
				position.push(x, y, z);
				green.push(end > 0.8 ? smooth(0.1, 1.5, end - w) : 0);
			}
		});
		const row = rows + 1;
		for (let k = 0; k < edge.length; k++) {
			const [a, b] = [first + k * row, first + ((k + 1) % edge.length) * row];
			if (!ends[k] && !ends[(k + 1) % edge.length]) continue;
			for (let j = 0; j < rows; j++)
				index.push(a + j, a + j + 1, b + j, b + j, a + j + 1, b + j + 1);
		}
	}
	return { position, index, green };
}
