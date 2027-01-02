import { frontage } from "../grounds/rampart/sections";
/** The shape of a planned castle: walls, towers, gates, houses and bridges, and where small things are to be put on them. */
import {
	bar,
	board,
	type Built,
	built,
	type Frame,
	type Of,
	turned,
	within,
} from "../house/pieces";
import {
	curtain,
	gate,
	keep as squareKeep,
	type Site,
	tower,
} from "../landmark/fort";
import { HOME, lid, ringOf, spire, type Work } from "../landmark/kit";
import { rectOf } from "../landmark/pylon";
import { hash, randomOf } from "../random";
import type { V } from "../vector";
import { steps, stoneBridge, woodBridge } from "./crossing";
import { dwelling, greatHouse } from "./dwelling";
import { PASS } from "./gates";
import { gap, type P } from "./ground";
import type { House } from "./houses";
import type { Castle } from "./index";
import { type Look, lookOf } from "./looks";
import { brokenTower, brokenWall } from "./ruin";
import { clutterOf, things } from "./clutter";
import { palisade, timberGate, timberHouse, timberTower } from "./timber";
import type { Age } from "./values";
import { type Tower, turnOf } from "./walls";

/** Small things that are the same size everywhere (../../parts/castle/assets), by what they are for. */
export const fittings = [
	"hinge",
	"cresset",
	"shield",
	"gargoyle",
	"windlass",
	"bell",
	"vane",
	"trebuchet",
	...things,
] as const;
export type Fitting = (typeof fittings)[number];
/** Where one is put: its own origin is what it is fastened by, and it looks along +z. */
export type Mount = { name: Fitting; at: V; turn: number };
export type CastleShape = {
	/** The stonework ward by ward, the outworks last; what is of each is drawn or left out together. */
	parts: Built[];
	mounts: Mount[];
};

const placed = (at: P, level: number, turn: number): Frame =>
	within(HOME, [at[0], level, at[1]], turn);
/** Where a place in a frame lies in the world, for a mount. */
const spot = (at: P, level: number, turn: number, [x, y, z]: V): V => [
	at[0] + x * Math.cos(turn) + z * Math.sin(turn),
	level + y,
	at[1] - x * Math.sin(turn) + z * Math.cos(turn),
];

/** `detail`: 0 from far off, 1 as a whole, 2 for who walks in it. */
export function castleShape(c: Castle, detail: 0 | 1 | 2 = 2): CastleShape {
	const { region, state } = c.values;
	const first = c.wards[0]!.age;
	const parts = Array.from({ length: c.wards.length + 1 }, built);
	const mounts: Mount[] = [];
	const chances = parts.map((_, i) => randomOf(c.seed, 71, i));
	const work = (i: number): Work => ({
		out: parts[i]!,
		chance: chances[i]!,
		detail,
	});
	const looks = new Map<Age, Look>();
	const look = (age: Age) => {
		const own =
			looks.get(age) ??
			lookOf(region, age, first, state, (n) => hash(c.seed, n, age.length));
		looks.set(age, own);
		return own;
	};
	const site = (i: number, own: Look, round = true, pointed = false): Site => ({
		work: work(i),
		wall: own.wall,
		plain: own.plain,
		roof: own.roof,
		round,
		pointed: pointed && !own.flat,
	});
	const ground = ([x, z]: P) => c.ground(x, z);
	const seedAt = ([x, z]: P) => hash(Math.round(x * 8), Math.round(z * 8));

	for (const w of c.walls) {
		const own = look(w.age);
		const i = w.role === "ward" ? w.ward : c.wards.length;
		const long = gap(w.a, w.b);
		// (Along x, from left to right as seen from outside.)
		const { x, z, turn } = frontage(w, w.level);
		const f = placed([x, z], w.level, turn);
		const ends: P = [-long / 2, long / 2];
		if (w.age === "timber") palisade(work(i), f, ends, w.high, w.deep, own);
		else if (own.ruin)
			brokenWall(work(i), f, ends, w.high, w.thick, w.deep, seedAt(w.a), own);
		else
			curtain(site(i, own), f, ends, w.high, w.thick, {
				deep: [w.deep, w.deep],
				caps: own.caps,
				lean: w.role === "ward" ? 0.3 + own.lean * 1.6 : 0.2,
			});
	}

	const raised = (t: Tower) => {
		const own = look(t.age);
		const i = t.role === "barbican" ? c.wards.length : t.ward;
		const f = placed(t.at, t.level, t.turn);
		const timber = t.age === "timber";
		if (timber)
			return void timberTower(work(i), f, t.r * 2, t.high, t.deep, own);
		if (own.ruin)
			return void brokenTower(
				work(i),
				f,
				{ ...t, lean: own.lean },
				seedAt(t.at),
				own,
			);
		const s = site(i, own, t.round, t.pointed);
		const keep = t.role === "keep";
		// A slender one is a tower, however strong it is meant to be.
		if (keep && !t.round && t.high < t.r * 5) {
			const wide = t.r * 2;
			squareKeep(s, f, t.high, { wide, deep: t.deep, caps: own.caps });
			if (s.pointed) {
				const [low, u] = [t.high - 4.2, wide * 0.72];
				board(
					work(i).out,
					f,
					[-u / 2, low, -u / 2],
					[u / 2, low + 2.6, u / 2],
					own.wall,
					{ but: "td", laid: true },
				);
				spire(
					work(i).out,
					f,
					rectOf([0, 0], u + 0.9, u + 0.9),
					low + 2.5,
					[0, low + 2.5 + u * 0.85, 0],
					own.roof,
				);
			}
			mounts.push({
				name: "shield",
				at: spot(t.at, t.level, t.turn, [
					0,
					Math.min(t.high * 0.42, 9.4),
					t.r + 0.02,
				]),
				turn: t.turn,
			});
			return;
		}
		const high = keep ? t.high * (s.pointed ? 0.72 : 1) - 1.65 : t.high;
		const top = tower(s, f, t.r * 2, high, {
			deep: t.deep,
			lean: own.lean,
			caps: own.caps,
			over: t.r < 3 ? 0.35 : 0.5,
			...(keep && s.pointed && { tip: Math.max(t.high, high + t.r * 2.4) }),
		});
		if (s.pointed && (keep || t.role === "corner"))
			mounts.push({
				name: "vane",
				at: spot(t.at, t.level, 0, [0, top - 0.3, 0]),
				turn: 0.4 + randomOf(seedAt(t.at))() * 0.3,
			});
		if (t.stair && !s.pointed) {
			// The stair comes up in a turret of its own, over the walk.
			const r = Math.max(1.05, t.r * 0.32);
			const inner = within(f, [t.r - r - 0.35, high, 0]);
			turned(
				work(i).out,
				inner,
				[0, -0.1, 0],
				[
					[r, 0],
					[r, 3.1],
				],
				own.wall,
				12,
			);
			turned(
				work(i).out,
				inner,
				[0, 2.9, 0],
				[
					[r + 0.16, 0],
					[r + 0.16, 0.25],
				],
				own.plain,
				12,
			);
			lid(work(i).out, inner, ringOf(12, r + 0.16), 3.14, own.plain);
			board(
				work(i).out,
				within(inner, [0, 0, 0], -Math.PI / 2),
				[-0.4, 0, r - 0.12],
				[0.4, 1.9, r + 0.02],
				{ stuff: "dark", tint: [0.1, 0.09, 0.08] },
				{ but: "b" },
			);
		}
	};
	for (const t of c.towers) raised(t);

	for (const g of c.gates) {
		const ward = c.wards[g.ward]!;
		const own = look(ward.age);
		const turn = turnOf(g.out);
		const f = placed(g.at, g.level, turn);
		const beside = c.walls.filter(
			(w) => w.role === "ward" && w.ward === g.ward,
		);
		const high = Math.max(4.4, ...beside.map((w) => w.high));
		const deep = Math.max(
			0.8,
			...beside
				.filter((w) => gap(w.a, g.at) < 4 || gap(w.b, g.at) < 4)
				.map((w) => w.deep),
		);
		const mine = work(g.ward);
		if (ward.age === "timber") {
			timberGate(mine, f, { pass: PASS, high: Math.max(high, 4), deep }, own);
			for (const s of [-1, 1])
				mounts.push({
					name: "cresset",
					at: spot(g.at, g.level, turn, [s * (PASS / 2 + 0.62), 2.1, 1.12]),
					turn,
				});
			continue;
		}
		const main = g.role !== "through";
		const s = site(g.ward, own, c.idea.square < 0.7, c.idea.pointed);
		const wall = g.role === "through" ? high * 0.92 : high;
		const tall = own.ruin
			? 0
			: main
				? wall * (g.ward === 0 && c.idea.layout === "ring" ? 1.62 : 1.34) + 0.8
				: wall + 2.4;
		gate(s, f, own.ruin ? wall * 0.72 : wall, g.wide, 2.4, {
			pass: PASS,
			tall,
			deep,
			lean: own.lean,
			caps: own.caps,
			over: g.wide < 5 ? 0.35 : 0.5,
		});
		if (own.ruin)
			for (const e of [-1, 1])
				brokenTower(
					mine,
					placed(
						[
							g.at[0] + g.out[1] * e * (g.half - g.wide * 0.43),
							g.at[1] - g.out[0] * e * (g.half - g.wide * 0.43),
						],
						g.level,
						turn,
					),
					{
						r: g.wide * 0.43,
						high: wall * 1.2,
						deep,
						round: s.round,
						lean: own.lean,
					},
					seedAt(g.at) + e,
					own,
				);
		else leaves(mine, f, own);
		for (const e of [-1, 1]) {
			mounts.push({
				name: "cresset",
				at: spot(g.at, g.level, turn, [e * (PASS / 2 + 0.47), 2.35, 1.2]),
				turn,
			});
			if (!own.ruin)
				for (const y of [0.75, 2.5])
					mounts.push({
						name: "hinge",
						at: spot(g.at, g.level, turn, [e * (PASS / 2 - 0.21), y, -2.52]),
						turn: turn - (e * Math.PI) / 2,
					});
		}
		if (main)
			mounts.push({
				name: "shield",
				at: spot(g.at, g.level, turn, [
					0,
					Math.min(PASS * 1.35 + 1.95, wall + 0.3),
					1.22,
				]),
				turn,
			});
	}
	if (c.barbican) {
		const own = look(c.wards.at(-1)!.age);
		const f = placed(c.barbican.gate, c.barbican.level, turnOf(c.barbican.out));
		const s = site(c.wards.length, own, false, false);
		gate(s, f, 4.6, 0, 1, { pass: PASS, tall: 0, deep: 1.5, caps: own.caps });
	}

	for (const h of c.houses) {
		const own = look(h.age);
		const f = placed(h.at, h.level, h.turn);
		const mine = work(h.ward);
		if (h.age === "timber") {
			timberHouse(mine, f, h.long, h.broad, h.eaves, own, h.kind !== "barn");
			continue;
		}
		if (h.kind === "keep")
			greatHouse(mine, f, h, own, site(h.ward, own, true, true));
		else dwelling(mine, f, h, own);
		if (!own.ruin) fitted(h, own);
	}
	function fitted(h: House, own: Look) {
		const put = (name: Fitting, at: V, turn = 0) =>
			mounts.push({
				name,
				at: spot(h.at, h.level, h.turn, at),
				turn: h.turn + turn,
			});
		if (h.kind === "barn" || h.kind === "kitchen") return;
		for (const e of [-1, 1])
			put("cresset", [
				e * 1.45 + (h.kind === "chapel" ? h.long / 2 - 1.9 : 0),
				2.2,
				h.broad / 2 + 0.01,
			]);
		if (h.kind === "chapel" && !own.flat)
			put(
				"bell",
				[
					-h.long / 2 + 0.2,
					h.eaves + (h.broad / 2) * Math.max(1.25, own.pitch) + 1.62,
					0,
				],
				Math.PI / 2,
			);
		// Water comes off the eaves of what is built to be looked at.
		if (h.kind !== "chapel" && h.eaves < 9) return;
		const many = Math.max(1, Math.round(h.long / 7.5));
		for (let k = 0; k <= many; k++) {
			const x = -h.long / 2 + 0.7 + ((h.long - 1.4) * k) / many;
			put("gargoyle", [x, h.eaves - 0.16, h.broad / 2 + 0.2]);
			if (!h.off)
				put("gargoyle", [x, h.eaves - 0.16, -h.broad / 2 - 0.2], Math.PI);
		}
	}

	const outside = work(c.wards.length);
	for (const span of c.spans) {
		const g = c.gates.find((v) => v.at === span.a);
		const own = look(c.wards[g?.ward ?? c.wards.length - 1]!.age);
		const timber = (g ? c.wards[g.ward]!.age : "keep") === "timber";
		if (span.kind !== "bridge") steps(outside, span, own, timber);
		else if (timber) woodBridge(outside, span, ground, own);
		else stoneBridge(outside, span, ground, own, g?.role === "world");
	}

	if (c.well) {
		const yard = c.wards[0]!.role === "motte" ? 1 : 0;
		const own = look(first);
		const { out } = work(yard);
		const f = placed(c.well.at, c.well.level, 0.4);
		turned(
			out,
			f,
			[0, -0.4, 0],
			[
				[1.25, 0],
				[1.25, 1.3],
				[1.32, 1.32],
				[1.32, 1.46],
				[0.92, 1.46],
				[0.9, 0.5],
			],
			own.plain,
			14,
		);
		lid(out, f, ringOf(14, 0.92), 0.35, {
			stuff: "dark",
			tint: [0.09, 0.085, 0.08],
		});
		for (const s of [-1, 1])
			bar(
				out,
				f,
				[s * 1.12, 0.9, 0],
				[s * 1.12, 2.9, 0],
				0.15,
				0.15,
				own.beam,
				[1, 0, 0],
			);
		const cover: Of = {
			...own.cover,
			stuff: "shingle",
			tint: [0.4, 0.37, 0.33],
		};
		spire(out, f, rectOf([0, 0], 3, 2.5), 2.85, [0, 4, 0], cover);
		lid(out, f, rectOf([0, 0], 3, 2.5), 2.85, own.beam, false, 0.5);
		mounts.push({
			name: "windlass",
			at: spot(c.well.at, c.well.level, 0.4, [0, 2.05, 0]),
			turn: 0.4,
		});
	}
	if (c.engine)
		mounts.push({
			name: "trebuchet",
			at: [c.engine.at[0], c.engine.level, c.engine.at[1]],
			turn: c.engine.turn,
		});
	mounts.push(...clutterOf(c));
	return { parts, mounts };
}

/** The two leaves of a gate, open, against the sides of the way through. */
function leaves({ out }: Work, f: Frame, { planks, beam }: Look) {
	for (const s of [-1, 1]) {
		const x = s * (PASS / 2 - 0.09);
		board(out, f, [x - 0.07, 0.05, -3.45], [x + 0.07, 3.6, -1.6], planks, {
			laid: true,
		});
		for (const y of [0.75, 2.5])
			board(
				out,
				f,
				[x - s * 0.07 - 0.05, y - 0.13, -3.4],
				[x - s * 0.07 + 0.05, y + 0.13, -1.65],
				beam,
			);
	}
}
