/**
 * The street of a frontier town: which house stands on which lot, whose it is, the boards before them, and what stands about.
 * No two houses next to each other are of one trade, one colour or one front, and there is but one bank.
 */
import {
	type EndName,
	endSizes,
	fits,
	type Front,
	lanternsOf,
	paints,
	POLE,
	postsOf,
	roundsOf,
	type PorchKind,
	STEP,
	type Trade,
	type TradeName,
	tradeNames,
	trades,
	UP,
	type WareKind,
	wareKinds,
	wareSizes,
} from "../frontier";
import { randomOf } from "../random";
import { lotsAlong } from "../split";
import { CROSSING, type Layout, type Side, type Spot } from "./layouts/kind";
import type { HousePut, ThingPut } from "./plan";
import type { roomOf } from "./put";
import type { Scenery } from "./values";

/** A lot is so many metres along the street: 25 feet. */
const UNIT = 7.62;
/** Boards go on over a gap between two houses that is no wider than this. */
const OVER = 2.7;
type Chance = () => number;
/** Metres from one pole with wires to the next. */
const APART = 15;
/** What is put out along the wall; and what else lies or leans there. */
const large: ReadonlySet<string> = new Set(
	wareKinds.filter((kind) => roundsOf(kind).length > 1),
);
const leans: ReadonlySet<string> = new Set([
	...large,
	"logs",
	"wheel",
	"broom",
	"spades",
]);
const TURN = Math.PI / 2;

/** Boards along the foot of houses, from the one place to the other: they lie to the right of that line, `deep` metres out. */
export type WalkPut = { from: Spot; to: Spot; deep: number };
/** What stands there by the dozen, and is as heavy as that: barrels, boxes and sacks. */
export type WarePut = {
	kind: WareKind;
	x: number;
	z: number;
	turn: number;
	seed: number;
	up?: number;
};
/** The models that are drawn from a file (../../parts/frontier): each lies along z, its front to +z; the wheel of the wind pump looks to +x. */
export type ModelName = "wagon" | "stagecoach" | "windpump" | "saddle";
export type ModelPut = {
	name: ModelName;
	x: number;
	z: number;
	turn: number;
	up?: number;
};

/** One from a list, each as often as it weighs. */
function drawnBy<T>(
	list: readonly T[],
	weight: (it: T) => number,
	chance: Chance,
) {
	const all = list.map(weight);
	let left = chance() * all.reduce((a, b) => a + b, 0);
	return list.find((_, i) => (left -= all[i]!) < 0) ?? list.at(-1)!;
}
/** One that is not the one before it, if there is another. */
function other<T>(
	list: readonly T[],
	before: T | undefined,
	chance: Chance,
): T {
	const free = list.filter((it) => it !== before);
	const from = free.length ? free : list;
	return from[Math.floor(chance() * from.length)]!;
}

/** The houses along the sides of a street, or of any other place that they are asked for. */
export function frontierTown(
	layout: Layout,
	sides: readonly Side[],
	own: Scenery,
	seed: number,
): { houses: HousePut[]; walks: WalkPut[]; empty: HousePut[] } {
	const { boards } = layout;
	const doors = boards && {
		left: own.leftHouse,
		right: own.rightHouse,
	};
	const houses: HousePut[] = [];
	const walks: WalkPut[] = [];
	const empty: HousePut[] = [];
	const used = new Set<TradeName>(doors ? Object.values(doors) : []);
	const said = new Set<string>();
	const most = Math.max(1, Math.min(2, own.floors));

	for (const [n, side] of sides.entries()) {
		const row = layout.rows[side];
		if (!row) continue;
		const chance = randomOf(seed, 71, n);
		const { from, to } = row;
		const [dx, dz] = [to[0] - from[0], to[1] - from[1]];
		const long = Math.hypot(dx, dz);
		const turn = Math.atan2(-dz, dx) + 0;
		const at = (along: number): Spot => [
			from[0] + (dx * along) / long,
			from[1] + (dz * along) / long,
		];
		const door = side === "left" || side === "right" ? side : undefined;
		const asked =
			boards && doors && door
				? [
						{
							middle: Math.abs(boards.doors[door] - from[1]),
							wide: UNIT * (trades[doors[door]].twice >= 0.8 ? 2 : 1),
							own: doors[door],
						},
					]
				: [];
		const lots = lotsAlong<TradeName>(
			long,
			{ unit: UNIT, twice: own.grand * 0.6, asked },
			chance,
		);
		const alley = () =>
			chance() < 1.4 * own.gaps ? 0.7 + (0.6 + own.gaps) * chance() : 0;
		const deeps = lots.map(() => (boards ? 11 + 4 * chance() : 7));
		let before: Partial<Front> = {};
		let bare = false;
		const row_ = lots.map((lot, i) => {
			const middle = lot.from + lot.wide / 2;
			const [x, z] = at(middle);
			const put = { x, z, turn, seed: seed * 97 + n * 1000 + i };
			// (Two empty lots next to each other would be a hole in the street.)
			bare = !lot.own && !bare && i > 0 && chance() < 0.5 * own.gaps;
			const two = lot.wide > 1.5 * UNIT;
			const own_ =
				lot.own ?? tradeOf(two, [before.trade, lots[i + 1]?.own], chance);
			const front = frontOf(own_, two, before, chance);
			const wide = lot.wide - alley();
			const house: HousePut = {
				...put,
				asked: {
					style: "frontier",
					wide,
					deep: deeps[i]!,
					floors: front.floors,
					front: front.front,
				},
				high: 3.7 + 3.1 * (front.floors - 1) + 3.1 + UP,
			};
			if (bare) {
				empty.push(house);
				return undefined;
			}
			before = front.front;
			return { house, from: middle - wide / 2, to: middle + wide / 2 };
		});
		for (const [i, it] of row_.entries()) {
			if (!it) continue;
			const hidden = (by: -1 | 1) => {
				const next = row_[i + by];
				if (!next) return false;
				const gap = by < 0 ? it.from - next.to : next.from - it.to;
				return (
					gap < 0.02 &&
					next.house.asked.floors >= it.house.asked.floors &&
					next.house.asked.deep >= it.house.asked.deep - 0.01
				);
			};
			const { front } = it.house.asked;
			const behind = hiddenAt(row_, i);
			houses.push({
				...it.house,
				asked: {
					...it.house.asked,
					left: !hidden(-1),
					right: !hidden(1),
					front: { ...front, behind },
				},
			});
		}
		if (!boards) continue;
		let run: { from: number; to: number } | undefined;
		const laid = () => {
			if (run)
				walks.push({ from: at(run.from), to: at(run.to), deep: own.boardwalk });
			run = undefined;
		};
		for (const it of row_) {
			if (!it) continue;
			if (run && it.from - run.to > OVER) laid();
			run = { from: run?.from ?? it.from, to: it.to };
		}
		laid();
	}
	const end = layout.end;
	if (end && own.end !== "open") {
		const trade: EndName = own.end;
		const { wide, deep, high } = endSizes[trade];
		houses.push({
			x: end[0],
			z: end[1],
			turn: 0,
			asked: {
				style: "frontier",
				wide,
				deep,
				floors: 1,
				left: true,
				right: true,
				front: { trade },
			},
			seed: seed * 97 + 5000,
			high: high + UP,
		});
	}
	return { houses, walks, empty };

	/** Whether a balcony stands between the wall of a house and who looks down the street; or a board that is on the edge of its porch for that. */
	function hiddenAt(
		row: readonly ({ house: HousePut } | undefined)[],
		i: number,
	): boolean {
		const { z } = row[i]!.house;
		const by = [i - 1, i + 1].find((k) => row[k] && row[k].house.z > z);
		if (by === undefined) return false;
		const { floors, front } = row[by]!.house.asked;
		if (!front?.porch || front.porch === "none") return false;
		return floors > 1 && front.porch !== "shed"
			? true
			: !!front.words && hiddenAt(row, by);
	}
	/** Whose house it is: but for homes, nobody has the same as those `beside` it. */
	function tradeOf(
		two: boolean,
		beside: readonly (Front["trade"] | undefined)[],
		chance: Chance,
	): TradeName {
		if (chance() >= own.shops) return "home";
		const free = tradeNames.filter((name) => {
			const it: Trade = trades[name];
			return (
				it.often > 0 &&
				!beside.includes(name) &&
				!(it.once && used.has(name)) &&
				(fits(name, most) || fits(name, 1))
			);
		});
		// (In a town of one floor few are left: then somebody lives there.)
		if (!free.length) return "home";
		const name = drawnBy(
			free,
			(it) =>
				trades[it].often * (two ? trades[it].twice : 1.02 - trades[it].twice),
			chance,
		);
		used.add(name);
		return name;
	}
	function frontOf(
		name: TradeName,
		two: boolean,
		before: Partial<Front>,
		chance: Chance,
	) {
		const it: Trade = trades[name];
		const [least, top] = it.floors;
		const floors = Math.min(
			most,
			least + Math.floor(chance() * (top - least + 1)),
		);
		const shape =
			own.fronts === "mixed" || it.shapes.length === 1
				? other(it.shapes, before.shape, chance)
				: own.fronts;
		const kinds = it.porches.filter(
			(kind) => floors > 1 || kind === "none" || kind === "shed",
		);
		const some: readonly PorchKind[] = kinds.length ? kinds : ["shed"];
		const porch: PorchKind = !boards
			? "none"
			: own.porches === "mixed"
				? some[Math.floor(chance() * some.length)]!
				: own.porches === "none" || it.porches.every((kind) => kind === "none")
					? "none"
					: own.porches === "balcony" && floors > 1
						? chance() < 0.5
							? "balcony"
							: "gallery"
						: "shed";
		const free = it.words.filter((word) => !said.has(word));
		const words = free.length
			? free[Math.floor(chance() * free.length)]!
			: (it.words[Math.floor(chance() * it.words.length)] ?? "");
		if (words) said.add(words);
		const paint = other(
			paints.map((_, i) => i),
			before.paint,
			chance,
		);
		const front: Front = {
			trade: name,
			shape,
			porch,
			words,
			paint,
			worn: own.worn,
			walk: boards ? own.boardwalk : 0,
			behind: false,
		};
		return { front, floors: two && most > 1 && top > 1 ? 2 : floors };
	}
}

/** How high one stands on such boards, on the step along them and at their ends; nothing beside them. */
export function walkAt(walks: readonly WalkPut[]) {
	const all = walks.map(({ from, to, deep }) => {
		const [dx, dz] = [to[0] - from[0], to[1] - from[1]];
		const long = Math.hypot(dx, dz);
		return { from, deep, long, dx: dx / long, dz: dz / long };
	});
	return (x: number, z: number): number | undefined => {
		for (const { from, deep, long, dx, dz } of all) {
			const [ox, oz] = [x - from[0], z - from[1]];
			const along = ox * dx + oz * dz;
			const out = oz * dx - ox * dz;
			if (out < 0 || out > deep + STEP) continue;
			if (along < -STEP || along > long + STEP) continue;
			return along >= 0 && along <= long && out <= deep ? UP : UP / 2;
		}
		return undefined;
	};
}

/** What stands about on a street with boards: goods before the shops, rails to tie horses to, troughs, wagons, and a tower at the end of the street. */
export function aboutTown(
	layout: Layout,
	own: Scenery,
	{ houses, empty }: Pick<ReturnType<typeof frontierTown>, "houses" | "empty">,
	room: ReturnType<typeof roomOf>,
	seed: number,
) {
	const chance = randomOf(seed, 73);
	const things: ThingPut[] = [];
	const wares: WarePut[] = [];
	const models: ModelPut[] = [];
	const there = { hitches: 0, wagons: 0 };
	const curb = own.boardwalk + STEP;
	const half = Math.abs(layout.rows.left?.from[0] ?? 0);
	/** Boards to cross the street on: nothing stands on them, nor before their ends (./put). */
	const crossings = (layout.boards?.crossings ?? []).map((z): WalkPut => ({
		from: [curb - half, z],
		to: [half - curb, z],
		deep: CROSSING,
	}));
	/** Something long, as some rounds in a row along it: whether there is room for all of them; and then it is there. */
	const put = (
		{ round, high }: { round: number; high: number },
		at: readonly Spot[],
	) => {
		const item = { round, high };
		if (!at.every((it) => room.clear(item, ...it) && room.apart(item, ...it)))
			return false;
		const of = at.length > 1 ? { of: room.taken.length } : {};
		for (const [x, z] of at) room.taken.push({ round, high, x, z, ...of });
		return true;
	};
	const street = houses.filter(({ asked }) => asked.front?.walk);
	const spotOf =
		({ x, z, turn }: HousePut) =>
		(along: number, out: number): Spot => [
			x + along * Math.cos(turn) + out * Math.sin(turn),
			z - along * Math.sin(turn) + out * Math.cos(turn),
		];
	const tradeAt = ({ asked }: HousePut): Trade | undefined =>
		(trades as Record<string, Trade>)[asked.front!.trade!];

	for (const house of street) {
		const trade = tradeAt(house);
		if (!trade) continue;
		const at = spotOf(house);
		const half = house.asked.wide / 2;
		const free = trade.door === "barn" ? 2 : 1.35;
		const posts =
			house.asked.front?.porch === "none" ? [] : postsOf(house.asked.wide);
		let left: Trade["goods"] = [];
		for (const side of [-1, 1]) {
			/** Something along the wall, or by the posts: whether there is room for it. */
			const stand = (kind: WareKind, along: number, out: number) => {
				const { round, high } = wareSizes[kind];
				const rounds = roundsOf(kind);
				if (along + rounds.at(-1)! + round > half - 0.08) return false;
				const spots = rounds.map((off) => at(side * along + off, out));
				if (!put({ round, high }, spots)) return false;
				const [x, z] = at(side * along, out);
				wares.push({
					kind,
					x,
					z,
					turn: house.turn + (chance() - 0.5) * (leans.has(kind) ? 0.06 : 0.5),
					seed: Math.floor(chance() * 256),
					up: UP,
				});
				return true;
			};
			// One thing after the other from the door on: the more, the more is asked for; and nothing again before all have been there.
			const first = free + 0.1;
			for (let from = first; from < half - 0.4;) {
				if (!left.some((it) => it !== "none")) left = [...trade.goods];
				// (Next to the door stands what one sees most of.)
				const most = left.filter((it) => large.has(it));
				const some = from === first && most.length ? most : left;
				const good = some[Math.floor(chance() * some.length)]!;
				if (good === "none" || chance() >= own.wares) {
					from += 0.4 + 0.5 * chance();
					continue;
				}
				left = left.filter((it) => it !== good);
				if (good === "bench") {
					const along = side * (from + 0.95);
					const spots = [-0.5, 0.5].map((off) => at(along + off, 0.43));
					if (from + 1.9 > half || !put({ round: 0.42, high: 0.9 }, spots)) {
						from += 0.6;
						continue;
					}
					const [x, z] = at(along, 0.43);
					things.push({
						name: "bench",
						asked: { wide: 1.6, frame: "wood" },
						x,
						z,
						turn: house.turn,
						seed: seed + things.length,
						up: UP,
					});
					from += 2;
				} else if (good === "chairs") {
					const [x, z] = at(side * (from + 0.4), 0.56);
					if (from + 0.8 > half || !put({ round: 0.36, high: 1 }, [[x, z]])) {
						from += 0.5;
						continue;
					}
					things.push({
						name: "chair",
						asked: { back: "across", top: "board", wood: "oak" },
						x,
						z,
						turn: house.turn + side * -0.3,
						seed: seed + things.length,
						up: UP,
					});
					from += 0.95;
				} else {
					const { round } = wareSizes[good];
					const reach = roundsOf(good).at(-1)! + round;
					const there = stand(good, from + reach, round + 0.07);
					from += there ? 2 * reach + 0.08 + 0.2 * chance() : 0.3;
				}
			}
			// And some by the posts, that one goes round.
			if (own.boardwalk > 2.1 && chance() < 0.8 * own.wares) {
				const kind = (["barrel", "keg", "bucket", "crate"] as const)[
					Math.floor(chance() * 4)
				]!;
				const { round } = wareSizes[kind];
				const along = half * (0.55 + 0.35 * chance());
				const post = posts.find((x) => Math.abs(x - along) < round + 0.12);
				stand(
					kind,
					post === undefined
						? along
						: post + (along < post ? -1 : 1) * (round + 0.12),
					own.boardwalk - round - 0.08,
				);
			}
		}
	}

	/** Poles with wires, all on one side, as nearly as far from each other as there is room for them. */
	const poles: Spot[] = [];
	if (own.poles !== "none" && half) {
		const x = (own.poles === "left" ? -1 : 1) * (half - curb - 0.3);
		/** Where one house ends and the next begins: there it hides no board. */
		const between = houses
			.filter((it) => Math.sign(it.x) === Math.sign(x))
			.flatMap(({ z, asked }) => [z - asked.wide / 2, z + asked.wide / 2]);
		const hides = (at: number) =>
			Math.min(3, ...between.map((z) => Math.abs(z - at)));
		for (let z = 13; z > layout.room.back - 40; z -= APART) {
			const off = Array.from({ length: 15 }, (_, k) => (k - 7) * 0.6)
				.toSorted((a, b) => hides(z + a) - hides(z + b))
				.find((by) => put({ round: 0.16, high: POLE }, [[x, z + by]]));
			if (off !== undefined) poles.push([x, z + off]);
		}
	}

	// Rails before those who have most guests; beside every other one a trough, and a pump to fill it.
	const guests = street
		.map((house) => ({ house, much: tradeAt(house)?.hitch ?? 0, by: chance() }))
		.filter(({ much }) => much > 0)
		.toSorted((a, b) => b.much + 0.4 * b.by - (a.much + 0.4 * a.by));
	for (const { house } of guests) {
		if (there.hitches >= own.hitches) break;
		const at = spotOf(house);
		const off = Math.max(1.9, house.asked.wide / 4);
		const out = own.boardwalk + STEP + 0.6;
		const first = chance() < 0.5 ? -1 : 1;
		const side = [first, -first].find((it) =>
			put(
				{ round: 0.3, high: 1.1 },
				[-1, 0, 1].map((k) => at(it * off + k, out)),
			),
		);
		if (!side) continue;
		const [x, z] = at(side * off, out);
		things.push({
			name: "hitchrail",
			asked: { wide: 2.5, high: 1.05 },
			x,
			z,
			turn: house.turn,
			seed: seed + things.length,
		});
		if (there.hitches % 3 === 0)
			models.push({ name: "saddle", x, z, turn: house.turn + TURN, up: 0.31 });
		if (
			there.hitches % 2 === 0 &&
			put(
				{ round: 0.42, high: 0.55 },
				[-0.5, 0.5].map((k) => at(-side * off + k, out)),
			)
		) {
			const [x, z] = at(-side * off, out);
			things.push({
				name: "trough",
				asked: { wide: 1.8 },
				x,
				z,
				turn: house.turn,
				seed: seed + things.length,
			});
			for (const end of [1, -1]) {
				const pump = at(-side * (off + end * 1.36), out);
				if (!put(wareSizes.pump, [pump])) continue;
				wares.push({
					kind: "pump",
					x: pump[0],
					z: pump[1],
					turn: house.turn + side * end * TURN,
					seed: things.length,
				});
				break;
			}
		}
		there.hitches++;
	}

	// Wagons: on empty lots, and by the side of the street.
	const lots = empty.map((house) => {
		const [x, z] = spotOf(house)(0, -3.5);
		return { x, z, turn: house.turn };
	});
	const sides = Array.from({ length: 8 }, (_, k) => {
		const side = k % 2 ? 1 : -1;
		return {
			x: side * (6 - 0.6 * chance()),
			z: -20 - 4.6 * k - 2 * chance(),
			turn: (chance() < 0.5 ? 0 : Math.PI) + 0.12 * (chance() - 0.5),
		};
	});
	for (const { x, z, turn } of [
		...sides.slice(0, 2),
		...lots,
		...sides.slice(2),
	]) {
		if (there.wagons >= own.wagons) break;
		const spots = [-2.1, 0, 2.1].map((on): Spot => [
			x + on * Math.sin(turn),
			z + on * Math.cos(turn),
		]);
		if (!put({ round: 1.04, high: 2.7 }, spots)) continue;
		const name = there.wagons % 3 === 1 ? "stagecoach" : "wagon";
		models.push({ name, x, z, turn });
		there.wagons++;
	}
	// Behind on an empty lot lies what somebody means to use one day.
	for (const { x, z, turn, asked } of empty) {
		const many = Math.floor(own.wares * 6);
		for (let k = 0; k < many; k++) {
			const kind = (
				["logs", "crates", "barrel", "hay", "logs", "wheel"] as const
			)[k % 6]!;
			const { round, high } = wareSizes[kind];
			const along = (chance() - 0.5) * (asked.wide - 1.6);
			const back = -4.6 - 3 * chance();
			const spot: Spot = [
				x + along * Math.cos(turn) + back * Math.sin(turn),
				z - along * Math.sin(turn) + back * Math.cos(turn),
			];
			if (!put({ round, high }, [spot])) continue;
			wares.push({
				kind,
				x: spot[0],
				z: spot[1],
				turn: turn + (chance() - 0.5),
				seed: Math.floor(chance() * 256),
			});
		}
	}
	// What grows and what blows about: along the foot of the boards, on empty lots, and a little of it by the sides of the street.
	const strays = randomOf(seed, 79);
	const stray = (kind: WareKind, x: number, z: number) => {
		if (!put(wareSizes[kind], [[x, z]])) return;
		wares.push({
			kind,
			x,
			z,
			turn: strays() * 2 * Math.PI,
			seed: Math.floor(strays() * 256),
		});
	};
	if (half) {
		const few = ["grass", "grass", "sage", "grass", "tumbleweed"] as const;
		for (let z = 5; z > layout.room.back; z -= 1.1 + 2 * strays())
			for (const side of [-1, 1])
				if (strays() < 0.6) {
					const kind = few[Math.floor(strays() * few.length)]!;
					const off = wareSizes[kind].round + 0.25 * strays();
					stray(kind, side * (half - curb - off), z);
				}
		for (let k = 0; k < 14; k++) {
			const side = k % 2 ? 1 : -1;
			stray(
				k % 4 === 1 ? "tumbleweed" : k % 4 === 2 ? "sage" : "grass",
				side * (4.4 + 3.4 * strays()),
				3.4 - 3 * k * strays(),
			);
		}
		for (const { x, z, turn, asked } of empty)
			for (let k = 0; k < 9; k++) {
				const [along, back] = [
					(strays() - 0.5) * (asked.wide - 0.8),
					-0.6 - 5.5 * strays(),
				];
				stray(
					few[k % few.length]!,
					x + along * Math.cos(turn) + back * Math.sin(turn),
					z - along * Math.sin(turn) + back * Math.cos(turn),
				);
			}
	}
	// The lanterns under the porches: those give light that are nearest to where one acts.
	const lamps = street
		.flatMap((house) => {
			const { asked } = house;
			const { trade, porch = "none" } = asked.front!;
			if (!trade || !(trade in trades)) return [];
			return lanternsOf(
				trade as TradeName,
				asked.wide,
				asked.floors < 2 && porch !== "none" ? "shed" : porch,
				own.boardwalk,
			).map(([along, up, out]) => {
				const [x, z] = spotOf(house)(along, out);
				return { x, z, high: up + UP - 0.28, up: 0 };
			});
		})
		.toSorted((a, b) => Math.abs(a.z + 12) - Math.abs(b.z + 12));
	const towers =
		own.tower === "none"
			? []
			: own.tower === "both"
				? (["water", "windpump"] as const)
				: [own.tower];
	for (const [k, tower] of towers.entries()) {
		const at = layout.towers?.[k];
		if (!at) continue;
		const [x, z] = at;
		if (tower === "water")
			things.push({ name: "watertower", asked: {}, x, z, turn: 0.4, seed });
		else models.push({ name: "windpump", x, z, turn: -1.1 });
	}
	return { things, wares, models, lamps, poles, crossings, there };
}
