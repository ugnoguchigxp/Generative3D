/** The frontier town: its houses, what is written on them, its street, and what stands there. */
import { expect, test } from "bun:test";
import {
	fits,
	frontShapes,
	POLE,
	porchKinds,
	roundsOf,
	tradeNames,
	trades,
	UP,
	ware,
	wareKinds,
	wareSizes,
	wires,
} from "../src/algorithms/frontier";
import { landOf, planned, scenery } from "../src/algorithms/grounds";
import { house } from "../src/algorithms/house";
import { built, type Built, frame } from "../src/algorithms/house/pieces";
import { randomOf } from "../src/algorithms/random";
import { lotsAlong, repeated, split } from "../src/algorithms/split";
import { mended } from "../src/algorithms/values";
import { signOn } from "../src/stages/grounds/signs";

const each = [1, 2].flatMap((floors) =>
	tradeNames
		.filter((trade) => fits(trade, floors))
		.flatMap((trade) =>
			frontShapes.flatMap((shape) =>
				porchKinds.flatMap((porch) =>
					[
						[5.4, 0],
						[7.62, 2.4],
						[15.24, 1.8],
						[15.24, 3],
					].map(([wide, walk], k) => ({
						wide: wide!,
						floors,
						front: { trade, shape, porch, walk: walk!, behind: k % 2 > 0 },
					})),
				),
			),
		),
);
const made = each.map(({ wide, floors, front }, seed) => ({
	what: `${front.trade} ${floors} ${front.shape} ${front.porch} ${wide} ${front.walk}`,
	wide,
	front,
	...house(
		{
			style: "frontier",
			wide,
			deep: 14,
			floors,
			front: { ...front, worn: (seed % 11) / 10 },
		},
		seed,
	),
}));
/** How many of its triangles go round otherwise than its corners look. */
function turnedOver({ position, normal, index }: Built) {
	let many = 0;
	for (let i = 0; i < index.length; i += 3) {
		const [a, b, c] = [0, 1, 2].map((k) => index[i + k]! * 3) as [
			number,
			number,
			number,
		];
		const side = (from: number, to: number, k: number) =>
			position[to + k]! - position[from + k]!;
		const n = [0, 1, 2].map((k) => {
			const [p, q] = [(k + 1) % 3, (k + 2) % 3];
			return side(a, b, p) * side(a, c, q) - side(a, b, q) * side(a, c, p);
		});
		if (n.reduce((sum, v, k) => sum + v * normal[a + k]!, 0) < -1e-9) many++;
	}
	return many;
}

test("each house is whole, whosever it is and however its front goes", () => {
	const wrong: string[] = [];
	for (const { what, shape, inside, clear, eaves, high, wide } of made) {
		for (const [part, most] of [
			[shape, 12000],
			[inside!, 20000],
			[clear!, 300],
		] as const) {
			const { position, normal, tint, look, index } = part;
			const corners = position.length / 3;
			if (!position.every(Number.isFinite) || !normal.every(Number.isFinite))
				wrong.push(`${what}: no number`);
			if (tint.some((c) => c < 0 || c > 1)) wrong.push(`${what}: no colour`);
			if (look.some((v) => !Number.isInteger(v) || v < 0 || v > 255))
				wrong.push(`${what}: no stuff`);
			if (index.some((i) => i >= corners)) wrong.push(`${what}: no corner`);
			if (turnedOver(part)) wrong.push(`${what}: turned over`);
			if (index.length / 3 > most) wrong.push(`${what}: ${index.length / 3}`);
		}
		if (!(eaves > 3 && high >= eaves)) wrong.push(`${what}: ${eaves} ${high}`);
		const { position } = shape;
		let far = 0;
		for (let i = 0; i < position.length; i += 3)
			far = Math.max(far, Math.abs(position[i]!));
		// (What stands out of its wall at the sides is its cornice.)
		if (far > wide / 2 + 0.75) wrong.push(`${what}: ${far} to its side`);
	}
	expect(made.length).toBeGreaterThan(700);
	expect(wrong).toEqual([]);
});

test("the room behind a front stays behind it and between its walls, and is darker the further in", () => {
	const wrong: string[] = [];
	for (const { what, inside, wide } of made) {
		const { position, look } = inside!;
		const light = { near: [0, 0], deep: [0, 0] };
		for (let i = 0; i < position.length; i += 3) {
			const [x, y, z] = [position[i]!, position[i + 1]!, position[i + 2]!];
			if (Math.abs(x) > wide / 2) wrong.push(`${what}: ${x} beside it`);
			if (z > 0.05) wrong.push(`${what}: ${z} before it`);
			if (y < 0 || y > UP + 9) wrong.push(`${what}: ${y} up`);
			if (y > UP + 2) continue;
			const own = light[z > -0.8 ? "near" : z < -3 ? "deep" : "near"];
			if (z > -0.8 || z < -3) {
				own[0]! += look[i + 2]! & 127;
				own[1]!++;
			}
		}
		const [near, deep] = [light.near, light.deep].map(([a, n]) => a! / n!);
		if (!(near! > 1.6 * deep!)) wrong.push(`${what}: ${near} ${deep}`);
	}
	expect(wrong.slice(0, 12)).toEqual([]);
});

test("what is written on a house is a word that one can read, on its board and on its wall", () => {
	const wrong: string[] = [];
	for (const { what, front, signs = [], wide, high } of made) {
		const { words } = trades[front.trade] as { words: readonly string[] };
		if (!words.length && signs.some(({ bare }) => !bare))
			wrong.push(`${what}: a sign`);
		for (const [k, sign] of signs.entries()) {
			const [x, y] = sign.at;
			if (Math.abs(x) + sign.wide / 2 > wide / 2 && !sign.both)
				wrong.push(`${what}: ${sign.words} beside its wall`);
			if (sign.bare) {
				// (What is on a pane or on a bill is read from close by.)
				if (sign.letters < 0.035 || y < UP + 1 || y > UP + 2.4)
					wrong.push(`${what}: ${sign.words} ${sign.letters} at ${y}`);
				continue;
			}
			if (!words.includes(sign.words)) wrong.push(`${what}: ${sign.words}`);
			if (!sign.both) {
				if (y + sign.high / 2 > high) wrong.push(`${what}: over its wall`);
				if (sign.letters < 0.2) wrong.push(`${what}: ${sign.letters} high`);
			}
			// (Nobody knocks their head on one.)
			if (y - sign.high / 2 < UP + 2.05) wrong.push(`${what}: ${y} up`);
			const out = built();
			signOn(out, frame([0, 0, 0]), { ...sign, at: [0, 0, 0], turn: 0 }, k);
			if (turnedOver(out)) wrong.push(`${what}: letters turned over`);
			for (let i = 0; i < out.position.length; i += 3)
				if (
					Math.abs(out.position[i]!) > sign.wide / 2 + 1e-6 ||
					(Math.abs(out.position[i + 1]!) > sign.high / 2 + 1e-6 && !sign.both)
				) {
					wrong.push(`${what}: off its board`);
					break;
				}
		}
	}
	expect(wrong).toEqual([]);
});

test("a length is cut into parts without a gap, and a street into lots with those that are asked for in their places", () => {
	const parts = split(10, [2, { share: 1 }, 1, { share: 2 }]);
	for (const [i, long] of [2, 7 / 3, 1, 14 / 3].entries())
		expect(parts[i]![1] - parts[i]![0]).toBeCloseTo(long);
	expect(split(3, [4, 2]).at(-1)![1]).toBeCloseTo(3);
	expect(repeated(10, 3, true).many % 2).toBe(1);
	const chance = randomOf(3);
	for (let k = 0; k < 60; k++) {
		const long = 50 + 40 * chance();
		const middle = 14 + 12 * chance();
		const lots = lotsAlong(
			long,
			{ unit: 7.62, twice: 0.3, asked: [{ middle, wide: 15.24, own: "x" }] },
			chance,
		);
		const own = lots.find(({ own }) => own === "x")!;
		expect(own.from + own.wide / 2).toBeCloseTo(middle);
		for (const [i, { from }] of lots.entries())
			expect(from).toBeGreaterThanOrEqual(
				i && lots[i - 1]!.from + lots[i - 1]!.wide - 1e-9,
			);
		const last = lots.at(-1)!;
		expect(last.from + last.wide).toBeLessThanOrEqual(long + 1e-9);
	}
});

const chance = randomOf(1229);
const plans = Array.from({ length: 150 }, (_, seed) =>
	planned(
		"main-street",
		mended(scenery, {
			...Object.fromEntries(
				Object.entries(scenery).map(([name, own]) => [
					name,
					"of" in own
						? own.of[Math.floor(chance() * own.of.length)]!
						: own.least + (own.most - own.least) * chance(),
				]),
			),
			town: "frontier",
			houses: ["sides", "left", "right"][seed % 3]!,
			beyond: "mesa",
		}),
		seed,
	),
);

test("along the street no two neighbours are alike, and the two doors are of whom one asks for", () => {
	const wrong: string[] = [];
	for (const plan of plans) {
		const { leftHouse, rightHouse, houses: sides } = plan.scenery;
		for (const [side, owner] of [
			[-1, leftHouse],
			[1, rightHouse],
		] as const) {
			if (sides !== "sides" && (sides === "left") !== side < 0) continue;
			const row = plan.houses
				.filter(({ x, z }) => Math.sign(x) === side && z > -57)
				.toSorted((a, b) => b.z - a.z);
			const say = (what: string) => wrong.push(`${plan.seed}: ${what}`);
			const at = row.find(({ z }) => Math.abs(z + 10.5) < 0.01);
			if (at?.asked.front?.trade !== owner) say(`not ${owner}`);
			for (const [k, it] of row.entries()) {
				const next = row[k + 1];
				if (!next) break;
				const gap = it.z - next.z - (it.asked.wide + next.asked.wide) / 2;
				if (gap < -1e-6) say(`one in another at ${it.z}`);
				if (gap > 0.5) continue;
				const { trade } = it.asked.front!;
				if (trade !== "home" && trade === next.asked.front!.trade)
					say(`two of ${trade}`);
			}
		}
	}
	expect(wrong).toEqual([]);
});

test("there is somebody for every house, also in a town of one floor where few are left to choose from", () => {
	for (const leftHouse of ["saloon", "store", "office"])
		for (const rightHouse of ["store", "office"])
			for (let seed = 0; seed < 60; seed++) {
				const plan = planned(
					"main-street",
					mended(scenery, {
						town: "frontier",
						houses: "sides",
						floors: 1,
						shops: 1,
						leftHouse,
						rightHouse,
					}),
					seed,
				);
				expect(plan.houses.every(({ asked }) => asked.front?.trade)).toBe(true);
			}
});

test("elsewhere its houses stand without boards, and nothing that has to be fetched stands by them", () => {
	for (const layout of ["square", "street", "pond"] as const)
		for (let seed = 0; seed < 40; seed++) {
			const plan = planned(
				layout,
				mended(scenery, { town: "frontier", gaps: 1 }),
				seed,
			);
			expect(plan.houses.length).toBeGreaterThan(0);
			expect([plan.walks, plan.wares, plan.models]).toEqual([[], [], []]);
		}
});

test("one goes up onto the boards by steps that one can take, and stands before the doors as high as they lie", () => {
	for (const plan of plans) {
		const { stands } = landOf(plan);
		for (const side of [-1, 1]) {
			const door = stands(side * 11.05, -10.5);
			const there = plan.walks.some(({ from }) => Math.sign(from[0]) === side);
			expect(door).toBeCloseTo(there ? UP : 0);
			let before = stands(side * 8.2, -10.5);
			expect(before).toBe(0);
			for (let x = 8.2; x < 11.05; x += 0.01) {
				const own = stands(side * x, -10.5);
				expect(own - before).toBeGreaterThanOrEqual(0);
				expect(own - before).toBeLessThan(0.13);
				before = own;
			}
		}
	}
});

test("what goods look like: whole, as large as they are said to be, and none like the next", () => {
	for (const kind of wareKinds) {
		const { round, high } = wareSizes[kind];
		const reach = roundsOf(kind).at(-1)!;
		const looks = new Set<string>();
		for (let seed = 0; seed < 24; seed++) {
			const out = built();
			ware(out, frame([0, 0, 0]), kind, seed);
			const { position, look, tint, index } = out;
			expect([kind, position.every(Number.isFinite)]).toEqual([kind, true]);
			expect([kind, turnedOver(out)]).toEqual([kind, 0]);
			expect(index.length / 3).toBeLessThan(1400);
			expect(tint.every((c) => c >= 0 && c <= 1)).toBe(true);
			expect(look.every((v) => Number.isInteger(v) && v >= 0 && v < 256)).toBe(
				true,
			);
			for (let i = 0; i < position.length; i += 3) {
				const [x, y, z] = [position[i]!, position[i + 1]!, position[i + 2]!];
				const aside = Math.max(0, Math.abs(x) - reach);
				if (Math.hypot(aside, z) > round + 0.14 || y < -0.02 || y > high + 0.1)
					throw new Error(`${kind} ${seed}: ${x} ${y} ${z}`);
			}
			looks.add(Bun.hash(JSON.stringify([position, tint])).toString());
		}
		expect(looks.size).toBeGreaterThan(5);
	}
});

test("what stands on the boards stands in no post and in nothing that is by the wall", () => {
	const wrong: string[] = [];
	for (const plan of plans.slice(0, 40)) {
		const row = plan.houses.map((it) => ({
			...it,
			at: house(it.asked, it.seed).shape.position,
		}));
		for (const { kind, x, z, up } of plan.wares) {
			if (up === undefined) continue;
			const { round, high } = wareSizes[kind];
			const reach = roundsOf(kind).at(-1)!;
			for (const it of row) {
				const [c, s] = [Math.cos(it.turn), Math.sin(it.turn)];
				const along = (x - it.x) * c - (z - it.z) * s;
				const out = (x - it.x) * s + (z - it.z) * c;
				if (Math.abs(along) > it.asked.wide / 2 || out < 0 || out > 3.5)
					continue;
				for (let i = 0; i < it.at.length; i += 3) {
					const [px, py, pz] = [it.at[i]!, it.at[i + 1]! - UP, it.at[i + 2]!];
					if (py < 0 || py > high || pz < 0.06) continue;
					const aside = Math.max(0, Math.abs(px - along) - reach);
					if (Math.hypot(aside, pz - out) > round - 0.03) continue;
					wrong.push(
						`${plan.seed}: ${kind} before ${it.asked.front!.trade}: ${px.toFixed(2)} ${py.toFixed(2)} ${pz.toFixed(2)}`,
					);
					break;
				}
			}
		}
	}
	expect(wrong.slice(0, 12)).toEqual([]);
});

test("what stands on the boards lies on them and leaves the two doors free; and there are no more wagons than one asks for", () => {
	for (const { walks, wares, models, lamps, scenery: own, things } of plans) {
		expect(lamps.length).toBeLessThanOrEqual(8);
		for (const { x, z, kind, up } of wares) {
			const { round } = wareSizes[kind];
			const long = roundsOf(kind).at(-1)! + round;
			// (Without a height of its own it lies on the ground: what grows and blows there, a pump by its trough, and the rest behind the fronts of an empty lot.)
			if (up === undefined) {
				const about = ["grass", "sage", "tumbleweed", "pump"].includes(kind);
				if (!about) expect(Math.abs(x)).toBeGreaterThan(12.5);
				continue;
			}
			expect(up).toBeCloseTo(UP);
			expect(
				walks.some(
					({ from, to, deep }) =>
						Math.sign(from[0]) === Math.sign(x) &&
						z - long > Math.min(from[1], to[1]) &&
						z + long < Math.max(from[1], to[1]) &&
						Math.abs(x) + round < Math.abs(from[0]) + 0.02 &&
						Math.abs(x) - round > Math.abs(from[0]) - deep,
				),
			).toBe(true);
			expect(Math.hypot(Math.abs(x) - 11.05, z + 10.5)).toBeGreaterThan(0.7);
		}
		const many = (...names: string[]) =>
			models.filter(({ name }) => names.includes(name)).length;
		expect(many("wagon", "stagecoach")).toBeLessThanOrEqual(own.wagons);
		expect(many("windpump")).toBe(
			own.tower === "windpump" || own.tower === "both" ? 1 : 0,
		);
		expect(things.filter(({ name }) => name === "watertower").length).toBe(
			own.tower === "water" || own.tower === "both" ? 1 : 0,
		);
		expect(
			things.filter(({ name }) => name === "hitchrail").length,
		).toBeLessThanOrEqual(own.hitches);
	}
});

test("poles with wires stand on the one side that one asks for, on the ground; and nothing stands on the boards across the street, nor before their ends", () => {
	for (const plan of plans) {
		const { poles, crossings, scenery: own } = plan;
		const { stands } = landOf(plan);
		if (own.poles === "none") expect(poles).toEqual([]);
		else expect(poles.length).toBeGreaterThan(3);
		for (const [x, z] of poles) {
			expect(Math.sign(x)).toBe(own.poles === "left" ? -1 : 1);
			expect(stands(x, z)).toBe(0);
		}
		// (Each wire goes on from the one to the next.)
		for (const [k, [, z]] of poles.slice(1).entries())
			expect(poles[k]![1] - z).toBeGreaterThan(5);
		expect(crossings.length).toBe(2);
		for (const { from, deep } of crossings)
			for (const it of plan.taken)
				expect(Math.abs(it.z - from[1])).toBeGreaterThanOrEqual(
					deep / 2 + it.round,
				);
	}
	expect(new Set(plans.map((it) => it.scenery.poles)).size).toBe(3);
});

test("the wires go over all that stands out from the houses", () => {
	const out = built();
	wires(out, [0, 0, 0], [0, 0, -22]);
	const least = Math.min(...out.position.filter((_, i) => i % 3 === 1));
	expect(least).toBeLessThan(POLE);
	let highest = 0;
	for (const { shape, front } of made)
		for (let i = 0; i < shape.position.length; i += 3)
			// (What hangs out over a stable's door is nearer to the wall than the wires are.)
			if (front.walk && shape.position[i + 2]! > front.walk - 0.5)
				highest = Math.max(highest, shape.position[i + 1]!);
	expect(highest).toBeGreaterThan(6);
	expect(least).toBeGreaterThan(highest + 0.05);
});

test("a pump stands at the end of a trough, its spout to it; and of the goods of a shop some are on both sides of its door", () => {
	let pumps = 0;
	const bare: string[] = [];
	for (const { wares, things, houses, scenery: own, seed } of plans) {
		const troughs = things.filter(({ name }) => name === "trough");
		for (const { kind, x, z, turn } of wares) {
			if (kind !== "pump") continue;
			pumps++;
			const near = troughs
				.map((it) => [it.x - x, it.z - z] as const)
				.toSorted((a, b) => Math.hypot(...a) - Math.hypot(...b))[0]!;
			const far = Math.hypot(...near);
			expect(far).toBeLessThan(1.4);
			const to = near[0] * Math.sin(turn) + near[1] * Math.cos(turn);
			expect(to / far).toBeGreaterThan(0.99);
		}
		if (own.wares < 0.95) continue;
		for (const it of houses) {
			const { front, wide } = it.asked;
			if (front?.trade !== "bank" || wide < 14 || !front.walk) continue;
			for (const side of [-1, 1])
				if (
					![...wares, ...things].some(
						({ x, z, up }) =>
							up !== undefined &&
							Math.sign(x) === Math.sign(it.x) &&
							Math.abs(z - it.z) < wide / 2 &&
							Math.sign(z - it.z) === side,
					)
				)
					bare.push(`${seed}: ${it.z} ${side}`);
		}
	}
	expect(pumps).toBeGreaterThan(20);
	expect(bare).toEqual([]);
});
