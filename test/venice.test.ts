import { expect, test } from "bun:test";
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from "three";
import {
	venice,
	veniceFloor,
	afloat,
	controls,
	districts,
	batches,
	canalShift,
	course,
	streetPoint,
	inside,
	paving,
	riser,
	tread,
	count,
	under,
	type Venice,
	type Values,
	type Rect,
} from "../src/algorithms/venice";
import { models } from "../src/algorithms/venice/kit";
import { waterfront } from "../src/algorithms/venice/waterfront";
import { builtGeometry } from "../src/parts/grounds/shape";
import { faultsOfPropFile } from "../scripts/models/check";
import { aloneOf } from "./alone";

test("種と値だけで地割、道、係留位置を復元する", async () => {
	const bare =
		await aloneOf<typeof import("../src/algorithms/venice")>("venice");
	for (const district of districts) {
		const t = venice({ district }, 57);
		expect(JSON.stringify(bare.venice(t.values, t.seed))).toBe(
			JSON.stringify(t),
		);
		expect(venice(t.values, 58).lots).not.toEqual(t.lots);
	}
	for (const values of [
		{ district: "other" },
		{ canal: 7.9 },
		{ lane: NaN },
		{ quay: 1.4 },
		{ tide: 0.26 },
		{ unexpected: 2 },
	])
		expect(() => venice(values as Partial<Values>)).toThrow(RangeError);
	expect(() => venice({}, 4.2)).toThrow(RangeError);
});

function separate(all: Rect[]) {
	for (let i = 0; i < all.length; i++) {
		const a = all[i]!;
		for (let j = i + 1; j < all.length; j++) {
			const b = all[j]!;
			if (
				Math.min(a.x1, b.x1) > Math.max(a.x0, b.x0) + 1e-7 &&
				Math.min(a.z1, b.z1) > Math.max(a.z0, b.z0) + 1e-7
			)
				throw Error(JSON.stringify([a, b]));
		}
	}
}
function check(t: Venice) {
	separate(t.islands);
	separate(t.lots);
	for (const a of t.lots) {
		if (a.near && a.wet) {
			const x =
				(a.x0 + a.x1) / 2 - Math.sin(a.turn) * ((a.x1 - a.x0) / 2 + 0.68);
			const z =
				(a.z0 + a.z1) / 2 - Math.cos(a.turn) * ((a.z1 - a.z0) / 2 + 0.68);
			if (veniceFloor(t, ...streetPoint(t, x, z)) === undefined)
				throw Error("水門の陸側の戸口が塞がった " + JSON.stringify(a));
		}
		if (
			!t.islands.some(
				(q) => inside(q, a.x0, a.z0, 1e-7) && inside(q, a.x1, a.z1, 1e-7),
			)
		)
			throw Error("島からはみ出した家 " + JSON.stringify(a));
	}
	for (const key of ["walk", "sail"] as const) {
		const points = t[key];
		let last = paving;
		for (let i = 1; i < points.length; i++) {
			const [ax, az] = points[i - 1]!,
				[bx, bz] = points[i]!;
			const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.094);
			for (let k = 0; k <= n; k++) {
				const x = ax + ((bx - ax) * k) / n,
					z = az + ((bz - az) * k) / n;
				if (key === "sail") {
					if (!afloat(t, x, z)) throw Error("航路外");
					continue;
				}
				const y = veniceFloor(t, x, z);
				if (y === undefined || Math.abs(y - last) > riser + 0.00001)
					throw Error(JSON.stringify({ seed: t.seed, x, z, last, y }));
				last = y;
			}
		}
	}
	if (
		veniceFloor(t, ...t.well) !== undefined ||
		veniceFloor(t, 0, 4) !== undefined ||
		afloat(t, ...t.well)
	)
		throw Error("井戸か岸を通り抜けた");
	for (const b of t.bridges) {
		if (veniceFloor(t, b.x, b.z) !== paving + riser * count)
			throw Error("橋の中央");
		for (const d of [-1, 1]) {
			const offset = d * (b.end + 0.27);
			const p = streetPoint(
				t,
				b.x + (b.across ? offset : 0),
				b.z + (b.across ? 0 : offset),
			);
			if (veniceFloor(t, ...p) !== paving) throw Error("橋の接続");
		}
	}
}
for (const district of districts)
	test(district + " の100種と上下限の組合せを、徒歩と舟で端までたどる", () => {
		for (let i = 0; i < 100; i++) check(venice({ district }, i));
		const ranges = Object.entries(controls);
		for (let mask = 0; mask < 2 ** ranges.length; mask++) {
			const input = Object.fromEntries(
				ranges.map(([k, pair], j) => [k, pair[(mask >> j) & 1]]),
			);
			check(venice({ ...input, district }, 41));
		}
	});

test("最も狭い運河で水位を上げ、曲がりの両端で長さ11.03 m、幅2.30 m、高さ2 mを確保する", () => {
	let head = Infinity,
		side = Infinity;
	for (const slope of [-0.159, 0.159])
		for (const spur of [-0.185, 0.185]) {
			const t = { ...venice({ tide: 0.25, canal: 8, lane: 3.6 }), slope, spur };
			const bridge = t.bridges[0]!;
			for (let z = -53; z <= 55; z += 0.077) {
				const angle = course(t, z),
					cos = Math.cos(angle),
					sin = Math.sin(angle);
				for (let j = -32; j <= 32; j++)
					for (const dx of [-1.15, 1.15]) {
						const dz = (5.515 * j) / 32;
						const v = z + dz * cos - dx * sin,
							x = canalShift(t, z) + dz * sin + dx * cos - canalShift(t, v);
						if (Math.abs(v) < bridge.width / 2 + 0.16)
							head = Math.min(head, under(bridge, x) - t.values.tide - 0.009);
						const pier = Math.abs(v - t.pier) < 1.93;
						side = Math.min(side, t.r - Math.abs(x) - (pier ? 1.9 : 1.05));
						for (const m of t.moorings) {
							if (m.z > 44) {
								if (Math.abs(m.z - v) < 1.2)
									side = Math.min(side, Math.abs(x - m.x) - 5.9);
							} else if (Math.abs(m.z - v) < 5.9) {
								side = Math.min(side, Math.abs(x - m.x) - 0.74);
							}
						}
					}
			}
		}
	expect(head).toBeGreaterThan(2);
	expect(side).toBeGreaterThan(0.14);
});

test("両方の石橋の踏面とアーチの裏を実際の三角形で確かめる", () => {
	for (const canal of [8, 14]) {
		const t = venice({ canal, tide: 0.25 });
		const geometry = builtGeometry([
			{ shape: waterfront(t).shape, x: 0, y: 0, z: 0, turn: 0 },
		]);
		const mesh = new Mesh(
			geometry,
			new MeshBasicMaterial({ side: DoubleSide }),
		);
		function ray(x: number, z: number, up: boolean) {
			const cast = new Raycaster(
				new Vector3(x, up ? 0.25 : 3.22, z),
				new Vector3(0, up ? 1 : -1, 0),
			);
			return cast.intersectObject(mesh)[0]?.point.y;
		}
		for (const b of t.bridges) {
			for (const sign of [-1, 1]) {
				for (let i = 0; i <= count; i++) {
					const u = i === 0 ? 0 : sign * (b.flat + tread * (i - 0.5));
					const [x, z] = streetPoint(
						t,
						b.x + (b.across ? u : 0),
						b.z + (b.across ? 0 : u),
					);
					expect(ray(x, z, false)).toBeCloseTo(veniceFloor(t, x, z)!, 4);
				}
				const u = sign * 1.15;
				const h = ray(
					b.x + (b.across ? u : 0),
					b.z + (b.across ? 0 : u),
					true,
				)!;
				expect(h).toBeGreaterThan(2.25);
				expect(Math.abs(h - under(b, u))).toBeLessThan(0.01);
			}
		}
		geometry.dispose();
		mesh.material.dispose();
	}
});

test("建物の開口、橋と舟に無効な頂点がなく、全種類の小物を使う", async () => {
	const used = new Set<string>();
	for (const b of batches(venice())) {
		const { position, normal, grain, tint, index, look } = b.shape;
		const n = position.length / 3;
		expect(
			[position, normal, grain, tint, look].every((a) =>
				a.every(Number.isFinite),
			),
		).toBe(true);
		expect(index.every((i) => i >= 0 && i < n && Number.isInteger(i))).toBe(
			true,
		);
		expect(normal.length).toBe(n * 3);
		expect(grain.length).toBe(n * 2);
		for (const o of b.props) used.add(o.name);
	}
	expect([...used].sort()).toEqual([...models].sort());
	for (const name of models) {
		const bytes = await Bun.file(
			new URL(
				"../src/parts/venice/assets/venice_" + name + ".glb",
				import.meta.url,
			),
		).bytes();
		expect(await faultsOfPropFile(name, bytes)).toEqual([]);
	}
});
