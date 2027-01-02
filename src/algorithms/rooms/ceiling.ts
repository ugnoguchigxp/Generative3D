/** How high the ceiling of a room is, and the beams under it. */
import { beam, meshOf, works } from "../works";
import type { P, RoomPlan } from "./kinds";
import { after } from "./outline";
import type { Pieces } from "./pieces";
import { cross, sub, unit, type V } from "../vector";

export function ceilingOf({
	outline,
	high,
	ceiling,
}: Pick<RoomPlan, "outline" | "high" | "ceiling">) {
	const { kind, rise } = ceiling;
	const turn = (ceiling.way * Math.PI) / 180;
	const way: P = [Math.cos(turn), Math.sin(turn)];
	const all = outline.map(([x, z]) => x * way[0] + z * way[1]);
	const [low, top] = [Math.min(...all), Math.max(...all)];
	/** How far along the way that it rises a place is, 0 to 1. */
	const at = ([x, z]: P) => (x * way[0] + z * way[1] - low) / (top - low);
	return {
		way,
		at,
		up(p: P) {
			if (kind === "flat") return high;
			const t = at(p);
			return high + rise * (kind === "shed" ? t : 1 - Math.abs(2 * t - 1));
		},
		/** On which side of the ridge a place is, if there is one: 0 right under it. */
		side: kind === "gable" ? (p: P) => at(p) - 0.5 : undefined,
	};
}
export type Sky = ReturnType<typeof ceilingOf>;

/** Beams go the way that a ceiling rises; under a level one from the front to the back. */
export const runOf = (
	{ kind }: Pick<RoomPlan["ceiling"], "kind">,
	sky: Sky,
): P => (kind === "flat" ? [0, 1] : sky.way);
/** The beams, and across them what lies over them. */
export function beams<S extends string>(
	plan: RoomPlan<S>,
	out: Pieces<S>,
	sky: Sky,
) {
	const { beams: own } = plan.ceiling;
	if (!own) return;
	const { over, stuff } = own;
	const run = runOf(plan.ceiling, sky);
	const made = works();
	rows(plan, made, sky, run, over?.size[1] ?? 0, own);
	if (over) rows(plan, made, sky, [-run[1], run[0]], 0, over);
	if (!made.index.length) return;
	const { extra, ...shape } = meshOf(made);
	const grain = extra.grain!.data;
	const on = new Float32Array(shape.position.length);
	for (let i = 0; i < on.length / 3; i++) {
		on[i * 3] = grain[i * 2]!;
		on[i * 3 + 1] = grain[i * 2 + 1]!;
	}
	out.add("beams", "solid", stuff, {
		...shape,
		extra: { on: { size: 3, data: on } },
	});
}
/** Of the stretches of a line that lie in the room that one which goes along with `own` the farthest. */
function stretchBy(ends: readonly number[], own: P): P | undefined {
	let most = 0;
	let found: P | undefined;
	for (let i = 0; i + 1 < ends.length; i += 2) {
		const [a, b] = [ends[i]!, ends[i + 1]!];
		const together = Math.min(b, own[1]) - Math.max(a, own[0]);
		if (together > most) [most, found] = [together, [a, b]];
	}
	return found;
}
/** Rows of beams that go one way, so far under the ceiling. */
function rows(
	{ outline }: Pick<RoomPlan, "outline">,
	made: ReturnType<typeof works>,
	sky: Sky,
	run: P,
	down: number,
	{
		each,
		size: [wide, high],
		web,
	}: Omit<NonNullable<RoomPlan["ceiling"]["beams"]>, "stuff">,
) {
	const across: P = [-run[1], run[0]];
	const along = ([x, z]: P) => x * run[0] + z * run[1];
	const aside = ([x, z]: P) => x * across[0] + z * across[1];
	const all = outline.map(aside);
	const [from, to] = [Math.min(...all), Math.max(...all)];
	const many = Math.max(1, Math.round((to - from) / each));
	const flange = Math.max(0.012, high * 0.06);
	/** What it is made of, each so far down from its top, so high and so wide. */
	const parts = web
		? ([
				[0, flange, wide],
				[flange, high - 2 * flange, web],
				[high - flange, flange, wide],
			] as const)
		: ([[0, high, wide]] as const);
	/** Where a line so far aside goes in and out of the room. */
	const crossing = (s: number) =>
		outline
			.flatMap((a, i) => {
				const b = after(outline, i);
				const [da, db] = [aside(a) - s, aside(b) - s];
				if (da > 0 === db > 0) return [];
				const t = da / (da - db);
				return [along(a) + (along(b) - along(a)) * t];
			})
			.toSorted((a, b) => a - b);
	/** Has a beam end upright and along the walls: how far along each of its edges goes there, and how much it rises on the way. */
	const cutOff = (
		begun: number,
		s: number,
		rise: number,
		[start, end]: readonly [P, P],
	) => {
		const half = (start[0] + end[0]) / 2;
		for (let v = begun; v < made.position.length; v += 3) {
			const at: P = [made.position[v]!, made.position[v + 2]!];
			const [l, r] = along(at) < half ? start : end;
			const more = l + (r - l) * ((aside(at) - s) / wide + 0.5) - along(at);
			made.position[v]! += run[0] * more;
			made.position[v + 1]! += rise * more;
			made.position[v + 2]! += run[1] * more;
		}
		// (Each of its faces has four corners.)
		for (let v = begun; v < made.position.length; v += 12) {
			const [p, q, r] = [0, 3, 6].map((k) =>
				made.position.slice(v + k, v + k + 3),
			) as unknown as [V, V, V];
			const looks = unit(cross(sub(r, p), sub(q, p)));
			for (let k = 0; k < 12; k++) made.normal[v + k] = looks[k % 3]!;
		}
	};
	for (let k = 0; k < many; k++) {
		const s = from + ((k + 0.5) / many) * (to - from);
		const place = (t: number): P => [
			across[0] * s + run[0] * t,
			across[1] * s + run[1] * t,
		];
		const middle = crossing(s);
		const edges = [-1, 1].map((side) => crossing(s + (side * wide) / 2));
		for (let i = 0; i + 1 < middle.length; i += 2) {
			const own = [middle[i]!, middle[i + 1]!] as const;
			const [l, r] = edges.map((it) => stretchBy(it, own));
			if (!l || !r) continue;
			// (Its two edges meet a wall that goes aslant one before the other: it is cut off along the wall, not square. Where
			// one of them comes to a corner that stands into the room, it ends there, all of it.)
			const [first, last] = ([0, 1] as const).map((k): P => {
				if (Math.abs((l[k] + r[k]) / 2 - own[k]) < wide) return [l[k], r[k]];
				const all = [l[k], r[k], own[k]];
				const inmost = k ? Math.min(...all) : Math.max(...all);
				return [inmost, inmost];
			}) as [P, P];
			const [start, end] = [first, last].map(([a, b]) => (a + b) / 2) as [
				number,
				number,
			];
			const stops = [start, end];
			if (sky.side) {
				const [a, b] = [sky.side(place(start)), sky.side(place(end))];
				if (a * b < 0)
					stops.splice(1, 0, start + (a / (a - b)) * (end - start));
			}
			for (let m = 0; m + 1 < stops.length; m++) {
				const [a, b] = [place(stops[m]!), place(stops[m + 1]!)];
				if (stops[m + 1]! - stops[m]! < 0.05) continue;
				for (const [from, tall, thick] of parts) {
					const under = (p: P) =>
						[p[0], sky.up(p) - down - from - tall / 2 + 0.004, p[1]] as const;
					const [p, q] = [under(a), under(b)];
					const begun = made.position.length;
					beam(made, p, q, [tall, thick], { stuff: "plank" });
					const [low, top] = [stops[m]!, stops[m + 1]!];
					cutOff(begun, s, (q[1] - p[1]) / (top - low), [
						m ? [low, low] : first,
						m + 2 < stops.length ? [top, top] : last,
					]);
				}
			}
		}
	}
}
