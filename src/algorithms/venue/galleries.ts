/** What the floors that people sit on look like: blocks round the stage, galleries with their fronts, boxes with their walls. */
import { mix, type V } from "../vector";
import {
	AISLE,
	type Band,
	drawBand,
	LEAST,
	type Looks,
	parapet,
	RAIL,
	under,
} from "./band";
import { lit, type Palette } from "./looks";
import { type Gallery, LOFT, type VenuePlan } from "./plan";
import { drawSteps } from "./seating";
import { facing, type Where, type Writer } from "./writer";

const looksOf = ({ tread, riser, soffit, rail, cap }: Palette): Looks => ({
	tread,
	riser,
	soffit,
	rail,
	cap,
});

export function floors(out: Writer, plan: VenuePlan, look: Palette) {
	const looks = looksOf(look);
	if (plan.floor) {
		drawBand(out, plan.floor, looks);
		fronts(out, plan.floor, looks);
	}
	if (plan.around) {
		drawBand(out, plan.around, looks);
		fronts(out, plan.around, looks);
	}
	drawSteps(out, plan.steps, look.riser);
}
/** Low walls before the blocks that stand higher than what is before them; the aisles are left open. */
function fronts(out: Writer, band: Band, looks: Looks) {
	const about = (u: number, off: number) => {
		const step = 0.02;
		const [a, b] = [
			band.curve.at(u - step, off).at,
			band.curve.at(u + step, off).at,
		];
		return (AISLE * step) / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1);
	};
	for (const { from, to, strips, foot, aisles } of band.sectors)
		strips.forEach((strip, k) => {
			if (strip.use === "stand") return;
			const before = strips[k - 1]?.high ?? foot;
			if (strip.low - before < 0.6) return;
			const gaps = k
				? aisles
						.filter((it) => k >= it.from)
						.map(
							({ u }) =>
								[u - about(u, strip.from), u + about(u, strip.from)] as const,
						)
				: [];
			let at = from;
			const put = (a: number, b: number) => {
				// As far as the strip goes, no further.
				let start: number | undefined;
				const there = (u: number) =>
					band.reach[Math.min(band.curve.last, Math.round(u))]! >=
					strip.from + LEAST;
				const n = Math.max(1, Math.ceil(b - a));
				const spots = Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n));
				spots.forEach((u, i) => {
					if (there(u)) start ??= u;
					if (start !== undefined && (!there(u) || i === n)) {
						const end = there(u) ? u : spots[i - 1]!;
						if (end - start > 0.01)
							parapet(
								out,
								band,
								[start, end],
								strip.from,
								[strip.low - 0.12, strip.low + (k ? 0.62 : RAIL)],
								looks,
							);
						start = undefined;
					}
				});
			};
			for (const [a, b] of gaps) {
				if (a > at) put(at, a);
				at = b;
			}
			if (to > at) put(at, to);
		});
}

/** Rails to lean on where a floor for standing steps up; open where the ways up are. */
export function rails(out: Writer, plan: VenuePlan, look: Palette) {
	const { floor } = plan;
	if (!floor || plan.asked.floor !== "standing") return;
	const { strips, aisles } = floor.sectors[0]!;
	const bar = look.trim[0] === "metal" ? look.trim : look.cap;
	strips.forEach((strip, k) => {
		if (!k) return;
		const line = floor.curve.between(0, floor.curve.last, strip.from + 0.07);
		const free = line.filter(({ at }) => floor.walls.depth(...at) > 0);
		const open = aisles.map(({ u }) => floor.curve.at(u, strip.from).at[0]);
		const xs = free.map(({ at }) => at[0]);
		const [low, high] = [Math.min(...xs), Math.max(...xs)];
		const edges = [
			low,
			...open
				.toSorted((a, b) => a - b)
				.flatMap((x) => [x - AISLE / 2, x + AISLE / 2]),
			high,
		];
		for (let i = 0; i < edges.length; i += 2) {
			const [a, b] = [edges[i]!, edges[i + 1]!];
			if (b - a < 0.8) continue;
			// (The floor's front may be bent: the rail goes with it.)
			const zAt = (x: number) => {
				const j = Math.max(
					1,
					free.findIndex(({ at }) => at[0] <= x),
				);
				const [p, q] = [free[j - 1]!.at, free[j]?.at ?? free[j - 1]!.at];
				return (
					p[1] +
					(p[0] === q[0] ? 0 : ((x - p[0]) / (q[0] - p[0])) * (q[1] - p[1]))
				);
			};
			const posts = Math.max(1, Math.round((b - a) / 1.6));
			const at = (n: number, y: number): V => {
				const x = mix(a, b, n / posts);
				return [x, strip.low + y, zAt(x)];
			};
			for (let n = 0; n <= posts; n++)
				out.rod(at(n, 0), at(n, 1.05), 0.022, bar, 6, false);
			for (let n = 0; n < posts; n++) {
				out.rod(at(n, 1.05), at(n + 1, 1.05), 0.03, bar, 8);
				out.rod(at(n, 0.5), at(n + 1, 0.5), 0.016, bar, 6, false);
			}
		}
	});
}

export function galleries(out: Writer, plan: VenuePlan, look: Palette) {
	const looks = looksOf(look);
	const gilt = plan.asked.finish === "gilt";
	plan.galleries.forEach((own, t) => {
		const { band } = own;
		drawBand(out, band, looks, { bare: true });
		const [sector] = band.sectors;
		const low = under(band, sector!, 0) - 0.05;
		// (No higher than the rules ask, 75 cm: who sits behind it leans forward and looks down over it.)
		const high = sector!.strips[0]!.low + 0.7;
		// (Open at the end, where a stair comes up from the room.)
		const stair = plan.things.some((it) => it.what === "stair") && !t;
		const end = stair
			? (band.curve.under([
					band.curve.points.at(-1)![0] + LOFT.wide + 0.08,
					band.curve.points.at(-1)![1] + 0.05,
				])?.u ?? band.curve.last)
			: band.curve.last;
		const whole = [0, end] as const;
		parapet(
			out,
			band,
			whole,
			0,
			[low, high],
			looks,
			gilt ? { thick: 0.14, bulge: 0.16 } : { thick: 0.14 },
		);
		if (gilt) gilding(out, own, [low, high], look);
		else {
			// A band of the darker wood along its foot, and small lamps under it.
			parapet(
				out,
				band,
				whole,
				-0.145,
				[low + 0.1, low + 0.2],
				{ rail: look.trim, cap: look.trim },
				{ thick: 0.02 },
			);
		}
		if (own.boxes) boxes(out, own, plan.galleries[t + 1], plan.high, look);
	});
}
/** Mouldings along a gallery's front, a wreath in the middle of each box, lamps on the walls between them. */
function gilding(
	out: Writer,
	{ band, walls }: Gallery,
	[low, high]: readonly [number, number],
	look: Palette,
) {
	const whole = [0, band.curve.last] as const;
	const gold = { rail: look.trim, cap: look.trim };
	parapet(out, band, whole, -0.13, [low, low + 0.09], gold, { thick: 0.09 });
	parapet(out, band, whole, -0.13, [high - 0.08, high - 0.02], gold, {
		thick: 0.09,
	});
	const every = walls.length
		? walls
		: Array.from({ length: 24 }, (_, i) => (band.curve.last * i) / 23);
	const middle = mix(low, high, 0.55);
	every.forEach((u, k) => {
		const { at, out: o } = band.curve.at(u, -0.3);
		const lamp: V = [at[0], high + 0.02, at[1]];
		if (k && k < every.length - 1) {
			out.rod([lamp[0], middle, lamp[2]], lamp, 0.02, look.trim, 5);
			out.rod(
				lamp,
				[lamp[0], lamp[1] + 0.16, lamp[2]],
				[0.07, 0.045],
				lit.warm,
				6,
			);
		}
		const next = every[k + 1];
		if (next === undefined) return;
		const mid = band.curve.at((u + next) / 2, -0.29);
		const where: Where = {
			at: [mid.at[0], middle, mid.at[1]],
			turn: facing([-mid.out[0], -mid.out[1]]),
		};
		// A shield between two sprays.
		const petals = 10;
		const ring = (r: number, z: number) =>
			Array.from({ length: petals }, (_, i): V => [
				r * 0.8 * Math.cos((i / petals) * 2 * Math.PI),
				r * Math.sin((i / petals) * 2 * Math.PI),
				z,
			]);
		const [a, b] = [ring(0.21, 0), ring(0.13, 0.06)];
		const world = (v: V): V => {
			const [c, s] = [Math.cos(where.turn), Math.sin(where.turn)];
			return [
				where.at[0] + v[0] * c + v[2] * s,
				where.at[1] + v[1],
				where.at[2] - v[0] * s + v[2] * c,
			];
		};
		for (let i = 0; i < petals; i++) {
			const j = (i + 1) % petals;
			out.face(
				[world(a[i]!), world(a[j]!), world(b[j]!), world(b[i]!)],
				[-o[0], 0.2, -o[1]],
				look.trim,
			);
		}
		out.face(b.map(world), [-o[0], 0, -o[1]], look.curtain);
		for (const s of [-1, 1])
			for (let i = 0; i < 3; i++)
				out.block(
					where,
					[s * (0.34 + i * 0.15) - 0.05, -0.05 + i * 0.015, -0.02],
					[s * (0.34 + i * 0.15) + 0.05, 0.05 - i * 0.015, 0.03],
					look.trim,
					"b",
				);
	});
}
/** Walls between the boxes, lower towards the front, and a thin column at the head of each. */
function boxes(
	out: Writer,
	{ band, walls }: Gallery,
	over: Gallery | undefined,
	high: number,
	look: Palette,
) {
	const floor = band.sectors[0]!.strips[0]!.low;
	const top = over
		? under(over.band, over.band.sectors[0]!, 0)
		: Math.min(high, floor + 2.5);
	for (const u of walls.slice(1, -1)) {
		const reach = band.walls.reach(
			...band.curve.at(u).at,
			band.curve.at(u).out,
		);
		const p = (off: number, y: number, side: number): V => {
			const { at, out: o } = band.curve.at(u, off);
			return [at[0] - o[1] * side, y, at[1] + o[0] * side];
		};
		// From the front: as high as the rail, then in a bow up to the ceiling.
		const line: readonly (readonly [number, number])[] = [
			[0.02, floor + 0.74],
			[0.45, floor + RAIL + 0.25],
			[0.75, floor + RAIL + 0.75],
			[0.9, top],
			[reach + 0.05, top],
		];
		const { out: o } = band.curve.at(u);
		for (let i = 1; i < line.length; i++) {
			const [[a, ya], [b, yb]] = [line[i - 1]!, line[i]!];
			for (const s of [-1, 1] as const)
				out.face(
					[
						p(a, floor, s * 0.04),
						p(b, floor, s * 0.04),
						p(b, yb, s * 0.04),
						p(a, ya, s * 0.04),
					],
					[-o[1] * s, 0, o[0] * s],
					look.wall,
				);
			out.face(
				[p(a, ya, -0.05), p(b, yb, -0.05), p(b, yb, 0.05), p(a, ya, 0.05)],
				[-o[0], 1, -o[1]],
				look.trim,
			);
		}
		// A thin column carries the gallery above.
		if (over)
			out.rod(
				p(0.06, floor + 0.74, 0),
				p(0.06, top, 0),
				0.045,
				look.trim,
				8,
				false,
			);
	}
}
