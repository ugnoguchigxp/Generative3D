/**
 * A city of stone and running water after Plato's Atlantis: an island and two rings of land in rings of water, round them a town
 * by the sea, and mountains behind it.
 * Metres; the middle of the island is the origin, the sea lies to +z, and the water stands at 0 as it was built. Numbers alone.
 */
import { built, type Built, frame, type Rgb } from "../house/pieces";
import { stuffs } from "../house/stuffs";
import { counted, seeded } from "../limits";
import { randomOf } from "../random";
import { understood } from "../values";
import { type Detail, house, type Style } from "./house";
import {
	BLACK,
	BRONZE,
	cut,
	metal as metalOf,
	ORICHALCUM,
	RED,
	TIN,
	WHITE,
} from "./kit";
import { cascadesOf, fallsOf, mouth } from "./falls";
import { type Lot, lotsOf, partsOf } from "./lots";
import { around, fleet, planOf } from "./plan";
import { furnished, portOf, treesOf } from "./port";
import { atlantisValues, type AtlantisValues } from "./values";
import { furniture, type Tones, works } from "./works";
import { berthsOf } from "./harbour";
import { hillOf } from "./hill";
import { island, openGround, springsOf } from "./island";
import { bathOf, baths, fountainRow, stall, stallsOf } from "./market";
import { trireme } from "./ship";
import { goingIn, openTo } from "./walk";

export { atlantisValues, type AtlantisValues } from "./values";

/** Something that is built, as finely as one asks: 2 to stand before, 0 to be seen from afar. */
export type Piece = {
	name: string;
	/** Round about which place it stands, and how far from there it reaches. */
	at: readonly [x: number, z: number];
	reach: number;
	/** The finest that there is of it. */
	most: Detail;
	/** Few come there: but for its shape from afar it need not be made before one is near. */
	later?: boolean;
	made(detail: Detail): Built;
};
/** A tree: where its foot is, and how tall. */
export type Tree = {
	kind: "cypress" | "olive" | "laurel";
	x: number;
	y: number;
	z: number;
	tall: number;
	turn: number;
	seed: number;
};

/** The stones of a ring below and above, and its metal. */
export const tones: Tones = {
	outer: [BLACK, WHITE, BRONZE],
	inner: [RED, WHITE, TIN],
	island: [WHITE, [0.79, 0.765, 0.71], ORICHALCUM],
	port: [[0.63, 0.575, 0.485], WHITE, BRONZE],
};

/** The houses of one set, in the stones of their ring; by the sea in all of the city's. */
function housed(
	out: Built,
	own: readonly Lot[],
	detail: Detail,
	seed: number,
	{ metal, green, flow }: AtlantisValues,
) {
	for (const it of own) {
		const part = Number(it.set.split("-")[1]);
		const byTheSea = it.set.startsWith("port");
		const chance = byTheSea
			? randomOf(seed, 7205, Math.round(it.x * 8), Math.round(it.z * 8))
			: randomOf(seed, 7200, part, it.at, it.row.length);
		const [low, high, band] = byTheSea
			? tones.port
			: it.row === "garden"
				? tones.inner
				: tones.outer;
		const fair = chance() < 0.34;
		const stones = byTheSea ? chance() : 1;
		const style: Style = {
			low: fair
				? tint(high, 0.93)
				: stones < 0.2
					? BLACK
					: stones < 0.42
						? RED
						: low,
			high: fair ? tint(high, 1.02) : high,
			// (The first to go without metal are those that have the least use for it.)
			band: chance() < metal * 2 ? band : undefined,
			green,
			flow: byTheSea ? 0 : flow,
			detail,
		};
		house(out, frame([it.x, it.y, it.z], it.turn), { ...it, ...style }, chance);
	}
}

/** The same stones, trade and fittings as in the row, without its neighbours or quayside furniture. */
export function atlantisHouse(t: Atlantis, index: number, detail: Detail = 2) {
	counted("lot index", index, 0, t.lots.length - 1);
	counted("detail", detail, 0, 2);
	const lot = t.lots[index]!;
	const shape = built();
	housed(shape, [lot], detail, t.seed, t.values);
	const { x, y, z, turn } = lot;
	return { shape, front: { x, y, z, turn } };
}

export function atlantis(asked: Partial<AtlantisValues> = {}, seed = 41) {
	seeded(seed);
	const values = understood(atlantisValues, asked);
	const plan = planOf(values);
	const lots = lotsOf(plan, seed);
	const { metal, green, flow } = values;
	const trees: Tree[] = [];
	const look = {
		band: metal > 0 ? BRONZE : undefined,
		// (Up to a half there is more of it on the houses; from there on it comes down over the walls.)
		clad: Math.max(0, metal * 2 - 1),
		flow,
		green,
	};
	const pieces: Piece[] = [];
	const inner_ = lots.filter(({ set }) => !set.startsWith("port"));
	for (const [set, own] of Map.groupBy(inner_, (it) => it.set)) {
		const [x, z] = [
			own.reduce((n, it) => n + it.x, 0) / own.length,
			own.reduce((n, it) => n + it.z, 0) / own.length,
		];
		pieces.push({
			name: set,
			at: [x, z],
			reach: Math.max(
				...own.map((it) => Math.hypot(it.x - x, it.z - z) + it.w / 2),
			),
			most: own[0]!.near ? 2 : 1,
			made(detail) {
				const out = built();
				housed(out, own, detail, seed, values);
				return out;
			},
		});
	}
	const port = plan.portRows;
	for (const [i, arc] of plan.arcs.entries())
		for (const { n, a0, a1 } of partsOf(arc, plan.k))
			for (const side of ["in", "out"] as const) {
				const name = `port-${i}-${n}-${side}`;
				const own = lots.filter((it) => it.set === name);
				const [r0, r1] =
					side === "in"
						? [port.quay[0], port.canal[0]]
						: [port.canal[1], port.front[1]];
				const near = arc.gate[0] || arc.gate[1];
				pieces.push({
					name,
					at: around((r0 + r1) / 2, (a0 + a1) / 2),
					reach: Math.hypot(r1 - r0, (a1 - a0) * r1) / 2,
					most: near ? 2 : 1,
					later: !near,
					made(detail) {
						const out = built();
						housed(out, own, detail, seed, values);
						furnished(
							out,
							plan,
							i,
							n,
							side,
							look,
							detail,
							randomOf(seed, 7240 + i, n, side.length),
							tones.port,
						);
						return out;
					},
				});
			}
	const whole = (
		name: string,
		[x, z]: readonly [number, number],
		reach: number,
		make: (out: Built, detail: Detail) => void,
	) =>
		pieces.push({
			name,
			at: [x, z],
			reach,
			most: 2,
			made(detail) {
				const out = built();
				make(out, detail);
				return out;
			},
		});
	const inner = tones.inner;
	const style = (detail: Detail): Style => ({
		low: inner[0],
		high: inner[1],
		band: metal > 0 ? inner[2] : undefined,
		green,
		flow,
		detail,
	});
	const stalls = stallsOf(plan);
	for (const part of [0, 1]) {
		const own = stalls.filter((it) => it.part === part);
		const [x, z] = [
			own.reduce((n, it) => n + it.x, 0) / own.length,
			own.reduce((n, it) => n + it.z, 0) / own.length,
		];
		whole(`market-${part}`, [x, z], 13, (out, detail) => {
			for (const [k, it] of own.entries())
				stall(
					out,
					frame([it.x, it.y, it.z], it.turn),
					it.trade,
					detail,
					randomOf(seed, 7210, part, k),
				);
		});
	}
	const bath = bathOf(plan);
	whole("baths", [bath.x, bath.z], bath.w / 2, (out, detail) =>
		baths(
			out,
			frame([bath.x, bath.y, bath.z], bath.turn),
			bath,
			style(detail),
			randomOf(seed, 7220),
		),
	);
	whole("island", [0, 0], plan.lands.island.r1, (out, detail) =>
		island(out, plan, tones, look, randomOf(seed, 7230), detail === 2),
	);
	for (const [n, { x, z, turn }] of fleet(plan).entries())
		whole(`trireme-${n}`, [x, z], 17, (out, detail) =>
			trireme(out, frame([x, values.sea, z], turn), detail > 0),
		);
	const ground = built();
	works(ground, plan, tones, look, randomOf(seed, 7300));
	portOf(ground, plan, tones.port, look);
	hillOf(ground, plan, tones, look);
	const mouths = fallsOf(plan);
	const falls = [...mouths, ...cascadesOf(plan)];
	for (const it of mouths) mouth(ground, it, tones, flow, metal > 0);
	fountainRow(ground, plan, flow, metal > 0 ? metalOf(TIN) : cut(WHITE, 3));
	const loose = built();
	furniture(loose, plan, look, randomOf(seed, 7400), (x, z, y, tall) => {
		const chance = randomOf(seed, 7500, trees.length);
		trees.push({
			kind: chance() < 0.5 ? "olive" : "laurel",
			x,
			y,
			z,
			tall,
			turn: chance() * 6.28,
			seed: chance(),
		});
	});
	// The grove of Poseidon: dark trees that stand upright by the ways, laurels and olives between them.
	const grove = randomOf(seed, 7510);
	for (let tries = 0; tries < 900 && trees.length < 18 + 74 * green; tries++) {
		const [r, a] = [
			Math.sqrt(grove()) * plan.lands.island.r1,
			grove() * 2 * Math.PI,
		];
		const [x, z] = [r * Math.sin(a), r * Math.cos(a)];
		if (
			!openGround(plan, x, z, 0.5) ||
			trees.some((it) => Math.hypot(it.x - x, it.z - z) < 2.8)
		)
			continue;
		const upright = grove() < 0.5;
		trees.push({
			kind: upright ? "cypress" : grove() < 0.4 ? "olive" : "laurel",
			x,
			y: plan.floorAt(x, z)!,
			z,
			tall: (upright ? 7.5 : 5) + 3 * grove(),
			turn: grove() * 6.28,
			seed: grove(),
		});
	}
	// By the sea: shade on the squares, and a row along the canal.
	const shade = randomOf(seed, 7540);
	for (const [x, z, square] of treesOf(plan))
		trees.push({
			kind: shade() < 0.55 ? "laurel" : "olive",
			x,
			y: plan.lands.port.y + 0.35,
			z,
			tall: (square ? 6.4 : 4.8) + 1.6 * shade(),
			turn: shade() * 6.28,
			seed: shade(),
		});
	// Olives in groves on the hills behind the city, and dark upright ones between them; further up woods of these.
	const hills = randomOf(seed, 7530);
	for (let tries = 0, set = 0; tries < 6000 && set < 460 * green; tries++) {
		const [r, a] = [
			plan.shore + 16 + 520 * plan.k * hills() ** 1.5,
			Math.PI + 1.75 * (2 * hills() - 1),
		];
		const [x, z] = [r * Math.sin(a), r * Math.cos(a)];
		const foot = plan.landAt(x, z);
		if (foot < Math.max(1.6, values.sea + 0.8)) continue;
		// (They stand together: where there are none there is grass and rock.)
		if (
			Math.sin(x * 0.043 + 1) * Math.cos(z * 0.037) +
				0.35 * Math.sin(x * 0.11 - z * 0.13) <
			0.12
		)
			continue;
		const upright = hills() < (foot > 40 ? 0.7 : 0.3);
		trees.push({
			kind: upright ? "cypress" : hills() < 0.75 ? "olive" : "laurel",
			x,
			y: foot - 0.1,
			z,
			tall: (upright ? 8 : 5) + 3 * hills(),
			turn: hills() * 6.28,
			seed: hills(),
		});
		set++;
	}
	const berths = berthsOf(plan, randomOf(seed, 7520));
	/** Where it steams: over the warm spring, and over the pool of the baths; and how far round. */
	const warm = springsOf(plan).find(({ name }) => name === "warm")!;
	const steams =
		flow > 0
			? [
					{ x: warm.x, y: plan.summit + 0.7, z: warm.z, r: warm.r },
					{ x: bath.pool[0], y: bath.pool[1], z: bath.pool[2], r: 3.6 },
				]
			: [];
	const free = openTo(plan, lots);
	return {
		values,
		seed,
		plan,
		lots,
		pieces,
		ground,
		loose,
		falls,
		trees,
		berths,
		steams,
		free,
		going: goingIn(plan, free),
	};
}
/** Where the lamps are among what is built: their middles, and whether each stands in the open. */
export function lampsIn({ position, look }: Built) {
	const lamp = stuffs.indexOf("lamp");
	const all: { x: number; y: number; z: number; open: boolean }[] = [];
	for (let i = 0; i < position.length; i += 3) {
		if (look[i] !== lamp) continue;
		const from = i;
		const sum = [0, 0, 0];
		for (; look[i] === lamp; i += 3)
			for (let j = 0; j < 3; j++) sum[j]! += position[i + j]!;
		const many = (i - from) / 3;
		all.push({
			x: sum[0]! / many,
			y: sum[1]! / many,
			z: sum[2]! / many,
			open: look[from + 1] === 1,
		});
	}
	return all;
}
const tint = (of: Rgb, by: number): Rgb => [of[0] * by, of[1] * by, of[2] * by];
export type Atlantis = ReturnType<typeof atlantis>;
