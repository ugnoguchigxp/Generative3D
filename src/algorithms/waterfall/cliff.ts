import { crag, meshOf, wall, whole, type Crag, type Foot } from "../crag";
import type { Mesh } from "../mesh";
import { randomOf } from "../random";
import type { Placement } from "../scatter";
import { noise2 } from "../value-noise";
import { mix, smooth, unit } from "../vector";
import type { Face } from "./drop";
import { faceAt, fanned, outAt } from "./faces";
import { endsAt, notchAt } from "./flow";
import type { WaterfallForm } from "./kinds";
import { rounded, type Along } from "./line";

/** The line of the whole cliff: one bank from its far end, the lip, and the other bank. `on`: 1 on the lip, else 0. `off`: metres beyond the lip, less than 0 on the first bank. `top`: how high the ground stands there over the pool. */
export type Edge = Along & { on: number; off: number; top: number };
/** Its blocks stand out from its line, and none comes through the water: so far behind the line of the lip it lies. */
export const behindOf = ({ rock }: Pick<WaterfallForm, "rock">) =>
	rock.push * 1.25;
/** How far whole parts of it lie back behind that, for each metre that its blocks stand out. */
const RELIEF = 2.2;
/** Metres along a bank over which it comes up from the lip to all of its height. */
const COMES = 0.35;
/** What is undercut by more than so much of its height is a hollow that one can stand in. */
export const HOLLOW = 0.4;
/** Corners that a cliff has, about, at most: a very long one is drawn less finely. */
const MOST = 170_000;
/** A wall stands on fewer places than this. */
const FEET = 990;

const placesOf = ({ lip, banks }: WaterfallForm) => [
	...banks[0].toReversed(),
	...lip,
	...banks[1],
];
/** `level`: how high the river stands over the lip, if it does: its banks hold it. */
export function edgeOf(
	form: WaterfallForm,
	step: number,
	level: number,
): Edge[] {
	const holds = 1.3 * Math.max(0, level);
	const { lip, high, rise, notches } = form;
	const whole = placesOf(form);
	const long = rounded(whole, Infinity).at(-1)!.u;
	const line = rounded(whole, Math.max(step, long / FEET));
	const near = (at: Along, [x, z]: readonly [number, number]) =>
		Math.hypot(at.x - x, at.z - z);
	const nearest = (to: readonly [number, number]) =>
		line.reduce((a, b) => (near(b, to) < near(a, to) ? b : a)).u;
	const [from, to] = [nearest(lip[0]!), nearest(lip.at(-1)!)];
	return line.map((at) => {
		const off = Math.max(from - at.u, at.u - to, 0);
		const bank = smooth(0, high * COMES, off);
		const ends = endsAt(
			Math.max(0, Math.min(at.u - from, to - at.u)),
			to - from,
			high,
		);
		return {
			...at,
			on: off > 0 ? 0 : 1,
			off: at.u < from ? -off : off,
			top:
				high +
				(off > 0
					? holds
					: Math.min(holds, ends) + notchAt(notches, at.u - from, to - from)) +
				rise * bank * (0.7 + 0.6 * noise2(at.u / (high * 1.5), 2.5, 91)),
		};
	});
}

/** The cliff under the lip and along both banks, layer by layer and step by step. */
export function cliff(form: WaterfallForm, level: number, seed: number): Mesh {
	const { high, rock: how, ledges, talus } = form;
	// (Beside a narrow fall its line must be as fine as that: a coarse one would cut across the water where the banks turn.)
	const wide = rounded(form.lip, Infinity).at(-1)!.u;
	const long = rounded(placesOf(form), Infinity).at(-1)!.u;
	const step = Math.max(
		0.05,
		Math.min(...how.block) * 0.32,
		Math.sqrt((long * high * 1.2) / MOST),
	);
	const edge = edgeOf(
		form,
		Math.max(Math.min(step * 2.2, wide / 6), form.fine),
		level,
	);
	const out = crag();
	const breaks = (k: number, of = 1) => ({
		block: [how.block[0] * of, how.block[1] * of] as const,
		push: Math.min(how.push, ...how.block.map((it) => it * of * 0.6)),
		relief: how.push * RELIEF * of,
		step,
		seed: seed + 31 * k,
		lean: 0,
	});
	const back = behindOf(form);
	/** So far a step goes on within the rock: as far as what stands over it may lie back. */
	const within = back + how.push * RELIEF;
	/** Where water runs down over it, it is washed smooth. */
	const washed = form.fan > 0 || ledges.length > 0 || form.lean > 0 ? 0.3 : 0.6;
	const spreads = fanned(form, high);
	/** A wall of rock, as `faceOf` has it at each place of the edge; `last`: down into the ground. `under`: which corner of the whole face it begins at. */
	const stand = (last: 0 | 1, under: number, faceOf: (i: number) => Face) => {
		const feet = edge.map((it, i): Foot => {
			const face = faceOf(i);
			const [top, bottom] = [face[0]![1], face.at(-1)![1]];
			// (A thin one goes on down within the rock, where nobody sees it.)
			const low = last
				? -0.06 * high
				: Math.max(
						0,
						Math.min(
							bottom - Math.min(1, (top - bottom) * 0.1),
							top - step * 3,
						),
					);
			const over = under || top < high ? top + step : it.top;
			const tall = Math.max(over, low + step);
			const many = Math.min(48, Math.max(2, Math.ceil((tall - low) / step)));
			// (Rock that other rock lies on ends in that.)
			const tread = under
				? face[0]![0] - (faces[i]![under - 1]?.[0] ?? 0)
				: top < high
					? 0
					: Infinity;
			return {
				x: it.x - it.nx * back,
				z: it.z - it.nz * back,
				low,
				high: tall,
				rough: mix(
					washed,
					1,
					smooth(spreads, spreads + high * 0.15, Math.abs(it.off)),
				),
				tops: Math.min(1, tread / (step * 1.5)),
				hangs: soft && !last,
				back: Array.from({ length: many + 1 }, (_, j) => {
					const o = outAt(face, mix(low, tall, j / many));
					return [it.nx * o, it.nz * o] as const;
				}),
			};
		});
		const all = breaks(under, soft && last ? 0.45 : 1);
		// (A low step has no room for as much.)
		const tallest = Math.max(...feet.map((it) => it.high - it.low));
		whole(
			wall(
				out,
				feet,
				{ ...all, relief: Math.min(all.relief, 0.3 * tallest) },
				true,
			),
		);
	};
	const faces = edge.map((it) => faceAt(form, it, Math.abs(it.off)));
	const corners = faces[0]!.length;
	const soft = !ledges.length && how.under > 0;
	if (soft) {
		const at = high - how.cap;
		const hollow = how.under > high * HOLLOW;
		stand(0, 0, () => [
			[0, high],
			[0, at],
		]);
		const first = out.rock.length;
		stand(1, 0, () => [
			[-how.under, at],
			[-how.under * (hollow ? 0.85 : 0.2), 0],
		]);
		// (Its ceiling, and it is dark in there.)
		shelf(
			out,
			edge,
			edge.map(() => [
				[-how.under * 1.05 - within, at + step],
				[-back, at],
			]),
			within,
			step,
			seed + 5,
			"ceiling",
		);
		if (hollow)
			for (let k = first + 1; k < out.rock.length; k += 4) out.rock[k] = 0.5;
		if (talus > 0)
			shelf(
				out,
				edge,
				faces.map((face) => [face.at(-2)!, face.at(-1)!] as const),
				within,
				step,
				seed + 1,
				"heap",
			);
	} else {
		// Rock that goes on without a step worth the name is one wall.
		let from = 0;
		for (let k = 1; k < corners; k += 2) {
			const treads = faces.map((face) => (face[k + 1]?.[0] ?? 0) - face[k]![0]);
			const last = k + 2 >= corners;
			if (!last && Math.max(...treads) < step * 1.5) continue;
			const begins = from;
			stand(last ? 1 : 0, from, (i) => faces[i]!.slice(begins, k + 1));
			from = k + 1;
			if (k + 1 < corners)
				shelf(
					out,
					edge,
					faces.map((face) => [face[k]!, face[k + 1]!] as const),
					within,
					step,
					seed + k,
					talus > 0 && k + 2 === corners ? "heap" : "step",
				);
		}
	}
	return meshOf(out);
}

/** The top of a step, or the slope of a heap of fallen rock: from one corner of the face to the next. */
function shelf(
	out: Crag,
	edge: readonly Edge[],
	/** Its two ends at each place. */
	ends: readonly (readonly [Face[number], Face[number]])[],
	under: number,
	step: number,
	seed: number,
	kind: "step" | "heap" | "ceiling",
) {
	const long = Math.max(
		...ends.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1])),
	);
	if (long < step * 0.25) return;
	const rows = Math.max(
		3,
		Math.round((long + under) / (step * (kind === "heap" ? 2 : 1))),
	);
	const heaped = kind === "heap";
	const down = kind === "ceiling" ? -1 : 1;
	const first = out.position.length / 3;
	const at = (i: number, j: number) => {
		const it = edge[i]!;
		const [[x0, y0], [x1, y1]] = ends[i]!;
		const uneven = heaped ? 0.145 * (y0 - y1) : 0.36 * step;
		// (Metres along it, less than 0 within the rock behind.)
		const s = (j / rows) * (long + under) - under;
		const t = Math.max(0, s / long);
		const o = mix(x0, x1, t) + Math.min(0, s);
		const rough = noise2(it.u / (step * 5), s / (step * 5), seed);
		// (Never over the line that the water runs along.)
		const y = mix(y0, y1, t) - uneven * rough;
		return [it.x + it.nx * o, y, it.z + it.nz * o] as const;
	};
	edge.forEach((it, i) => {
		for (let j = 0; j <= rows; j++) {
			const p = at(i, j);
			const [a, b] = [at(i, Math.max(0, j - 1)), at(i, Math.min(rows, j + 1))];
			const [c, d] = [
				at(Math.max(0, i - 1), j),
				at(Math.min(edge.length - 1, i + 1), j),
			];
			const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
			const [vx, vy, vz] = [d[0] - c[0], d[1] - c[1], d[2] - c[2]];
			const n = [
				uy * vz - uz * vy,
				uz * vx - ux * vz,
				ux * vy - uy * vx,
			] as const;
			const far = (Math.hypot(...n) || 1) * down;
			out.position.push(...p);
			out.normal.push(n[0] / far, n[1] / far, n[2] / far);
			out.rock.push(p[1], 0.94, seed, 0.75);
			// (Where it has run out there is nothing of it but a line.)
			const none = (n: number) => {
				const [from, to] = ends[n]!;
				return Math.hypot(to[0] - from[0], to[1] - from[1]) < step * 0.3;
			};
			if (i + 1 < edge.length && j < rows && !(none(i) && none(i + 1))) {
				const k = first + i * (rows + 1) + j;
				out.index.push(
					k,
					k + 1,
					k + rows + 1,
					k + 1,
					k + rows + 2,
					k + rows + 1,
				);
			}
		}
	});
}

/** Fallen rocks of one cliff, at most. */
const ROCKS = 1300;
/** Of the shapes that rocks come in (../scatter), single ones and heaps of them. */
const [SINGLE, HEAPS] = [4, 3] as const;
/** A rock along the foot, or a heap of them: of which kind, and where it lies. */
export type Fallen = Placement & { kind: "granite" | "fieldstone" };
export function fallenRocks(form: WaterfallForm, seed: number): Fallen[] {
	const { high, talus } = form;
	const random = randomOf(seed, 71);
	const out: Fallen[] = [];
	const edge = edgeOf(form, Math.max(form.fine, high * 0.045), 0);
	// (Of a long cliff each part has fewer, or they would be more than all the rest that is drawn.)
	const some = talus > 0 ? Math.min(8, ROCKS / edge.length) : 1;
	for (const it of edge) {
		// (On a lip that nothing has fallen from the water keeps its foot clear.)
		if (!talus && it.on) continue;
		const face = faceAt(form, it, Math.abs(it.off));
		const [from, to] = [face.at(-2)!, face.at(-1)!];
		for (let k = 0; k < some; k++) {
			if (random() > some - k) continue;
			const t = random() ** 0.8;
			const size = high * 0.03 + (talus * 0.34 + high * 0.03) * random() ** 2.1;
			const ahead =
				talus > 0
					? mix(from[0], to[0], t)
					: to[0] + (random() - 0.3) * high * 0.12;
			const side = (random() - 0.5) * high * 0.05;
			// (Here and there many have come down together.)
			const heap = random() < 0.3;
			const width = size * (heap ? 2.1 : 1);
			const y = talus > 0 ? mix(from[1], to[1], t) : 0;
			out.push({
				kind: random() < 0.6 ? "granite" : "fieldstone",
				shape: heap
					? SINGLE + Math.floor(random() * HEAPS)
					: Math.floor(random() * SINGLE),
				at: [
					it.x + it.nx * ahead - it.nz * side,
					y - size * 0.3,
					it.z + it.nz * ahead + it.nx * side,
				],
				width,
				tall: 0.8 + 0.4 * random(),
				up: unit([random() - 0.5, 2.2, random() - 0.5]),
				yaw: random() * Math.PI * 2,
				shade: 0.8 + 0.35 * random(),
				seed: Math.floor(random() * 90),
			});
		}
	}
	return out;
}
