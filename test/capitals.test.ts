import { expect, test } from "bun:test";
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from "three";
import {
	advance,
	capital,
	cities,
	deck,
	floor,
	restoreCapital,
	span,
	type Capital,
} from "../src/algorithms/grounds/capitals";
import {
	capitalHouse,
	district,
} from "../src/algorithms/grounds/capitals/site";
import { streetBlock } from "../src/algorithms/grounds/capitals/street";
import { bridge } from "../src/algorithms/grounds/capitals/canal";
import { Kit, type Section } from "../src/algorithms/grounds/han-market/kit";
import { builtGeometry } from "../src/parts/grounds/shape";

test("五都と散歩道から商家、路地の家、幕舎、屋敷をそれぞれ取り出す", () => {
	const kinds = new Set<string>();
	for (const city of cities) {
		const p = capital({ city });
		for (const block of [district(p), streetBlock(p, 1), streetBlock(p, 7)]) {
			for (const [i, h] of block.houses.entries()) {
				const one = capitalHouse(block, i);
				expect(one.front).toEqual(h.front);
				if (h.kind === "shop") {
					const [, counter, sign, plant] = one.all;
					expect(counter!.key).toStartWith("counter/");
					expect(sign!.key).toBe(counter!.key.replace("counter/", "sign/"));
					if (plant) expect(plant.key).toBe("greenery");
				} else expect(one.all).toHaveLength(1);
				if (kinds.has(h.kind)) continue;
				kinds.add(h.kind);
				const body = one.all[0]!;
				const origin = block.all.find(
					(part) =>
						part.x === body.x &&
						part.z === body.z &&
						part.key === body.key.replace("/detached", ""),
				)!;
				const full = origin.build(),
					single = body.build();
				expect(single.props).toEqual(full.props);
				if (h.kind === "shop" || h.kind === "lane")
					expect(single.shape.index.length).toBeGreaterThan(
						full.shape.index.length,
					);
				else expect(single.shape.index.length).toBe(full.shape.index.length);
			}
			expect(() => capitalHouse(block, block.houses.length)).toThrow(
				RangeError,
			);
		}
	}
	expect([...kinds].sort()).toEqual(["court", "ger", "lane", "shop"]);
});
test("五都を保存・復元し、種で建物の配置が変わる。範囲外の値を読まない", () => {
	for (const city of cities) {
		const p = capital({ city }, -72);
		const restored = restoreCapital(JSON.parse(JSON.stringify(p)));
		expect(p).toEqual(restored);
		const arrangement = (plan: Capital) =>
			district(plan).all.map(({ key, x, z, turn }) => [key, x, z, turn]);
		expect(arrangement(p)).toEqual(arrangement(restored));
		expect(arrangement(p)).not.toEqual(arrangement(capital({ city }, 73)));
	}
	const plan = capital();
	for (const wrong of [
		{ version: 2 },
		{ seed: 1.2 },
		{ values: {} },
		{ values: { city: "qing", street: 10 } },
		{ values: { city: "dadu", street: 8 } },
		{ values: { city: "nanjing", street: 14 } },
		{ values: { city: "kaifeng", street: 9.5 } },
	])
		expect(() => restoreCapital({ ...plan, ...wrong })).toThrow(RangeError);
});

test("全幅で地上の視点に立てる。入城から終点まで10 cmごとに地面が続き、城壁や川に抜けない", () => {
	for (const city of cities)
		for (let street = 9; street <= 13; street++) {
			const p = capital({ city, street });
			for (const [name, [x, y, z]] of Object.entries(p.views)) {
				if (name === "全景" || name === "城楼俯瞰") continue;
				expect(floor(p, x, z)).toBeCloseTo(y - 1.65, 5);
			}
			let height = 0;
			for (let j = 1; j < p.tour.length; j++) {
				const [a, b] = p.tour[j - 1]!,
					[c, d] = p.tour[j]!;
				const n = Math.ceil(10 * Math.hypot(c - a, d - b));
				for (let i = 0; i <= n; i++) {
					const x = a + ((c - a) * i) / n,
						z = b + ((d - b) * i) / n;
					const y = floor(p, x, z);
					if (y === undefined || Math.abs(y - height) > 0.042)
						throw Error([city, street, x, z, height, y].join("/"));
					height = y;
				}
			}
			expect(advance(p, [0, 82], 100, 0)[0]).toBeLessThan(2);
			if (p.water) {
				expect(advance(p, [12, 14], 0, -32)[1]).toBeGreaterThan(10);
				expect(advance(p, [0, 14], 0, -28)[1]).toBeCloseTo(-14, 4);
			}
		}
});

function clearance(
	p: Capital,
	cache: Map<string, Section>,
	layout = district(p),
	routes = p.routes,
) {
	const { all, trees } = layout;
	function check(key: string, a: number, b: number, c: number, d: number) {
		for (const [west, north, east, south] of routes)
			if (
				c >= west - 0.29 &&
				a <= east + 0.29 &&
				b <= south + 0.29 &&
				d >= north - 0.29
			)
				throw Error(
					[
						p.values.city,
						p.values.street,
						key,
						a,
						b,
						c,
						d,
						west,
						north,
						east,
						south,
					].join(" / "),
				);
	}
	for (const tree of trees)
		check("tree", tree.x - 0.2, tree.z - 0.2, tree.x + 0.2, tree.z + 0.2);
	for (const part of all) {
		const { key, x, z, turn } = part;
		let section = cache.get(key);
		if (!section) {
			section = part.build();
			cache.set(key, section);
			expect(section.shape.position.every(Number.isFinite)).toBe(true);
			expect(section.shape.normal.every(Number.isFinite)).toBe(true);
		}
		// The bridges are checked against the curved floor separately. Grass bends underfoot.
		if (["marble", "rainbow", "grass"].includes(key)) continue;
		const {
			shape: { position: v, index },
			props,
		} = section;
		const s = Math.sin(turn),
			c = Math.cos(turn);
		for (const {
			at: [u, y, w],
			name,
		} of props) {
			if (y > 2) continue;
			const X = x + c * u + s * w,
				Z = z + c * w - s * u,
				r = name === "jar" ? 0.23 : 0.19;
			check(name, X - r, Z - r, X + r, Z + r);
		}
		for (let j = 0; j < index.length; j += 3) {
			let a = Infinity,
				b = Infinity,
				m = Infinity,
				e = -Infinity,
				d = -Infinity,
				M = -Infinity;
			for (let r = 0; r < 3; r++) {
				const i = index[j + r]! * 3,
					X = x + c * v[i]! + s * v[i + 2]!,
					Z = z + c * v[i + 2]! - s * v[i]!,
					Y = v[i + 1]!;
				a = Math.min(a, X);
				b = Math.min(b, Z);
				m = Math.min(m, Y);
				e = Math.max(e, X);
				d = Math.max(d, Z);
				M = Math.max(M, Y);
			}
			if (m < 1.97 && M > 0.16) check(key, a, b, e, d);
		}
	}
}
test("街路の両端の設定で五都の全通路に柱、壁、荷物、木が張り出さない", () => {
	for (const city of cities) {
		const cache = new Map<string, Section>();
		for (const street of [9, 13]) clearance(capital({ city, street }), cache);
	}
});

test("生成される五都の街区でも両端の道幅で歩ける。橋の上や横道に柱や荷物が出ない", () => {
	for (const city of cities) {
		const cache = new Map<string, Section>();
		for (const street of [9, 13]) {
			const p = capital({ city, street });
			const seen = new Set<string>();
			for (let n = -2; n < 30; n++) {
				const block = streetBlock(p, n);
				if (seen.has(block.kind) && !(block.junction && n <= 5)) continue;
				seen.add(block.kind);
				clearance(p, cache, block, block.routes);
			}
			expect(seen.size).toBeGreaterThanOrEqual(4);
		}
	}
});

test("虹橋と石橋で橋板の高さと歩行面が一致し、欄干より外は渡れない", () => {
	for (const port of [false, true]) {
		const p = capital({ city: port ? "dadu" : "kaifeng" });
		const k = new Kit();
		bridge(k, port);
		const object = new Mesh(
			builtGeometry([{ shape: k.part.shape, x: 0, y: 0, z: 0, turn: 0 }]),
			new MeshBasicMaterial({ side: DoubleSide }),
		);
		const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0));
		for (let i = -span * 4; i < span * 4; i++) {
			const z = (i + 0.5) / 4;
			for (const x of [-2.53, 0, 2.53]) {
				ray.ray.origin.set(x, 7, z);
				const y = ray.intersectObject(object)[0]!.point.y;
				expect(y).toBeCloseTo(deck(port, z), 3);
				expect(floor(p, x, z)).toBeCloseTo(y, 3);
			}
			expect(floor(p, 3.4, z)).toBeUndefined();
		}
		object.geometry.dispose();
		object.material.dispose();
	}
});
test("唐五門道、上都三重、南京四門の開口と左右の石積みを実形で確認する", () => {
	for (const city of [
		"changan",
		"shangdu",
		"nanjing",
		"kaifeng",
		"dadu",
	] as const) {
		const p = capital({ city });
		const walls = district(p).all.filter((part) =>
			/^(wall|gate)\//.test(part.key),
		);
		const mesh = new Mesh(
			builtGeometry(
				walls.map(({ x, z, turn, build }) => ({
					shape: build().shape,
					x,
					y: 0,
					z,
					turn,
				})),
			),
			new MeshBasicMaterial({ side: DoubleSide }),
		);
		const ray = new Raycaster(new Vector3(), new Vector3(0, 0, -1), 0, 12);
		const blocked = (x: number, z: number) => {
			ray.ray.origin.set(x, 1.65, z + 6);
			return !!ray.intersectObject(mesh).length;
		};
		expect(p.gates.length).toBe(
			city === "nanjing" ? 4 : city === "shangdu" ? 3 : 1,
		);
		for (const z of p.gates)
			for (const x of city === "changan" ? [-12, -6, 0, 6, 12] : [0]) {
				expect(blocked(x, z)).toBe(false);
				for (const s of [-1, 1])
					expect(blocked(x + s * (city === "changan" ? 2.68 : 3.61), z)).toBe(
						true,
					);
			}
		mesh.geometry.dispose();
		mesh.material.dispose();
	}
});
