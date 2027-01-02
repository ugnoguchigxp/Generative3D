import { expect, test } from "bun:test";
import {
	Box3,
	DoubleSide,
	InstancedMesh,
	Mesh,
	MeshBasicMaterial,
	Raycaster,
	Vector3,
} from "three";
import {
	hanMarket,
	restoreMarket,
	advance,
	marketFloor,
	type Market,
} from "../src/algorithms/grounds/han-market";
import { rampart } from "../src/algorithms/grounds/rampart";
import { ascent, crossings } from "../src/algorithms/grounds/han-market/city";
import { approaches } from "../src/algorithms/grounds/han-market/ascent";
import { capital } from "../src/algorithms/grounds/capitals";
import { district } from "../src/algorithms/grounds/capitals/site";
import { buildings, hanHouse } from "../src/algorithms/grounds/han-market/site";
import {
	marketTower,
	marketGate,
} from "../src/algorithms/grounds/han-market/halls";
import { arcade, booth } from "../src/algorithms/grounds/han-market/stalls";
import type {
	Fitting,
	Section,
} from "../src/algorithms/grounds/han-market/kit";
import { builtGeometry } from "../src/parts/grounds/shape";
import { readProp, distances } from "../src/parts/models/read";
import {
	createRampart,
	createCapitalHouse,
	createHanHouse,
	createHanMarket,
} from "../src/parts/han-market/three";
import { faultsOfPropFile } from "../scripts/models/check";
import { aloneOf } from "./alone";

test("寸法・業種・種から描画環境に依らず復元し、店先の指定は他の店を変えない", async () => {
	const other =
		await aloneOf<typeof import("../src/algorithms/grounds/han-market")>(
			"grounds/han-market",
		);
	const p = hanMarket();
	expect([p.X, p.Z, p.rows.length]).toEqual([37, 29, 12]);
	expect(p.rows.reduce((n, row) => n + row.bays, 0)).toBe(104);
	expect(
		JSON.stringify(other.restoreMarket(JSON.parse(JSON.stringify(p)))),
	).toBe(JSON.stringify(p));
	const changed = hanMarket({ focus: "silk" });
	const row = p.rows[0]!,
		s = row.shops[3]!;
	expect(row.x + s.x).toBe(p.target);
	expect(s.trade).toBe("wine");
	s.trade = "silk";
	expect(p.rows).toEqual(changed.rows);
	for (const values of [
		{ bays: 5 },
		{ street: 8.9 },
		{ street: 12.01 },
		{ bays: 6.5 },
		{ bays: 11 },
		{ focus: "bad" },
	]) {
		expect(() =>
			restoreMarket({ ...p, values: { ...p.values, ...values } }),
		).toThrow(RangeError);
	}
	for (const invalid of [
		null,
		{},
		{ ...p, version: 2 },
		{ ...p, seed: 3.4 },
		{ ...p, values: {} },
	])
		expect(() => restoreMarket(invalid)).toThrow(RangeError);
	expect(advance(p, [-10, 0], 18, 0)[0]).toBeLessThan(-4.89);
	expect(marketFloor(p, p.house - 4, 7.3)).toBeUndefined();
});

function trace(p: Market, visit?: (x: number, y: number, z: number) => void) {
	const north = [
		[p.city.north, 21],
		[p.city.north, -p.city.z - 31],
	] as const;
	for (const points of [p.route, p.crossing, north]) {
		let previous = 0;
		for (let i = 1; i < points.length; i++) {
			const [a, b] = points[i - 1]!,
				[c, d] = points[i]!;
			const steps = Math.ceil(Math.hypot(c - a, d - b) * 10);
			for (let j = 0; j <= steps; j++) {
				const x = a + ((c - a) * j) / steps,
					z = b + ((d - b) * j) / steps,
					y = marketFloor(p, x, z);
				if (y === undefined || Math.abs(y - previous) > 0.15)
					throw Error(`${x} / ${z} : ${previous} → ${y}`);
				previous = y;
				visit?.(x, y, z);
			}
		}
	}
}
type Name = Fitting["name"];
async function stockOf(name: Name) {
	const path = new URL(
		"../src/parts/han-market/assets/" + name + ".glb",
		import.meta.url,
	);
	const file = Bun.file(path);
	expect(await faultsOfPropFile(name, await file.bytes())).toEqual([]);
	const stock = await readProp(name, await file.arrayBuffer());
	for (const d of distances) stock[d].computeBoundingBox();
	return stock;
}
async function models() {
	return {
		jar: await stockOf("jar"),
		ewer: await stockOf("ewer"),
		tile: await stockOf("tile"),
		drum: await stockOf("drum"),
	};
}

test("城壁の切り出しは足元が原点で正面が+Z。移動後も近くの瓦を表示する", async () => {
	const stock = await models();
	const plan = rampart({
		style: "han",
		land: () => 8,
		path: {
			kind: "line",
			points: [
				[116, -12],
				[116, 12],
				[149, 12],
			],
		},
		gates: [{ at: [116, 0] }],
	});
	const item = await createRampart(plan, 0, 2, stock);
	const wall = item.group.getObjectByName("rampart/0")!;
	expect(item.group.getObjectByName("rampart/1")).toBeUndefined();
	expect(wall.localToWorld(new Vector3(116, 8, 0)).length()).toBeLessThan(1e-6);
	expect(wall.localToWorld(new Vector3(115, 8, 0)).z).toBeCloseTo(1);
	item.group.position.set(90, 0, -96);
	item.group.rotation.y = 1.3;
	const tiles = item.group.getObjectByName("tile/near") as InstancedMesh;
	item.view(new Vector3());
	expect(tiles.count).toBe(0);
	item.view(item.group.localToWorld(new Vector3(0, 10, 4)));
	expect(tiles.count).toBeGreaterThan(0);
	item.dispose();
});
test("後漢の中庭と店を単独で組む。移動しても陶器の細かさは視点から決まる", async () => {
	const p = hanMarket(),
		stock = await models();
	const counts = new Set<number>();
	for (const [row, r] of p.rows.entries())
		for (const [shop, s] of r.shops.entries()) {
			if (counts.has(s.count)) continue;
			counts.add(s.count);
			const one = hanHouse(p, { row, shop });
			expect(one.all).toHaveLength(1 + s.count);
			expect(one.all[0]!.key).toBe("row/" + s.count + "/" + r.style);
			expect(
				one.all[0]!.build().shape.position.every(Number.isFinite),
			).toBeTrue();
			const selected = await createHanHouse(p, { row, shop }, stock);
			expect(selected.group.getObjectByName("tower")).toBeUndefined();
			expect(selected.group.getObjectByName(one.all[1]!.key)).toBeDefined();
			selected.dispose();
		}
	expect([...counts].sort()).toEqual([1, 2, 3]);
	expect(() => hanHouse(p, { row: 0, shop: -1 })).toThrow(RangeError);
	const home = await createHanHouse(p, undefined, stock);
	expect(home.group.getObjectByName("court")).toBeDefined();
	home.group.position.set(126, 4, -103);
	home.group.rotation.y = 0.72;
	const jars = home.group.getObjectByName("jar/near") as InstancedMesh;
	home.view(new Vector3());
	expect(jars.count).toBe(0);
	home.view(home.group.localToWorld(new Vector3(0, 1, -14)));
	expect(jars.count).toBeGreaterThan(0);
	home.dispose();
	const layout = district(capital({ city: "nanjing" }));
	const shop = await createCapitalHouse(layout, 0, stock);
	for (const part of layout.houses[0]!.parts)
		expect(shop.group.getObjectByName(part.key)).toBeDefined();
	expect(shop.group.getObjectByName("trunks")).toBeUndefined();
	shop.dispose();
	for (const levels of Object.values(stock))
		for (const d of distances) levels[d].dispose();
});
test("400通りで庭から市場を一周し東門にも抜ける。全ての店の形と三段階の器は通路に入らない", async () => {
	const stock = await models(),
		cache = new Map<string, Section>();
	for (const street of [9, 12])
		for (const bays of [6, 10]) {
			const options = { street, bays },
				town = hanMarket(options);
			// Repeat the clearance check only for new geometry. Shops share a reserved volume independent of the seed.
			for (let seed = 0; seed < 100; seed++) {
				const p = hanMarket(options, seed);
				trace(p);
				for (const row of p.rows) {
					let used = 0;
					for (const shop of row.shops) {
						if (
							shop.start !== used ||
							Math.abs(shop.x) + 1.5 * shop.count > 1.5 * row.bays
						)
							throw Error("配置の重複");
						used += shop.count;
					}
					if (used !== row.bays) throw Error("空き間口");
				}
			}
			const grid = new Map<number, Vector3[]>();
			trace(town, (x, y, z) => {
				const key = 256 * Math.floor(x) + Math.floor(z);
				const list = grid.get(key) ?? [];
				list.push(new Vector3(x, y, z));
				grid.set(key, list);
			});
			const box = new Box3(),
				point = new Vector3();
			const check = (name: string) => {
				const { min, max } = box;
				if (min.y > 2.01 || max.y <= 0.101) return;
				for (let x = Math.floor(min.x - 0.3); x <= Math.floor(max.x + 0.3); x++)
					for (
						let z = Math.floor(min.z - 0.3);
						z <= Math.floor(max.z + 0.3);
						z++
					)
						for (const v of grid.get(256 * x + z) ?? [])
							if (
								min.y <= v.y + 1.9 &&
								min.x <= v.x + 0.3 &&
								max.x >= v.x - 0.3 &&
								min.z <= v.z + 0.3 &&
								max.z >= v.z - 0.3
							)
								throw Error(
									`${name} at ${v.toArray()} enters passage: ${min.toArray()} / ${max.toArray()}`,
								);
			};
			for (const part of buildings(town).all) {
				if (part.key.startsWith("shop/") || part.key === "far") continue;
				const item = cache.get(part.key) ?? part.build();
				cache.set(part.key, item);
				const { position: pos, index } = item.shape;
				const c = Math.cos(part.turn),
					s = Math.sin(part.turn);
				for (let i = 0; i < index.length; i += 3) {
					box.makeEmpty();
					for (let n = i; n < i + 3; n++) {
						const j = index[n]! * 3,
							x = pos[j]!,
							z = pos[j + 2]!;
						box.expandByPoint(
							point.set(
								part.x + c * x + s * z,
								pos[j + 1]!,
								part.z + c * z - s * x,
							),
						);
					}
					check(part.key);
				}
				for (const f of item.props)
					for (const d of distances) {
						box
							.copy(stock[f.name][d].boundingBox!)
							.translate(point.set(...f.at))
							.translate(point.set(part.x, 0, part.z));
						if (f.name === "tile" || f.name === "drum")
							expect(box.min.y).toBeGreaterThan(2.01);
						else check(part.key);
					}
			}
		}
	for (const trade of ["wine", "silk", "pottery", "grain", "shut"] as const)
		for (const v of [0, 1, 2])
			for (const first of [true, false]) {
				const { shape, props } = booth(trade, v, first);
				const bounds = new Box3().setFromArray(shape.position);
				for (const f of props)
					for (const d of distances) {
						const b = stock[f.name][d].boundingBox!;
						const r = Math.max(-b.min.x, b.max.x, -b.min.z, b.max.z);
						for (const i of [1, -1])
							bounds.expandByPoint(
								new Vector3(f.at[0] + i * r, f.at[1], f.at[2] + i * r),
							);
					}
				expect(bounds.max.x).toBeLessThan(1.59);
				expect(bounds.min.x).toBeGreaterThan(-1.59);
				expect(bounds.max.z).toBeLessThan(2.98);
				expect(bounds.min.z).toBeGreaterThan(-2.62);
			}
});
function solid(item: Section, x = 0) {
	const m = new Mesh(
		builtGeometry([{ shape: item.shape, x, y: 0, z: 0, turn: 0 }]),
		new MeshBasicMaterial({ side: DoubleSide }),
	);
	return m;
}
test("西門・大通り・市楼前から鼓の外周一周を見通せる", () => {
	const tower = marketTower(),
		drum = tower.props.find((f) => f.name === "drum")!;
	const objects = [solid(tower), solid(marketGate(false), -37)];
	for (const eye of [
		new Vector3(-40, 1.6, 0),
		new Vector3(-25, 1.6, -2.9),
		new Vector3(-13.5, 1.6, 2.65),
	]) {
		for (let i = 0; i < 64; i++) {
			const a = (i * Math.PI) / 32;
			const delta = new Vector3(...drum.at)
				.add(new Vector3(-0.349, 0.695 * Math.sin(a), 0.695 * Math.cos(a)))
				.sub(eye);
			const ray = new Raycaster(
				eye,
				delta.clone().normalize(),
				0,
				delta.length(),
			);
			const first = ray.intersectObjects(objects)[0];
			if (first) throw Error(`${eye.toArray()} → ${first.point.toArray()}`);
		}
	}
});

test("柱礎から柱・組物・桁の接合面、棟から隅棟の継ぎ目を実メッシュで調べる", () => {
	for (const n of [6, 8, 10, 11]) {
		const row = solid(arcade(n));
		const level = (x: number, z: number) => {
			const ray = new Raycaster(new Vector3(x, 6, z), new Vector3(0, -1, 0));
			return ray.intersectObject(row).map((hit) => hit.point.y);
		};
		for (let i = 0; i <= n; i++) {
			const ys = level(3 * (i - n / 2) + 0.023, 1.834);
			for (const y of [
				0.212,
				0.212 + 0.62 * 0.203,
				2.504 - 1.68 * 0.203,
				2.504,
				2.617 - 0.233 / 2,
			])
				expect(ys.some((h) => Math.abs(h - y) < 0.0001)).toBe(true);
		}
		for (let j = 0; j <= 80; j++) {
			const t = j / 80,
				x = 1.5 * n + 0.69 - (0.69 + 1.55) * t,
				z = 2.785 * (1 - t);
			for (const side of [-1, 1]) {
				// At the very tip a sideways offset would sample empty air. Move both samples inside the eave.
				const ys =
					j === 0
						? level(x - 0.006 + side * 0.004, z - 0.007)
						: level(x + side * 0.005, z);
				expect(ys.some((h) => Math.abs(h - (3.065 + 1.245 * t)) < 0.01)).toBe(
					true,
				);
			}
		}
	}
});
test("各距離の瓦当・壺・注ぎ器・鼓の取付点と接地、形の再利用と解放", async () => {
	const stock = await models();
	const shop = booth("wine", 0, true),
		store = solid(shop);
	const tower = marketTower(),
		building = solid(tower);
	for (const d of distances) {
		for (const name of ["jar", "ewer"] as const)
			expect(stock[name][d].boundingBox!.min.y).toBeCloseTo(0, 3);
		const jar = stock.jar[d].boundingBox!;
		expect(jar.max.y).toBeCloseTo(0.509, 3);
		expect(jar.max.y + 0.3635).toBeLessThan(1.077 - 0.084);
		const tile = stock.tile[d].boundingBox!;
		expect(tile.max.x - tile.min.x).toBeCloseTo(0.14, 3);
		for (const f of tower.props) {
			const [x, y, z] = f.at;
			if (f.name === "tile") {
				const dir = new Vector3(-Math.sin(f.turn), 0, -Math.cos(f.turn));
				const gap = new Raycaster(
					new Vector3(x, y, z),
					dir,
					0,
					0.034,
				).intersectObject(building)[0];
				expect(gap).toBeDefined();
			} else {
				for (const i of [-1, 1]) {
					const ray = new Raycaster(
						new Vector3(i * 0.31, 0.9, 0),
						new Vector3(0, -1, 0),
					);
					const height = ray.intersectObject(
						new Mesh(
							stock.drum[d],
							new MeshBasicMaterial({ side: DoubleSide }),
						),
					)[0]!.point.y;
					expect(height).toBeGreaterThan(0.797);
					const rope = new Raycaster(
						new Vector3(x, y + 0.751, z + i * 0.31),
						new Vector3(0, 1, 0),
						0,
						height - 0.751,
					);
					expect(rope.intersectObject(building).length).toBeGreaterThan(0);
				}
			}
		}
		for (const f of shop.props) {
			const [x, y, z] = f.at;
			if (!y || y > 1.8) continue;
			const h = new Raycaster(
				new Vector3(x, y + 0.07, z),
				new Vector3(0, -1, 0),
			).intersectObject(store)[0]!.point.y;
			expect(h).toBeCloseTo(y, 4);
		}
	}
	const p = hanMarket(),
		draw = await createHanMarket(p, stock);
	const mesh = (name: string) =>
		draw.group.getObjectByName(name) as InstancedMesh;
	const towerShape = mesh("tower").geometry;
	let freed = 0,
		borrowed = 0;
	towerShape.addEventListener("dispose", () => freed++);
	stock.jar.near.addEventListener("dispose", () => borrowed++);
	draw.view(new Vector3(p.target, 1.6, -p.h + 2));
	expect(mesh("jar/near").count).toBeGreaterThan(0);
	draw.view(new Vector3(0, 100, 0));
	expect(mesh("jar/near").count).toBe(0);
	expect(mesh("jar/far").count).toBeGreaterThan(0);
	draw.update(hanMarket({ bays: 10 }, 0));
	expect(mesh("tower").geometry).toBe(towerShape);
	expect(freed).toBe(0);
	draw.dispose();
	expect(freed).toBe(1);
	expect(borrowed).toBe(0);
	expect(draw.group.children.length).toBe(0);
});

test("外郭は四辺と四隅で住宅地を囲い、東城門と北城門の二か所だけを通って市場へ歩ける", () => {
	const town = hanMarket(),
		{ x, z, foot, gate, north } = town.city;
	const { all } = buildings(town);
	const peripheral = all.filter((p) =>
		["ramparts", "cityGate", "watch", "northGate", "bastion"].includes(p.key),
	);
	expect(peripheral.filter((p) => p.key === "watch")).toHaveLength(4);
	expect(peripheral.filter((p) => p.key === "northGate")).toHaveLength(1);
	expect(peripheral.filter((p) => p.key === "bastion")).toHaveLength(2);
	const shape = builtGeometry(
		peripheral.map(({ build, x, z, turn }) => ({
			shape: build().shape,
			x,
			y: 0,
			z,
			turn,
		})),
	);
	const envelope = new Mesh(shape, new MeshBasicMaterial({ side: DoubleSide }));
	const ray = new Raycaster();
	function blocked(a: number, b: number, axis: number, offset: number) {
		ray.set(new Vector3(a, 1.6, b), new Vector3(axis, 0, offset));
		ray.far = 23;
		return ray.intersectObject(envelope).length > 0;
	}
	for (const i of [-1, 1]) {
		for (let a = -x; a <= x; a += 6)
			expect(blocked(a, i * (z + 11), 0, -i)).toBe(
				i !== -1 || Math.abs(a - north) > gate.clear / 2,
			);
		expect(blocked(north, -z - 11, 0, 1)).toBe(false);
		expect(blocked(north + i * 2.65, -z - 11, 0, 1)).toBe(true);
		expect(marketFloor(town, north + i * 2.65, -z)).toBeUndefined();
		expect(advance(town, [north + 3 * i, -z - 16], 0, 27)[1]).toBeLessThan(
			-z - gate.halfDepth,
		);
		for (let b = -z; b <= z; b += 6)
			expect(blocked(i * (x + 11), b, -i, 0)).toBe(i !== 1 || Math.abs(b) > 2);
		expect(blocked(i * (x + 11), 0, -i, 0)).toBe(i !== 1);
		expect(blocked(x + 11, 2.65 * i, -1, 0)).toBe(true);
		expect(marketFloor(town, x, 2.65 * i)).toBeUndefined();
		expect(advance(town, [x + 16, 3 * i], -27, 0)[0]).toBeGreaterThan(
			x + gate.halfDepth,
		);
	}
	expect(marketFloor(town, north, -z - gate.sill)).toBeCloseTo(0.099, 4);
	expect(advance(town, [north, -z - 27], 0, z + 27)[1]).toBeCloseTo(0, 5);
	for (const item of all.filter((p) => p.key.startsWith("far"))) {
		expect(Math.abs(item.x) + 9).toBeLessThan(x - foot);
		expect(Math.abs(item.z) + 8).toBeLessThan(z - foot);
		if (item.x > town.X) expect(Math.abs(item.z)).toBeGreaterThan(13.5);
	}
	expect(marketFloor(town, x + gate.sill, 0)).toBeCloseTo(0.099, 4);
	expect(town.crossing.at(-1)![0]).toBeGreaterThan(x + gate.halfDepth);
	expect(advance(town, [x + 32, 0], -x - 32 + town.X - 6, 0)[0]).toBeCloseTo(
		town.X - 6,
		5,
	);
});

test("荷を運ぶ渡り板と横路だけが開渠を渡れ、幅の変更にも追随する", () => {
	for (const street of [9, 10, 11.1, 12]) {
		const p = hanMarket({ street });
		for (const side of [-1, 1]) {
			const groove = side * (p.h - 0.812);
			for (const [x, half] of crossings) {
				expect(marketFloor(p, x, groove)).toBeCloseTo(0.056, 4);
				expect(advance(p, [x, 0], 0, 5.4 * side)[1]).toBeCloseTo(5.4 * side, 4);
				expect(marketFloor(p, x + half, groove)).toBeUndefined();
			}
			expect(Math.abs(advance(p, [64, 0], 0, 6 * side)[1])).toBeLessThan(
				Math.abs(groove),
			);
		}
	}
});

test("東城壁の馬道と石段を内側の道から上り、踊り場を渡って壁上を歩ける", () => {
	const p = hanMarket(),
		stairs = solid(approaches());
	for (const side of [-1, 1]) {
		const { x, top, steps, ramp, tread } = ascent;
		const exit = top + (side === 1 ? ramp : steps * tread) + 1;
		const path = [
			[110.6, 0],
			[110.6, side * exit],
			[x, side * exit],
			[x, 14 * side],
			[121, 14 * side],
			[121, side * 52],
		] as const;
		let last = 0;
		for (let i = 1; i < path.length; i++) {
			const [a, b] = path[i - 1]!,
				[c, d] = path[i]!;
			const travelled = advance(p, [a, b], c - a, d - b);
			expect(travelled[0]).toBeCloseTo(c, 6);
			expect(travelled[1]).toBeCloseTo(d, 6);
			const n = Math.ceil(Math.hypot(c - a, d - b) * 20);
			for (let j = 0; j <= n; j++) {
				const y = marketFloor(p, a + ((c - a) * j) / n, b + ((d - b) * j) / n);
				if (y === undefined || Math.abs(y - last) > 0.15)
					throw Error("通れない段差");
				last = y;
			}
		}
		expect(last).toBeCloseTo(p.city.height, 4);
		const out = advance(p, [p.city.x, p.city.bastion * side], 9, 0);
		expect(out[0]).toBeGreaterThan(p.city.x + 5.4);
		expect(out[0]).toBeLessThan(p.city.x + 5.6);
		expect(marketFloor(p, ...out)).toBeCloseTo(p.city.height + 0.025, 4);
		expect(marketFloor(p, x - 2.1, 23 * side)).toBeUndefined();
		expect(marketFloor(p, 118, 22 * side)).toBeUndefined();
		const ray = new Raycaster();
		for (let j = 0; j < steps; j++) {
			const z = side * (top + (j + 0.5) * (side === 1 ? ramp / steps : tread));
			ray.set(new Vector3(x, 9, z), new Vector3(0, -1, 0));
			const y = marketFloor(p, x, z)!;
			expect(ray.intersectObject(stairs)[0]!.point.y).toBeCloseTo(y, 3);
		}
	}
});

test("共用の柱列を保って軒と棟と奥行きを変え、住宅・商いの間口も分かれる", () => {
	const p = hanMarket();
	const widths = new Set(p.rows.flatMap((r) => r.shops.map((s) => s.count)));
	expect([...widths].sort()).toEqual([1, 2, 3]);
	const styles = new Set(p.rows.map((r) => r.style));
	expect(styles.size).toBe(3);
	const shapes = Array.from(styles, (style) =>
		new Box3().setFromArray(arcade(8, style).shape.position),
	);
	expect(new Set(shapes.map((b) => b.max.y)).size).toBe(3);
	expect(new Set(shapes.map((b) => b.min.z)).size).toBe(3);
	const { all, trees } = buildings(p);
	expect(
		new Set(all.filter((a) => a.key.startsWith("far")).map((a) => a.key)).size,
	).toBe(5);
	for (const t of trees)
		if (t.z < 22) expect(Math.abs(t.x - p.city.north)).toBeGreaterThan(3);
});
