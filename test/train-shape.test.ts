import { expect, test } from "bun:test";
import {
	train,
	trainKinds,
	trainNames,
	trainParts,
} from "../src/algorithms/train";

const range = (mesh: ReturnType<typeof train>, k: number) => {
	const own = [...mesh.position].filter((_, i) => i % 3 === k);
	return [Math.min(...own), Math.max(...own)] as const;
};
test("every kind is as long, wide and high as it says", () => {
	for (const name of trainNames) {
		const kind = trainKinds[name];
		const mesh = train(kind, 7);
		const [x, y, z] = [range(mesh, 0), range(mesh, 1), range(mesh, 2)];
		expect(z[1] - z[0]).toBeCloseTo(kind.long, 0);
		expect(x[1] - x[0]).toBeGreaterThan(kind.wide * 0.8);
		expect(y[1]).toBeGreaterThan(kind.high * 0.85);
		expect(mesh.position.length).toBe(mesh.normal.length);
		expect(mesh.extra.part!.data.length).toBe(mesh.position.length / 3);
		for (let i = 0; i < mesh.normal.length; i += 3)
			expect(
				Math.hypot(mesh.normal[i]!, mesh.normal[i + 1]!, mesh.normal[i + 2]!),
			).toBeCloseTo(1, 5);
	}
});
test("the same values make the same shape, and a longer nose narrows the front", () => {
	const e5 = trainKinds.shinkansen;
	expect(train(e5, 3).position).toEqual(train(e5, 3).position);
	const blunt = train({ ...e5, nose: 0, tipWide: 1, tipHigh: 1 }, 3);
	const front = (mesh: ReturnType<typeof train>) => {
		let most = 0;
		for (let i = 0; i < mesh.position.length; i += 3)
			if (mesh.position[i + 2]! > 8)
				most = Math.max(most, Math.abs(mesh.position[i]!));
		return most;
	};
	expect(front(train(e5, 3))).toBeLessThan(front(blunt));
});
test("a door has nothing of the windows and their posts before it", () => {
	const kind = { ...trainKinds.zairai, doors: 4 };
	const { position, index, extra } = train(kind, 1);
	const faces = Array.from({ length: index.length / 3 }, (_, t) => {
		const own = [0, 1, 2].map((k) => index[t * 3 + k]!);
		const along = (k: number) => own.map((v) => position[v * 3 + k]!);
		return { part: trainParts[extra.part!.data[own[0]!]!]!, along };
	}).filter(({ along }) => along(0).every((x) => x > kind.wide / 2 + 0.01));
	const farthest = (it: (typeof faces)[number]) => Math.max(...it.along(0));
	const doors = faces.filter(
		(it) => it.part === "accent" && Math.max(...it.along(1)) > kind.high - 0.6,
	);
	expect(doors).toHaveLength(kind.doors * 2);
	for (const door of doors) {
		const [from, to] = [Math.min(...door.along(2)), Math.max(...door.along(2))];
		for (const other of faces) {
			if (other.part === "accent") continue;
			const z = other.along(2);
			if (Math.max(...z) <= from || Math.min(...z) >= to) continue;
			expect(farthest(other)).toBeLessThan(Math.min(...door.along(0)) - 0.02);
		}
	}
});
test("values outside their range stop it by name", () => {
	expect(() => train({ ...trainKinds.metro, wide: 9 }, 0)).toThrow(RangeError);
	expect(() => train({ ...trainKinds.metro, wide: 9 }, 0)).toThrow(/wide/);
	expect(() => train({ ...trainKinds.steam, drivers: 9 }, 0)).toThrow(
		/drivers/,
	);
});

test("a tram rests on four wheels and reaches the wire behind its roof pivot", () => {
	const tram = trainKinds.tram;
	for (const kind of [
		tram,
		{
			...tram,
			long: 9.5,
			wide: 2.25,
			floor: 0.74,
			doors: 3,
			tram: { gauge: 1.435, wheelbase: 3.1, wireHeight: 5.45 },
		},
	]) {
		const { gauge, wheelbase, wireHeight } = kind.tram;
		const mesh = train(kind, 7);
		const [x, y, z] = [range(mesh, 0), range(mesh, 1), range(mesh, 2)];
		expect(z[1] - z[0]).toBeCloseTo(kind.long, 5);
		expect(x[1] - x[0]).toBeCloseTo(kind.wide, 5);
		expect(y[0]).toBeCloseTo(0, 6);
		expect(y[1]).toBeCloseTo(wireHeight, 5);
		const contacts = new Set<string>();
		const part = mesh.extra.part!.data;
		for (let i = 0; i < part.length; i++) {
			const [x, y, z] = mesh.position.subarray(i * 3, i * 3 + 3);
			if (y! < 0.00001) {
				expect(Math.abs(z!)).toBeCloseTo(wheelbase / 2, 5);
				expect(Math.abs(Math.abs(x!) - gauge / 2)).toBeLessThan(0.1);
				contacts.add(`${Math.sign(x!)},${Math.sign(z!)}`);
			}
			if (y! > wireHeight - 0.00001) expect(z!).toBeLessThan(0);
		}
		expect(contacts.size).toBe(4);
		expect(new Set(part)).toEqual(new Set(trainParts.keys()));
		expect(train(kind, 7).position).toEqual(mesh.position);
	}
});

test("the tram fits its panes between doors and keeps three panes at both ends", () => {
	const panes = (long: number, doors: number) => {
		const mesh = train({ ...trainKinds.tram, long, doors });
		const part = mesh.extra.part!.data;
		const ends = [new Set<number>(), new Set<number>()];
		const leaves = new Set<number>();
		const windows = new Set<number>();
		for (let i = 0; i < part.length; i++) {
			if (trainParts[part[i]!] !== "glass") continue;
			const normal = mesh.normal[3 * i + 2]!;
			if (Math.abs(normal) > 0.01)
				ends[normal < 0 ? 0 : 1]!.add(mesh.normal[3 * i]!);
			else if (mesh.normal[3 * i]! > 0) {
				const edge = mesh.position[3 * i + 2]!;
				windows.add(edge);
				if (mesh.position[3 * i + 1]! < trainKinds.tram.floor + 0.7)
					leaves.add(edge);
			}
		}
		for (const end of ends) expect(end.size).toBe(3);
		expect(leaves.size).toBe(doors * 4);
		return (windows.size - leaves.size) / 2;
	};
	expect(panes(8.382, 2)).toBe(9);
	expect(panes(6.4, 2)).toBeLessThan(9);
	expect(panes(9.5, 3)).toBeGreaterThan(0);
});

test("a tram rejects an impossible truck, wire or door layout", () => {
	const car = trainKinds.tram;
	for (const [key, value] of Object.entries({
		gauge: 2,
		wheelbase: 8,
		wireHeight: 3,
	}))
		expect(() =>
			train({ ...car, tram: { ...car.tram, [key]: value } }),
		).toThrow(`tram.${key}`);
	expect(() => train({ ...car, long: 6, doors: 5 })).toThrow(/long/);
});
