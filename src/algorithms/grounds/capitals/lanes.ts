import type { P } from "../../house/pieces";
import { hash } from "../../random";
import { sides } from "../han-market";
import { dye, type Kit } from "../han-market/kit";
import { well } from "../han-market/court";
import { cities, type Capital, type Road } from "./index";
import type { frontage } from "./site";
import { ward, wardGate } from "./fort";
import { grass, saddle } from "./steppe";
import { hall, indigo, pennant } from "./timber";
import { counter } from "./shops";

const laneRadius = 1.35;
type Leg = { from: P; to: P; road: Road };
function leg(from: P, to: P): Leg {
	const [x, z] = from,
		[u, v] = to;
	return {
		from,
		to,
		road: [
			Math.min(x, u) - laneRadius,
			Math.min(z, v) - laneRadius,
			Math.max(x, u) + laneRadius,
			Math.max(z, v) + laneRadius,
		],
	};
}

/** The two halves of a block meet on a cross street. At least one back lane takes a dogleg there. */
export function lanesOf(p: Capital, n: number) {
	if (n % 2 === 0) return;
	const seed = hash(p.seed, cities.indexOf(p.values.city), 77);
	const entry = 16 + 2 * (hash(seed, n, 303) % 3);
	const exit = -16 - 2 * (hash(seed, n, 304) % 3);
	const setback = p.h + (p.values.city === "changan" ? 12 : 0);
	const near = setback + 12;
	const bend = hash(seed, n, 306) % 3;
	const lanes = sides.map((side) => {
		const far = near + 10 + 2 * (hash(seed, n, side, 305) % 3);
		const first = hash(seed, n, side, 307) % 2 ? near : far;
		const last = bend === side + 1 ? first : first === near ? far : near;
		const x = side * first,
			u = side * last;
		const legs = [leg([0, entry], [x, entry]), leg([x, entry], [x, 0])];
		if (x !== u) legs.push(leg([x, 0], [u, 0]));
		legs.push(leg([u, 0], [u, exit]), leg([u, exit], [0, exit]));
		return {
			side,
			first,
			last,
			legs,
			shortcut: leg([0, 0], [side * Math.min(first, last), 0]),
		};
	});
	const roads = lanes.flatMap(({ legs, shortcut }) =>
		[...legs, shortcut].map((part) => part.road),
	);
	return { entry, exit, setback, near, lanes, roads };
}
export type Lanes = NonNullable<ReturnType<typeof lanesOf>>;

/** Cut the ground into adjoining rectangles so the paths have neither a step nor overlapping faces. */
function ground(
	k: Kit,
	plan: Lanes,
	base: number,
	half: number,
	water: boolean,
) {
	const soil = dye(water ? 0xb19977 : 0xc5aa83, "earth", base);
	const path =
		base === 62 ? soil : dye(base === 60 ? 0xb69e79 : 0xaa9070, "earth", 64);
	const cuts = (axis: 0 | 1, extent: number) =>
		[
			...new Set([
				-extent,
				extent,
				...(axis === 0 ? [-plan.setback, plan.setback] : []),
				...plan.roads.flatMap((r) => [r[axis]! - 0.37, r[axis + 2]! + 0.37]),
			]),
		].sort((a, b) => a - b);
	const xs = cuts(0, 570),
		zs = cuts(1, half);
	for (let i = 1; i < xs.length; i++)
		for (let j = 1; j < zs.length; j++) {
			const l = xs[i - 1]!,
				r = xs[i]!,
				a = zs[j - 1]!,
				b = zs[j]!;
			const x = (l + r) / 2,
				z = (a + b) / 2;
			const worn =
				Math.abs(x) > plan.setback &&
				plan.roads.some(
					([w, n, e, s]) =>
						x > w - 0.37 && x < e + 0.37 && z > n - 0.37 && z < s + 0.37,
				);
			k.face(
				worn ? path : soil,
				[l, 0, a],
				[l, 0, b],
				[r, 0, b],
				[r, 0, a],
				[a, l],
			);
		}
}

export function buildLanes(
	p: Capital,
	layout: ReturnType<typeof frontage>,
	plan: Lanes,
	base: number,
	half: number,
	homes: boolean,
) {
	const { row, put, tree, courts, rand, tent } = layout;
	const { entry, exit, setback, near, lanes } = plan;
	const steppe = p.values.city === "shangdu",
		tang = p.values.city === "changan";
	put(
		"junction/" +
			[
				base,
				setback,
				entry,
				exit,
				...lanes.flatMap((l) => [l.first, l.last]),
			].join("/"),
		0,
		0,
		0,
		(k) => ground(k, plan, base, half, p.water),
	);
	for (const { side: s, first, last } of lanes) {
		const dir = (-s * Math.PI) / 2,
			outer = Math.max(first, last);
		if (tang)
			for (const z of [entry, 0, exit])
				put("wardGate", s * setback, z, dir, wardGate);
		for (const i of sides) {
			const length = i > 0 ? entry : -exit;
			const x = i > 0 ? first : last;
			const z = (i * length) / 2,
				run = length - 6;
			if (steppe) {
				const style = Math.floor(rand() * 3);
				tent(s * (x + 8.75), z, dir, style);
				if (homes) tent(s * (setback + 5.6), z, dir, 0);
				else {
					put("pavilion", s * (setback + 4), z, dir, (k) =>
						hall(k, 3, 5, true),
					);
					const trade = Math.floor(rand() * 4);
					put("counter/" + trade, s * setback, z, dir, (k) =>
						counter(k, trade),
					);
				}
				put("flag", s * (setback + 1), i * (length - 3), dir, (k) =>
					pennant(k, 5.6, indigo),
				);
				put("saddle", s * (x - 2.8), z, dir, saddle);
				for (const u of [setback + 6, setback + 19, setback + 32])
					tent(u * s, i * 26.65, -i * 0.75, 0);
				for (let j = 0; j < 26; j++)
					put(
						"grass",
						s * (outer + 10 + rand() * 47),
						rand() * 52 - 26,
						rand() * 6,
						grass,
					);
			} else {
				if (tang) {
					put("ward/" + run, s * setback, z, dir, (k) => ward(k, run));
					const tail = half - length - 3;
					put("ward/" + tail, s * setback, i * (half - tail / 2), dir, (k) =>
						ward(k, tail),
					);
					tree(s * (setback - 2), z);
					tree(s * (setback - 2), i * 27);
				} else
					row(
						s * setback,
						z,
						dir,
						run,
						homes || (p.values.city === "dadu" && i < 0),
					);
				// Garden gates look onto the alley. Leave the corners open to see around.
				if (p.values.city === "kaifeng" && i > 0)
					row(s * (x + 3.55), z, dir, run);
				else row(s * (x + 3.1), z, dir, run, true);
				if (x > near || tang) row(s * (x - 3.1), z, -dir, run, true);
				else
					put("garden/" + run, s * (x - 2.65), z, -dir, (k) =>
						ward(k, run, 2.55),
					);
				row(
					s * (setback + 18),
					i * (length + 3.65),
					i > 0 ? Math.PI : 0,
					32,
					homes || tang || i < 0,
				);
				if (!tang) tree(s * (setback + 0.45), i * 27);
			}
		}
		put("well", s * (outer + 4.7), 0, dir, well);
		if (!steppe) {
			courts([s * (outer + 21), s * (outer + 40)], [-21, 0, 21]);
			for (const i of sides) tree(s * (outer + 9), i * 3.65);
		}
	}
}
