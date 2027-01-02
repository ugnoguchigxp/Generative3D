import { expect, test } from "bun:test";
import { createGreekStage } from "../src/stages/greek-town";
import { startOf } from "../src/algorithms/greek-town";
import {
	DoubleSide,
	InstancedMesh,
	Mesh,
	MeshBasicMaterial,
	Raycaster,
	Vector3,
} from "three";
import {
	ascent,
	civicBuildings,
	greekTown,
	greekFloor,
	greekHouse,
	housing,
	market,
	avenue,
	merchants,
	bathhouse,
	baths,
	south,
	carved,
	paving,
	landscape,
	colonnade,
	fountain,
	type GreekTown,
	type GreekOptions,
	type Fitting,
} from "../src/algorithms/greek-town";
import { floorGeometry } from "../src/parts/floors/three";
import { builtGeometry } from "../src/parts/grounds/shape";
import {
	createGreekHouse,
	createGreekTown,
} from "../src/parts/greek-town/three";
import { readProp, distances } from "../src/parts/models/read";
import { faultsOfPropFile } from "../scripts/models/check";
import { aloneOf } from "./alone";

test("種と指定を保存すれば描画環境がなくても同じ町を復元できる", async () => {
	const alone =
		await aloneOf<typeof import("../src/algorithms/greek-town")>("greek-town");
	const t = greekTown(
		{ agora: { fit: 26, jars: 4 }, upperLots: { north: [1, 4], south: [] } },
		382,
	);
	const { options, seed } = JSON.parse(JSON.stringify(t));
	expect(JSON.stringify(alone.greekTown(options, seed))).toBe(
		JSON.stringify(t),
	);
	expect(t.houses.filter((h) => h.upper).map((h) => h.lot)).toEqual([1, 4]);
	expect(t.columns).toHaveLength(11);
	expect(t.stoa.x - t.square.x - 3).toBeCloseTo((26 - t.stoa.wide) / 2, 7);
	expect(greekTown({ agora: { fit: 15.84 } }).columns).toHaveLength(7);
	expect(greekTown({ agora: { fit: 41 } }).columns).toHaveLength(17);
	expect(greekTown({ agora: { bays: 14 } }).columns).toHaveLength(15);
	expect(greekTown().houses).toEqual(
		greekTown({ agora: { jars: 5, bays: 16 }, width: 9 }, 41).houses,
	);
	expect(greekTown().houses).not.toEqual(greekTown({}, 42).houses);
	for (const v of [
		{ width: 4.9 },
		{ athena: "missing" },
		{ roof: "modern" },
		{ agora: { jars: 6 } },
		{ agora: { bays: 6.2 } },
		{ agora: { fit: 15.83 } },
		{ agora: { fit: 25, bays: 10 } },
		{ openHouse: { row: "east" } },
		{ openHouse: { lot: 0 } },
		{ upperLots: { north: [2, 2] } },
		{ upperLots: { south: [6] } },
		{ agora: null },
		{ bogus: 0 },
	])
		expect(() => greekTown(v as GreekOptions)).toThrow(RangeError);
	expect(() => greekTown({}, Infinity)).toThrow(RangeError);
});

function checkRoute(t: GreekTown) {
	let last = 0;
	for (let i = 1; i < t.route.length; i++) {
		const [x, z] = t.route[i - 1]!,
			[u, v] = t.route[i]!;
		const count = Math.ceil(Math.hypot(u - x, v - z) * 10);
		for (let k = 0; k <= count; k++) {
			const a = x + ((u - x) * k) / count,
				b = z + ((v - z) * k) / count;
			const y = greekFloor(t, a, b);
			if (y === undefined || Math.abs(y - last) > 0.151)
				throw new Error("seed " + t.seed + " at " + a + ", " + b);
			last = y;
		}
	}
	expect(last).toBeCloseTo(0.45, 6);
}

test("種0〜99、両端の寸法で中庭から大通り、広場、柱廊まで段を一つずつ通れる", () => {
	for (let seed = 0; seed < 100; seed++)
		for (const large of [false, true]) {
			const t = greekTown(
				{
					width: large ? 9 : 5,
					agora: { bays: large ? 16 : 6, jars: large ? 5 : 1 },
					openHouse: { row: seed % 2 ? "south" : "north", lot: (seed % 5) + 1 },
				},
				seed,
			);
			expect(t.houses).toHaveLength(10);
			expect(t.houses.filter((h) => h.open)).toHaveLength(1);
			expect(t.houses.filter((h) => h.shop)).toHaveLength(2);
			expect(new Set(t.partyWalls.map((w) => [w.x, w.z].join())).size).toBe(8);
			expect(
				t.houses.reduce(
					(area, h) => area + h.plot.wide * h.plot.deep,
					t.alley.wide * t.alley.deep,
				),
			).toBeCloseTo(86 * 36, 7);
			for (const h of t.houses) {
				expect(h.court.z + h.court.deep / 2).toBeGreaterThan(
					h.plot.z + h.plot.deep / 2,
				);
				expect(h.court.z + h.court.deep).toBeLessThan(h.plot.z + h.plot.deep);
				if (h.north)
					expect(h.plot.z + h.plot.deep).toBeLessThanOrEqual(t.alley.z);
				else expect(h.plot.z).toBeGreaterThanOrEqual(t.alley.z + t.alley.deep);
				if (h.shop) {
					expect(h.court.x + h.court.wide).toBeLessThan(h.shop.x);
					expect(greekFloor(t, 85.5, h.shop.z + 4.93)).toBe(0);
					expect(greekFloor(t, 85.5, h.shop.z + 1)).toBeUndefined();
				}
				expect(greekFloor(t, ...h.entry)).toBe(h.open ? 0 : undefined);
				for (const p of h.pots) expect(greekFloor(t, p.x, p.z)).toBeUndefined();
			}
			expect(t.columns.length).toBe(large ? 17 : 7);
			expect(t.vessels.length).toBe(large ? 5 : 1);
			for (const [i, c] of t.columns.entries()) {
				if (i) expect(c.x - t.columns[i - 1]!.x).toBeCloseTo(2.24, 7);
				expect(greekFloor(t, c.x, c.z)).toBeUndefined();
			}
			for (const p of t.vessels)
				expect(greekFloor(t, p.x, p.z)).toBeUndefined();
			expect(greekFloor(t, 50, 18)).toBe(0);
			expect(greekFloor(t, 50, 17.28)).toBeUndefined();
			expect(greekFloor(t, t.water.x + 3, t.water.z + 4)).toBe(0.15);
			checkRoute(t);
		}
});

function meshOf({ shape, floors, details }: ReturnType<typeof housing>) {
	const geometry = builtGeometry([{ shape, x: 0, y: 0, z: 0, turn: 0 }]);
	const material = new MeshBasicMaterial({ side: DoubleSide });
	const block = new Mesh(geometry, material);
	for (const { mesh, x, y, z } of floors) {
		const tile = new Mesh(floorGeometry(mesh), material);
		tile.position.set(x, y, z);
		block.add(tile);
	}
	const pieces = new Map<string, ReturnType<typeof carved>>();
	const joinery = details.map((d) => {
		const k = d.piece + d.colour;
		if (!pieces.has(k)) pieces.set(k, carved(d));
		return { shape: pieces.get(k)!, x: d.x, y: d.y, z: d.z, turn: d.turn };
	});
	if (joinery.length) block.add(new Mesh(builtGeometry(joinery), material));
	block.updateMatrixWorld();
	geometry.addEventListener("dispose", () => {
		for (const child of block.children)
			if (child instanceof Mesh) child.geometry.dispose();
	});
	return block;
}
test("単独の家は両側の壁を自分の屋根まで閉じ、角の店と中庭だけを連れてくる", () => {
	const t = greekTown({ roof: "tile", upperLots: { north: [3], south: [5] } });
	const before = JSON.stringify(t);
	for (const [i, h] of t.houses.entries()) {
		const one = greekHouse(t, i);
		expect(one.details.filter((d) => d.y === 0.024)).toHaveLength(
			1 + Number(h.north) + Number(!!h.shop),
		);
		expect(one.floors.some((f) => f.kind === "mosaic")).toBe(h.open);
		expect(one.props.filter((p) => p.name === "hydria")).toHaveLength(
			(h.open ? 2 : 0) + (h.shop && h.north ? 4 : 0),
		);
		const mesh = meshOf(one);
		const { x, z, wide } = h.plot;
		for (const side of [-1, 1]) {
			const ray = new Raycaster(
				new Vector3(one.front.x + side * (wide / 2 + 1), 1, z + 4.05),
				new Vector3(-side, 0, 0),
				0,
				1.25,
			);
			expect(ray.intersectObject(mesh, false).length).toBeGreaterThan(0);
			ray.ray.origin.y = (h.upper ? 5.66 : 3.12) + 0.78;
			expect(ray.intersectObject(mesh, false).length).toBeGreaterThan(0);
			ray.ray.origin.y += 1;
			expect(ray.intersectObject(mesh, false)).toHaveLength(0);
		}
		mesh.geometry.computeBoundingBox();
		const { min, max } = mesh.geometry.boundingBox!;
		expect(min.x).toBeGreaterThan(x - 0.5);
		expect(max.x).toBeLessThan(x + wide + 1.6);
		mesh.geometry.dispose();
	}
	expect(JSON.stringify(t)).toBe(before);
	expect(() => greekHouse(t, 10)).toThrow(RangeError);
});

test("実際の壁と屋根に光線を通し、十の中庭の空と出入口を確かめる", () => {
	for (const row of ["north", "south"] as const)
		for (let lot = 1; lot <= 5; lot++) {
			const t = greekTown(
				{
					openHouse: { row, lot },
					upper: lot % 2 ? "all" : "none",
					roof: lot % 2 ? "tile" : "earth",
				},
				lot,
			);
			const built = housing(t);
			const homes = meshOf(built);
			for (const { court } of t.houses) {
				for (const r of [0.1, 0.5, 0.9]) {
					const sky = new Raycaster(
						new Vector3(court.x + court.wide * r, 1, court.z + court.deep * r),
						new Vector3(0, 1, 0),
					);
					expect(sky.intersectObject(homes)).toHaveLength(0);
				}
			}
			for (let i = 1; i < t.home.path.length; i++) {
				const [x, z] = t.home.path[i - 1]!,
					[u, v] = t.home.path[i]!;
				const step = new Vector3(u - x, 0, v - z),
					len = step.length();
				step.normalize();
				for (const d of [-0.3, 0, 0.3]) {
					const ray = new Raycaster(
						new Vector3(x + d * step.z, 1.6, z - d * step.x),
						step,
						0,
						len,
					);
					expect(ray.intersectObject(homes)).toHaveLength(0);
				}
			}
			for (const p of built.props) {
				const down = new Raycaster(
					new Vector3(p.x, p.y + 0.1, p.z),
					new Vector3(0, -1, 0),
					0,
					0.11,
				);
				expect(down.intersectObject(homes)[0]?.point.y).toBeCloseTo(p.y, 4);
			}
			homes.geometry.dispose();
			homes.material.dispose();
		}
});
test("大通りから両店の横の入口に入れ、露店と戸口の道具は通り抜けない", () => {
	for (const width of [5, 9]) {
		const town = greekTown({ width }),
			goods = market(town),
			mesh = meshOf(goods);
		const { stall } = town;
		for (const h of town.houses) {
			if (!h.shop) continue;
			const z = h.shop.z + 4.93;
			for (let x = 84; x <= 86 + width / 2; x += 0.08)
				expect(greekFloor(town, x, z)).toBe(0);
			for (const off of [-0.256, 0, 0.256]) {
				const ray = new Raycaster(
					new Vector3(86 + width / 2, 1.6, z + off),
					new Vector3(-1, 0, 0),
					0,
					width / 2 + 2,
				);
				expect(ray.intersectObject(mesh)).toHaveLength(0);
			}
		}
		for (const p of town.stoops)
			expect(greekFloor(town, p.x, p.z)).toBeUndefined();
		expect(
			greekFloor(town, stall.x + stall.wide / 2, stall.z + 0.5),
		).toBeUndefined();
		expect(greekFloor(town, stall.x + stall.wide / 2, stall.z - 0.7)).toBe(0);
		expect(
			greekFloor(town, town.water.x + 4.72, town.water.z + 3.524),
		).toBeUndefined();
		expect(goods.props.some((p) => p.name === "basket")).toBe(true);
		expect(goods.props.some((p) => p.name === "hydria")).toBe(true);
		for (const p of goods.props) {
			const ray = new Raycaster(
				new Vector3(p.x, p.y + 0.1, p.z),
				new Vector3(0, -1, 0),
				0,
				0.11,
			);
			expect(ray.intersectObject(mesh)[0]?.point.y).toBeCloseTo(p.y, 4);
		}
		mesh.geometry.dispose();
		mesh.material.dispose();
	}
});
test("広場の大きさを保ち、その外の60 mに左右7軒ずつの店が連なる", () => {
	for (const width of [5, 7, 9]) {
		const t = greekTown({ width });
		const { road, shops } = t.commercial;
		expect([t.square.wide, t.square.deep]).toEqual([47, 36]);
		expect([road.wide, road.deep]).toEqual([8, 60]);
		expect(road.z).toBeGreaterThan(t.square.z + t.square.deep);
		expect(shops).toHaveLength(14);
		for (const side of [-1, 1]) {
			const row = shops.filter((p) => Math.sign(p.x - south.axis) === side);
			expect(new Set(row.map((p) => p.trade)).size).toBe(7);
			let edge = road.z;
			for (const shop of row) {
				expect(shop.z - shop.wide / 2).toBeCloseTo(edge, 6);
				expect(shop.turn).toBeCloseTo((-side * Math.PI) / 2, 7);
				expect(greekFloor(t, shop.x, shop.z)).toBeUndefined();
				expect(greekFloor(t, shop.x + side, shop.z - 2 * side)).toBe(0);
				edge += shop.wide;
			}
			expect(edge).toBeCloseTo(baths.steps, 6);
		}
		for (let x = t.square.x + 1; x < t.square.x + 46; x += 0.5)
			for (let z = 15; z <= 19; z++) expect(greekFloor(t, x, z)).toBe(0);
	}
	expect(greekTown({}, 42).commercial.shops).not.toEqual(
		greekTown().commercial.shops,
	);
});

test("全店の入口を抜けられ、商店街から浴場の三段と中央の床まで実際の高さで歩ける", () => {
	const t = greekTown();
	const street = meshOf(avenue(t)),
		goods = meshOf(merchants(t)),
		room = meshOf(bathhouse(t));
	for (const { x, z } of t.commercial.shops) {
		const side = Math.sign(x - south.axis);
		for (const off of [-0.29, 0, 0.29]) {
			const ray = new Raycaster(
				new Vector3(south.axis, 1.6, z - side * 2 + off),
				new Vector3(side, 0, 0),
				0,
				5,
			);
			expect(ray.intersectObjects([street, goods])).toHaveLength(0);
		}
	}
	for (const off of [-0.31, 0, 0.31]) {
		const ray = new Raycaster(
			new Vector3(south.axis + off, 1.6, 38.5),
			new Vector3(0, 0, 1),
			0,
			baths.z - 38.5,
		);
		expect(ray.intersectObjects([street, goods, room])).toHaveLength(0);
	}
	for (let i = 0; i <= 1470; i++) {
		const z = 38.5 + i * 0.05;
		const y = greekFloor(t, south.axis, z);
		expect(y).toBeDefined();
		if (i > 0)
			expect(
				Math.abs(y! - greekFloor(t, south.axis, z - 0.05)!),
			).toBeLessThanOrEqual(0.141);
	}
	const down = new Raycaster(new Vector3(), new Vector3(0, -1, 0), 0, 1.82);
	// Keep Heracles on the portico, away from the shop sign, the awning and the columns.
	const { place, half, depth } = t.monuments.heracles;
	const [hx, hy, hz] = place.at;
	expect(hy).toBe(baths.level);
	expect(hz - depth).toBeGreaterThan(baths.steps + 2 * baths.tread);
	for (const u of [-half, 0, half]) {
		for (const v of [-depth, 0, depth]) {
			down.ray.origin.set(hx + u, hy + 1.32, hz + v);
			expect(down.intersectObject(room)[0]?.point.y).toBeCloseTo(hy, 4);
		}
		const clear = new Raycaster(
			new Vector3(hx + u, hy + 0.03, hz),
			new Vector3(0, 1, 0),
			0,
			3,
		);
		expect(clear.intersectObjects([room, goods, street])).toHaveLength(0);
	}
	for (const z of [
		41.5, 76, 100.9, 101.2, 101.55, 101.9, 103, 105.5, 107, 110, 112,
	]) {
		down.ray.origin.set(south.axis, 1.6, z);
		expect(down.intersectObjects([street, room])[0]?.point.y).toBeCloseTo(
			greekFloor(t, south.axis, z)!,
			4,
		);
	}
	expect(t.commercial.tubs).toHaveLength(12);
	for (const { x, z } of t.commercial.tubs) {
		expect(greekFloor(t, x, z)).toBeUndefined();
		down.ray.origin.set(x + 0.078, 1.6, z);
		expect(down.intersectObject(room)[0]?.point.y).toBeCloseTo(
			baths.level + 0.332,
			4,
		);
	}
	for (const m of [street, goods, room]) {
		m.geometry.dispose();
		m.material.dispose();
	}
});

test("ドリス式の柱は基壇と梁の間に収まり、水がめは縁に立つ", () => {
	for (const bays of [6, 10, 14, 16]) {
		const t = greekTown({ agora: { bays, jars: 5 } });
		const stoa = meshOf(colonnade(t)),
			water = meshOf(fountain(t));
		for (const c of t.columns) {
			const origin = new Vector3(c.x, 1, c.z);
			const top = new Raycaster(origin, new Vector3(0, 1, 0)).intersectObject(
				stoa,
			)[0]!;
			const foot = new Raycaster(origin, new Vector3(0, -1, 0)).intersectObject(
				stoa,
			)[0]!;
			expect(foot.point.y).toBeCloseTo(c.y, 5);
			expect(top.point.y - c.y).toBeCloseTo(2.95, 5);
		}
		for (const c of t.vessels) {
			const ray = new Raycaster(
				new Vector3(c.x, c.y + 0.5, c.z),
				new Vector3(0, -1, 0),
			);
			expect(ray.intersectObject(water)[0]?.point.y).toBeCloseTo(c.y, 5);
		}
		for (const m of [stoa, water]) {
			m.geometry.dispose();
			m.material.dispose();
		}
	}
});

test("13種の実物GLBを再利用し、アテナ像・柱数・水がめ・二階を変更した区画だけを交換する", async () => {
	async function prop(name: Fitting["name"]) {
		const file = Bun.file(
			new URL(
				"../src/parts/greek-town/assets/" + name + ".glb",
				import.meta.url,
			),
		);
		expect(await faultsOfPropFile(name, await file.bytes())).toEqual([]);
		const stock = await readProp(name, await file.arrayBuffer());
		for (const d of distances) {
			stock[d].computeBoundingBox();
			const bounds = stock[d].boundingBox!;
			if (name === "spout") expect(bounds.min.z).toBeCloseTo(0, 3);
			else expect(bounds.min.y).toBeCloseTo(0, 3);
			if (name === "doric") expect(bounds.max.y).toBeCloseTo(2.95, 3);
			if (name === "hydria") expect(bounds.max.y).toBeCloseTo(0.457, 3);
			if (name === "athenaUnarmed" || name in initial.monuments) {
				// All metal, even the blade, helmet and shield. A red shield or gold spear breaks this range.
				const paint = stock[d].getAttribute("aPaint");
				let spread = 0;
				for (let i = 0; i < paint.count; i++) {
					const r = paint.getX(i),
						g = paint.getY(i),
						b = paint.getZ(i);
					spread = Math.max(spread, Math.max(r, g, b) - Math.min(r, g, b));
				}
				expect(spread).toBeLessThan(0.2);
			}
		}
		return stock;
	}
	const initial = greekTown();
	const stock = {
		athena: await prop("athena"),
		athenaUnarmed: await prop("athenaUnarmed"),
		zeus: await prop("zeus"),
		ares: await prop("ares"),
		poseidon: await prop("poseidon"),
		apollo: await prop("apollo"),
		nike: await prop("nike"),
		heracles: await prop("heracles"),
		orator: await prop("orator"),
		doric: await prop("doric"),
		hydria: await prop("hydria"),
		spout: await prop("spout"),
		basket: await prop("basket"),
	};
	const town = await createGreekTown(initial, stock);
	const house = await createGreekHouse(initial, 2, stock);
	const dwelling = house.group.children[0]!;
	expect(house.group.getObjectByName("mosaic")).toBeDefined();
	expect(house.group.getObjectByName("hydria")).toBeDefined();
	expect(house.group.getObjectByName("grove")).toBeUndefined();
	house.group.position.set(20, 3, 9);
	house.group.rotation.y = Math.PI / 2;
	expect(
		dwelling
			.localToWorld(new Vector3(43, 0, 0))
			.distanceTo(house.group.position),
	).toBeLessThan(1e-6);
	expect(dwelling.localToWorld(new Vector3(43, 0, -1)).x).toBeCloseTo(21);
	house.dispose();
	expect(house.group.children).toHaveLength(0);
	const get = (name: string) => town.group.getObjectByName(name)!;
	const homes = get("houses"),
		street = get("avenue"),
		bathsRoom = get("baths"),
		oven = (get("baker/wood") as InstancedMesh).geometry,
		goods = get("market"),
		water = get("water"),
		stoa = get("stoa");
	const trees = get("grove");
	expect(trees.children).toHaveLength(6);
	const olive = trees.getObjectByName("olive-wood") as InstancedMesh;
	expect(olive.count).toBeGreaterThan(0);
	for (const name of ["olive", "cypress", "laurel"]) {
		const leaves = trees.getObjectByName(name + "-leaves") as InstancedMesh;
		const trunk = trees.getObjectByName(name + "-wood") as InstancedMesh;
		expect(leaves.count).toBeGreaterThan(0);
		expect(leaves.instanceMatrix.array).toEqual(trunk.instanceMatrix.array);
	}
	for (const mesh of trees.children) {
		expect(mesh).toBeInstanceOf(InstancedMesh);
		expect((mesh as InstancedMesh).geometry.index!.count).toBeGreaterThan(1000);
	}
	for (const name of ["agora", "street", "mosaic", "clay", "portico"]) {
		const floor = get(name) as Mesh;
		expect(floor.geometry.getAttribute("floorOn").itemSize).toBe(4);
	}
	const civic = get("civic");
	const athena = get("athena");
	const orator = get("orator");
	for (const name of [
		"athena",
		"zeus",
		"ares",
		"poseidon",
		"apollo",
		"nike",
		"heracles",
		"orator",
	] as const) {
		const [x, y, z] = initial.monuments[name].place.at;
		const levels = get(name);
		expect(levels.position.x).toBe(x);
		expect(levels.position.z).toBe(z);
		expect(levels.position.y).toBeGreaterThan(y);
		expect(levels.children).toHaveLength(3);
		for (const [i, distance] of distances.entries()) {
			const cast = levels.children[i] as InstancedMesh;
			expect(cast.count).toBe(1);
			expect(cast.geometry).toBe(stock[name][distance]);
		}
	}
	const temple = get("temple-columns");
	const unarmed = greekTown({ athena: "unarmed" });
	expect(unarmed.monuments.athena.place).toEqual(
		initial.monuments.athena.place,
	);
	expect(unarmed.monuments.athena.model).toBe("athenaUnarmed");
	const armedHeight = stock.athena.near.boundingBox!.max.y;
	expect(armedHeight).toBeGreaterThan(
		stock.athenaUnarmed.near.boundingBox!.max.y + 0.9,
	);
	for (const plan of [unarmed, initial]) {
		town.update(plan);
		const name = plan.monuments.athena.model;
		expect(get(name)).toBe(athena);
		expect(get("temple-columns")).toBe(temple);
		expect(get("houses")).toBe(homes);
		expect(
			town.group.getObjectByName(
				name === "athena" ? "athenaUnarmed" : "athena",
			),
		).toBeUndefined();
		for (const [i, d] of distances.entries()) {
			const mesh = athena.children[i] as InstancedMesh;
			expect(mesh.geometry).toBe(stock[name][d]);
			mesh.computeBoundingSphere();
			expect(mesh.boundingSphere!.radius).toBeCloseTo(
				stock[name][d].boundingSphere!.radius,
				4,
			);
		}
	}
	expect((temple.children[0] as InstancedMesh).count).toBe(34);
	expect((temple.children[0] as InstancedMesh).geometry).toBe(stock.doric.near);
	const doors = (get("door/red") as InstancedMesh).geometry;
	const checkColumns = (count: number) => {
		const levels = get("doric").children;
		expect(levels).toHaveLength(3);
		for (const [i, l] of levels.entries()) {
			expect(l).toBeInstanceOf(InstancedMesh);
			expect((l as InstancedMesh).count).toBe(count);
			expect((l as InstancedMesh).geometry).toBe(stock.doric[distances[i]!]);
		}
	};
	checkColumns(11);
	let released = 0;
	stock.doric.near.addEventListener("dispose", () => released++);
	town.update(greekTown({ agora: { bays: 14 } }));
	expect(get("stoa")).not.toBe(stoa);
	checkColumns(15);
	expect(get("civic")).toBe(civic);
	expect(get("athena")).toBe(athena);
	expect(get("orator").position.x - orator.position.x).toBeCloseTo(4 * 2.24, 6);
	expect(get("houses")).toBe(homes);
	expect(get("water")).toBe(water);
	const expanded = get("stoa");
	town.update(greekTown({ agora: { bays: 14, jars: 5 } }));
	expect(get("water")).not.toBe(water);
	expect(get("market")).toBe(goods);
	expect(get("stoa")).toBe(expanded);
	expect(get("houses")).toBe(homes);
	town.update(
		greekTown({ agora: { bays: 14, jars: 5 }, upperLots: { north: [1] } }),
	);
	expect(get("houses")).not.toBe(homes);
	expect((get("door/red") as InstancedMesh).geometry).toBe(doors);
	expect(get("grove")).toBe(trees);
	expect(get("temple-columns")).toBe(temple);
	const rocks = get("limestone");
	expect((rocks as Mesh).geometry.getAttribute("aRock").itemSize).toBe(4);
	town.update(greekTown({}, 72));
	expect(get("avenue")).toBe(street);
	expect(get("baths")).toBe(bathsRoom);
	expect((get("baker/wood") as InstancedMesh).geometry).toBe(oven);
	expect(get("market")).toBe(goods);
	const apron = (get("basin/blue") as InstancedMesh).geometry;
	const narrow = greekTown({ width: 5 });
	town.update(narrow);
	expect(get("poseidon").position.x).toBe(
		narrow.monuments.poseidon.place.at[0],
	);
	expect(get("athena")).toBe(athena);
	expect(get("market")).not.toBe(goods);
	expect((get("basin/blue") as InstancedMesh).geometry).toBe(apron);
	expect(get("limestone")).toBe(rocks);
	expect(get("temple-columns")).toBe(temple);
	expect(get("grove")).toBe(trees);
	// Equal street widths must still change the planting in a standalone town.
	town.update(greekTown({ polis: "sparta", width: 5 }));
	expect(get("grove")).toBe(trees);
	expect((get("willow-leaves") as InstancedMesh).count).toBeGreaterThan(0);
	expect((get("olive-wood") as InstancedMesh).geometry).toBe(olive.geometry);
	town.update(initial);
	expect(get("willow-leaves")).toBeUndefined();
	expect((get("olive-wood") as InstancedMesh).instanceMatrix.array).toEqual(
		olive.instanceMatrix.array,
	);
	town.dispose();
	expect(town.group.children).toHaveLength(0);
	expect(released).toBe(0);
	const { place, plan } = await createGreekStage(
		initial,
		{ number: 1, scene: "landmark" },
		stock,
	);
	const block = () => place.group.getObjectByName("district-1")!;
	const part = block();
	const grove = place.group.getObjectByName("grove")!;
	const cityOlive = grove.getObjectByName("olive-leaves") as InstancedMesh;
	const streetOlive = part.getObjectByName("olive-leaves") as InstancedMesh;
	expect(streetOlive.geometry).toBe(cityOlive.geometry);
	expect(streetOlive.material).toBe(cityOlive.material);
	let discarded = 0;
	cityOlive.geometry.addEventListener("dispose", () => discarded++);
	const surface = part.children[0] as Mesh;
	let dropped = 0;
	surface.geometry.addEventListener("dispose", () => dropped++);
	const [x, , z] = plan.entry;
	place.focus(x + 9, z);
	expect(block()).toBe(part);
	for (const n of [-1, -2005, 41410, -7183924, 3, 1]) {
		const where = startOf(n) + 32;
		const { count, origin } = place.focus(where, z);
		expect(count).toBeLessThanOrEqual(9);
		expect(place.group.children.length).toBe(count + 2);
		expect(Math.abs(where - origin)).toBeLessThanOrEqual(320);
		expect(
			place.group.getObjectByName("district-" + n)!.position.x + origin,
		).toBe(startOf(n));
	}
	expect(dropped).toBe(1);
	expect(block()).not.toBe(part);
	expect(
		(block().children[0] as Mesh).geometry.getAttribute("position").array,
	).toEqual(surface.geometry.getAttribute("position").array);
	expect(discarded).toBe(0);
	place.dispose();
	expect(discarded).toBe(1);
	expect(place.group.children).toHaveLength(0);
	expect(released).toBe(0);
	for (const props of Object.values(stock))
		for (const d of distances) props[d].dispose();
	expect(released).toBe(1);
});

test("神殿の四周の34本が段と梁に接し、共通の床を用途に合わせて敷く", () => {
	const t = greekTown();
	const outside = landscape(t),
		temple = meshOf(outside);
	const columns = outside.props.filter((c) => c.name === "doric");
	expect(columns).toHaveLength(34);
	for (const c of columns) {
		expect(greekFloor(t, c.x, c.z)).toBeUndefined();
		const middle = new Vector3(c.x, c.y + 2, c.z);
		const foot = new Raycaster(middle, new Vector3(0, -1, 0)).intersectObject(
			temple,
		)[0]!;
		const top = new Raycaster(middle, new Vector3(0, 1, 0)).intersectObject(
			temple,
		)[0]!;
		expect(foot.point.y).toBeCloseTo(c.y, 4);
		expect(top.point.y - c.y).toBeCloseTo(c.scale! * 2.95, 4);
	}
	temple.geometry.dispose();
	temple.material.dispose();
	for (const { x, z } of t.gardens) expect(greekFloor(t, x, z)).toBeUndefined();
	const town = paving(t).floors;
	expect(town.filter((f) => f.skin.laid?.by === "points")).toHaveLength(5);
	expect(town.find((f) => f.kind === "agora")?.skin.laid?.by).toBe("mixed");
	const floor = housing(t).floors.find((f) => f.kind === "mosaic")!;
	expect(floor.skin.laid?.by).toBe("rows");
	expect(new Set(floor.skin.plan!.cells).size).toBe(5);
	expect(floor.skin.size).toEqual([t.home.court.wide, t.home.court.deep]);
});

test("大通りから神殿まで両方向に歩け、階段の外や内陣には入れない", () => {
	const { axis, level, floor, centre, width } = ascent;
	for (const road of [5, 7, 9]) {
		const town = greekTown({ width: road });
		const path = town.approach;
		for (const route of [path, path.toReversed()]) {
			let prev = greekFloor(town, ...route[0]!)!;
			for (let i = 1; i < route.length; i++) {
				const [x, z] = route[i - 1]!,
					[a, b] = route[i]!;
				const count = Math.ceil(Math.hypot(a - x, b - z) * 20);
				for (let j = 1; j <= count; j++) {
					const y = greekFloor(
						town,
						x + ((a - x) * j) / count,
						z + ((b - z) * j) / count,
					);
					if (y === undefined || Math.abs(y - prev) > 0.15)
						throw new Error(
							"approach " + road + " segment " + i + " sample " + j,
						);
					prev = y;
				}
			}
			expect(prev).toBeCloseTo(route === path ? level + floor : 0, 6);
		}
		for (const s of [-1, 1]) {
			expect(greekFloor(town, axis + (s * width) / 2, -40)).toBeUndefined();
			expect(
				greekFloor(town, axis + s * (width / 2 - 0.45), -40),
			).toBeGreaterThan(0);
		}
		expect(greekFloor(town, centre.at[0], centre.at[2])).toBeUndefined();
		expect(greekFloor(town, ascent.west, centre.at[2])).toBeUndefined();
	}
});

test("丘の実形状で144段と踊り場、基壇9段の高さが足元と一致する", () => {
	const town = greekTown();
	const mesh = meshOf(landscape(town));
	const {
		axis,
		flights,
		count,
		run,
		start,
		tread,
		rise,
		rest,
		level,
		lip,
		length,
		steps,
		floor,
		depth,
		centre,
	} = ascent;
	const down = new Raycaster(new Vector3(), new Vector3(0, -1, 0), 0, 2.01);
	function check(x: number, z: number, height: number) {
		down.ray.origin.set(x, height + 2, z);
		expect(greekFloor(town, x, z)).toBeCloseTo(height, 5);
		expect(down.intersectObject(mesh)[0]?.point.y).toBeCloseTo(height, 4);
	}
	for (let i = 0; i < flights; i++) {
		const z = start - i * run;
		for (let j = 0; j < count; j++)
			check(axis, z - (j + 0.5) * tread, (i * count + j + 1) * rise);
		if (i < flights - 1)
			check(axis, z - run + rest / 2, (i + 1) * count * rise);
	}
	for (let i = 0; i < steps; i++) {
		const d = length + lip + (steps - i - 1.5) * depth;
		check(
			centre.at[0] + d * centre.z[0],
			centre.at[2] + d * centre.z[2],
			level + ((i + 1) * floor) / steps,
		);
	}
	mesh.geometry.dispose();
	mesh.material.dispose();
});

test("北の街路から劇場の最上段と民会場の演壇へ歩いて往復できる", () => {
	for (const width of [5, 7, 9]) {
		const town = greekTown({ width });
		const { theatre, assembly } = town;
		for (const site of [theatre, assembly]) {
			const path = site.path;
			const top =
				site === theatre
					? theatre.rows * theatre.tiers * theatre.rise
					: assembly.steps * assembly.lift;
			expect(greekFloor(town, ...path.at(-1)!)).toBeCloseTo(top, 5);
			for (const route of [path, path.toReversed()]) {
				let y = greekFloor(town, ...route[0]!)!;
				for (let i = 1; i < route.length; i++) {
					const [x, z] = route[i - 1]!,
						[a, b] = route[i]!;
					const n = Math.ceil(Math.hypot(a - x, b - z) * 20);
					for (let j = 1; j <= n; j++) {
						const next = greekFloor(
							town,
							x + ((a - x) * j) / n,
							z + ((b - z) * j) / n,
						);
						if (next === undefined || Math.abs(next - y) > 0.171)
							throw new Error("段差 " + [x, z, a, b, j, n, y, next]);
						y = next;
					}
				}
			}
		}
	}
});

test("劇場の放射状の階段、舞台、民会場の斜面と演壇で、歩く高さが実際の床に合う", () => {
	const t = greekTown();
	const mesh = meshOf(civicBuildings());
	const down = new Raycaster(new Vector3(), new Vector3(0, -1, 0), 0, 2.5);
	function check(x: number, z: number, y: number) {
		down.ray.origin.set(x, y + 2, z);
		expect(greekFloor(t, x, z)).toBeCloseTo(y, 5);
		expect(down.intersectObject(mesh)[0]?.point.y).toBeCloseTo(y, 4);
	}
	const a = t.assembly,
		b = t.theatre;
	for (const site of [a, b]) check(site.gate, -14, 0);
	for (const sign of [-1, 1]) {
		expect(greekFloor(t, a.x + sign * a.bench, a.z - 1.6)).toBeUndefined();
		expect(greekFloor(t, a.x + sign * a.marker, a.z + 0.61)).toBeUndefined();
	}
	check(b.x, b.z, 0.012);
	for (let i = 0; i < a.steps; i++)
		check(a.x, a.z - (a.steps - i - 0.5) * a.depth, (i + 1) * a.lift);
	check(a.x, a.z + 0.39, a.steps * a.lift);
	check(a.x, a.z - 15, (15 - a.flat) * a.grade);
	for (let i = 0; i < b.steps; i++)
		check(b.x, b.z + b.stage - (b.steps - i - 0.5) * b.depth, (i + 1) * b.lift);
	check(b.x, b.z + b.stage + 1, b.steps * b.lift);
	for (let k = 1 - b.sectors / 2; k < b.sectors / 2; k++) {
		const theta = (k * Math.PI) / b.sectors;
		for (let tier = 0; tier < b.tiers; tier++) {
			const r = b.inner + tier * (b.rows * b.tread + b.landing);
			for (let j = 0; j < b.rows * 2; j++) {
				const d = r + ((j + 0.5) * b.tread) / 2;
				check(
					b.x + d * Math.sin(theta),
					b.z - d * Math.cos(theta),
					(tier * b.rows + (j + 1) / 2) * b.rise,
				);
			}
			const d = r + b.rows * b.tread + b.landing / 2;
			check(
				b.x + d * Math.sin(theta + 0.148),
				b.z - d * Math.cos(theta + 0.148),
				(tier + 1) * b.rows * b.rise,
			);
		}
	}
	expect(greekFloor(t, b.x + 3, b.z - 10)).toBeUndefined();
	mesh.geometry.dispose();
	mesh.material.dispose();
});

test("柱廊を伸び縮みさせても彫像は端に寄り、アゴラの中央と参道を塞がない", () => {
	for (const width of [5, 9])
		for (const bays of [6, 10, 16]) {
			const t = greekTown({ width, agora: { bays } });
			const { orator, altar, athena } = t.monuments;
			for (const m of Object.values(t.monuments)) {
				const [x, , z] = m.place.at;
				expect(greekFloor(t, x, z)).toBeUndefined();
			}
			expect(orator.place.at[0] - 1.3).toBeGreaterThan(t.stoa.x + t.stoa.wide);
			expect(orator.place.at[0] + 1.3).toBeLessThan(t.square.x + t.square.wide);
			for (let u = 8; u <= 39; u++)
				for (let z = 11; z <= 27; z++)
					expect(greekFloor(t, t.square.x + u, z)).toBe(0);
			expect(greekFloor(t, 86.28, -77.94)).toBeCloseTo(ascent.level, 5);
			for (const site of [altar, athena])
				expect(site.place.at[0] + site.half + 0.5).toBeLessThan(
					ascent.axis - ascent.width / 2,
				);
		}
});
