import { getBounds, NodeIO } from "@gltf-transform/core";
import {
	EXTMeshGPUInstancing,
	EXTMeshoptCompression,
	EXTTextureWebP,
	type InstancedMesh as InstancedMesh2,
	KHRMeshQuantization,
} from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";
import { InstancedMesh, Mesh as Drawn, Vector3 } from "three";
import { expect, test } from "bun:test";
import { join } from "node:path";
import {
	examples,
	kinds,
	layers,
	type Mesh,
	sportOf,
	type Stadium,
	stadium,
	type StadiumExample,
	type StadiumValues,
	stadiumValues,
} from "../src/algorithms/stadium";
import { fenceAt } from "../src/algorithms/stadium/field";
import { underAt } from "../src/algorithms/stadium/decks";
import { CHAIR } from "../src/algorithms/stadium/event";
import { away, type P, within } from "../src/algorithms/stadium/ring";
import {
	AISLE,
	type Deck,
	DOCK,
	EYE,
	HEAD,
	MOST,
	overFence,
	STANDING,
} from "../src/algorithms/stadium/stands";
import { randomOf } from "../src/algorithms/random";
import {
	NEAR,
	type StadiumModel,
	stadiumModel,
} from "../src/parts/stadiums/three";
import { furniture } from "../scripts/stadiums/furniture";
import { stadiumGlb } from "../scripts/stadiums/glb";
import { faults, fighting as fightingIn } from "./sound";

const names = Object.keys(examples) as StadiumExample[];
const uses = ["match", "concert", "exhibition"] as const;
type Use = (typeof uses)[number];
const made = new Map<string, Stadium>();
const of = (name: StadiumExample, use: Use = "match") => {
	const key = `${name} ${use}`;
	const own = made.get(key) ?? stadium({ ...examples[name], use }, 7);
	made.set(key, own);
	return own;
};
const grand = names.filter((name) => of(name).plan.regions.length);
const decksOf = ({ plan }: Stadium) =>
	plan.regions.flatMap(({ decks }) => decks);
/** How wide a shape is, how high up it reaches and how deep it is. */
const sizeOf = ({ position }: Mesh) =>
	[0, 1, 2].map((k) => {
		const own = position.filter((_, i) => i % 3 === k);
		return Math.max(...own) - (k === 1 ? 0 : Math.min(...own));
	});
const trianglesOf = (own: Stadium) =>
	layers.reduce((n, name) => n + own.shapes[name].index.length / 3, 0) +
	// (What is drawn only from near by is never there all at once: from afar there are the plain ones, if any.)
	own.many.reduce((n, { shape, at, near, far, until }) => {
		const own2 = near === undefined ? shape : until ? undefined : far;
		return n + ((own2?.index.length ?? 0) / 3) * (at.length / 4);
	}, 0);

/** How many triangles are given to be drawn as it is now looked at. */
function drawnBy({ group }: StadiumModel) {
	let all = 0;
	group.traverse((it) => {
		if (!(it instanceof Drawn)) return;
		const { index, drawRange } = it.geometry;
		const own = Math.min(index!.count, drawRange.count) / 3;
		all += own * (it instanceof InstancedMesh ? it.count : 1);
	});
	return all;
}

test("every kind has an example, and each is as it is asked for", () => {
	const seen = new Set(names.map((name) => examples[name].kind));
	expect([...seen].toSorted()).toEqual([...kinds].toSorted());
	for (const name of names) expect(of(name).told, name).toEqual([]);
	expect(Object.keys(stadiumValues("dome")).length).toBeGreaterThan(80);
});

test("the well-known grounds hold about as many as the real ones", () => {
	// (docs/stadiums.md has where each number is from.)
	const real: Partial<Record<StadiumExample, number>> = {
		"tokyo-dome": 43500,
		"fukuoka-dome": 40142,
		koshien: 47359,
		dodger: 56000,
		fenway: 37755,
		yokohama: 72327,
		saitama: 63700,
		wembley: 90000,
		dortmund: 81365,
		omiya: 15500,
	};
	for (const [name, many] of Object.entries(real)) {
		const { seats, standing } = of(name as StadiumExample).people;
		expect(Math.abs((seats + standing) / many - 1), name).toBeLessThan(0.04);
	}
	expect(of("dortmund").people.standing / 24454).toBeCloseTo(1, 1);
	// Two of them have a number for concerts too.
	const all = (name: StadiumExample) => {
		const { seats, standing, floor } = of(name, "concert").people;
		return seats + standing + floor;
	};
	expect(Math.abs(all("fukuoka-dome") / 47500 - 1)).toBeLessThan(0.05);
	expect(Math.abs(all("yokohama") / 75000 - 1)).toBeLessThan(0.05);
	expect(all("tokyo-dome")).toBeWithin(40000, 55001);
	expect(all("wembley")).toBeWithin(75000, 90001);
});

test("the fields are within the rules, and as far to the fence as asked", () => {
	for (const name of names) {
		const { values, plan } = of(name);
		const sport = sportOf(values.kind);
		if (sport === "football") {
			expect(values.pitchLong, name).toBeWithin(90, 120.01);
			expect(values.pitchWide, name).toBeWithin(45, 90.01);
			expect(values.pitchLong).toBeGreaterThan(values.pitchWide);
			// The corners of the pitch lie within the stands, with room to run.
			for (const [x, z] of plan.field.play) {
				const u = plan.field.ring.near([x, z]);
				const { at, out } = plan.field.ring.at(u, 0);
				expect(
					(at[0] - x) * out[0] + (at[1] - z) * out[1],
					name,
				).toBeGreaterThan(1.5);
			}
		} else if (sport === "futsal") {
			expect(values.courtLong).toBeWithin(25, 42.01);
			expect(values.courtWide).toBeWithin(16, 25.01);
		} else {
			const { fence } = plan.field;
			for (const [degrees, far] of [
				[-44.99, values.leftLine],
				[0, values.centre],
				[44.99, values.rightLine],
			] as const) {
				const a = (degrees * Math.PI) / 180;
				const got = fenceAt(fence, [Math.sin(a), -Math.cos(a)]);
				expect(got, `${name} ${degrees}`).toBeCloseTo(far, 0);
				expect(got).toBeGreaterThan(76.2);
			}
		}
	}
	// The corners that make a field its own are there: the wall at 70 m from the pole, the deep triangle.
	const { fence } = of("fenway").plan.field;
	expect(Math.max(...fence.map(({ at }) => Math.hypot(...at)))).toBeCloseTo(
		128,
		0,
	);
	expect(fence[0]!.high).toBeCloseTo(11.33, 2);
	expect(away(fence[0]!.at, fence[1]!.at)).toBeWithin(66, 75);
});

test.each(uses)(
	"all shapes are sound when it is laid out for a %s",
	(use) => {
		for (const name of names) {
			const own = of(name, use);
			for (const layer of layers)
				expect(faults(own.shapes[layer]), `${name} ${layer}`).toBe(0);
			for (const { name: one, shape, at, size, near, far } of own.many) {
				expect(faults(shape), `${name} ${one}`).toBe(0);
				expect(at.every(Number.isFinite)).toBe(true);
				if (size) {
					expect(size.length, `${name} ${one}`).toBe((at.length / 4) * 3);
					expect(size.every((v) => v > 0)).toBe(true);
				}
				if (!far) continue;
				// What takes its place from afar is as big, and has less than half of its faces.
				expect(near, `${name} ${one}`).toBeGreaterThan(20);
				expect(faults(far), `${name} ${one} from afar`).toBe(0);
				expect(far.index.length, `${name} ${one}`).toBeLessThan(
					shape.index.length * 0.56,
				);
				const [whole, plain] = [sizeOf(shape), sizeOf(far)];
				for (const k of [0, 1, 2])
					expect(
						Math.abs(whole[k]! - plain[k]!),
						`${name} ${one} ${k}`,
					).toBeLessThan(Math.max(0.16, whole[k]! * 0.16));
			}
		}
	},
	20_000,
);

const fighting = (own: Stadium, every: number) =>
	fightingIn(
		(["field", "event", "stands", "building", "outside"] as const).map(
			(layer) => own.shapes[layer],
		),
		every,
	);
test.each(uses)(
	"no two floors lie in one another: %s",
	(use) => {
		for (const name of names)
			expect(fighting(of(name, use), 1.9), name).toBe(0);
	},
	20_000,
);

test("the same values and seed give the same ground", () => {
	const [a, b] = [1, 2].map(() => stadium({ kind: "football" }, 3)) as [
		Stadium,
		Stadium,
	];
	expect(Bun.hash(new Uint8Array(a.seats.at.buffer))).toBe(
		Bun.hash(new Uint8Array(b.seats.at.buffer)),
	);
	for (const layer of layers)
		expect(a.shapes[layer].position).toEqual(b.shapes[layer].position);
});

test("a value out of its range stops it, and says which it is", () => {
	for (const [values, text] of [
		[{ centre: 20 }, /centre goes from 70 to 135/],
		[{ mainTiers: 1.5 }, /mainTiers is a whole number/],
		[{ kind: "circus" }, /kind is one of ballpark/],
		[{ use: "rodeo" }, /use is one of match/],
		[{ moat: 2 }, /no value is called moat/],
	] as const)
		expect(() => stadium(values as unknown as StadiumValues, 1)).toThrow(text);
	expect(() => stadium({}, 0.5)).toThrow(/seed/);
});

test("what does not go together is made to fit, and told", () => {
	const what = (values: StadiumValues) =>
		stadium(values, 1).told.map((it) => it.what);
	expect(what({ kind: "futsal", use: "concert" })).toEqual(["use"]);
	expect(what({ kind: "dome", shellWide: 130 })).toContain("shellWide");
	expect(what({ kind: "dome", rim: 8 })).toContain("rim");
	expect(
		what({ kind: "football", use: "concert", stageAt: "second" }),
	).toContain("stageAt");
	expect(
		what({ kind: "football", pitchWide: 50, use: "concert", stageWide: 64 }),
	).toContain("stageWide");
});

test("no seat stands in another, in a wall, in a way out, or off its row", () => {
	for (const name of grand) {
		const own = of(name);
		const { ring } = own.plan.field;
		for (const run of own.seats.runs) {
			const { deck, row, from, to, seats } = run;
			const { d, deep } = deck.rows[row]!;
			const off = d + deep * 0.5;
			expect(
				ring.between(from, to, off) / seats,
				`${name} ${deck.region}`,
			).toBeGreaterThan(own.values.seat * 0.99);
			expect(from).toBeGreaterThanOrEqual(deck.from - 1e-6);
			expect(to).toBeLessThanOrEqual(deck.to + 1e-6);
			for (const hole of deck.holes)
				if (row >= hole.from && row < hole.to)
					expect(
						to <= hole.u - hole.half || from >= hole.u + hole.half,
						`${name} ${hole.what}`,
					).toBe(true);
			for (const u of deck.aisles)
				expect(to <= u + 1e-6 || from >= u - 1e-6, name).toBe(true);
		}
		// Every row is before the next one and no lower, and the field is never under a seat.
		for (const { rows } of decksOf(own))
			for (let k = 1; k < rows.length; k++) {
				expect(rows[k]!.d).toBeCloseTo(rows[k - 1]!.d + rows[k - 1]!.deep, 6);
				expect(rows[k]!.y).toBeGreaterThanOrEqual(rows[k - 1]!.y);
			}
	}
});

test("whoever sits under another deck can stand there, and no deck is steeper than asked", () => {
	for (const name of grand) {
		const own = of(name);
		const steepest = Math.tan((own.values.steep * Math.PI) / 180);
		for (const { decks } of own.plan.regions)
			for (const [i, deck] of decks.entries()) {
				const next = decks[i + 1];
				for (const [k, row] of deck.rows.entries()) {
					const before = deck.rows[k - 1];
					if (before && !before.walk && !row.walk)
						expect((row.y - before.y) / before.deep, name).toBeLessThanOrEqual(
							steepest + 1e-6,
						);
					if (next && row.d + row.deep > next.rows[0]!.d)
						expect(
							underAt(next, Math.max(row.d, next.rows[0]!.d)) - row.y,
							`${name} ${deck.region} ${deck.level} row ${k}`,
						).toBeGreaterThanOrEqual(HEAD - 1e-6);
				}
			}
	}
});

/** How far a line of sight to the field goes over the head of the one before, and over the edge of the deck. */
function clearance(deck: Deck, k: number, focus: number) {
	const eye = deck.standing ? STANDING : EYE;
	const { d, deep, y } = deck.rows[k]!;
	const [x0, y0] = [d + deep * 0.55, y + eye];
	const at = (x: number) => (y0 * (x + focus)) / (x0 + focus);
	const before = deck.rows[k - 1];
	return {
		edge: at(deck.rows[0]!.d) - (deck.rows[0]!.y + 0.9),
		head:
			before && !before.walk
				? at(before.d + before.deep * 0.55) - (before.y + eye)
				: Infinity,
	};
}
test("everybody sees the field: over the one before, over the edge of the deck, and under the deck above", () => {
	for (const name of grand) {
		const own = of(name);
		const { focus, sport } = own.plan.field;
		for (const { name: side, decks } of own.plan.regions)
			for (const [i, deck] of decks.entries()) {
				// Behind the outfield one sees over the heads to a place some way before the fence, and over
				// the wall in front to one 45 m before it: the foot of a high wall is hidden from there.
				const outfield = side === "far" && sport === "baseball";
				for (const [k, row] of deck.rows.entries()) {
					if (row.walk) continue;
					const where = `${name} ${side} ${deck.level} row ${k}`;
					const { head } = clearance(
						deck,
						k,
						outfield ? overFence(deck.rows[0]!.y) : focus,
					);
					const { edge } = clearance(deck, k, outfield ? 45 : focus);
					expect(head, where).toBeGreaterThan(0.028);
					// (The edge is a rail that one sees between: it hides no more than its own top.)
					expect(edge, where).toBeGreaterThan(-0.35);
				}
				// From the last row one sees a ball 15 m up over the middle of the field.
				const next = decks[i + 1];
				if (!next) continue;
				const last = deck.rows.findLast((row) => !row.walk)!;
				const [x, y] = [last.d + last.deep * 0.55, last.y + EYE];
				const front = next.rows[0]!.d;
				if (front > x) continue;
				const edge = underAt(next, front);
				expect(
					y + ((15 - y) * (x - front)) / (x + 45),
					`${name} ${side} under ${i + 1}`,
				).toBeLessThan(edge);
			}
	}
});

test("from every seat there is a way out: an aisle, a walk, a door, a tower, a gate", () => {
	for (const name of grand) {
		const own = of(name);
		const { ring } = own.plan.field;
		const { floors, towers, gates } = own.plan.building;
		for (const run of own.seats.runs) {
			expect(run.open[0] || run.open[1]).toBe(true);
			expect(run.seats, name).toBeLessThanOrEqual(
				run.open[0] && run.open[1] ? MOST : MOST / 2,
			);
		}
		for (const { name: side, decks, outer, back } of own.plan.regions)
			for (const deck of decks) {
				const where = `${name} ${side} ${deck.level}`;
				const mouths = deck.holes.filter((it) => it.what === "mouth");
				const ways = mouths.length ? mouths.map(({ u }) => u) : deck.doors;
				expect(ways.length, where).toBeGreaterThan(0);
				// The walk joins all the aisles, and is level with the ways out.
				const walk = mouths.length
					? deck.rows.find((row, k) => k && row.walk)!
					: deck.rows.at(-1)!;
				expect(walk.walk, where).toBe(true);
				for (const mouth of mouths) expect(mouth.y).toBe(walk.y);
				expect(walk.deep).toBeGreaterThanOrEqual(1.2);
				// Nobody goes further along it than three bays.
				const off = deck.back;
				for (const u of deck.aisles)
					expect(
						Math.min(
							...ways.map((way) =>
								ring.between(Math.min(u, way), Math.max(u, way), off),
							),
						),
						where,
					).toBeLessThan(3 * (MOST * own.values.seat + AISLE));
				for (const hole of mouths) {
					expect(
						2 * hole.half * ring.scale(hole.u, deck.rows[hole.from]!.d),
					).toBeGreaterThan(1.9);
					expect(deck.rows[hole.to]!.y - hole.y).toBeGreaterThanOrEqual(HEAD);
				}
				if (outer - back > 2)
					expect(
						floors.some(
							(it) => it.region.decks.includes(deck) && it.y === walk.y,
						),
						where,
					).toBe(true);
			}
		for (const region of own.plan.regions) {
			if (region.outer - region.back < 2) continue;
			const highest = Math.max(
				...floors.filter((it) => it.region === region).map(({ y }) => y),
			);
			// (A short side may share the tower of the next one.)
			const near = towers.filter(
				(it) =>
					it.region === region ||
					away(
						ring.at(it.u, region.outer).at,
						ring.at((region.from + region.to) / 2, region.outer).at,
					) < 120,
			);
			expect(near.length, `${name} ${region.name}`).toBeGreaterThan(0);
			expect(Math.max(...near.map(({ high }) => high))).toBeGreaterThan(
				highest,
			);
		}
		expect(gates.length).toBeGreaterThan(0);
	}
});

test("a lorry gets in wherever there is a way in for it", () => {
	for (const name of grand) {
		const own = of(name);
		const { ring } = own.plan.field;
		const docks = decksOf(own).flatMap((deck) =>
			deck.holes
				.filter((it) => it.what === "dock")
				.map((hole) => ({ deck, hole })),
		);
		const gaps = own.plan.docks.filter(
			(u) =>
				!own.plan.regions.some(({ from, to }) =>
					[0, ring.long, -ring.long].some(
						(lap) => u + lap > from - 0.5 && u + lap < to + 0.5,
					),
				),
		);
		expect(docks.length + gaps.length, name).toBe(own.values.docks);
		for (const { deck, hole } of docks) {
			expect(
				2 * hole.half * ring.scale(hole.u, deck.rows.at(hole.to - 1)!.d),
				name,
			).toBeGreaterThan(4);
			const over = deck.rows[hole.to];
			if (over) expect(over.y).toBeGreaterThan(DOCK.high);
		}
	}
});

test("a concert: a stage on the field, people who see it, and ways down to the floor", () => {
	for (const name of names) {
		const own = of(name, "concert");
		const { event, field, regions } = own.plan;
		if (sportOf(own.values.kind) === "futsal") {
			expect(event).toBeUndefined();
			continue;
		}
		if (event?.use !== "concert") throw new Error(name);
		const { stage, chairs, floor, desk } = event;
		const corners: P[] = [
			[stage.x0, stage.z0],
			[stage.x1, stage.z0],
			[stage.x1, stage.z1],
			[stage.x0, stage.z1],
		];
		const line = field.ring.line(0);
		for (const p of corners) expect(within(line, p), name).toBe(true);
		expect(own.people.floor, name).toBeGreaterThan(1000);
		const taken = new Set<string>();
		for (let i = 0; i < chairs.length; i += 4) {
			const [x, z] = [chairs[i]!, chairs[i + 2]!];
			expect(within(floor, [x, z])).toBe(true);
			expect(z).toBeGreaterThan(stage.z1 + 2);
			expect(x > desk.x0 && x < desk.x1 && z > desk.z0 && z < desk.z1).toBe(
				false,
			);
			const key = `${x.toFixed(2)} ${z.toFixed(2)}`;
			expect(taken.has(key)).toBe(false);
			taken.add(key);
		}
		if (chairs.length) {
			const xs = [...new Set(chairs.filter((_, i) => i % 4 === 0))].toSorted(
				(a, b) => a - b,
			);
			let side = 1;
			for (let i = 1; i < xs.length; i++) {
				side = xs[i]! - xs[i - 1]! < CHAIR.wide + 0.01 ? side + 1 : 1;
				expect(side).toBeLessThanOrEqual(CHAIR.across);
			}
		}
		if (regions.length && name !== "town-pitch")
			expect(event.stairs.length, name).toBeGreaterThanOrEqual(4);
		// Seats behind the stage are shut, those before it are not.
		for (const { middle, closed } of own.seats.blocks) {
			if (middle[2] < stage.z0 - 20 && Math.abs(middle[0]) < 20)
				expect(closed, name).toBe(true);
			if (middle[2] > stage.z1 + 40) expect(closed, name).toBe(false);
		}
	}
});

test("a stage in the middle sells every seat, and one behind second base stands there", () => {
	const round = stadium(
		{ ...examples.dortmund, use: "concert", stageAt: "middle" },
		7,
	);
	expect(round.people.closed).toBe(0);
	const second = stadium(
		{ ...examples.dodger, use: "concert", stageAt: "second" },
		7,
	);
	if (second.plan.event?.use !== "concert") throw new Error("no concert");
	expect(second.plan.event.stage.z1).toBeWithin(-46, -38.8);
});

test("an exhibition is a covered floor with nothing on it, and ways in", () => {
	for (const name of names) {
		const own = of(name, "exhibition");
		const { event, field, docks } = own.plan;
		if (event?.use !== "exhibition") throw new Error(name);
		const sport = sportOf(own.values.kind);
		expect(event.rooms.length, name).toBe(
			sport === "futsal" ? own.values.courts : 1,
		);
		expect(event.area, name).toBeGreaterThan(sport === "futsal" ? 2000 : 5000);
		// The floor is level, and nothing stands higher on it but the steps from the stands at its edge.
		const { position } = own.shapes.event;
		const high = Math.max(...position.filter((_, i) => i % 3 === 1));
		if (!event.stairs.length)
			expect(high, name).toBeLessThanOrEqual(event.high + 0.05);
		for (let i = 0; i < position.length; i += 3) {
			const p: P = [position[i]!, position[i + 2]!];
			if (position[i + 1]! < event.high + 0.05) continue;
			const off = away(field.ring.at(field.ring.near(p), 0).at, p);
			expect(off, `${name}: something at ${p.join()}`).toBeLessThan(8);
		}
		expect(own.many.some(({ layer }) => layer === "event")).toBe(false);
		expect(event.lanes.length, name).toBe(
			sport === "futsal" ? 0 : Math.min(2, docks.length),
		);
		expect(!!event.mound, name).toBe(
			sport === "baseball" && own.values.mound === "fixed",
		);
		expect(own.notes.includes("no-roof")).toBe(
			sport !== "futsal" && !own.plan.roof.dome,
		);
	}
});

test("a dome is over the heads of all who sit under it", () => {
	for (const name of ["tokyo-dome", "fukuoka-dome"] as const) {
		const { plan, values } = of(name);
		const { dome } = plan.roof;
		if (!dome) throw new Error(name);
		expect(dome.top).toBe(values.top);
		for (const { outer, from, to } of plan.regions)
			for (let u = from; u < to; u += 8) {
				const { at } = plan.field.ring.at(u, outer);
				const t =
					(Math.abs(at[0]) ** dome.round +
						Math.abs(at[1] - dome.middle) ** dome.round) **
					(1 / dome.round);
				expect(t, name).toBeLessThan(dome.half);
			}
	}
});

test("what lies round a ground keeps out of its walls, its gates and the road", () => {
	for (const name of names) {
		const own = of(name);
		const { ring } = own.plan.field;
		const outer = Math.max(4, ...own.plan.regions.map((it) => it.outer));
		const gates = own.plan.building.gates.map(({ at }) => at);
		const trees = own.shared
			.filter(({ what }) => what === "tree")
			.reduce((n, { at }) => n + at.length / 4, 0);
		expect(trees, name).toBeGreaterThan(30);
		// What the repository shares is not made a second time here.
		expect(
			own.many.filter(({ name: it }) => /tree|post|bench|car/.test(it)),
		).toEqual([]);
		for (const { what, at } of own.shared)
			for (let i = 0; i < at.length; i += 4) {
				const p: P = [at[i]!, at[i + 2]!];
				const from = ring.at(ring.near(p), 0);
				const off =
					(p[0] - from.at[0]) * from.out[0] + (p[1] - from.at[1]) * from.out[1];
				expect(off, `${name} ${what}`).toBeGreaterThan(outer + 3);
				for (const gate of gates)
					expect(away(gate, p), `${name} ${what}`).toBeGreaterThan(5);
			}
	}
});

test("none is too heavy to be drawn, and near seats take the place of the bands", () => {
	for (const name of names) {
		expect(trianglesOf(of(name)), name).toBeLessThan(230_000);
		for (const use of uses)
			expect(trianglesOf(of(name, use)), name).toBeLessThan(330_000);
		const plain = stadium({
			...examples[name],
			detail: "plain",
			around: "none",
		});
		expect(trianglesOf(plain), name).toBeLessThan(170_000);
		expect(plain.people).toEqual(of(name).people);
		expect(plain.many.some(({ near }) => near)).toBe(false);
	}
	const own = of("koshien");
	const model = stadiumModel(own, { things: furniture });
	const bands = (
		model.group
			.getObjectByName("seats")!
			.children.find((it) => !(it instanceof InstancedMesh)) as Drawn
	).geometry;
	expect(model.near(new Vector3(0, 900, 0))).toBe(0);
	const whole = bands.drawRange.count;
	const [x, y, z] = own.seats.blocks[4]!.middle;
	const near = model.near(new Vector3(x, y + 2, z));
	expect(near).toBeWithin(1000, NEAR.seats + 1);
	// All that is drawn then, with half of the ground near by, is no more than that.
	expect(drawnBy(model)).toBeLessThan(330_000);
	expect(bands.drawRange.count).toBeLessThan(whole);
	// The hoops in the aisles are there about the eye, and nowhere else.
	const hoops = model.group.getObjectByName("hoop") as InstancedMesh;
	const all = own.many.find((it) => it.name === "hoop")!;
	expect(hoops.count).toBeWithin(5, all.at.length / 4);
	model.near(new Vector3(0, 900, 0));
	expect(hoops.count).toBe(0);
	// A tree is drawn once, as it is near by or as it is from afar; leaves on a wall only for whoever stands before it.
	const countOf = (name: string) =>
		(model.group.getObjectByName(name) as InstancedMesh).count;
	const tree = own.shared.find(({ kind }) => kind === "keyaki")!.at;
	model.near(new Vector3(tree[0], 2, tree[2]));
	expect(countOf("tree-keyaki")).toBeGreaterThan(0);
	expect(countOf("tree-keyaki") + countOf("tree-keyaki-far")).toBe(
		tree.length / 4,
	);
	// So near to a street no more is drawn than anywhere else.
	expect(drawnBy(model)).toBeLessThan(330_000);
	const lamps = own.shared.find(({ what }) => what === "lamppost")!.at;
	model.near(new Vector3(lamps[0], 2, lamps[2]));
	expect(countOf("lamppost")).toBeWithin(1, lamps.length / 4);
	const leaves = own.many.find((it) => it.name === "ivy-0")!.at;
	const [lx, ly, lz, turn] = leaves;
	const before = (by: number) =>
		new Vector3(lx! + Math.sin(turn!) * by, ly, lz! + Math.cos(turn!) * by);
	model.near(before(5));
	expect(countOf("ivy-0")).toBeGreaterThan(0);
	expect(countOf("ivy-0-far")).toBeWithin(1, leaves.length / 4);
	const seen = countOf("ivy-0") + countOf("ivy-0-far");
	model.near(before(-5));
	expect(countOf("ivy-0") + countOf("ivy-0-far")).toBeLessThan(seen);
	model.show("roof", false);
	expect(model.group.getObjectByName("roof")!.visible).toBe(false);
	model.light(0.04, 1);
	model.dispose();
});

test("a packed GLB holds the same ground as the one for any program, in a third of its size", async () => {
	const own = of("fenway");
	await MeshoptDecoder.ready;
	const io = new NodeIO()
		.registerExtensions([
			EXTMeshGPUInstancing,
			EXTMeshoptCompression,
			EXTTextureWebP,
			KHRMeshQuantization,
		])
		.registerDependencies({ "meshopt.decoder": MeshoptDecoder });
	const [packed, plain] = await Promise.all([
		stadiumGlb(own),
		stadiumGlb(own, { plain: true }),
	]);
	expect(packed.length).toBeLessThan(1_500_000);
	expect(packed.length * 3).toBeLessThan(plain.length);
	const sizes = await Promise.all(
		[packed, plain].map(async (glb) => {
			const root = (await io.readBinary(glb)).getRoot();
			const nodes = root.listNodes();
			let triangles = 0;
			for (const node of nodes) {
				const many =
					node
						.getExtension<InstancedMesh2>("EXT_mesh_gpu_instancing")
						?.getAttribute("TRANSLATION")
						?.getCount() ?? 1;
				for (const part of node.getMesh()?.listPrimitives() ?? [])
					triangles += (part.getIndices()!.getCount() / 3) * many;
			}
			const stands = nodes.find((it) => it.getName() === "stands")!;
			const { min, max } = getBounds(stands);
			return { triangles, bounds: [...min, ...max] };
		}),
	);
	expect(sizes[0]!.triangles).toBe(sizes[1]!.triangles);
	sizes[0]!.bounds.forEach((v, i) =>
		expect(v).toBeCloseTo(sizes[1]!.bounds[i]!, 2),
	);
});

test("values that nobody would think of still give a sound ground", () => {
	const chance = randomOf(11);
	for (let i = 0; i < 40; i++) {
		const kind = kinds[i % kinds.length]!;
		const table = stadiumValues(kind) as unknown as Record<
			string,
			| { of: readonly string[] }
			| { least: number; most: number; whole?: true; usual: number }
		>;
		const asked: Record<string, number | string> = { kind };
		for (const [name, own] of Object.entries(table)) {
			if (name === "kind" || chance() > 0.22) continue;
			if ("of" in own)
				asked[name] = own.of[Math.floor(chance() * own.of.length)]!;
			else {
				const v = own.least + (own.most - own.least) * chance();
				asked[name] = own.whole ? Math.round(v) : v;
			}
		}
		const text = JSON.stringify(asked);
		let own: Stadium;
		try {
			own = stadium(asked as StadiumValues, i);
		} catch (error) {
			throw new Error(`${text}: ${String(error)}`);
		}
		for (const layer of layers) {
			const wrong = faults(own.shapes[layer]);
			if (wrong) throw new Error(`${text}: ${wrong} faults in ${layer}`);
		}
	}
}, 20_000);

test("the docs name every value, every word that one may say for it, and every example", async () => {
	const text = await Bun.file(
		join(import.meta.dir, "../docs/stadiums.md"),
	).text();
	const said = [
		...Object.entries(stadiumValues()).flatMap(([name, own]) => [
			name,
			...("of" in own ? own.of : []),
		]),
		...Object.keys(examples),
	];
	expect(said.filter((name) => !text.includes(`\`${name}\``))).toEqual([]);
});
