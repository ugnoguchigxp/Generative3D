/** What stands round the stands: the ways behind them, the outer walls, the stair towers, the gates, and the ground outside. */
import { smooth, type V } from "../vector";
import { facing, type Of, toned, type Writer } from "../venue/writer";
import { partings, underAt } from "./decks";
import type { Field } from "./field";
import {
	chalk,
	coal,
	concrete,
	deep,
	grass,
	outsideOf,
	paving,
	pale,
	shade,
} from "./looks";
import { away, type P, type Ring } from "./ring";
import { type Dome, shellAt } from "./roof";
import { DOCK, type Hole, type Region } from "./stands";
import { across, bar, parted, type Span, spot, strip, without } from "./strips";
import type { StadiumAsked } from "./values";
import { dressed, type Wall } from "./facade";

/** A floor that one walks on behind a deck, all along a side. */
export type Floor = { region: Region; y: number; from: number; to: number };
/** A tower with stairs that joins all the floors of a side and the ground. */
export type Tower = { region: Region; u: number; low: number; high: number };
/** A way in from outside: where, which way it looks, and whether it is in a building or a fence. */
export type Gate = { at: P; out: P; y: number; big: boolean };
export type Building = {
	floors: Floor[];
	towers: Tower[];
	gates: Gate[];
	ground: number;
};

export function buildingOf(
	asked: StadiumAsked,
	field: Field,
	regions: readonly Region[],
	dome?: Dome,
): Building {
	const { ring } = field;
	const ground = asked.sunk;
	const floors: Floor[] = [];
	const towers: Tower[] = [];
	for (const region of regions) {
		for (const { rows, doors, holes, back } of region.decks) {
			const walk = doors.length
				? { y: rows.at(-1)!.y, from: back }
				: holes
						.filter((it) => it.what === "mouth")
						// (It begins under the rows, where there is room for a head.)
						.map(({ y, to }) => ({ y, from: rows[to]!.d }))[0];
			if (walk) floors.push({ region, ...walk, to: region.outer });
		}
		if (region.outer - region.back < 2) continue;
		const own = floors.filter((it) => it.region === region).map(({ y }) => y);
		for (const u of partings(
			ring,
			[region.from + 4, region.to - 4],
			region.outer,
			75,
		)) {
			// (Two sides that meet share the tower at the seam.)
			const { at } = ring.at(u, region.outer);
			const near = towers.some(
				(it) => away(ring.at(it.u, it.region.outer).at, at) < 22,
			);
			if (near) continue;
			// (Only as high as the decks go there.)
			const here = own.filter(
				(_, i) => u > region.decks[i]!.from - 3 && u < region.decks[i]!.to + 3,
			);
			towers.push({ region, u, low: ground, high: Math.max(...here) + 3 });
		}
	}
	// The gates are shared out among the sides by how long each is.
	const long = regions.map(({ from, to, outer }) =>
		ring.between(from, to, outer),
	);
	const all = long.reduce((a, b) => a + b, 0);
	const big = (region: Region) => region.outer - region.back > 2;
	const gates = dome
		? Array.from({ length: asked.gates }, (_, i): Gate => ({
				...shellAt(dome, ((i + 0.5) / asked.gates) * Math.PI * 2),
				y: ground,
				big: true,
			}))
		: regions.flatMap((region, i): Gate[] => {
				const many = Math.max(1, Math.round((asked.gates * long[i]!) / all));
				return Array.from({ length: many }, (_, k) => {
					const off = region.outer;
					const u = ring.after(region.from, (long[i]! * (k + 0.5)) / many, off);
					return {
						...ring.at(u, off),
						y: ground + riseAt(asked, field, u),
						big: big(region),
					};
				});
			});
	if (!regions.length)
		for (let i = 0; i < asked.gates; i++)
			gates.push({
				...ring.at((ring.long * (i + 0.5)) / asked.gates, 4),
				y: ground,
				big: false,
			});
	return { floors, towers, gates, ground };
}

const docksOf = ({ decks }: Region): Span[] =>
	decks[0]!.holes
		.filter((it: Hole) => it.what === "dock")
		.map(({ u, half }) => [u - half, u + half]);

export function drawBuilding(
	out: Writer,
	asked: StadiumAsked,
	{ ring }: Field,
	regions: readonly Region[],
	{ floors, towers, gates, ground }: Building,
	/** How high the walls go where a roof rests on them. */
	roofAt: (region: Region) => number | undefined,
): Wall[] {
	const walls: Wall[] = [];
	const fine = asked.detail === "fine";
	const { wall, band } = outsideOf(asked);
	for (const region of regions) {
		const { from, to, outer, back, decks } = region;
		const all: Span = [from, to];
		const docks = docksOf(region);
		if (outer - back < 2) continue;
		const own = floors.filter((it) => it.region === region);
		for (const [i, { y, from: near }] of own.entries()) {
			if (y - ground < 1) continue;
			const all: Span = [decks[i]?.from ?? from, decks[i]?.to ?? to];
			// (A little under the last step of the deck, which it meets.)
			bar(
				out,
				ring,
				all,
				[near - 0.2, y - 0.4],
				[outer, y - 0.015],
				concrete,
				"i",
			);
			bar(out, ring, all, [outer - 0.16, y], [outer, y + 1.1], band, "d");
		}
		// What one sees through the open sides: a wall with the stands' feet behind it.
		const core = decks[0]!.back + 0.2;
		const roof = roofAt(region);
		if (decks.length > 1)
			for (const part of without(all, docks))
				strip(
					out,
					ring,
					part,
					[core, ground],
					[
						core,
						Math.max(
							ground + 1,
							underAt(decks[1]!, Math.max(core, decks[1]!.rows[0]!.d)),
						),
					],
					"out",
					shade,
				);
		// The walls are as high as the highest deck that is there.
		const cuts = [
			...new Set(decks.flatMap((deck) => [deck.from, deck.to])),
		].toSorted((a, b) => a - b);
		for (let i = 1; i < cuts.length; i++) {
			const span: Span = [cuts[i - 1]!, cuts[i]!];
			if (span[1] - span[0] < 0.5) continue;
			const over = decks.findLast(
				(deck) => deck.from <= span[0] + 1e-6 && deck.to >= span[1] - 1e-6,
			);
			if (over)
				walls.push(...front(out, asked, ring, region, span, over, core, roof));
		}
	}
	for (const { region, u, low, high } of towers) {
		const { at, out: way } = ring.at(u, region.outer);
		const where = { at: [at[0], low, at[1]] as V, turn: facing(way) };
		const tall = high - low;
		if (region.outer - region.back < 6) {
			// (Under a dome it stands among the ways, with no side to the outside.)
			out.block(where, [-3.2, 0, -3.4], [3.2, tall, -0.3], pale, "d");
			continue;
		}
		out.block(
			where,
			[-3.2, 0, 0.2],
			[3.2, tall, 5.6],
			toned(wall[0] === "glass" ? pale : wall, 0.94),
			"db",
		);
		// Its flights show as slanting windows.
		const flights = Math.max(1, Math.round(tall / 3.6));
		for (let i = 0; i < flights; i++) {
			const [y0, y1] = [
				(i * tall) / flights + 0.9,
				((i + 1) * tall) / flights + 0.2,
			];
			const [a, b] = i % 2 ? [2.4, -2.4] : [-2.4, 2.4];
			const p = (x: number, y: number): V => {
				const [c, s] = [Math.cos(where.turn), Math.sin(where.turn)];
				return [
					where.at[0] + x * c + 5.63 * s,
					low + y,
					where.at[2] - x * s + 5.63 * c,
				];
			};
			out.face(
				[p(a, y0), p(b, y1 - 1), p(b, y1 + 0.2), p(a, y0 + 1.2)],
				[way[0], 0, way[1]],
				coal,
			);
		}
	}
	for (const { at: foot, out: way, y, big } of gates) {
		const at: P = [foot[0] + way[0] * 0.42, foot[1] + way[1] * 0.42];
		const where = { at: [at[0], y, at[1]] as V, turn: facing(way) };
		if (!big) {
			// A gate in a fence: two posts and a beam.
			for (const s of [-1, 1])
				out.block(
					where,
					[s * 1.6 - 0.1, 0, -0.1],
					[s * 1.6 + 0.1, 2.4, 0.1],
					coal,
					"d",
				);
			continue;
		}
		if (fine) continue;
		out.block(where, [-4, 0, -0.2], [4, 3, 0.05], deep, "db");
		out.block(where, [-4.6, 3, -0.2], [4.6, 3.4, 3.4], chalk, "b");
		for (const x of [-3, -1, 1, 3])
			out.block(where, [x - 0.1, 0, 1.4], [x + 0.1, 1.05, 2.6], coal, "d");
	}
	return walls;
}
/** The outside of a part of the stands under its highest deck: posts and beams, bands or walls. */
function front(
	out: Writer,
	asked: StadiumAsked,
	ring: Ring,
	region: Region,
	all: Span,
	over: Region["decks"][number],
	core: number,
	roof: number | undefined,
): Wall[] {
	const { wall, band, post, shut } = outsideOf(asked);
	const { outer, decks } = region;
	const ground = asked.sunk;
	const docks = docksOf(region);
	const high = over.rows.at(-1)!.y;
	const top = Math.max(high + 2.6, roof ?? 0);
	for (const u of partings(ring, all, outer, 9)) {
		const { at, out: way } = ring.at(u, outer);
		if (docks.some(([a, b]) => u > a - 0.5 && u < b + 0.5)) continue;
		const where = { at: [at[0], ground, at[1]] as V, turn: facing(way) };
		out.block(
			where,
			[-0.45, 0, -1.1],
			[0.45, top - ground - 0.02, 0.25],
			post,
			"d",
		);
		// The beam that the highest deck rests on, seen from outside.
		const start = Math.max(
			over.rows[0]!.d + 1,
			decks.length > 1 ? Math.min(core, over.back - 1) : over.back - 1,
		);
		if (
			outer - start > 3 &&
			outer - 1 > over.back &&
			underAt(over, start) - 1.4 > ground &&
			underAt(over, over.back) > ground + 2.2
		)
			for (const s of [1, -1] as const)
				across(
					out,
					ring,
					u + (s * 0.35) / ring.scale(u, outer),
					s,
					[
						[start, underAt(over, start) - 1.4],
						[outer - 1, Math.max(ground + 2, underAt(over, over.back) - 2.2)],
						[outer - 1, underAt(over, over.back) + 0.2],
						[over.back, underAt(over, over.back) + 0.2],
						[start, underAt(over, start) + 0.2],
					],
					toned(concrete, 0.9),
				);
	}
	const step = 4.6;
	const many = Math.max(1, Math.round((top - ground) / step));
	const each = (top - ground) / many;
	const walls = without(all, docks).map((span): Wall => ({
		span,
		outer,
		ground,
		each,
		many,
	}));
	if (asked.detail === "fine")
		for (const own of walls) dressed(out, asked, ring, own);
	for (const { span: part } of walls) {
		if (shut) {
			strip(out, ring, part, [outer, ground], [outer, top], "out", wall);
			strip(
				out,
				ring,
				part,
				[outer - 0.3, Math.min(top, high)],
				[outer - 0.3, top],
				"in",
				wall,
			);
			strip(out, ring, part, [outer - 0.3, top], [outer, top], "up", band);
			windows(
				out,
				ring,
				part,
				outer,
				ground,
				each,
				many,
				asked.finish === "brick",
			);
			continue;
		}
		for (let k = 1; k <= many; k++) {
			const y = ground + k * each;
			if (asked.finish === "white")
				// Louvres, each a little further out the higher it is.
				for (const t of [0, 0.34])
					bar(
						out,
						ring,
						part,
						[outer + 0.25, y - 1.15 - t * each],
						[outer + 0.4, y - 0.1 - t * each],
						wall,
						"e",
					);
			else {
				bar(
					out,
					ring,
					part,
					[outer - 0.2, y - 0.9],
					[outer + 0.1, y],
					band,
					"e",
				);
				if (asked.finish === "steel" && k > 1)
					strip(
						out,
						ring,
						part,
						[outer - 0.1, y - each + 0.02],
						[outer - 0.1, y - 0.92],
						"out",
						wall,
					);
			}
		}
	}
	// Over a way in for lorries the wall goes on.
	for (const span of docks) {
		bar(
			out,
			ring,
			span,
			[outer - 0.3, ground + DOCK.high + 0.4],
			[outer + 0.15, top],
			band,
			"ei",
		);
	}
	return walls;
}
/** Windows in a shut wall: dark, with a round head where it is of brick. */
function windows(
	out: Writer,
	ring: Ring,
	span: Span,
	off: number,
	ground: number,
	each: number,
	many: number,
	round: boolean,
) {
	const us = partings(ring, span, off, 9);
	for (let i = 1; i < us.length; i++) {
		const middle = (us[i - 1]! + us[i]!) / 2;
		const { at, out: way } = ring.at(middle, off + 0.03);
		const [x, z] = [way[1], -way[0]];
		for (let k = 0; k < many; k++) {
			const [low, high] = [
				ground + k * each + (k ? 1 : 0.1),
				ground + (k + 1) * each - 1,
			];
			if (high - low < 1.3) continue;
			const half = 2.3;
			const p = (s: number, y: number): V => [at[0] + x * s, y, at[1] + z * s];
			const arch = round
				? [0, 1, 2, 3, 4, 5, 6].map((j): V => {
						const a = (j / 6) * Math.PI;
						return p(half * Math.cos(a), high - 0.9 + 0.9 * Math.sin(a));
					})
				: [p(half, high), p(-half, high)];
			out.face(
				[p(-half, low), p(half, low), ...arch],
				[way[0], 0, way[1]],
				deep,
			);
		}
	}
}

/** How much higher the ground outside is there: a hill lies behind home, or behind the main stand. */
export function riseAt(asked: StadiumAsked, { ring, sport }: Field, u: number) {
	if (!asked.hill) return 0;
	if (sport === "baseball") {
		const at = (((u % ring.long) + ring.long) % ring.long) / ring.long;
		return asked.hill * (1 - smooth(0.2, 0.68, Math.min(at, 1 - at) * 2));
	}
	return asked.hill * smooth(0, 1, ring.at(u, 0).out[0]);
}
/** The ground outside, as high as it is there; where no stand is, it goes up or down to it from the field. */
export function outside(
	out: Writer,
	asked: StadiumAsked,
	field: Field,
	regions: readonly Region[],
	far: number,
) {
	const { ring, sport } = field;
	const small = !regions.some(({ outer, back }) => outer - back > 2);
	const pave: Of = small ? toned(grass, 0.95) : paving;
	const flat = asked.sunk - 0.03;
	const high = (u: number) => flat + riseAt(asked, field, u);
	const patch = (
		[from, to]: Span,
		[a, ya]: readonly [number, (u: number) => number],
		[b, yb]: readonly [number, (u: number) => number],
		of: Of,
	) => {
		const us = ring.stations(from, to, 0.12);
		const fine = asked.hill
			? us.flatMap((u, i) => (i ? parted([us[i - 1]!, u], 12).slice(1) : [u]))
			: us;
		for (let i = 1; i < fine.length; i++) {
			const [u, v] = [fine[i - 1]!, fine[i]!];
			out.face(
				[
					spot(ring, u, [a, ya(u)]),
					spot(ring, v, [a, ya(v)]),
					spot(ring, v, [b, yb(v)]),
					spot(ring, u, [b, yb(u)]),
				],
				[0, 1, 0],
				of,
			);
		}
	};
	const level = (y: number) => () => y;
	const all: Span = [0, ring.long];
	const taken = regions.flatMap(({ from, to }): Span[] => [
		[from, to],
		[from + ring.long, to + ring.long],
		[from - ring.long, to - ring.long],
	]);
	for (const gap of without(all, taken)) {
		const slope = Math.min(
			far - 2,
			6 + (Math.abs(asked.sunk) + asked.hill) * 2,
		);
		patch(
			gap,
			[0, level(-0.03)],
			[3, level(-0.03)],
			sport === "baseball" && !small ? paving : pave,
		);
		patch(gap, [3, level(-0.03)], [slope, high], toned(grass, 0.9));
		patch(gap, [slope, high], [far, high], pave);
	}
	for (const { from, to, outer, back, decks } of regions) {
		const big = outer - back > 2;
		if (big)
			patch(
				[from, to],
				[decks[0]!.back, level(flat)],
				[outer, level(flat)],
				pave,
			);
		patch([from, to], [big ? outer : outer - 0.4, high], [far, high], pave);
	}
	patch(all, [far, high], [far + 14, high], pave);
	patch(all, [far + 14, high], [far + 110, high], toned(grass, 0.85));
	// (Its edge, as if it were cut out with a knife.)
	for (const [u, v] of parted(all, 9).flatMap((u, i, us) =>
		i ? [[us[i - 1]!, u] as const] : [],
	)) {
		const { out: way } = ring.at((u + v) / 2, 0);
		const off = far + 110;
		out.face(
			[
				spot(ring, u, [off, flat - 3]),
				spot(ring, v, [off, flat - 3]),
				spot(ring, v, [off, high(v)]),
				spot(ring, u, [off, high(u)]),
			],
			[way[0], 0, way[1]],
			toned(grass, 0.6),
		);
	}
}
