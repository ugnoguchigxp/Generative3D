import { expect, test } from "bun:test";
import {
	car,
	carNames,
	stuffs,
	valuesOf,
	type Car,
	type CarName,
} from "../src/algorithms/car";
import { randomOf } from "../src/algorithms/random";
import { endsOf } from "../src/algorithms/values";

type Asked = Record<string, string | number>;
const make = (name: CarName, asked: Asked = {}, seed = 0, detail = 1) =>
	car(name, asked as Parameters<typeof car>[1], seed, detail);
const usual = (name: CarName, value: string) =>
	valuesOf(name)[value]!.usual as number;

/** All that is wrong with a car, whatever it looks like. `most`: the share of a piece that may be folded over. */
function flaws(made: Car, most = 0.06) {
	const out: string[] = [];
	const joints = new Set(made.joints.map(({ name }) => name));
	if (joints.size !== made.joints.length) out.push("two joints of one name");
	for (const { name, stuff, shape, on } of made.parts) {
		const { position: P, normal: N, index: I } = shape;
		if (!stuffs.includes(stuff)) out.push(`${name} is of ${stuff}`);
		if (on !== undefined && !joints.has(on)) out.push(`${name} hangs on ${on}`);
		if (!I.length || I.length % 3 || P.length !== N.length)
			out.push(`${name} is no shape`);
		if (!P.every(Number.isFinite) || !N.every(Number.isFinite))
			out.push(`${name} has a value that is no number`);
		if (I.some((i) => i < 0 || i >= P.length / 3))
			out.push(`${name} has a corner that is not there`);
		let low = 0;
		for (let i = 1; i < P.length; i += 3) low = Math.min(low, P[i]!);
		if (low < -0.02) out.push(`${name} is ${-low} m in the ground`);
		if (stuff === "dark" || stuff === "seat" || stuff === "cloth") continue;
		// How much of it looks the other way than its corners say
		let [area, against] = [0, 0];
		for (let t = 0; t < I.length; t += 3) {
			const [i, j, k] = [I[t]! * 3, I[t + 1]! * 3, I[t + 2]! * 3];
			const ax = P[j]! - P[i]!;
			const ay = P[j + 1]! - P[i + 1]!;
			const az = P[j + 2]! - P[i + 2]!;
			const bx = P[k]! - P[i]!;
			const by = P[k + 1]! - P[i + 1]!;
			const bz = P[k + 2]! - P[i + 2]!;
			const x = ay * bz - az * by;
			const y = az * bx - ax * bz;
			const z = ax * by - ay * bx;
			const own = Math.hypot(x, y, z);
			area += own;
			const looks =
				x * (N[i]! + N[j]! + N[k]!) +
				y * (N[i + 1]! + N[j + 1]! + N[k + 1]!) +
				z * (N[i + 2]! + N[j + 2]! + N[k + 2]!);
			if (looks < 0) against += own;
		}
		if (against > area * most)
			out.push(`${name} is folded over (${(against / area).toFixed(2)})`);
	}
	return out;
}
/** Some of its values at random, each as far as it may go. */
function some(name: CarName, seed: number): Asked {
	const chance = randomOf(seed, 41);
	return Object.fromEntries(
		Object.entries(valuesOf(name)).flatMap(
			([key, own]): [string, string | number][] => {
				const [asked, t] = [chance() < 0.5, chance()];
				if (!asked) return [];
				if ("of" in own) return [[key, own.of[Math.floor(t * own.of.length)]!]];
				if ("longest" in own) return [];
				return [[key, own.least + (own.most - own.least) * t]];
			},
		),
	);
}

test("every car is whole, and as large as it says", () => {
	for (const name of carNames) {
		const made = make(name, {}, 1, 2);
		expect([name, ...flaws(made)]).toEqual([name]);
		const [wide, high, long] = made.size;
		// (What lies on it may be higher than its roof: a box, or the guard over the cabin.)
		const loaded = name === "truck" || name === "dump";
		expect(Math.abs(wide / usual(name, "wide") - 1)).toBeLessThan(0.02);
		expect(Math.abs(long / usual(name, "long") - 1)).toBeLessThan(0.02);
		if (loaded) expect(high).toBeGreaterThan(usual(name, "high"));
		else expect(Math.abs(high / usual(name, "high") - 1)).toBeLessThan(0.02);
	}
}, 30_000);
test("its wheels stand on the ground, as far apart as it says, and go on turning", () => {
	for (const name of carNames) {
		const { joints } = make(name, {}, 0, 0);
		const wheels = joints.filter(({ roll }) => roll);
		expect(wheels.length).toBe(name === "dump" ? 6 : 4);
		for (const { at } of wheels)
			expect(at[1]).toBeCloseTo(usual(name, "tyre") / 2, 5);
		const front = wheels.find((it) => it.name === "front.L")!;
		const rear = wheels.filter((it) => /^rear\d?\.L/.test(it.name));
		const middle = rear.reduce((sum, { at }) => sum + at[2], 0) / rear.length;
		expect(front.at[0]).toBeGreaterThan(0);
		expect(front.at[2] - middle).toBeCloseTo(usual(name, "between"), 1);
	}
});
test("the same is made of the same", () => {
	const text = (made: Car) =>
		made.parts.map(({ name, shape }) => [
			name,
			shape.position.reduce((sum, v, i) => sum + v * ((i % 97) + 1), 0),
		]);
	for (const name of ["sedan", "beetle", "bus"] as const)
		expect(text(make(name, {}, 3))).toEqual(text(make(name, {}, 3)));
});
test("coarser, it has fewer faces and is as large", () => {
	for (const name of carNames) {
		const [far, near] = [make(name, {}, 1, 0), make(name, {}, 1, 1)];
		expect(far.faces).toBeLessThan(30_000);
		expect(far.faces).toBeLessThan(near.faces * 0.75);
		for (const [k, v] of far.size.entries())
			expect(Math.abs(v / near.size[k]! - 1)).toBeLessThan(0.02);
	}
});
test("every value may go as far as it says", () => {
	for (const name of [
		"sedan",
		"beetle",
		"jeep",
		"model-t",
		"toyoda-aa",
		"delivery-truck",
		"bus",
		"school-bus",
	] as const) {
		// (Six of them at a time, each in turn as far as it may go one way and the other.)
		const all = Object.entries(valuesOf(name)).map(
			([key, own]) => [key, endsOf(own)] as const,
		);
		for (let from = 0; from < all.length; from += 6) {
			const few = all.slice(from, from + 6);
			const most = Math.max(...few.map(([, ends]) => ends.length));
			for (let k = 0; k < most; k++) {
				const asked = Object.fromEntries(
					few.map(([key, ends]) => [key, ends[k % ends.length]!]),
				);
				const made = make(name, asked, 0, 0);
				expect([name, asked, ...flaws(made, 0.15)]).toEqual([name, asked]);
			}
		}
	}
});
test("whatever is asked for together, it holds together", () => {
	for (const [i, name] of carNames.entries())
		for (let k = 0; k < 2; k++) {
			const seed = i * 100 + k;
			const made = make(name, some(name, seed), seed);
			expect([name, seed, ...flaws(made, 0.15)]).toEqual([name, seed]);
		}
});
test("no door of a bus is over a wheel, and those of a school's bus are on the right", () => {
	for (let seed = 0; seed < 40; seed++) {
		const asked = { ...some("bus", seed), doors: "2" };
		const { joints } = make("bus", asked, 0, 0);
		const doors = joints.filter(({ name }) => name.startsWith("door"));
		const names = [...new Set(doors.map(({ name }) => name.split(".")[0]!))];
		const wheels = joints.filter(({ roll }) => roll);
		for (const name of names) {
			const [a, b] = doors
				.filter((it) => it.name.startsWith(name))
				.map(({ at }) => at[2]) as [number, number];
			for (const { at } of wheels)
				expect(at[2] < Math.min(a, b) || at[2] > Math.max(a, b)).toBe(true);
		}
	}
	const door = make("school-bus").joints.find(({ name }) =>
		name.startsWith("door"),
	)!;
	expect(door.at[0]).toBeLessThan(0);
});
test("it is as large as it is asked to be, and says what gave way for that", () => {
	const near = (made: Car, k: number, size: number) =>
		expect(Math.abs(made.size[k]! / size - 1)).toBeLessThan(0.02);
	for (const name of [
		"model-t",
		"toyoda-aa",
		"beetle",
		"jeep",
		"delivery-truck",
	] as const) {
		const end = (value: string, which: "least" | "most") =>
			(valuesOf(name)[value] as unknown as Record<string, number>)[which]!;
		const asked = {
			long: end("long", "least"),
			front: end("front", "most"),
			between: end("between", "most"),
		};
		const made = make(name, asked, 0, 0);
		near(made, 2, asked.long);
		expect(made.told.join()).toContain("between");
	}
	const dump = make("dump", { between: 6 }, 0, 0);
	near(dump, 2, usual("dump", "long"));
	expect(dump.told.join()).toContain("between");
	for (const name of ["sedan", "van", "gt-r"] as const)
		for (const [value, k] of [
			["wide", 0],
			["high", 1],
			["long", 2],
		] as const)
			for (const by of [0.94, 1.06]) {
				const size = usual(name, value) * by;
				const made = make(name, { [value]: size, wing: "none" }, 0, 0);
				near(made, k, size);
			}
});
test("what cannot be where it is asked for is not passed over in silence", () => {
	for (const [name, asked, what] of [
		["sedan", { axles: "two" }, "axles"],
		["truck", { wing: "wing" }, "wing"],
		["bus", { nose: 1.5 }, "nose"],
		["bus", { kit: "school" }, "nose"],
	] as const)
		expect(make(name, asked, 0, 0).told.join()).toContain(what);
	for (const name of carNames) expect(make(name, {}, 0, 0).told).toEqual([]);
});
test("a bus has two headlamps and one bumper before it, whatever it is for", () => {
	for (const kit of ["town", "school"])
		for (const nose of [0, 1.5]) {
			const { parts } = make("bus", { kit, nose }, 0, 0);
			for (const one of ["lamp light", "bumper"])
				expect(parts.filter(({ name }) => name === one).length).toBe(1);
		}
});
test("what is not to be had is told of by its name", () => {
	expect(() => make("sedna" as CarName)).toThrow("sedan");
	expect(() => make("beetle", { long: 9 })).toThrow("long");
	expect(() => make("bus", { paint: "plaid" })).toThrow("paint");
	expect(() => make("sedan", { sails: 2 })).toThrow("sails");
});

test("the delivery truck keeps its bonnet ahead of the cab and its box clear of the tyres", () => {
	for (const asked of [
		{},
		{
			long: 3.973,
			wide: 1.593,
			between: 3.217,
			front: 0.63,
			tyre: 0.833,
			wings: "paint",
		},
	] as const) {
		const { parts, joints } = car("delivery-truck", asked);
		const nose = joints.find((j) => j.name === "bonnet")!;
		const door = joints.find((j) => j.name === "door1.L")!;
		expect(nose.at[2]).toBeGreaterThan(door.at[2]);
		expect(nose.at[2]).toBeLessThan(
			joints.find((j) => j.name === "front.L")!.at[2],
		);
		for (const {
			name,
			at: [x, y, z],
		} of joints.filter((j) => j.roll)) {
			const rubber = parts.find((p) => p.on === name && p.stuff === "rubber")!;
			const width = Math.max(
				...rubber.shape.position
					.filter((_, i) => i % 3 === 0)
					.map((v) => Math.abs(v - x)),
			);
			let clearance = Infinity;
			for (const part of parts) {
				if (part.on === name || part.name === "floor") continue;
				const p = part.shape.position;
				for (let i = 0; i < p.length; i += 3) {
					if (Math.abs(p[i]! - x) > width) continue;
					clearance = Math.min(
						clearance,
						Math.hypot(p[i + 1]! - y, p[i + 2]! - z) - y,
					);
				}
			}
			expect(clearance).toBeGreaterThan(0.01);
		}
	}
});
