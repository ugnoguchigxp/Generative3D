import { expect, test } from "bun:test";
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from "three";
import {
	americasTown,
	americasFloor,
	controls,
	faceOf,
	level,
	type Site,
	type Options,
	type Town,
} from "../src/algorithms/americas-town";
import {
	groundWear,
	extent,
	resolution,
	left,
	top,
} from "../src/algorithms/americas-town/wear";
import { terrain } from "../src/algorithms/americas-town/land";
import { americasHouse, homes } from "../src/algorithms/americas-town/build";
import {
	createAmericasHouse,
	createAmericasTown,
} from "../src/parts/americas-town/three";
import { readProp, distances } from "../src/parts/models/read";
import { builtGeometry } from "../src/parts/grounds/shape";
import { faultsOfPropFile } from "../scripts/models/check";
import { aloneOf } from "./alone";

const sites = Object.keys(controls) as Site[];
test("指定と種から、描画環境なしで同じ地割を再現する", async () => {
	const alone =
		await aloneOf<typeof import("../src/algorithms/americas-town")>(
			"americas-town",
		);
	for (const site of sites) {
		const t = americasTown({ site }, 74);
		expect(JSON.stringify(alone.americasTown(t.values, t.seed))).toBe(
			JSON.stringify(t),
		);
		expect(americasTown({ site }, 75).trees).not.toEqual(t.trees);
	}
	for (const bad of [
		{},
		{ site: "invalid" },
		{ site: "ceren", lane: 3 },
		{ site: "mexica", canal: NaN },
		{ site: "mexica", bedWidth: 1.95 },
		{ site: "ollantaytambo", grade: 0.025 },
	])
		expect(() => americasTown(bad as Options)).toThrow(RangeError);
	expect(() => americasTown({ site: "mexica" }, 0.1)).toThrow(RangeError);
});

function* ends(site: Site) {
	yield { site } as Options;
	const values = Object.entries(controls[site]);
	for (let mask = 0; mask < 2 ** values.length; mask++) {
		const params = values.map(([key, range], i) => [
			key,
			mask & (1 << i) ? range.least : range.most,
		]);
		yield { site, ...Object.fromEntries(params) } as Options;
	}
}
test("中庭の途中の棟も同じ草葺きと道具を保ち、単独で背面まで閉じる", () => {
	for (const site of sites) {
		const t = americasTown({ site }, 41);
		const c = t.courts[0]!;
		const before = JSON.stringify(t);
		const all = homes(t, c);
		let cursor = 0;
		for (const [i, wing] of c.wings.entries()) {
			const one = americasHouse(t, 0, i);
			const end = cursor + one.thatch.position.length;
			expect(one.thatch.position).toEqual(
				all.thatch.position.slice(cursor, end),
			);
			cursor = end;
			const house = createAmericasHouse(t, 0, i);
			const part = house.group.children[0]!;
			expect(part.children.length).toBe(one.thatch.index.length ? 2 : 1);
			const { depth, at } = faceOf(wing);
			const [x, z] = at(0, 0);
			expect(part.localToWorld(new Vector3(x, c.y, z)).length()).toBeLessThan(
				1e-6,
			);
			expect(part.localToWorld(new Vector3(wing.x, c.y, wing.z)).z).toBeCloseTo(
				-depth / 2,
			);
			house.group.updateMatrixWorld();
			const back = new Raycaster(
				new Vector3(0, 1, -depth - 1),
				new Vector3(0, 0, 1),
				0,
				1.1,
			);
			expect(back.intersectObject(house.group).length).toBeGreaterThan(0);
			house.dispose();
		}
		expect(cursor).toBe(all.thatch.position.length);
		expect(JSON.stringify(t)).toBe(before);
		expect(() => americasHouse(t, 0, c.wings.length)).toThrow(RangeError);
		expect(() => americasHouse(t, -1, 0)).toThrow(RangeError);
	}
});

test("棟ごとの仕事が分かれ、軒下の道具を避けてもすべての戸口に幅が残る", () => {
	const occupations = new Set<string>();
	for (const site of sites)
		for (const values of ends(site))
			for (const seed of [0, 41, 88]) {
				const t = americasTown(values, seed);
				for (const c of t.courts) {
					const uses = c.wings.map((w) => w.use);
					expect(new Set(uses).size).toBe(c.wings.length);
					expect(uses).toContain("home");
					expect(uses).toContain("kitchen");
					for (const w of c.wings) {
						occupations.add(w.use);
						const face = faceOf(w);
						const kinds = w.fittings.map((f) => f.kind);
						if (w.use === "fishing") {
							expect(site).toBe("mexica");
							expect(kinds).toContain("net");
							expect(kinds).toContain("paddles");
						}
						if (w.use === "weaving") {
							expect(site).toBe("ollantaytambo");
							expect(kinds).toContain("loom");
							expect(kinds).toContain("yarn");
						}
						for (const f of w.fittings) {
							expect(Math.abs(f.x) + f.width / 2).toBeLessThanOrEqual(
								face.width / 2,
							);
							for (const door of face.doors)
								expect(Math.abs(f.x - door) - f.width / 2).toBeGreaterThan(
									0.54,
								);
							const [x, z] = face.at(f.x, f.depth / 2);
							expect(
								t.solid.some(
									(r) =>
										r.x === x &&
										r.z === z &&
										r.w === (face.cos ? f.width : f.depth) &&
										r.d === (face.cos ? f.depth : f.width),
								),
							).toBe(true);
						}
					}
				}
			}
	expect([...occupations].sort()).toEqual([
		"fishing",
		"harvest",
		"home",
		"kitchen",
		"store",
		"weaving",
	]);
});
test("足元の陰、踏み跡、水際は地割とともに移り、前の町の跡を残さない", () => {
	const town = americasTown({ site: "mexica" });
	const marks = groundWear(town);
	const at = (x: number, z: number, channel: number) => {
		const col = Math.floor(((x - left) * resolution) / extent),
			row = Math.floor(((z - top) * resolution) / extent);
		return marks[4 * (row * resolution + col) + channel]!;
	};
	const c = town.courts[2]!,
		north = c.wings[0]!;
	expect(at(north.x, north.z, 0)).toBe(255);
	expect(at(c.x, c.z, 0)).toBe(0);
	expect(at(c.x, c.z, 1)).toBeGreaterThan(230);
	expect(at(7, 20.97, 2)).toBeGreaterThan(230);
	const maya = americasTown({ site: "ceren" });
	groundWear(maya, marks);
	expect(at(7, 20.97, 2)).toBe(0);
	expect(at(0, 12, 1)).toBeGreaterThan(at(0.81, 12, 1));
	expect(marks).toEqual(groundWear(maya));
});
function checkWay(t: Town, path: Town["route"]) {
	let last: number | undefined;
	for (let i = 1; i < path.length; i++) {
		const [x, z] = path[i - 1]!,
			[u, v] = path[i]!;
		const n = Math.ceil(Math.hypot(u - x, v - z) / 0.06);
		for (let j = 0; j <= n; j++) {
			const a = x + ((u - x) * j) / n,
				b = z + ((v - z) * j) / n;
			const h = americasFloor(t, a, b);
			if (
				h === undefined ||
				!Number.isFinite(h) ||
				(last !== undefined && Math.abs(last - h) > 0.161)
			)
				throw Error(
					JSON.stringify({
						values: t.values,
						seed: t.seed,
						path,
						a,
						b,
						h,
						last,
					}),
				);
			last = h;
		}
	}
}
test("既定値と寸法の上下限、種0〜99の散歩経路と全戸への枝道に途切れがない", () => {
	let count = 0;
	for (const site of sites)
		for (const values of ends(site))
			for (let seed = 0; seed < 100; seed++) {
				const t = americasTown(values, seed);
				checkWay(t, t.route);
				for (const c of t.courts) {
					checkWay(t, c.path);
					for (const w of c.wings)
						if (americasFloor(t, w.x, w.z) !== undefined)
							throw Error(JSON.stringify({ values, seed, w }));
					for (const a of c.wings)
						for (const b of c.wings) {
							if (a === b) continue;
							const gap = Math.max(
								Math.abs(a.x - b.x) - (a.w + b.w) / 2,
								Math.abs(a.z - b.z) - (a.d + b.d) / 2,
							);
							const over =
								t.values.site === "ceren"
									? t.values.eave
									: t.values.site === "mexica"
										? 0.36
										: 0.3;
							if (gap <= 2 * over)
								throw Error(
									JSON.stringify({ values, seed, court: c.id, a, b, gap }),
								);
						}
				}
				count++;
			}
	expect(count).toBe(1900);
}, 20000);
test("各地域の道、戸口、軒、畑と小物はそれぞれの面につながる", () => {
	const maya = americasTown({ site: "ceren" });
	expect(maya.courts).toHaveLength(6);
	expect(
		maya.courts.flatMap((c) => c.wings.filter((w) => w.roof === "round")),
	).toHaveLength(1);
	expect(americasFloor(maya, 1.18, 5)).toBeUndefined();
	expect(americasFloor(maya, 1.18, maya.courts[3]!.z)).toBeCloseTo(0.232);
	expect(maya.props.every((p) => p.y === 0)).toBe(true);
	const basin = americasTown({ site: "mexica" });
	expect(basin.fields).toHaveLength(9);
	expect(basin.courts).toHaveLength(4);
	const canoe = basin.props.find((p) => p.name === "acalli")!;
	expect(canoe.y).toBe(-0.14);
	expect(canoe.z - 0.305).toBeGreaterThan(21.2);
	expect(americasFloor(basin, 0, 18)).toBeCloseTo(0.83);
	expect(americasFloor(basin, 0, 12)).toBeUndefined();
	expect(americasFloor(basin, -12, 19.35)).toBeUndefined();
	for (let j = 0; j < 4; j++)
		expect(americasFloor(basin, -12, 18.06 + 0.32 * j)).toBeCloseTo(
			0.64 - 0.16 * j,
		);
	for (const opt of ends("mexica")) {
		const t = americasTown(opt),
			v = t.values;
		if (v.site !== "mexica") throw Error(v.site);
		expect(t.courts).toEqual(basin.courts);
		expect(t.props).toEqual(basin.props);
		expect(t.fields.length).toBe(
			Math.floor((60 + v.ditch) / (v.bedWidth + v.ditch)),
		);
		for (const [i, f] of t.fields.entries()) {
			expect(Math.abs(f.x) + f.w / 2).toBeLessThanOrEqual(30);
			expect(f.z - f.d / 2).toBe(22 + v.canal);
			expect(f.z + f.d / 2).toBeLessThanOrEqual(59);
			if (i) expect(f.x - t.fields[i - 1]!.x - f.w).toBeCloseTo(v.ditch);
		}
	}
	const inca = americasTown({ site: "ollantaytambo" });
	expect(inca.courts).toHaveLength(4);
	for (const c of inca.courts) {
		expect(c.wings).toHaveLength(4);
		expect(c.y).toBe(level(c.entry[1], 0.01));
		expect(americasFloor(inca, 1.42, c.entry[1])).toBe(c.y);
		expect(americasFloor(inca, 1.42, c.entry[1] + 0.34)).toBeUndefined();
		expect(
			inca.props.filter(
				(p) =>
					Math.abs(p.x - c.x) < 6 &&
					Math.abs(p.z - c.z) < 5 &&
					p.y === c.y - 0.083,
			),
		).toHaveLength(3);
	}
});
test("道と庭の交点の真下に床があり、門は肩幅60cm、高さ1.9mの人が通れる", () => {
	const mat = new MeshBasicMaterial({ side: DoubleSide }),
		down = new Vector3(0, -1, 0);
	for (const site of sites) {
		const t = americasTown({ site });
		const ground = new Mesh(
			builtGeometry([{ shape: terrain(t).shape, x: 0, y: 0, z: 0, turn: 0 }]),
			mat,
		);
		const probe = (x: number, z: number) => {
			const y = americasFloor(t, x, z)!;
			const hit = new Raycaster(
				new Vector3(x, y + 1.9, z),
				down,
				0,
				2,
			).intersectObject(ground)[0];
			if (!hit || Math.abs(hit.point.y - y) > 0.04)
				throw Error(JSON.stringify({ site, x, z, y, hit: hit?.point.y }));
		};
		for (const [x, z] of t.route) probe(x, z);
		for (const c of t.courts) {
			for (const [x, z] of c.path) probe(x, z);
			if (site === "ollantaytambo") {
				const dir = new Vector3(Math.sign(c.x), 0, 0);
				const cast = (dz: number) =>
					new Raycaster(
						new Vector3(0, c.y + 1.9, c.entry[1] + dz),
						dir,
						0,
						2.4,
					).intersectObject(ground);
				for (const side of [-1, 1]) {
					expect(cast(0.3 * side)).toHaveLength(0);
					expect(cast(0.62 * side).length).toBeGreaterThan(0);
				}
			}
		}
		// The jar tip is buried, the canoe draws water, and the basket and mill sit on the yard.
		for (const item of t.props) {
			const { x, y, z, name } = item;
			const under = (u: number, v: number) =>
				new Raycaster(
					new Vector3(u, y + 0.4, v),
					down,
					0,
					0.65,
				).intersectObject(ground)[0];
			if (name === "acalli") {
				for (const offset of [-2.5, 0, 2.5])
					for (const side of [-0.305, 0.305])
						expect(under(x + offset, z + side)).toBeUndefined();
			} else {
				const height = under(x, z)?.point.y;
				expect(height).toBeDefined();
				expect(
					Math.abs(height! - y - (name === "urpu" ? 0.083 : 0)),
				).toBeLessThan(0.01);
			}
		}
		ground.geometry.dispose();
		for (const c of t.courts)
			for (const b of Object.values(homes(t, c))) {
				expect(b.position.every(Number.isFinite)).toBe(true);
				expect(b.normal.every(Number.isFinite)).toBe(true);
				expect(b.index.every((i) => i >= 0 && i < b.position.length / 3)).toBe(
					true,
				);
			}
	}
	mat.dispose();
}, 20000);

test("4点のGLBを検査し、水路の変更では住宅を残す。外から借りた形を解放しない", async () => {
	async function load(name: Town["props"][number]["name"]) {
		const file = Bun.file(
			new URL(
				"../src/parts/americas-town/assets/" + name + ".glb",
				import.meta.url,
			),
		);
		expect(await faultsOfPropFile(name, await file.bytes())).toEqual([]);
		const prop = await readProp(name, await file.arrayBuffer());
		for (const d of distances) {
			prop[d].computeBoundingBox();
			const { min, max } = prop[d].boundingBox!;
			expect(Math.abs(min.y)).toBeLessThan(0.006);
			if (name === "acalli") {
				expect(max.z - min.z).toBeCloseTo(5, 3);
				expect(max.x - min.x).toBeCloseTo(0.61, 2);
			}
			if (name === "urpu") expect(max.y).toBeCloseTo(0.65, 3);
		}
		return prop;
	}
	const models = {
		metate: await load("metate"),
		maizeBasket: await load("maizeBasket"),
		acalli: await load("acalli"),
		urpu: await load("urpu"),
	};
	let released = 0;
	models.acalli.near.addEventListener("dispose", () => released++);
	const town = await createAmericasTown(
		americasTown({ site: "mexica" }),
		models,
	);
	const get = (name: string) => town.group.getObjectByName(name)!;
	const house = get("house0"),
		land = get("ground");
	let removed = 0;
	(land.children[0] as Mesh).geometry.addEventListener(
		"dispose",
		() => removed++,
	);
	expect(town.water).toBeDefined();
	const n = town.group.children.length;
	town.showProps(false);
	town.update(americasTown({ site: "mexica", canal: 7 }));
	expect(get("house0")).toBe(house);
	expect(get("ground")).not.toBe(land);
	expect(removed).toBe(1);
	expect(get("goods").visible).toBe(false);
	town.update(americasTown({ site: "ceren" }));
	expect(town.water).toBeUndefined();
	expect(get("house0")).not.toBe(house);
	town.update(americasTown({ site: "mexica" }));
	expect(town.group.children.length).toBe(n);
	town.dispose();
	expect(town.group.children).toHaveLength(0);
	expect(released).toBe(0);
	for (const prop of Object.values(models))
		for (const d of distances) prop[d].dispose();
	expect(released).toBe(1);
}, 20000);
