/** The city on the rings of water: that it is the same for the same seed, that its water runs on to the sea, and that one gets to the temple by boat and on foot. */
import { Vector3 } from "three";
import { createAtlantisHouse } from "../src/parts/atlantis/three";
import { describe, expect, test } from "bun:test";
import { type Seen, viewNames, views } from "../src/algorithms/atlantis/views";
import {
	type Atlantis,
	atlantis,
	atlantisHouse,
	atlantisValues,
	lampsIn,
} from "../src/algorithms/atlantis";
import { fallsOf, formOf, watersOf } from "../src/algorithms/atlantis/falls";
import {
	byBoat,
	DRAUGHT,
	HEADROOM,
	onFoot,
} from "../src/algorithms/atlantis/harbour";
import { landOf } from "../src/algorithms/atlantis/land";
import {
	around,
	fleet,
	LANDING,
	planOf,
	TREAD,
} from "../src/algorithms/atlantis/plan";
import { piersBy } from "../src/algorithms/atlantis/hill";
import { needleOf, towersOf } from "../src/algorithms/atlantis/port";
import { along } from "../src/algorithms/atlantis/walk";
import type { Built } from "../src/algorithms/house/pieces";
import { type HouseStuff, stuffs } from "../src/algorithms/house/stuffs";
import { ORICHALCUM, TIN } from "../src/algorithms/atlantis/kit";
import { roofPiers, springsOf } from "../src/algorithms/atlantis/island";
import { bathOf, bayOf } from "../src/algorithms/atlantis/market";
import { waterfall } from "../src/algorithms/waterfall";

const usual = atlantis();
const small = atlantis({ stadion: atlantisValues.stadion.least }, 7);
const large = atlantis(
	{ stadion: atlantisValues.stadion.most, green: atlantisValues.green.most },
	1,
);
const hashOf = ({ position, tint, index }: Built) =>
	[position, tint, index].reduce(
		(seed, list) => Bun.hash(new Float64Array(list), seed),
		0n,
	);
const triangles = ({ index }: Built) => index.length / 3;

/** A city's pieces dealt out into so many shares: all of them at once are too much for one test. */
const SHARES = 6;
const shares = Array.from({ length: SHARES }, (_, k) => k);
const shareOf = ({ pieces }: Atlantis, share: number) =>
	pieces.filter((_, k) => k % SHARES === share);

test("環と港の家を1軒ずつ選ぶと石の色や装飾が元の街区と一致する", () => {
	for (const row of ["quay", "garden", "harbour"]) {
		const index = usual.lots.findIndex((l) => l.row === row);
		const lot = usual.lots[index]!;
		const block = usual.pieces.find((p) => p.name === lot.set)!.made(1);
		const { shape, front } = atlantisHouse(usual, index, 1);
		for (const key of ["position", "look", "tint", "index"] as const)
			expect(shape[key]).toEqual(block[key].slice(0, shape[key].length));
		expect(shape.index.length).toBeLessThan(block.index.length);
		const house = createAtlantisHouse(usual, index);
		const origin = new Vector3(front.x, front.y, front.z);
		expect(house.group.children[0]!.localToWorld(origin).length()).toBeLessThan(
			1e-6,
		);
		house.dispose();
	}
	expect(() => atlantisHouse(usual, -1)).toThrow(RangeError);
});
test("is the same for the same seed, and another for another", () => {
	const [own, same, other] = [usual, atlantis(), atlantis({}, 42)].map(
		(city) => [
			...city.pieces
				.filter((_, k) => k % 3 === 0 || k > 135)
				.map((piece) => hashOf(piece.made(1))),
			hashOf(city.ground),
			hashOf(city.loose),
		],
	);
	expect(same).toEqual(own!);
	expect(other).not.toEqual(own!);
	expect(atlantis().trees).toEqual(usual.trees);
});
test("takes no value that it cannot build with", () => {
	for (const [name, { least, most }] of Object.entries(atlantisValues))
		for (const v of [least - 0.01, most + 0.01, NaN])
			expect(() => atlantis({ [name]: v })).toThrow();
	expect(() => atlantis({}, 0.5)).toThrow();
});
/** Every number of it is one, every normal is 1 long, and every triangle has its corners. */
const isSound = (shape: Built) => {
	for (const list of [shape.position, shape.grain, shape.tint])
		expect(list.every(Number.isFinite)).toBeTrue();
	let worst = 0;
	const { normal } = shape;
	for (let i = 0; i < normal.length; i += 3)
		worst = Math.max(
			worst,
			Math.abs(Math.hypot(normal[i]!, normal[i + 1]!, normal[i + 2]!) - 1),
		);
	expect(worst).toBeLessThan(1e-3);
	expect(shape.index.reduce((a, b) => Math.max(a, b), 0)).toBeLessThan(
		shape.position.length / 3,
	);
};
describe.each([
	["usual", usual],
	["small", small],
	["large", large],
] as const)(
	"every corner of the %s city has a place and a normal of length 1",
	(_, city) => {
		test.each(shares)("in share %i of its pieces", (share) => {
			for (const { made, most } of shareOf(city, share)) isSound(made(most));
		});
		test("on its ground, and from afar there is little to draw", () => {
			isSound(city.ground);
			isSound(city.loose);
			const far = city.pieces.reduce(
				(n, piece) => n + triangles(piece.made(0)),
				0,
			);
			expect(far).toBeLessThan(420_000);
		});
	},
);
test("every corner of the land and the water has a place", () => {
	const land = landOf(usual.plan);
	for (const { position, extra } of [land.ground, land.water])
		for (const list of [position, extra])
			expect(list.every(Number.isFinite)).toBeTrue();
});
/** The corners of one stuff, as [red, how it is] each. */
const cornersOf = ({ look, tint }: Built, stuff: HouseStuff) => {
	const all: (readonly [number, number])[] = [];
	for (let i = 0; i < look.length; i += 3)
		if (look[i] === stuffs.indexOf(stuff)) all.push([tint[i]!, look[i + 1]!]);
	return all;
};
describe("no tin or red copper is there and no water runs if none is asked for", () => {
	/** (Bronze is on lamps and in shops too; what stands in a basin on a roof is rain.) */
	const found = (all: readonly Built[]) => ({
		metals: [TIN, ORICHALCUM].map(([red]) =>
			all.some((it) => cornersOf(it, "iron").some(([own]) => own === red)),
		),
		runs: all.some((it) => cornersOf(it, "water").some(([, how]) => how > 0)),
	});
	const dry = atlantis({ flow: 0, metal: 0 });
	const none = { metals: [false, false], runs: false };
	test("on the ground, where there are both as a rule", () => {
		expect(found([usual.ground, usual.loose])).toEqual({
			metals: [true, true],
			runs: true,
		});
		expect(found([dry.ground, dry.loose])).toEqual(none);
		expect(dry.steams).toEqual([]);
	});
	test.each(shares)("in share %i of its pieces", (share) => {
		for (const { made, most } of shareOf(dry, share))
			expect(found([made(most)])).toEqual(none);
	});
});
test("more metal covers more of the walls, up to all of it", () => {
	const covered = [0.5, 0.75, 1].map(
		(metal) => cornersOf(atlantis({ metal }).ground, "iron").length,
	);
	expect(covered[1]).toBeGreaterThan(covered[0]! * 1.3);
	expect(covered[2]).toBeGreaterThan(covered[1]!);
});
test("a fall can be made of however little water", () => {
	for (const flow of [1e-9, 0.001])
		for (const it of [usual.falls[0]!, usual.falls.at(-1)!])
			expect(() => waterfall(formOf(it, flow, 0), 1)).not.toThrow();
});
test("lamps are found, those in the open as such", () => {
	expect(lampsIn(usual.loose).length).toBeGreaterThan(40);
	expect(lampsIn(usual.loose).every(({ open }) => open)).toBeTrue();
});

describe("water", () => {
	test("all of it comes from the two springs, never goes up, and ends in the sea", () => {
		for (const { plan } of [usual, small, large]) {
			const waters = watersOf(plan);
			const reached = new Set(["springs"]);
			for (const name of reached) {
				const { high, into } = waters[name]!;
				if (name !== "sea") expect(into.length, name).toBeGreaterThan(0);
				for (const next of into) {
					expect(waters[next]!.high, `${name} to ${next}`).toBeLessThanOrEqual(
						high,
					);
					reached.add(next);
				}
			}
			expect([...reached].toSorted()).toEqual(Object.keys(waters).toSorted());
		}
	});
	test("the harbour lies open to the sea: a fifth of the way round, and three tenths before the city, one goes straight out over deep water", () => {
		for (const { plan, going } of [usual, small, large]) {
			const { k, offing, shore } = plan;
			const MANY = 720;
			const open = Array.from({ length: MANY }, (_, i) => {
				const a = (i * 2 * Math.PI) / MANY;
				for (let r = plan.lands.outer.r1 + 12; r < offing; r += 1) {
					const [x, z] = [r * Math.sin(a), r * Math.cos(a)];
					if (plan.depthAt(x, z) < 0.9 || !going.eyes(x, z)) return false;
				}
				return true;
			});
			// (The land lies behind; before the city nothing does but the town by the sea.)
			expect(open.filter(Boolean).length / MANY).toBeGreaterThan(0.2);
			const front = open.filter((_, i) => Math.min(i, MANY - i) < MANY / 4);
			expect(front.filter(Boolean).length / front.length).toBeGreaterThan(0.3);
			expect(plan.landAt(0, shore + 300 * k)).toBeLessThan(-5);
			expect(plan.landAt(0, -shore - 200 * k)).toBeGreaterThan(5);
		}
	});
	test("what comes down the hill falls from each terrace to the next, and last of all beside the channel", () => {
		for (const { plan } of [usual, small, large])
			for (const { steps, x } of plan.cascades) {
				expect(steps[0]!.y).toBe(plan.summit);
				expect(steps.at(-1)!.foot).toBe(plan.lands.island.y);
				for (const [n, { y, foot, back, lip, basin, end }] of steps.entries()) {
					if (n) expect(y).toBe(steps[n - 1]!.foot);
					expect(plan.floorAt(x, back + 0.6)).toBe(y);
					expect(plan.floorAt(x, basin)).toBe(foot);
					expect(y - foot).toBeGreaterThan(3);
					// (So broad a basin catches it: the least city has 1.39 m at the foot of the hill.)
					expect(basin - lip).toBeGreaterThan(1.2);
					expect(end).toBeGreaterThan(basin);
				}
			}
	});
	test("each fall comes out of a wall over the water that it is said to fall into", () => {
		for (const { plan } of [usual, small, large])
			for (const { name, ring, x, z, turn, high, wide, from, to } of fallsOf(
				plan,
			)) {
				const waters = watersOf(plan);
				expect(waters[from]!.high, name).toBeGreaterThan(high - 0.01);
				for (const side of [-wide / 2, 0, wide / 2]) {
					const [u, v] = [
						x + side * Math.cos(turn) + 0.6 * Math.sin(turn),
						z - side * Math.sin(turn) + 0.6 * Math.cos(turn),
					];
					expect(plan.floorAt(u, v), name).toBeUndefined();
					expect(plan.depthAt(u, v), name).toBeGreaterThan(0.3);
					const r = Math.hypot(u, v);
					const { island, inner, outer } = plan.lands;
					expect(
						r < inner.r0 && r > island.r1
							? "inner moat"
							: r < outer.r0
								? "outer moat"
								: "harbour",
						name,
					).toBe(to);
					// (Not into the way of the boats that go in and out of the rings.)
					for (const it of plan.passages)
						if (it.name === ring)
							expect(
								Math.abs(
									Math.atan2(
										Math.sin(Math.atan2(u, v) - it.angle),
										Math.cos(Math.atan2(u, v) - it.angle),
									),
								) * r,
								name,
							).toBeGreaterThan(it.half + 0.5);
				}
			}
	});
});

describe("houses", () => {
	test("stay in their row, and none stands in the next", () => {
		for (const { lots, plan } of [usual, small, large]) {
			const { outerRows: O, innerRows: I, portRows: P } = plan;
			const rows = {
				harbour: P.first,
				canal: P.second,
				bank: P.third,
				sea: P.fourth,
				quay: O.first,
				alley: O.second,
				street: O.third,
				garden: I.houses,
			} as const;
			for (const { row, x, z, turn, w, d } of lots) {
				const [r0, r1] = rows[row];
				for (const [u, v] of [
					[-w / 2, 0],
					[w / 2, 0],
					[-w / 2, -d],
					[w / 2, -d],
				] as const) {
					const [px, pz] = [
						x + u * Math.cos(turn) + v * Math.sin(turn),
						z - u * Math.sin(turn) + v * Math.cos(turn),
					];
					expect(Math.hypot(px, pz), row).toBeGreaterThan(r0 - 0.3);
					expect(Math.hypot(px, pz), row).toBeLessThan(r1 + 0.75);
				}
			}
		}
	});
	test("have shops along the broad way, of every trade", () => {
		const near = usual.lots
			.filter(({ near, set }) => near && !set.startsWith("port"))
			.flatMap(({ trades }) => trades);
		expect(new Set(near).size).toBe(6);
	});
});

describe("the ways in", () => {
	test("on foot no step is higher than 15 cm, from the landing to the temple", () => {
		for (const { plan, free } of [usual, small, large]) {
			const line = onFoot(plan);
			for (const [k, [x, y, z]] of line.entries()) {
				if (k) expect(Math.abs(y - line[k - 1]![1])).toBeLessThan(0.15);
				expect(free(x, z), `${x} ${z}`).toBeTrue();
			}
			expect(line[0]![1]).toBeCloseTo(0.56, 5);
			expect(line.at(-1)![1]).toBeCloseTo(plan.summit, 5);
		}
	});
	test.each([16, 20, 24])(
		"however high the sea stands, a boat has room under stone and over floors, and one starts on dry ground (%d)",
		(stadion) => {
			for (const sea of [0, 0.6, 1.1, 1.2, 2, 3.4, 4.2, 6, 8, 10.4, 12]) {
				const city = atlantis({ sea, stadion });
				const { plan, free, going } = city;
				const line = byBoat(plan);
				let under = 0;
				for (const [x, y, z] of line) {
					expect(y).toBe(sea);
					const floor = plan.floorAt(x, z);
					if (floor === undefined) {
						expect(plan.depthAt(x, z) + sea).toBeGreaterThan(0.6);
						continue;
					}
					const [r, a] = [Math.hypot(x, z), Math.atan2(x, z)];
					const through = plan.passages.find(
						(it) =>
							r >= it.r0 &&
							r <= it.r1 &&
							Math.abs(r * Math.sin(a - it.angle)) < it.half,
					);
					// (Over a floor; or under the vault of a passage, or an arch of the first bridge.)
					if (sea > floor)
						expect(sea - floor, `${sea}: ${x} ${z}`).toBeGreaterThan(DRAUGHT);
					else {
						const high = through?.high ?? floor - 0.62;
						expect(high - sea, `${sea}: ${x} ${z}`).toBeGreaterThan(HEADROOM);
						under++;
					}
				}
				expect(under > 0).toBe(sea < 1.14);
				expect(line.length).toBeGreaterThan(80);
				const walk = onFoot(plan);
				expect(walk.length).toBeGreaterThan(50);
				for (const [x, y, z] of walk) {
					expect(y).toBeGreaterThan(sea);
					expect(free(x, z)).toBeTrue();
				}
				for (const [name, { seen }] of Object.entries(views)) {
					const { eye, round }: Seen = seen(city);
					expect(eye[1], `${name} at ${sea}`).toBeGreaterThan(sea + 0.45);
					// From each place that one stands or floats at one can go on.
					if (!round)
						expect(
							going.eyes(eye[0], eye[2]),
							`${name} at ${sea}, ${stadion}`,
						).toBeDefined();
				}
			}
		},
	);
	test("nobody gets from the water up its walls, nor through a pier; but out of it at the landing", () => {
		const { plan, free, going } = usual;
		const goes = (
			x: number,
			z: number,
			dx: number,
			dz: number,
			far: number,
		) => {
			let [u, v] = [x, z];
			for (let k = 0; k < far * 10; k++) {
				if (!going.may(u, v, u + dx / 10, v + dz / 10)) break;
				[u, v] = [u + dx / 10, v + dz / 10];
			}
			return [u, v] as const;
		};
		const { island, outer } = plan.lands;
		const off = Math.hypot(...goes(27, 54, -0.45, -0.89, 60));
		expect(off).toBeGreaterThan(island.r1);
		expect(off).toBeLessThan(island.r1 + 1.3);
		expect(Math.hypot(...goes(-20, 240, 0.08, -1, 60))).toBeGreaterThan(
			outer.r1,
		);
		expect(goes(0, 240, 0, -1, 60)[1]).toBeLessThan(outer.r1 - 5);
		// And who walks does not go into it.
		expect(goes(0, outer.r1 - 4, 0, 1, 30)[1]).toBeLessThan(outer.r1 + 0.05);
		const [spring] = springsOf(plan);
		for (const [u, v] of roofPiers(spring))
			expect(free(spring.x + u, spring.z + v)).toBeFalse();
		const bath = bathOf(plan);
		for (const k of [-1, 0, 1]) {
			const by = k * bayOf(bath.w);
			expect(
				free(
					bath.x + by * Math.cos(bath.turn) - 0.3 * Math.sin(bath.turn),
					bath.z - by * Math.sin(bath.turn) - 0.3 * Math.cos(bath.turn),
				),
			).toBeFalse();
		}
	});
	test("a boat has water under it and room over it, and meets no other", () => {
		for (const { plan, berths } of [usual, small, large]) {
			const line = byBoat(plan);
			const { lands, passages } = plan;
			const bridge = plan.ways.find(({ kind }) => kind === "bridge")!;
			const arches = Math.round((bridge.z0 - bridge.z1) / 10);
			const pier = 1.5;
			const w = (bridge.z0 - bridge.z1 - pier * (arches - 1)) / arches;
			for (const [k, [x, , z]] of line.entries()) {
				// (A boat of 1.3 m by 3.6 m.)
				for (const [u, v] of [
					[0, 0],
					[0.7, 0],
					[-0.7, 0],
					[0, 0.7],
					[0, -0.7],
				] as const)
					expect(plan.depthAt(x + u, z + v), `${x} ${z}`).toBeGreaterThan(0.3);
				const [r, a] = [Math.hypot(x, z), Math.atan2(x, z)];
				for (const it of passages)
					if (r > it.r0 && r < it.r1) {
						expect(Math.abs(r * Math.sin(a - it.angle))).toBeLessThan(
							it.half - 1.4,
						);
					}
				if (Math.abs(x) < 6.2 && r < lands.outer.r0 && r > lands.inner.r1) {
					// Under the arch its middle is high enough for who sits in it.
					const off = ((bridge.z0 - z) % (w + pier)) - w / 2;
					expect(Math.abs(off)).toBeLessThan(w * 0.2);
				}
				for (const it of berths)
					expect(Math.hypot(it.x - x, it.z - z)).toBeGreaterThan(2.6);
				for (const ship of fleet(plan)) {
					const [dx, dz] = [x - ship.x, z - ship.z];
					const [across, long] = [
						dx * Math.cos(ship.turn) - dz * Math.sin(ship.turn),
						dx * Math.sin(ship.turn) + dz * Math.cos(ship.turn),
					];
					expect(Math.abs(across) > 7 || Math.abs(long) > 20).toBeTrue();
				}
				if (k > 1) {
					const [p, q] = [line[k - 2]!, line[k - 1]!];
					const by =
						Math.atan2(x - q[0], z - q[2]) -
						Math.atan2(q[0] - p[0], q[2] - p[2]);
					expect(Math.abs(Math.atan2(Math.sin(by), Math.cos(by)))).toBeLessThan(
						0.2,
					);
				}
			}
			const [x, , z] = line.at(-1)!;
			expect(Math.hypot(x, z)).toBeLessThan(lands.inner.r0);
			expect(along(line, 1e9).at).toEqual(line.at(-1)!);
		}
	});
	test("from the landing one gets to the quay, the street, the market, the baths, the springs and round the temple, and never into the water", () => {
		for (const city of [usual, small, large]) {
			const { plan, free } = city;
			const EACH = 0.4;
			const key = (i: number, k: number) => i * 4096 + k;
			const z0 = plan.lands.outer.r1 - 0.4;
			const height = (i: number, k: number) =>
				Math.abs(i) < 200 && k > -800 && free(i * EACH, z0 + k * EACH)
					? plan.floorAt(i * EACH, z0 + k * EACH)
					: undefined;
			const seen = new Map<number, number>([[key(0, 0), height(0, 0)!]]);
			const next: [number, number][] = [[0, 0]];
			for (let it = next.pop(); it; it = next.pop()) {
				const [i, k] = it;
				const y = seen.get(key(i, k))!;
				for (const [a, b] of [
					[1, 0],
					[-1, 0],
					[0, 1],
					[0, -1],
				] as const) {
					if (seen.has(key(i + a, k + b))) continue;
					const there = height(i + a, k + b);
					if (there === undefined || Math.abs(there - y) > 0.45) continue;
					seen.set(key(i + a, k + b), there);
					next.push([i + a, k + b]);
				}
			}
			const reached = (x: number, z: number) =>
				[-1, 0, 1].some((a) =>
					[-1, 0, 1].some((b) =>
						seen.has(
							key(Math.round(x / EACH) + a, Math.round((z - z0) / EACH) + b),
						),
					),
				);
			const { channels, outerRows: O, innerRows: I, hill, temple } = plan;
			const places: Record<string, readonly [number, number]> = {
				quay: [30, Math.sqrt((O.quay[0] + 3.4) ** 2 - 900)],
				"other quay": [-30, Math.sqrt((O.quay[0] + 3.4) ** 2 - 900)],
				"street over its channel": [
					20,
					Math.sqrt((O.third[0] - 1.3) ** 2 - 400),
				],
				market: [16, Math.sqrt((I.garden[1] + 1) ** 2 - 256)],
				// (Over the slab that crosses the water from the springs.)
				"a terrace of the hill": [
					-Math.sin(0.9) * (hill[1]!.r - 1.4),
					hill[1]!.c + Math.cos(0.9) * (hill[1]!.r - 1.4),
				],
				"the foot of the hill": [
					-Math.sin(1.3) * (channels.island.r0 - 1),
					Math.cos(1.3) * (channels.island.r0 - 1),
				],
				"behind the temple": [0, temple.z1 - 2.2],
			};
			for (const [name, [x, z]] of Object.entries(places))
				expect(reached(x, z), name).toBeTrue();
			for (const name of viewNames) {
				const { eye, to } = views[name].seen(city);
				expect([...eye, ...to].every(Number.isFinite), name).toBeTrue();
				// (To the town by the sea one goes by boat.)
				if (["canal", "square"].includes(name))
					expect(free(eye[0], eye[2]), name).toBeTrue();
				else if (
					!["whole", "above", "gate", "harbour", "moat"].includes(name)
				) {
					expect(free(eye[0], eye[2]), name).toBeTrue();
					expect(reached(eye[0], eye[2]), name).toBeTrue();
				}
			}
			for (const [i, k] of [...seen.keys()].map(
				(v) => [Math.round(v / 4096), v - Math.round(v / 4096) * 4096] as const,
			))
				expect(plan.floorAt(i * EACH, z0 + k * EACH)).toBeDefined();
		}
	});
	test("nobody stands in a pier by the stairs, and the temple stands wholly on the top of the hill", () => {
		for (const { plan, free } of [
			usual,
			small,
			large,
			atlantis({ stadion: 16.46 }),
		]) {
			for (const it of plan.hill)
				for (const [x, z] of piersBy(it))
					for (const u of [-0.5, 0, 0.5])
						for (const v of [-0.5, 0, 0.5])
							expect(free(x + u, z + v), `${x + u} ${z + v}`).toBeFalse();
			const { c, r } = plan.hill.at(-1)!;
			// (Five steps of 0.34 m lie round it, their corners cut off by 0.8 m.)
			const [x, z] = [plan.temple.half + 1.7, plan.temple.z1 - 1.7];
			for (const [u, v] of [
				[x - 0.8, z],
				[x, z + 0.8],
			] as const)
				expect(Math.hypot(u, v - c)).toBeLessThan(r - 0.2);
		}
	});
	/** Straight on from a place towards another, as far as one gets: on foot, or in a boat. */
	const led = (
		{ going }: Atlantis,
		line: readonly (readonly [number, number])[],
		from: number,
	) => {
		let [[x, z], high] = [line[0]!, from];
		for (const [u, v] of line.slice(1)) {
			const many = Math.ceil(Math.hypot(u - x, v - z) / 0.1);
			const [dx, dz] = [(u - x) / many, (v - z) / many];
			for (let k = 0; k < many; k++) {
				if (!going.may(x, z, x + dx, z + dz, high))
					return { x, z, high, there: false };
				[x, z] = [x + dx, z + dz];
				high = going.eyes(x, z, high)!;
			}
		}
		return { x, z, high, there: true };
	};
	test("in the town by the sea one lands from the harbour, goes over a bridge to the wall by the sea, and falls into no water", () => {
		for (const city of [usual, small, large]) {
			const { plan, free } = city;
			const { harbour, landings, portRows: P, shore, spans } = plan;
			expect(landings).toHaveLength(7);
			for (const a of landings) {
				const up = led(
					city,
					[around(harbour - 9, a), around(P.quay[1] - 1, a)],
					1.25,
				);
				expect(up.there, `${a}`).toBeTrue();
				expect(up.high).toBeCloseTo(plan.lands.port.y + 1.6, 5);
			}
			for (const a of spans) {
				const over = led(
					city,
					[around(P.walk[0] + 1, a), around(P.bank[1] - 0.6, a)],
					plan.lands.port.y + 1.6,
				);
				expect(over.there, `${a}`).toBeTrue();
				// Down the lane one comes to the sea, and no further than its wall.
				const out = led(
					city,
					[around(P.bank[1] - 0.6, a), around(shore + 30, a)],
					over.high,
				);
				const r = Math.hypot(out.x, out.z);
				expect(r).toBeGreaterThan(shore - 2);
				expect(r).toBeLessThan(shore - 1);
			}
			// (Beside a bridge the canal is open, and nobody walks into it.)
			const by = spans[0]! + 3 / P.canal[0];
			expect(free(...around(P.canal[0] - 0.3, by))).toBeFalse();
			expect(free(...around(P.canal[0] + 2, by))).toBeFalse();
			for (const { x, z } of needleOf(plan)) expect(free(x, z)).toBeFalse();
			for (const { x, z } of towersOf(plan)) expect(free(x, z)).toBeFalse();
		}
	});
	test("a boat goes through the canal under its bridges, and into no wall of that town; when the sea stands high not under them", () => {
		for (const city of [usual, small, large]) {
			const { plan, going } = city;
			const { arcs, portRows: P } = plan;
			const middle = (P.canal[0] + P.canal[1]) / 2;
			const line = ({ a0, a1 }: (typeof arcs)[number]) =>
				Array.from({ length: 41 }, (_, k) =>
					around(middle, a0 - 0.03 + ((a1 - a0 + 0.06) * k) / 40),
				);
			for (const arc of arcs.filter(({ back }) => !back)) {
				const { there, high } = led(city, line(arc), 1.25);
				expect(there).toBeTrue();
				expect(high).toBe(1.25);
			}
			// Wherever a boat is, a metre is left to every wall; and a third of one to those beside the stairs.
			const { harbour, landings, shore } = plan;
			let [boats, walls] = [0, 0];
			for (const { a0, a1 } of arcs)
				for (let a = a0 - 0.004; a <= a1 + 0.004; a += 0.004)
					for (let r = harbour - 8; r < shore + 2; r += 0.35) {
						const eyes = going.eyes(...around(r, a), 1.25);
						if (eyes === undefined) walls++;
						// (Who is not in a boat stands on a floor, the lowest at the foot of the stairs.)
						else if (eyes !== 1.25) expect(eyes).toBeGreaterThan(2.1);
						else {
							boats++;
							const off = Math.min(...landings.map((it) => Math.abs(a - it)));
							const long = LANDING.steps * TREAD + LANDING.long;
							expect(
								(r < harbour - 1 &&
									(off * r > 2.1 + 0.44 + 0.29 || r < harbour - long)) ||
									(r > P.canal[0] + 1 && r < P.canal[1] - 1) ||
									r > shore + 1 ||
									a < a0 ||
									a > a1,
								`${r - harbour} at ${a}`,
							).toBeTrue();
						}
					}
			expect(boats).toBeGreaterThan(1000);
			expect(walls).toBeGreaterThan(1000);
		}
		const high = atlantis({ sea: 1.6 });
		const [arc] = high.plan.arcs;
		const { portRows: P, spans } = high.plan;
		const middle = (P.canal[0] + P.canal[1]) / 2;
		const stopped = led(
			high,
			Array.from({ length: 41 }, (_, k) =>
				around(middle, arc!.a0 + 0.01 + ((spans[1]! - arc!.a0) * k) / 40),
			),
			2.85,
		);
		expect(stopped.there).toBeFalse();
		// It is the bridge that stops it.
		const short = (spans[0]! - Math.atan2(stopped.x, stopped.z)) * middle;
		expect(short).toBeGreaterThan(1.4);
		expect(short).toBeLessThan(1.7);
	});
	test("however high the sea stands, a boat that has come over the stairs, or into the drowned town, gets out again", () => {
		for (const sea of [1.7, 2, 2.9, 3.4, 4.2]) {
			const city = atlantis({ sea });
			const { harbour, landings, portRows: P } = city.plan;
			for (const a of landings) {
				const foot = harbour - LANDING.steps * TREAD - LANDING.long / 2;
				const way = [harbour - 9, foot, P.quay[0] + 2].map((r) => around(r, a));
				const inside = led(city, way, sea + 1.25);
				expect(inside.there, `in at ${sea}`).toBeTrue();
				const floats = inside.high === sea + 1.25;
				expect(floats).toBe(sea - 2.24 >= 1.1);
				// (At the foot of the stairs the boat still floats.)
				const low = led(city, way.slice(0, 2), sea + 1.25);
				for (const it of floats ? [inside, low] : [low]) {
					expect(it.high).toBe(sea + 1.25);
					const back = led(city, [[it.x, it.z], way[0]!], it.high);
					expect(back.there, `out at ${sea}`).toBeTrue();
				}
			}
		}
	});
	test("no boat at a quay lies in another, in a great ship with its oars out, or against the stairs", () => {
		for (const stadion of [16, 20, 24])
			for (const seed of [1, 7, 9, 41]) {
				const { berths, plan } = atlantis({ stadion }, seed);
				const small = berths.filter(({ kind }) => /^(rowing|sail)$/.test(kind));
				expect(small.length).toBeGreaterThan(40);
				/** Its middle line, from one end to the other. */
				const lineOf = ({ kind, turn, x, z }: (typeof small)[number]) =>
					[-1, -0.5, 0, 0.5, 1].map((t) => {
						const s = (t * (kind === "sail" ? 5.4 : 3.6)) / 2;
						return [x + s * Math.sin(turn), z + s * Math.cos(turn)] as const;
					});
				for (const [n, it] of small.entries())
					for (const [x, z] of lineOf(it)) {
						const named = `${stadion}, ${seed}: ${it.x}, ${it.z}`;
						for (const ship of fleet(plan)) {
							const [dx, dz] = [x - ship.x, z - ship.z];
							const [s, c] = [Math.sin(ship.turn), Math.cos(ship.turn)];
							expect(
								Math.abs(dx * c - dz * s) > 6.8 ||
									Math.abs(dx * s + dz * c) > 19,
								named,
							).toBeTrue();
						}
						expect(plan.byLanding(x, z, 0.7), named).toBeFalse();
						for (const other of small.slice(n + 1))
							if (Math.hypot(other.x - it.x, other.z - it.z) < 8)
								for (const [u, v] of lineOf(other))
									expect(Math.hypot(u - x, v - z), named).toBeGreaterThan(1.4);
					}
			}
		// And no ship lies in the quay: its oars reach 6.1 m to either side.
		for (const { plan } of [usual, small, large])
			for (const { turn, x, z } of fleet(plan))
				for (const s of [-17, 0, 17])
					for (const w of [-6.13, 6.13])
						expect(
							plan.floorAt(
								x + s * Math.sin(turn) + w * Math.cos(turn),
								z + s * Math.cos(turn) - w * Math.sin(turn),
							),
						).toBeUndefined();
	});
	test("from the sea the temple has the sky behind it, between mountains that stand higher", () => {
		for (const { plan } of [usual, small, large]) {
			const { k, shore, temple } = plan;
			const [y, z] = [2.4, shore + 84 * k];
			const seen = (a: number) => {
				let most = 0;
				for (let r = shore; r < 1900 * k; r += 8) {
					const [u, v] = around(r, a);
					most = Math.max(most, (plan.landAt(u, v) - y) / (z - v));
				}
				return most;
			};
			const top = (temple.y + 21 - y) / (z - temple.z0);
			expect(seen(Math.PI)).toBeLessThan(top);
			expect(seen(Math.PI + 0.45)).toBeGreaterThan(top);
			expect(seen(Math.PI - 0.4)).toBeGreaterThan(top);
		}
	});
	test("a great ship is small beside the city: the harbour is more than two of it wide, and all of the city more than twenty", () => {
		const { harbour, lands, shore } = usual.plan;
		expect(harbour - lands.outer.r1).toBeGreaterThan(2 * 34);
		expect(2 * shore).toBeGreaterThan(20 * 34);
	});
});
test("the rings go under one after the other as the sea rises", () => {
	const drowned = (sea: number) =>
		landOf(planOf({ stadion: 20, sea })).water.index.length;
	expect(drowned(3)).toBeLessThan(drowned(3.6) - 3000);
	expect(drowned(9.4)).toBeLessThan(drowned(10.2) - 3000);
});
