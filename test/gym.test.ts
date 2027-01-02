import { NodeIO } from "@gltf-transform/core";
import {
	EXTMeshGPUInstancing,
	EXTMeshoptCompression,
	EXTTextureWebP,
	KHRMeshQuantization,
} from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";
import { InstancedMesh, Mesh as Drawn, Vector3 } from "three";
import { expect, test } from "bun:test";
import { join } from "node:path";
import { seatedGlb } from "../scripts/stadiums/glb";
import {
	courtsIn,
	examples,
	type Gym,
	gym,
	type GymExample,
	type GymValues,
	gymValues,
	kinds,
	layers,
	type Use,
	uses,
} from "../src/algorithms/gym";
import { type Court, isCourt, rules } from "../src/algorithms/gym/rules";
import type { Mesh } from "../src/algorithms/mesh";
import { randomOf } from "../src/algorithms/random";
import { within } from "../src/algorithms/stadium/ring";
import { EYE } from "../src/algorithms/stadium/stands";
import { gymModel } from "../src/parts/gyms/three";
import { gymHall } from "../src/stages/gym";
import { faults, fighting } from "./sound";

const names = Object.keys(examples) as GymExample[];
const made = new Map<string, Gym>();
const of = (name: GymExample) => {
	const own = made.get(name) ?? gymHall(examples[name], 7);
	made.set(name, own);
	return own;
};
const courts = uses.filter(isCourt);
/** A hall without seats, as large as asked: only what is played in it counts. */
const plain = (
	long: number,
	wide: number,
	more: GymValues = {},
): GymValues => ({
	kind: "school",
	stage: "none",
	gallery: 0,
	bars: 0,
	clear: 14,
	around: "none",
	long,
	wide,
	...more,
});
const spans = (position: ArrayLike<number>) =>
	[0, 1, 2].map((k) => {
		let [low, high] = [Infinity, -Infinity];
		for (let i = k; i < position.length; i += 3) {
			low = Math.min(low, position[i]!);
			high = Math.max(high, position[i]!);
		}
		return [low, high] as const;
	});

test("every kind has an example, and each is as it is asked for", () => {
	expect(new Set(names.map((name) => examples[name].kind))).toEqual(
		new Set(kinds),
	);
	for (const name of names) expect(of(name).told, name).toEqual([]);
	for (const kind of kinds) expect(gym({ kind }, 1).told, kind).toEqual([]);
});

test("the examples hold about as many as the halls that are like them", () => {
	// (Seats in the halls that each was measured after: docs/gyms.md says which, and where the numbers are from.)
	for (const [name, seats, off] of [
		["ward-centre", 250, 0.15],
		["town-hall", 4000, 0.15],
		["city-arena", 2714, 0.1],
		["prefecture-arena", 5024, 0.1],
		["martial-hall", 11000, 0.1],
		["bay-arena", 15000, 0.05],
		["island-arena", 8000, 0.05],
		["horseshoe-arena", 15000, 0.05],
		["garden-arena", 19812, 0.05],
	] as const)
		expect(
			Math.abs(of(name).people.seats / seats - 1),
			`${name}: ${of(name).people.seats}`,
		).toBeLessThan(off);
	for (const name of ["primary-school", "junior-high", "high-school"] as const)
		expect(of(name).people.seats).toBe(0);
});

test("as many courts go into a floor as real halls have on theirs", () => {
	// The floor, then how many courts for basketball, volleyball, badminton and table tennis its hall says it has.
	const real = [
		[60, 39, 3, 3, 12, 30],
		[34, 24, 1, 2, 4, 16],
		[63.5, 40, 3, 3, 12, 25],
		[38, 22, 1, 1, 3, 10],
		[48, 38, 2, 3],
		[34, 19, 1],
		[33, 26, 1, 1, 6],
		[78, 48, 3, 4],
		[49, 38, 2, 3, 12],
		[35, 20, 1],
		[69, 40, 3, 3, 16, 18],
		[47, 40, 2, 3, 10, 12],
		[61, 41, 3, 3],
		[32, 22, 1, 2],
		[81, 46, 4, 4, 25, 60],
		[46, 34, 2, 2, 12, 24],
	] as const;
	let [same, all] = [0, 0];
	for (const [long, wide, ...counts] of real) {
		const own = courtsIn(plain(long, wide));
		for (const [i, sport] of (
			["basketball", "volleyball", "badminton", "tabletennis"] as const
		).entries()) {
			const there = counts[i];
			if (there === undefined) continue;
			all++;
			if (own[sport] === there) same++;
			// Nobody can play on a court that is not there: but how close they are laid is each hall's own choice.
			expect(own[sport]!, `${sport} on ${long} x ${wide}`).toBeWithin(
				Math.floor(there * 0.6),
				there * 3,
			);
			if (sport === "basketball")
				expect(Math.abs(own[sport]! - there), `${long} x ${wide}`).toBeLessThan(
					2,
				);
		}
	}
	expect(same / all).toBeGreaterThan(0.5);
});

test("each court is as large as its rules have it, with its room round it, and none lies on another", () => {
	const lined: Partial<Record<Court, readonly [number, number]>> = {
		// (Out to the outer edge of the lines: those of basketball lie outside of what they bound.)
		basketball: [15.1, 28.1],
		// (The attack lines go on beyond the side lines, in dashes.)
		volleyball: [12.5, 18.4],
		badminton: [6.1, 13.4],
		handball: [20, 40],
		futsal: [20, 40],
		tennis: [10.97, 23.77],
		takraw: [6.1, 13.4],
		boccia: [6, 12.5],
		goalball: [9, 18],
	};
	for (const sport of courts) {
		for (const level of ["everyday", "national", "world"] as const) {
			const own = gym(plain(70, 44, { use: sport, level, lines: "none" }), 1);
			const { laid, hall } = own.plan;
			expect(laid, `${sport} ${level}`).toBeDefined();
			const { room, size } = laid!;
			const boxes = laid!.courts.map(({ x, z, across }) => {
				const [w, l] = across ? [size[1], size[0]] : size;
				return [x - w / 2, x + w / 2, z - l / 2, z + l / 2] as const;
			});
			for (const [i, [x0, x1, z0, z1]] of boxes.entries()) {
				const [a, b] = laid!.courts[i]!.across
					? [room.end, room.side]
					: [room.side, room.end];
				expect(x0 - a, sport).toBeGreaterThan(hall.free.x0 - 0.05);
				expect(x1 + a, sport).toBeLessThan(hall.free.x1 + 0.05);
				expect(z0 - b, sport).toBeGreaterThan(hall.free.z0 - 0.05);
				expect(z1 + b, sport).toBeLessThan(hall.free.z1 + 0.05);
				for (const [u0, u1, v0, v1] of boxes.slice(i + 1))
					expect(
						u0 >= x1 - 1e-6 ||
							u1 <= x0 + 1e-6 ||
							v0 >= z1 - 1e-6 ||
							v1 <= z0 + 1e-6,
						`${sport} ${level}`,
					).toBe(true);
			}
		}
		const there = lined[sport];
		if (!there) continue;
		const one = gym(
			plain(70, 44, { use: sport, courts: 1, lines: "none", lie: "along" }),
			1,
		);
		const [x, , z] = spans(one.shapes.sport.position);
		for (const [i, [low, high]] of [x!, z!].entries())
			expect(
				Math.abs(high - low - there[i]!),
				`${sport}: ${high - low}`,
			).toBeLessThan(0.6);
	}
});

test("nets, goals and apparatus are where the rules have them", () => {
	const standing = (use: Use, more: GymValues = {}) =>
		gym(plain(62, 40, { use, courts: 1, lie: "along", ...more }), 1).stood;
	const find = (use: Use, thing: string, more?: GymValues) =>
		standing(use, more).filter(
			(it) => it.thing === thing && it.layer === "sport",
		);
	// The middle of a ring is 1.575 m from the inner edge of the line behind it, and 3.05 m up (it is 0.376 m before its board).
	for (const goals of ["hung", "wall", "stands"] as const)
		for (const { at, values } of find("basketball", "basketgoal", { goals })) {
			expect(at.length / 4 === 1 || at.length / 4 === 2).toBe(true);
			for (let i = 0; i < at.length; i += 4) {
				expect(14 - (Math.abs(at[i + 2]!) - 0.376)).toBeCloseTo(1.576, 2);
				expect(
					at[i + 1]! + (values.kind === "stand" ? 3.05 : 0.45),
				).toBeCloseTo(3.05, 5);
			}
		}
	for (const [use, more, top] of [
		["volleyball", { kind: "town" }, 2.43],
		["badminton", {}, 1.55],
		["takraw", {}, 1.55],
		["tennis", {}, 1.07],
	] as const) {
		const [net] = find(use, "courtnet", more);
		expect(net!.values.top, use).toBe(top);
		expect(Math.hypot(net!.at[0]!, net!.at[2]!), use).toBeLessThan(0.01);
	}
	for (const [use, wide, tall] of [
		["handball", undefined, undefined],
		["goalball", 9, 1.3],
	] as const)
		for (const { values } of find(use, "ballgoal")) {
			expect(values.wide, use).toBe(wide);
			expect(values.tall, use).toBe(tall);
		}
});

test("apparatus for gymnastics: all of it in a large hall, each with its own room, and what finds none is told", () => {
	const all = gym(plain(70, 42, { use: "gymnastics" }), 1).plan.gymnastics!;
	expect(all.parcels.length).toBe(8);
	expect(all.left).toEqual([]);
	for (const [long, wide] of [
		[70, 42],
		[46, 34],
		[34, 24],
		[30, 18],
	] as const) {
		const own = gym(plain(long, wide, { use: "gymnastics" }), 1);
		const { parcels, left } = own.plan.gymnastics!;
		expect(parcels.length + left.length).toBe(8);
		expect(own.notes.includes("apparatus")).toBe(left.length > 0);
		for (const [i, a] of parcels.entries()) {
			for (const s of [1, -1])
				expect(
					within(own.plan.hall.free.shape, [
						a.x + s * (a.wide / 2 - 0.01),
						a.z + s * (a.long / 2 - 0.01),
					]),
				).toBe(true);
			for (const b of parcels.slice(i + 1))
				expect(
					Math.abs(a.x - b.x) >= (a.wide + b.wide) / 2 - 1e-6 ||
						Math.abs(a.z - b.z) >= (a.long + b.long) / 2 - 1e-6,
					`${a.name} and ${b.name}`,
				).toBe(true);
		}
	}
	const few = (gymnasts: "men" | "women") =>
		gym(
			plain(70, 42, { use: "gymnastics", gymnasts }),
			1,
		).plan.gymnastics!.parcels.map(({ name }) => name);
	expect(few("men").toSorted()).toEqual([
		"floor",
		"highbar",
		"parallel",
		"pommel",
		"rings",
		"vault",
	]);
	expect(few("women").toSorted()).toEqual(["beam", "floor", "uneven", "vault"]);
});

test("an event gets a covered floor with nothing on it", () => {
	for (const name of ["junior-high", "town-hall", "island-arena"] as const) {
		const own = gymHall({ ...examples[name], use: "space", pulled: "in" }, 1);
		const { rooms, area, high } = own.plan.space!;
		expect(own.stood.filter((it) => it.layer === "sport")).toEqual([]);
		expect(rooms.length).toBe(1);
		expect(area).toBeGreaterThan(own.values.long * own.values.wide * 0.6);
		expect(area).toBeLessThan(own.values.long * own.values.wide);
		expect(high).toBeWithin(4, own.values.clear + 0.5);
		const [, y] = spans(own.shapes.sport.position);
		expect(y![1]).toBeLessThan(0.05);
	}
});

test("all shapes are sound, whatever is played", () => {
	const check = (own: Gym, name: string) => {
		for (const layer of layers)
			expect(faults(own.shapes[layer]), `${name} ${layer}`).toBe(0);
		for (const { name: one, shape, far, near, at } of own.many) {
			// (The things are looked at where they are made: things.test.ts.)
			if (!own.stood.some(({ thing }) => thing === one))
				expect(faults(shape), `${name} ${one}`).toBe(0);
			expect(at.every(Number.isFinite)).toBe(true);
			if (!far) continue;
			expect(near, `${name} ${one}`).toBeGreaterThan(6);
			expect(faults(far), `${name} ${one} from afar`).toBe(0);
			expect(far.index.length, `${name} ${one}`).toBeLessThan(
				shape.index.length * 0.6,
			);
		}
	};
	for (const name of names) check(of(name), name);
	for (const use of uses)
		check(gymHall({ ...examples["city-arena"], use, level: "national" }), use);
}, 20_000);

test("no two floors lie in one another", () => {
	const check = (own: Gym, name: string) =>
		expect(
			fighting(
				(["floor", "sport", "stands", "outside"] as const).map(
					(layer) => own.shapes[layer],
				),
				0.9,
			),
			name,
		).toBe(0);
	for (const name of names) check(of(name), name);
	for (const use of uses)
		for (const level of ["everyday", "world"] as const)
			for (const court of ["lines", "painted", "mat"] as const)
				check(
					gym({
						kind: "school",
						long: 62,
						wide: 38,
						clear: 14,
						use,
						level,
						court,
					}),
					`${use} ${level} ${court}`,
				);
}, 40_000);

test("everybody has a seat in a row, sees over the one before, and can stand up under the roof", () => {
	for (const name of names) {
		const own = of(name);
		const { hall } = own.plan;
		const { long, wide, steep, seat } = own.values;
		// What all are to see: the nearest line of a court for basketball in the middle, or that middle itself where the
		// rows are as steep as they may be and begin high up.
		const line = Math.max(2, Math.min(wide / 2 - 7.5, long / 2 - 14));
		for (const { deck, row, from, to, seats } of own.seats.runs) {
			const fixed = hall.regions.some(({ decks }) => decks.includes(deck));
			const { d, deep, y } = deck.rows[row]!;
			const ring = fixed ? hall.ring : hall.banks!.ring;
			expect(ring.between(from, to, d + deep * 0.5) / seats).toBeGreaterThan(
				seat * 0.99,
			);
			const before = deck.rows[row - 1];
			if (!before || before.walk) continue;
			const most = Math.tan((steep * Math.PI) / 180);
			const slope = (y - before.y) / before.deep;
			expect(slope, `${name} ${deck.region}`).toBeLessThan(most + 1e-6);
			if (!fixed) continue;
			const focus = slope > most - 1e-3 ? Math.min(wide, long) / 2 : line;
			const [x0, y0] = [d + deep * 0.55, y + EYE];
			const over =
				(y0 * (before.d + before.deep * 0.55 + focus)) / (x0 + focus) -
				(before.y + EYE);
			expect(over, `${name} ${deck.region} row ${row}`).toBeGreaterThan(0.028);
		}
		for (let i = 0; i < own.seats.at.length; i += 4 * 7) {
			const [x, y, z] = own.seats.at.subarray(i, i + 3);
			expect(hall.roof.under([x!, z!]) - y!, name).toBeGreaterThan(2);
			expect(within(hall.outer, [x!, z!]), name).toBe(true);
		}
		expect(hall.roof.under([0, 0])).toBeGreaterThan(own.values.clear - 0.01);
	}
});

test("things stand in the hall and not in its walls, and gates are left free", () => {
	for (const name of names) {
		const own = of(name);
		const { hall, gates } = own.plan;
		for (const { thing, layer, at } of own.stood) {
			if (layer !== "sport") continue;
			for (let i = 0; i < at.length; i += 4)
				expect(
					within(hall.free.shape, [at[i]!, at[i + 2]!]),
					`${name} ${thing}`,
				).toBe(true);
		}
		for (const { at } of own.shared)
			for (let i = 0; i < at.length; i += 4) {
				const [x, z] = [at[i]!, at[i + 2]!];
				expect(within(hall.outer, [x, z]), name).toBe(false);
				for (const gate of gates)
					expect(
						Math.hypot(x - gate.at[0], z - gate.at[1]),
						name,
					).toBeGreaterThan(5);
			}
	}
});

test("the same values and seed give the same hall", () => {
	const [a, b] = [gym({ kind: "town" }, 3), gym({ kind: "town" }, 3)];
	for (const layer of layers)
		expect(a.shapes[layer].position).toEqual(b.shapes[layer].position);
	expect(a.stood).toEqual(b.stood);
	expect(a.shared).toEqual(b.shared);
	expect(gym({ kind: "town" }, 4).shared).not.toEqual(a.shared);
});

test("a value out of its range stops it, and says which it is", () => {
	for (const [values, text] of [
		[{ long: 10 }, /long goes from 16 to 120/],
		[{ tiers: 1.5 }, /tiers is a whole number/],
		[{ kind: "circus" }, /kind is one of school/],
		[{ use: "rodeo" }, /use is one of basketball/],
		[{ moat: 2 }, /no value is called moat/],
	] as const)
		expect(() => gym(values as unknown as GymValues, 1)).toThrow(text);
	expect(() => gym({}, 0.5)).toThrow(/seed/);
});

test("what does not go together is made to fit, and told", () => {
	const what = (values: GymValues) => gym(values, 1).told.map((it) => it.what);
	expect(what({ use: "handball" })).toContain("use");
	expect(what({ kind: "town", clear: 7 })).toContain("clear");
	expect(what({ kind: "fieldhouse", pull: 20 })).toContain("pull");
	expect(what({ kind: "arena", stage: "end" })).toContain("stage");
	expect(what({ long: 30, use: "volleyball", level: "world" })).toContain(
		"level",
	);
	expect(what({ courts: 5 })).toContain("courts");
	expect(gym({ clear: 5, use: "volleyball" }).notes).toContain("low");
	expect(rules.volleyball.room.world.high).toBe(12.5);
});

test("a fencing hall that falls back to everyday uses the everyday equipment", () => {
	const values = plain(18, 12, { use: "fencing", courts: 1, lie: "along" });
	const everyday = gym({ ...values, level: "everyday" });
	const fallback = gym({ ...values, level: "world" });
	expect(fallback.told).toContainEqual(
		expect.objectContaining({ what: "level", there: "everyday" }),
	);
	expect(everyday.stood.some(({ thing }) => thing === "bin")).toBe(true);
	expect(fallback.plan.laid).toEqual(everyday.plan.laid);
	expect(fallback.stood).toEqual(everyday.stood);
});

/** How much of a picture so many dots wide a shape fills, as one sees it from its front. */
function filled({ position, index }: Mesh, wide: number, many = 160) {
	const dots = new Uint8Array(many * many);
	const on = (i: number) =>
		[0, 1].map(
			(k) => (position[i * 3 + k]! / wide + (k ? 0 : 0.5)) * many - 0.5,
		) as [number, number];
	for (let i = 0; i < index.length; i += 3) {
		const [a, b, c] = [0, 1, 2].map((k) => on(index[i + k]!)) as [
			[number, number],
			[number, number],
			[number, number],
		];
		const all = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
		if (all <= 0) continue;
		const [low, high] = [0, 1].map((k) => [
			Math.max(0, Math.ceil(Math.min(a[k]!, b[k]!, c[k]!))),
			Math.min(many - 1, Math.floor(Math.max(a[k]!, b[k]!, c[k]!))),
		]) as [[number, number], [number, number]];
		for (let x = low[0]; x <= low[1]; x++)
			for (let y = high[0]; y <= high[1]; y++) {
				const [p, q] = [x - a[0], y - a[1]];
				const s = (p * (c[1] - a[1]) - (c[0] - a[0]) * q) / all;
				const t = ((b[0] - a[0]) * q - p * (b[1] - a[1])) / all;
				if (s >= 0 && t >= 0 && s + t <= 1) dots[y * many + x] = 1;
			}
	}
	return dots.reduce((sum, it) => sum + it, 0);
}
test("nothing that stands in a hall vanishes from afar, nor its legs and posts", () => {
	const seen = new Set<string>();
	for (const name of names) {
		const own = of(name);
		for (const { name: one, shape, near, far, until } of own.many) {
			if (!own.stood.some(({ thing }) => thing === one)) continue;
			expect(until, `${name} ${one}`).toBeUndefined();
			if (!far) expect(near, `${name} ${one}`).toBeUndefined();
			const key = `${one} ${shape.index.length} ${far?.index.length}`;
			if (!far || seen.has(key)) continue;
			seen.add(key);
			const wide = Math.max(
				...spans(shape.position).map(([a, b]) => Math.max(-a, b) * 2.02),
			);
			expect(
				filled(far, wide) / filled(shape, wide),
				`${name} ${one}`,
			).toBeWithin(0.85, 1.15);
		}
	}
	expect([...seen].map((it) => it.split(" ")[0])).toContain("chair");
	expect([...seen].map((it) => it.split(" ")[0])).toContain("lamp");
});

test("none is too heavy to be drawn, and what is far off is drawn plainer", () => {
	for (const name of names) {
		const model = gymModel(of(name));
		const drawn = () => {
			let all = 0;
			model.group.traverse((it) => {
				if (!(it instanceof Drawn)) return;
				const { index, drawRange } = it.geometry;
				const own = Math.min(index!.count, drawRange.count) / 3;
				all += own * (it instanceof InstancedMesh ? it.count : 1);
			});
			return all;
		};
		for (const [view, { eye }] of Object.entries(of(name).views)) {
			model.near(new Vector3(...eye));
			expect(drawn(), `${name} ${view}`).toBeLessThan(
				of(name).people.seats > 1000 ? 260_000 : 100_000,
			);
		}
		model.near(new Vector3(0, 900, 0));
		expect(drawn(), name).toBeLessThan(100_000);
		model.show("roof", false);
		expect(model.group.getObjectByName("roof")!.visible).toBe(false);
		model.light(0.04, 1);
		model.dispose();
	}
}, 20_000);

test("a packed GLB can be read, and is small", async () => {
	await MeshoptDecoder.ready;
	const io = new NodeIO()
		.registerExtensions([
			EXTMeshGPUInstancing,
			EXTMeshoptCompression,
			EXTTextureWebP,
			KHRMeshQuantization,
		])
		.registerDependencies({ "meshopt.decoder": MeshoptDecoder });
	for (const [name, most] of [
		["junior-high", 400_000],
		["island-arena", 1_300_000],
	] as const) {
		const glb = await seatedGlb("gym", of(name));
		expect(glb.length, name).toBeLessThan(most);
		const nodes = (await io.readBinary(glb)).getRoot().listNodes();
		const there = nodes.map((it) => it.getName());
		for (const one of ["floor", ...of(name).stood.map(({ thing }) => thing)])
			expect(there, name).toContain(one);
	}
}, 20_000);

test("values that nobody would think of still give a sound hall", () => {
	const chance = randomOf(11);
	for (let i = 0; i < 60; i++) {
		const kind = kinds[i % kinds.length]!;
		const table = gymValues(kind) as unknown as Record<
			string,
			| { of: readonly string[] }
			| { least: number; most: number; whole?: true; usual: number }
		>;
		const asked: Record<string, number | string> = { kind };
		for (const [name, own] of Object.entries(table)) {
			if (name === "kind" || (name !== "use" && chance() > 0.22)) continue;
			if ("of" in own)
				asked[name] = own.of[Math.floor(chance() * own.of.length)]!;
			else {
				const v = own.least + (own.most - own.least) * chance();
				asked[name] = own.whole ? Math.round(v) : v;
			}
		}
		const text = JSON.stringify(asked);
		let own: Gym;
		try {
			own = gymHall(asked as GymValues, i);
		} catch (error) {
			throw new Error(`${text}: ${String(error)}`);
		}
		for (const layer of layers) {
			const wrong = faults(own.shapes[layer]);
			if (wrong) throw new Error(`${text}: ${wrong} faults in ${layer}`);
		}
	}
}, 30_000);

test("the docs name every value, every word that one may say for it, and every example", async () => {
	const text = await Bun.file(join(import.meta.dir, "../docs/gyms.md")).text();
	const said = [
		...Object.entries(gymValues()).flatMap(([name, own]) => [
			name,
			...("of" in own ? own.of : []),
		]),
		...Object.keys(examples),
	];
	expect(said.filter((name) => !text.includes(`\`${name}\``))).toEqual([]);
});
