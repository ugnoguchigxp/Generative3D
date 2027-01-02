/** What lies round a ground: where trees, lamps and benches stand on the paving, and a street or a park. */
import { randomOf } from "../random";
import type { Mesh } from "../mesh";
import { type Of, toned, Writer } from "../venue/writer";
import { type Building, riseAt } from "./building";
import type { Field } from "./field";
import type { Many } from "./index";
import { chalk, concrete, iron, paving } from "./looks";
import { away, type P } from "./ring";
import type { Region } from "./stands";
import { bar, type Span, strip } from "./strips";
import { partings } from "./decks";
import type { StadiumAsked } from "./values";

/**
 * What the repository has already, and this algorithm only gives the places of: four numbers for each, x, y, z and its turn.
 * Whoever draws the ground puts the shared trees (../../parts/trees), benches and lamps (../../things) there.
 */
export type Shared = {
	what: "tree" | "bench" | "lamppost";
	/** Of trees: the shared ones have these names too. */
	kind?: TreeKind;
	at: Float32Array<ArrayBuffer>;
	/** Of trees, how many metres high each is. */
	high?: Float32Array<ArrayBuffer>;
};
export type TreeKind = StadiumAsked["trees"] | "birch";

/** A square of iron with earth in it, where a tree stands in paving. */
function pit(near = true): Mesh {
	const out = new Writer();
	const but = near ? "d" : "dlrbf";
	out.box([-0.9, 0, -0.9], [0.9, 0.05, 0.9], toned(iron, 0.6), but);
	out.box(
		[-0.5, 0.05, -0.5],
		[0.5, 0.07, 0.5],
		["earth", [0.36, 0.3, 0.25]],
		but,
	);
	return out.mesh();
}
/** How wide what lies round it is, out from `far`: the walk, the kerb, the road, the walk beyond. */
export const STREET = { kerb: 14, wide: 9.5, walk: 4 };

/** What stands there is kept away from the gates, the ways of the lorries and whatever else has its feet there. */
export function around(
	out: Writer,
	asked: StadiumAsked,
	field: Field,
	regions: readonly Region[],
	{ gates }: Building,
	far: number,
	feet: readonly P[],
	docks: readonly number[],
	seed: number,
): { many: Many[]; shared: Shared[] } {
	if (asked.around === "none") return { many: [], shared: [] };
	const { ring } = field;
	const all: Span = [0, ring.long];
	const chance = randomOf(seed, 71);
	const flat = asked.sunk - 0.03;
	const high = (u: number) => flat + riseAt(asked, field, u);
	const level = !asked.hill;
	const street = asked.around === "street" && level;
	const ways = [
		...gates.map(({ at }) => ({ at, by: 9 })),
		...docks.map((u) => ({ at: ring.at(u, far).at, by: 9 })),
	];
	// (Out from a gate it stays open as far as the street.)
	const clear = (p: P, u: number, by: number) =>
		!feet.some((q) => away(q, p) < 9) &&
		!ways.some(({ at, by: room }) => {
			const own = ring.at(ring.near(at), 0);
			const here = ring.at(u, 0);
			return (
				away(own.at, here.at) *
					(own.out[0] * here.out[0] + own.out[1] * here.out[1] > 0.6
						? ring.scale(u, far)
						: 9) <
				room * by
			);
		});
	const places = {
		row: [] as number[],
		beyond: [] as number[],
		pit: [] as number[],
		post: [] as number[],
		bench: [] as number[],
	};
	const put = (
		list: number[],
		u: number,
		off: number,
		turn: number,
		lift = 0,
	) => {
		const { at } = ring.at(u, off);
		list.push(at[0], high(u) + lift, at[1], turn);
	};
	const looking = (u: number, s: number) => {
		const { out: n } = ring.at(u, 0);
		return Math.atan2(s * n[0], s * n[1]);
	};
	const small = asked.kind === "sandlot" || asked.kind === "pitch";
	// A row of trees on the paving, a bench between every two, lamps nearer to the walls.
	const paved = regions.some(({ outer, back }) => outer - back > 2);
	if (!small) {
		for (const u of partings(ring, all, far + 9, 11).slice(1)) {
			const p = ring.at(u, far + 9).at;
			if (!clear(p, u, 1)) continue;
			if (paved) put(places.pit, u, far + 9, looking(u, 1));
			put(places.row, u, far + 9, chance() * 6.28);
			const v = ring.after(u, 5.5, far + 9);
			if (chance() < 0.6 && clear(ring.at(v, far + 9).at, v, 1))
				put(places.bench, v, far + 9, looking(v, chance() < 0.5 ? 1 : -1));
		}
		for (const u of partings(ring, all, far + 2.5, 23).slice(1))
			if (clear(ring.at(u, far + 2.5).at, u, 0.5))
				put(places.post, u, far + 2.5, looking(u, 1) + Math.PI / 2);
		// Lighter bands across the paving.
		if (level && paved)
			for (const u of partings(ring, all, far, 13).slice(1)) {
				const half = 0.3 / ring.scale(u, far);
				strip(
					out,
					ring,
					[u - half, u + half],
					[far - 4, flat + 0.012],
					[far + STREET.kerb - 0.4, flat + 0.012],
					"up",
					toned(paving, 1.13),
				);
			}
	}
	const edge = far + STREET.kerb;
	if (street) {
		const road: Of = ["stone", [0.3, 0.3, 0.315]];
		const mid = edge + STREET.wide / 2;
		bar(
			out,
			ring,
			all,
			[edge - 0.3, flat - 0.1],
			[edge, flat + 0.1],
			toned(concrete, 1.05),
			"de",
			0.06,
		);
		strip(
			out,
			ring,
			all,
			[edge, flat + 0.01],
			[edge + STREET.wide, flat + 0.01],
			"up",
			road,
			0.06,
		);
		bar(
			out,
			ring,
			all,
			[edge + STREET.wide, flat - 0.1],
			[edge + STREET.wide + 0.3, flat + 0.1],
			toned(concrete, 1.05),
			"de",
			0.06,
		);
		strip(
			out,
			ring,
			all,
			[edge + STREET.wide + 0.3, flat + 0.07],
			[edge + STREET.wide + STREET.walk, flat + 0.07],
			"up",
			toned(paving, 1.06),
			0.06,
		);
		strip(
			out,
			ring,
			all,
			[edge + STREET.wide + STREET.walk, flat - 0.1],
			[edge + STREET.wide + STREET.walk, flat + 0.07],
			"out",
			toned(paving, 0.9),
			0.06,
		);
		const line = (span: Span, off: number, wide: number) =>
			strip(
				out,
				ring,
				span,
				[off - wide / 2, flat + 0.022],
				[off + wide / 2, flat + 0.022],
				"up",
				chalk,
				0.06,
			);
		for (const s of [0.45, STREET.wide - 0.45]) line(all, edge + s, 0.14);
		const over = partings(ring, all, mid, 78).slice(1);
		const zebra = over.map((u): Span => [
			u - 2.4 / ring.scale(u, mid),
			u + 2.4 / ring.scale(u, mid),
		]);
		const dashes = partings(ring, all, mid, 8);
		for (let i = 1; i < dashes.length; i++) {
			const u = dashes[i - 1]!;
			const own: Span = [u, ring.after(u, 4, mid)];
			if (!zebra.some(([a, b]) => own[1] > a - 0.5 && own[0] < b + 0.5))
				line(own, mid, 0.14);
		}
		for (const [a, b] of zebra)
			for (let k = 0; k < 9; k++) line([a, b], edge + 1 + k * 0.94, 0.45);
		for (const u of partings(ring, all, edge + STREET.wide + 2, 13).slice(1)) {
			if (zebra.some(([a, b]) => u > a - 1 && u < b + 1)) continue;
			put(places.pit, u, edge + STREET.wide + 2, looking(u, 1), 0.07);
			put(places.row, u, edge + STREET.wide + 2, chance() * 6.28, 0.07);
		}
		for (const u of partings(ring, all, edge + STREET.wide + 1, 31).slice(1))
			put(
				places.post,
				u,
				edge + STREET.wide + 0.9,
				looking(u, 1) + Math.PI / 2,
				0.07,
			);
	}
	// On the grass beyond they stand as they please, in loose groups.
	const from = street
		? edge + STREET.wide + STREET.walk + 5
		: edge + (asked.bank ? 26 : 6);
	const many = small ? 46 : 90;
	for (let i = 0; i < many; i++) {
		const u = chance() * ring.long;
		const off = from + chance() ** 1.6 * (far + 104 - from);
		const near = 1 + Math.floor(chance() * 3);
		for (let k = 0; k < near; k++) {
			const v = u + (chance() - 0.5) * 9;
			const own = Math.min(
				far + 105,
				Math.max(from, off + (chance() - 0.5) * 12),
			);
			if (clear(ring.at(v, own).at, v, small ? 0.6 : 0.2))
				put(places.beyond, v, own, chance() * 6.28, -0.05);
		}
	}
	/** Those of a row are of one age; on the grass beyond there are old and young ones. */
	const trees = (kind: TreeKind, at: number[], [low, by]: P): Shared => ({
		what: "tree",
		kind,
		at: new Float32Array(at),
		high: Float32Array.from(
			{ length: at.length / 4 },
			() => low + by * chance(),
		),
	});
	return {
		many: places.pit.length
			? [
					{
						name: "pit",
						layer: "outside",
						shape: pit(),
						at: new Float32Array(places.pit),
						near: 45,
						far: pit(false),
					},
				]
			: [],
		shared: [
			trees(asked.trees, places.row, [6.6, 1.5]),
			trees(asked.trees === "oak" ? "birch" : "oak", places.beyond, [7, 4.5]),
			{ what: "bench" as const, at: new Float32Array(places.bench) },
			{ what: "lamppost" as const, at: new Float32Array(places.post) },
		].filter(({ at }) => at.length),
	};
}
