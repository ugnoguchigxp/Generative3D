import { expect, test } from "bun:test";
import {
	InstancedMesh,
	LOD,
	Mesh,
	MeshBasicMaterial,
	Raycaster,
	Vector3,
	type BufferGeometry,
} from "three";
import {
	fittingNames,
	medina,
	medinaFloor,
	medinaHouse,
	built,
	raised,
	stroll,
	styleNames,
	valuesOf,
	viewNames,
	viewOf,
	type Medina,
	type MedinaOptions,
	type StyleName,
} from "../src/algorithms/medina";
import {
	apart,
	areaOf,
	between,
	far,
	inset,
	outward,
	within,
	type At,
} from "../src/algorithms/medina/ground";
import { facing, yard } from "../src/algorithms/medina/build";
import { roomBehind, shops } from "../src/algorithms/medina/shops";
import { builtGeometry } from "../src/parts/grounds/shape";
import {
	createMedina,
	createMedinaHouse,
	type MedinaModels,
} from "../src/parts/medina/three";
import { distances, readProp } from "../src/parts/models/read";
import { faultsOfPropFile } from "../scripts/models/check";
import { aloneOf } from "./alone";

const small = { wide: 90, deep: 80 };
const every = (much: number) => ({
	crowns: much,
	spans: much,
	shade: much,
	green: much,
});
/** Every town, at its usual values and at the ends of what may be asked. */
const towns = (style: StyleName) =>
	(
		[
			[{}, 7],
			[{}, 12],
			[{ ...small, crooked: 1, lane: 2.2, street: 4 }, 3],
			[{ crooked: 0, lane: 4, street: 9, wide: 180, deep: 150 }, 21],
			[{ ...small, low: 1, high: 1, ...every(1) }, 5],
			[{ ...small, low: 7, high: 8, ...every(0) }, 9],
		] as const
	).map(([own, seed]) => medina({ style, ...own }, seed));
const told = (t: Medina) => `${t.values.style} ${t.seed}`;

/** Where a person, 76 cm from shoulder to shoulder, can walk to from the square. */
function reached(t: Medina) {
	const step = 0.25;
	const reach = Math.max(t.values.wide, t.values.deep) / 2 + 60;
	const many = Math.ceil((reach * 2) / step);
	const cell = (v: number) =>
		Math.max(0, Math.min(many - 1, Math.floor((v + reach) / step)));
	const free = new Uint8Array(many * many).fill(1);
	for (const plot of t.plots) {
		const line = inset(plot.line, -0.38);
		const [xs, zs] = [line.map((p) => p[0]), line.map((p) => p[1])];
		for (let k = cell(Math.min(...zs)); k <= cell(Math.max(...zs)); k++)
			for (let i = cell(Math.min(...xs)); i <= cell(Math.max(...xs)); i++) {
				const p: At = [(i + 0.5) * step - reach, (k + 0.5) * step - reach];
				const at = k * many + i;
				if (free[at] && within(line, p)) free[at] = 0;
			}
	}
	const start = cell(t.square.z) * many + cell(0);
	expect(free[start]).toBe(1);
	free[start] = 2;
	const queue = [start];
	for (let i = queue.pop(); i !== undefined; i = queue.pop())
		// (Its rows run on into one another at the edge, where there are houses.)
		for (const next of [i - 1, i + 1, i - many, i + many])
			if (free[next] === 1) {
				free[next] = 2;
				queue.push(next);
			}
	return ([x, z]: At) => free[cell(z) * many + cell(x)] === 2;
}

test("種と値を保存すれば、描画環境がなくても同じ町を復元できる", async () => {
	const alone =
		await aloneOf<typeof import("../src/algorithms/medina")>("medina");
	for (const style of styleNames) {
		const t = medina({ style, crooked: 0.9 }, 382);
		const { seed, values } = JSON.parse(JSON.stringify(t));
		expect(JSON.stringify(alone.medina(values, seed))).toBe(JSON.stringify(t));
		expect(medina({ style }, 8).plots).not.toEqual(medina({ style }, 9).plots);
	}
	// Values that change nothing on the ground leave everyone where they live.
	const lines = (options: MedinaOptions) =>
		medina({ style: "sanaa", ...options }, 7).plots.map((it) => it.line);
	expect(lines({ low: 2, high: 3, crowns: 1, shade: 1, spans: 1 })).toEqual(
		lines({}),
	);
});

test("範囲外の値を断る", () => {
	for (const bad of [
		{ style: "paris" },
		{ wide: 89 },
		{ deep: 151 },
		{ street: 3.9 },
		{ lane: 2.1 },
		{ lane: Number.NaN },
		{ crooked: 1.1 },
		{ low: 2.5 },
		{ low: 6, high: 3 },
		{ crowns: -0.1 },
		{ roofs: 1 },
	])
		expect(() => medina(bad as MedinaOptions)).toThrow(RangeError);
	for (const seed of [1.5, Number.NaN, Number.POSITIVE_INFINITY])
		expect(() => medina({}, seed)).toThrow(RangeError);
	for (const style of styleNames)
		for (const [name, it] of Object.entries(valuesOf(style)))
			for (const end of "least" in it ? [it.least, it.most] : [])
				expect(() =>
					medina({
						style,
						...(name === "low"
							? { high: 8 }
							: name === "high"
								? { low: 1 }
								: {}),
						[name]: end,
					}),
				).not.toThrow();
});

test.each(styleNames)(
	"%s の敷地は重ならず、どの戸口にも広場から歩いて行ける",
	(style) => {
		for (const t of towns(style)) {
			const walked = reached(t);
			const lost: string[] = [];
			for (const [i, plot] of t.plots.entries()) {
				expect(plot.line.flat().every(Number.isFinite)).toBe(true);
				expect(areaOf(plot.line)).toBeGreaterThan(12);
				if (!plot.near) continue;
				// Just inside each of its walls is nobody else.
				for (const { a, b } of plot.sides) {
					const n = outward(a, b);
					const [x, z] = between(a, b, 0.5);
					const p: At = [x - n[0] * 0.15, z - n[1] * 0.15];
					if (!within(plot.line, p)) continue;
					const other = t.plots.findIndex(
						(it, k) => k !== i && far(it.middle, p) < 40 && within(it.line, p),
					);
					if (other >= 0) lost.push(`${told(t)}: ${i} is on ${other}`);
				}
				const { a, b, next, room } = plot.sides[plot.door.side]!;
				const n = outward(a, b);
				const [x, z] = between(a, b, plot.door.along / far(a, b));
				const outside = [0.7, 0.95, 1.2].some((off) =>
					walked([x + n[0] * off, z + n[1] * off]),
				);
				if (next >= 0 || room < 1.6 || !outside)
					lost.push(`${told(t)}: no way to the door of ${i}`);
			}
			expect(lost).toEqual([]);
		}
	},
);

test.each(styleNames)(
	"%s の路地をまたぐ物は向かいの家まで届き、モスクは輪郭どおりに建つ",
	(style) => {
		let spans = 0;
		for (const own of [{}, { crooked: 1, lane: 2.2 }, { low: 1, high: 2 }])
			for (let seed = 0; seed < 8; seed++) {
				const t = medina({ style, spans: 1, ...own }, seed);
				for (const { a, b, way, low, market } of t.spans) {
					if (market) continue;
					spans++;
					const long = far(a, b);
					expect(long).toBeLessThanOrEqual(6);
					expect(low).toBeGreaterThan(4);
					// Nothing stands in it, all along its middle and at either side.
					for (let k = 1; k < 10; k++)
						for (const aside of [-1, 0, 1]) {
							const at = 0.45 + ((long - 0.9) * k) / 10;
							const p: At = [
								a[0] + way[0] * at - way[1] * aside,
								a[1] + way[1] * at + way[0] * aside,
							];
							const inside = t.plots.find((it) => within(it.line, p));
							if (inside && apart(inside.line, p) > 0.6)
								throw new Error(`${told(t)}: a span runs into ${inside.id}`);
						}
				}
				const { line } = t.plots.find((it) => it.use === "mosque")!;
				const [xs, zs] = [line.map((p) => p[0]), line.map((p) => p[1])];
				const box =
					(Math.max(...xs) - Math.min(...xs)) *
					(Math.max(...zs) - Math.min(...zs));
				expect(areaOf(line)).toBeCloseTo(box, 6);
			}
		expect(spans).toBeGreaterThan(100);
	},
);

test.each(styleNames)("%s の屋根は、敷地の輪郭の内側に収まる", (style) => {
	for (let seed = 0; seed < 8; seed++)
		for (const { line, near, area } of medina({ style }, seed).plots) {
			if (!near) continue;
			const inner = inset(line, 0.28);
			for (const p of inner) {
				expect(within(line, p)).toBe(true);
				expect(apart(line, p)).toBeGreaterThan(0.1);
			}
			// What is lost is a strip along the walls, no more.
			const round = line.reduce(
				(sum, p, i) => sum + far(p, line[(i + 1) % line.length]!),
				0,
			);
			expect(Math.abs(area - areaOf(inner) - round * 0.28)).toBeLessThan(2);
		}
});

test.each(styleNames)(
	"%s で立って見る所と散歩の道筋は、壁や屋台の中に入らない",
	(style) => {
		const all = towns(style);
		for (const t of all) {
			for (const name of viewNames) {
				const { eye, to, walks } = viewOf(t, name);
				expect([...eye, ...to].every(Number.isFinite)).toBe(true);
				if (walks) expect(medinaFloor(t, eye[0], eye[2])).toBe(0);
				else
					expect(
						t.plots.every(
							(it) =>
								it.high < eye[1] || !within(it.line, [eye[0], eye[2]] as At),
						),
					).toBe(true);
			}
			const route = stroll(t);
			let long = 0;
			for (const [i, b] of route.slice(1).entries()) {
				const a = route[i]!;
				for (let k = 0; k <= 8; k++) {
					const p = between(a, b, k / 8);
					expect(medinaFloor(t, ...p)).toBe(0);
				}
				long += far(a, b);
			}
			expect(long).toBeGreaterThan(30);
		}
		for (const [x, z] of [
			[Number.NaN, 0],
			[500, 0],
			[all[0]!.plots[0]!.middle[0], all[0]!.plots[0]!.middle[1]],
		] as const)
			expect(medinaFloor(all[0]!, x, z)).toBeUndefined();
	},
);

test.each(styleNames)("%s の形は有限で、色は1以下に収まる", (style) => {
	for (const t of towns(style).filter((_, i) => i !== 1 && i !== 3)) {
		let triangles = 0;
		const names = new Set<string>();
		for (const [name, { shape, fittings, trees }] of raised(t)) {
			expect(names.has(name)).toBe(false);
			names.add(name);
			const many = shape.position.length / 3;
			triangles += shape.index.length / 3;
			expect(shape.normal).toHaveLength(many * 3);
			expect(shape.look).toHaveLength(many * 3);
			expect(shape.grain).toHaveLength(many * 2);
			let [bad, most] = [0, 0];
			for (const list of [shape.position, shape.normal, shape.grain])
				for (const v of list) if (!Number.isFinite(v)) bad++;
			for (const v of shape.tint) most = Math.max(most, v);
			for (const v of shape.index) if (!(v < many)) bad++;
			expect([told(t), name, bad]).toEqual([told(t), name, 0]);
			expect(most).toBeLessThanOrEqual(1);
			for (const it of fittings) {
				// (What a model is painted is multiplied by this: the wood of a darker one is made lighter.)
				expect(it.tint.every((v) => v >= 0 && v <= 1.5)).toBe(true);
				expect(Number.isFinite(it.x + it.y + it.z + it.turn)).toBe(true);
			}
			expect(trees.every((it) => it.high > 0.5)).toBe(true);
		}
		expect(triangles).toBeGreaterThan(50_000);
	}
});

test("店の部屋は敷地の中にあり、ほかの部屋と重ならず、入らない所は閉まった店になる", () => {
	const of = { stuff: "earth", tint: [0.5, 0.5, 0.5], seed: 0 } as const;
	let [open, shut] = [0, 0];
	for (const t of styleNames.flatMap(towns))
		for (const plot of t.plots) {
			if (!plot.near || plot.use !== "house") continue;
			// A room that was there before, behind the first of its walls.
			const { a, b } = plot.sides[0]!;
			const mid = far(a, b) / 2;
			const rooms: (readonly At[])[] = [
				roomBehind(facing(a, b), [mid - 0.5, mid + 0.5], 1),
			];
			for (const side of plot.sides) {
				if (!side.market || side.next >= 0) continue;
				const own = shops(yard(), side, plot.line, rooms, {
					wall: of,
					wood: [0.4, 0.3, 0.2],
					head: "flat",
					chance: () => 0.5,
				});
				if (!own) continue;
				// (But for one at a corner too sharp even for its boards.)
				expect(own.holes.length).toBeGreaterThanOrEqual(
					Math.floor((far(side.a, side.b) - 0.5) / 3) - 1,
				);
			}
			const deep = (room: readonly At[]) => far(room[1]!, room[2]!);
			open += rooms.slice(1).filter((room) => deep(room) > 1).length;
			shut += rooms.slice(1).filter((room) => deep(room) < 1).length;
			for (const [k, room] of rooms.entries()) {
				if (k)
					for (const p of room.slice(2))
						expect(within(plot.line, p), `${told(t)} ${plot.id}`).toBe(true);
				for (const other of rooms.slice(0, k))
					for (let u = 0; u <= 1; u += 0.125)
						for (let v = 0; v <= 1; v += 0.125) {
							const at = between(
								between(room[0]!, room[1]!, u),
								between(room[3]!, room[2]!, u),
								v,
							);
							if (within(other, at) && apart(other, at) > 0.05)
								throw new Error(`${told(t)} ${plot.id}: rooms overlap`);
						}
			}
		}
	expect(open).toBeGreaterThan(300);
	expect(shut).toBeGreaterThan(10);
});

test.each(styleNames)(
	"%s の店は四つの商売に分かれ、品物は通り道の真ん中に出ない",
	(style) => {
		for (const t of towns(style)) {
			const all = [...raised(t)].flatMap(([, it]) => it.fittings);
			if (t.values.wide > 100)
				for (const mark of ["bins", "pots", "bolts", "bowls"])
					expect([told(t), mark, all.some((it) => it.name === mark)]).toEqual([
						told(t),
						mark,
						true,
					]);
			const lost = all.filter(({ name, x, y, z, indoors }) => {
				if (name === "palm" || y > 1.9) return false;
				const p: At = [x, z];
				if (t.stands.some((it) => far([it.x, it.z], p) < it.r)) return false;
				const home = t.plots.find((it) => within(it.line, p));
				if (indoors) return !home;
				return (
					!home &&
					Math.min(
						...t.plots
							.filter((it) => far(it.middle, p) < 40)
							.map((it) => apart(it.line, p)),
					) > 0.5
				);
			});
			expect(lost.map((it) => [told(t), it])).toEqual([]);
		}
	},
);

test("作った飾りは、どれもどこかの町に置かれている", () => {
	const put = new Set(
		styleNames.flatMap((style) =>
			[...raised(medina({ style }, 7))].flatMap(([, it]) =>
				it.fittings.map(({ name }) => name),
			),
		),
	);
	expect([...put].toSorted()).toEqual([...fittingNames].toSorted());
});

test("三様式とも隣家で隠れた部分を地面まで延ばし、路地の飾りを保つ", () => {
	for (const style of styleNames) {
		const t = medina({ style, ...small }, 7);
		const p = t.plots.find(
			(p) => p.use === "house" && p.near && p.sides.some((s) => s.next >= 0),
		)!;
		const before = JSON.stringify(p);
		const full = yard();
		built(t, p, full);
		const one = medinaHouse(t, p.id);
		expect(one.fittings).toEqual(full.fittings);
		expect(one.trees).toEqual(full.trees);
		const mesh = new Mesh(
			builtGeometry([{ shape: one.shape, x: 0, y: 0, z: 0, turn: 0 }]),
			new MeshBasicMaterial(),
		);
		for (const { a, b, next } of p.sides) {
			if (next < 0) continue;
			const [x, z] = between(a, b, 0.5),
				[dx, dz] = outward(a, b);
			const ray = new Raycaster(
				new Vector3(x + dx, 0.5, z + dz),
				new Vector3(-dx, 0, -dz),
				0,
				1.01,
			);
			expect(ray.intersectObject(mesh).length).toBeGreaterThan(0);
		}
		mesh.geometry.dispose();
		mesh.material.dispose();
		expect(JSON.stringify(p)).toBe(before);
		expect(() =>
			medinaHouse(
				t,
				t.plots.findIndex((p) => p.use === "mosque"),
			),
		).toThrow(RangeError);
		expect(() => medinaHouse(t, 0.5)).toThrow(RangeError);
	}
});

test("飾りの GLB は検査を通り、町に置いて別の町に替えられる", async () => {
	const stock: Partial<MedinaModels> = {};
	for (const name of fittingNames) {
		const bytes = await Bun.file(
			new URL(`../src/parts/medina/assets/${name}.glb`, import.meta.url),
		).bytes();
		expect(bytes.length).toBeLessThan(32_000);
		expect(await faultsOfPropFile(name, bytes)).toEqual([]);
		stock[name] = await readProp(name, bytes.slice().buffer);
	}
	const models = stock as MedinaModels;
	const first = medina({ style: "jeddah", ...small }, 3);
	const town = await createMedina(first, models);
	const p = first.plots.find(
		(p) =>
			p.use === "house" &&
			p.near &&
			medinaHouse(first, p.id).fittings.some((f) => f.name === "lantern"),
	)!;
	const house = await createMedinaHouse(first, p.id, models);
	const { a, b } = p.sides[p.door.side]!;
	const [x, z] = between(a, b, 0.5);
	const part = house.group.children[0]!;
	expect(part.localToWorld(new Vector3(x, 0, z)).length()).toBeLessThan(1e-6);
	const [dx, dz] = outward(a, b);
	expect(part.localToWorld(new Vector3(x + dx, 0, z + dz)).z).toBeCloseTo(1);
	const lamp = medinaHouse(first, p.id).fittings.find(
		(f) => f.name === "lantern",
	)!;
	expect(
		part
			.localToWorld(new Vector3(lamp.x, lamp.y - 0.45, lamp.z))
			.distanceTo(new Vector3(...house.lamps[0]!)),
	).toBeLessThan(1e-6);
	house.dispose();
	const count = () => {
		let [walls, things] = [0, 0];
		town.group.traverse((it) => {
			if (it instanceof InstancedMesh) things += it.count;
			else if (it instanceof Mesh) walls++;
			if (it instanceof LOD) {
				// (What is on a shelf within has one more, with nothing in it.)
				const own = it.levels.filter(({ object }) => object instanceof Mesh);
				expect(own).toHaveLength(distances.length);
				expect(it.levels.length - own.length).toBeLessThan(2);
			}
		});
		return { walls, things };
	};
	const before = count();
	expect(before.things).toBeGreaterThan(500);
	expect(town.lamps.length).toBeGreaterThan(5);
	town.night(1);
	town.update(medina({ style: "yazd", ...small }, 4));
	expect(town.group.children).toHaveLength(1);
	expect(count()).not.toEqual(before);
	town.update(first);
	expect(count()).toEqual(before);
	// It gives back what it made, and leaves the models to whoever loaded them.
	const [made, freed] = [new Set<string>(), new Set<string>()];
	const watched = (it: BufferGeometry) => {
		made.add(it.uuid);
		it.addEventListener("dispose", () => freed.add(it.uuid));
	};
	const lent = new Set<BufferGeometry>(
		Object.values(models).flatMap((it) => distances.map((far) => it[far])),
	);
	for (const it of lent)
		it.addEventListener("dispose", () => {
			throw new Error("a model that was lent is gone");
		});
	town.group.traverse((it) => {
		if (it instanceof Mesh && !lent.has(it.geometry)) watched(it.geometry);
	});
	expect(made.size).toBeGreaterThan(5);
	town.dispose();
	expect(freed).toEqual(made);
	expect(town.group.children).toHaveLength(0);
});
