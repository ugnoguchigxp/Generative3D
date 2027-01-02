import { test, expect } from "bun:test";
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from "three";
import {
	poleis,
	centre,
	district,
	districtAt,
	districtFloor,
	greekHouse,
	greekTown,
	neighbourhood,
	profiles,
	roadAt,
	scenes,
	startOf,
	type Setting,
} from "../src/algorithms/greek-town";
import { floorGeometry } from "../src/parts/floors/three";
import { builtGeometry } from "../src/parts/grounds/shape";
import { streetMap } from "../src/places/greek-town";
import { greekStage } from "../src/stages/greek-town";

test("散歩の街区から家と店を取り出すとき、坂の高さと店の業種、元の敷地番号を保つ", () => {
	for (const polis of poleis) {
		const t = greekTown({ polis }, 41);
		for (const scene of ["homes", "market"] as const) {
			const d = district(t, 7, scene);
			const original = neighbourhood(d);
			for (const [i, lot] of d.lots.entries()) {
				const one = greekHouse(d, i);
				expect(one.front).toEqual({
					x: lot.x,
					y: lot.y,
					z: lot.z,
					turn: lot.side > 0 ? Math.PI : 0,
				});
				expect(one.floors.map((f) => f.kind)).toEqual(
					lot.porch ? ["portico"] : [],
				);
				expect(one.details.some((p) => p.piece === (lot.trade ?? "door"))).toBe(
					true,
				);
				for (const item of one.details)
					expect(original.details).toContainEqual(item);
				for (const prop of one.props)
					expect(original.props).toContainEqual(prop);
				expect(one.shape.index.length).toBeLessThan(
					original.shape.index.length,
				);
			}
			expect(() => greekHouse(d, d.lots.length)).toThrow(RangeError);
		}
	}
});

test("都市の地割りと空き地、街区を替えても隣へ続く道の端と選んだ家は保つ", () => {
	const names = new Set<string>();
	for (const polis of poleis) {
		const t = greekTown({ polis });
		const p = profiles[polis];
		expect(t.values.width).toBe(p.width);
		expect(t.columns.length).toBe(p.bays + 1);
		expect(
			greekTown({ polis, width: 6, agora: { bays: 8 } }).columns.length,
		).toBe(9);
		const map = streetMap(t);
		const d = map.at(1);
		names.add(d.name);
		expect(d.scene).toBe("landmark");
		expect(d.west).toEqual({ z: 0, y: 0, half: 2.5 });
		expect(map.at(-1).east).toEqual(d.west);
		expect(map.at(1).lots).not.toEqual(
			district(greekTown({ polis }, 42), 1).lots,
		);
		const square = t.square;
		for (let x = 8; x <= 39; x += 0.5)
			for (let z = 11; z <= 27; z += 0.5)
				expect(map.floor(square.x + x, z)).toBe(0);
		for (const n of [-85, 1, 7]) {
			const market = streetMap(t, { number: n, scene: "market" });
			expect(market.at(n).lots.filter((l) => l.trade).length).toBe(
				polis === "syracuse" ? 4 : 8,
			);
			expect(market.at(n).west).toEqual(map.at(n).west);
			expect(market.at(n).east).toEqual(map.at(n).east);
			expect(market.at(n + 1)).toEqual(map.at(n + 1));
			expect(market.at(n).lots).not.toEqual(district(t, n, "garden").lots);
		}
		expect(new Set([2, 3, 4, 5, 6].map((i) => map.at(i).scene)).size).toBe(5);
	}
	expect(names.size).toBe(5);
	expect(() => greekTown({ polis: "none" as "athens" })).toThrow();
	for (const n of [0, 1.2, Infinity, NaN])
		expect(() => district(greekTown(), n)).toThrow();
	expect(() => district(greekTown(), 1, "palace" as Setting)).toThrow();
});

test("東西各千街区を経由しても直行しても同じ。坂と中心の横道は切れない", () => {
	for (const polis of poleis) {
		const t = greekTown({ polis }, 57);
		const map = streetMap(t);
		for (const dir of [-1, 1]) {
			const target = JSON.stringify(map.at(dir * 1000));
			for (let id = 1; id <= 1000; id++) {
				const n = id * dir,
					x = startOf(n);
				expect(districtAt(x)).toBe(n);
				const d = map.at(n);
				if (n !== -1) expect(d.east).toEqual(map.at(n + 1).west);
				for (const offset of [0, 2, 8, 16, 32, 48, 56, 62, 64]) {
					const a = map.axis(x + offset);
					expect(map.floor(a.x, a.z)).toBeCloseTo(a.y, 7);
					expect(Math.abs(a.y - map.axis(x + offset + 0.01).y)).toBeLessThan(
						0.002,
					);
				}
			}
			expect(JSON.stringify(map.at(dir * 1000))).toBe(target);
			expect(map.at(dir)).toEqual(district(t, dir));
		}
		for (let x = centre.west - 1; x < centre.east + 1; x += 0.1)
			for (const z of [-1.5, 0, 1.5])
				expect(map.floor(x, centre.z + z)).toBe(0);
	}
});

test("五つの都市で舞台の足元と実際の石畳が合い、道とカメラの前に壁がない", () => {
	const mat = new MeshBasicMaterial({ side: DoubleSide });
	for (const polis of poleis) {
		const t = greekTown({ polis });
		for (const scene of scenes.slice(1)) {
			const choice = { number: -29, scene };
			const d = district(t, choice.number, scene);
			const map = streetMap(t, choice);
			const stage = greekStage(t, choice);
			for (const [x, y, z] of [...stage.marks, ...stage.walk])
				expect(map.floor(x, z)).toBeCloseTo(y, 7);
			expect(map.floor(stage.entry[0], stage.entry[2])).toBeCloseTo(
				stage.entry[1] - 1.6,
				7,
			);
			const { shape, floors } = neighbourhood(d);
			expect(shape.position.every(Number.isFinite)).toBe(true);
			expect(shape.normal.every(Number.isFinite)).toBe(true);
			const structure = new Mesh(
				builtGeometry([{ shape, x: 0, y: 0, z: 0, turn: 0 }]),
				mat,
			);
			const ground = floors.map((f) => {
				const mesh = new Mesh(floorGeometry(f.mesh), mat);
				mesh.position.set(f.x, f.y, f.z);
				mesh.updateMatrixWorld();
				return mesh;
			});
			const down = new Vector3(0, -1, 0);
			for (const x of [
				0.1, 1.9, 2.1, 6, 12, 15.9, 16.1, 32, 39, 47.8, 48.2, 55, 61, 62.1,
				63.9,
			]) {
				const { z, y } = roadAt(d, x);
				for (const offset of [-1.6, 0, 1.6]) {
					const feet = new Raycaster(new Vector3(x, y + 1.9, z + offset), down);
					const hits = feet.intersectObjects([...ground, structure]);
					expect(hits[0]?.point.y).toBeCloseTo(y, 4);
				}
			}
			// Compare both the approach and the dialogue floor with the actual mesh.
			const [from, to] = stage.approach;
			const probes = [
				...stage.marks,
				...Array.from({ length: 14 }, (_, i) => {
					const x = from[0] + ((to[0] - from[0]) * i) / 13,
						z = from[2] + ((to[2] - from[2]) * i) / 13;
					return [x, map.floor(x, z)!, z] as const;
				}),
			];
			for (const [x, y, z] of probes) {
				expect(Number.isFinite(y)).toBe(true);
				const at = (off: number) =>
					new Raycaster(
						new Vector3(x - startOf(d.number), y + 1.86, z - centre.z + off),
						down,
					).intersectObjects([...ground, structure])[0]!.point.y;
				// (Between two boards of the jetty a foot rests on those beside.)
				const own = at(0);
				const rests = own < y - 0.016 ? Math.max(at(-0.05), at(0.05)) : own;
				expect(Math.abs(rests - y)).toBeLessThan(0.016);
			}
			for (const z of [-58, -100, -185, -245]) {
				const hits = new Raycaster(
					new Vector3(11.7, 120, z),
					down,
				).intersectObject(structure);
				expect(hits.length).toBeGreaterThan(0);
			}
			for (const { eye, to } of stage.shots) {
				const local = ([x, y, z]: readonly number[]) =>
					new Vector3(x! - startOf(d.number), y!, z! - centre.z);
				const a = local(eye),
					b = local(to);
				expect(
					new Raycaster(
						a,
						b.clone().sub(a).normalize(),
						0,
						a.distanceTo(b),
					).intersectObject(structure),
				).toHaveLength(0);
			}
			if (scene === "landmark") {
				const { half, z } = d.middle;
				if (polis === "thebes")
					expect(districtFloor(d, 39, z + half + 2)).toBeUndefined();
				if (polis === "syracuse") {
					expect(districtFloor(d, 32, 20)).toBe(0);
					expect(districtFloor(d, 22.6, 7.85)).toBeUndefined();
					// A vertical mast must have some thickness below the sail.
					for (const x of [23, 43]) {
						const hits = new Raycaster(
							new Vector3(x, 1, 11),
							new Vector3(0, 0, 1),
							0,
							10,
						).intersectObject(structure);
						expect(hits.length).toBeGreaterThanOrEqual(2);
						expect(hits.at(-1)!.distance - hits[0]!.distance).toBeGreaterThan(
							0.18,
						);
					}
					expect(districtFloor(d, 28, 20)).toBeUndefined();
				}
				if (polis === "athens")
					expect(districtFloor(d, 32, z - half - 4.4)).toBeUndefined();
			}
			for (const m of [...ground, structure]) m.geometry.dispose();
		}
	}
	mat.dispose();
});

test("名所を繰り返さず、ポリスごとに違う地区を抜けて、舞台まで歩ける", () => {
	const names = new Set<string>();
	for (const seed of [1, 41, 57]) {
		const sequences = new Set<string>();
		for (const polis of poleis) {
			const t = greekTown({ polis }, seed);
			const map = streetMap(t);
			const series: Setting[] = [];
			const shots = new Set<string>();
			names.add(district(t, 3, "local").name);
			for (const dir of [1, -1]) {
				let last: Setting | undefined;
				for (let i = 1; i <= 50; i++) {
					const number = i * dir;
					const d = map.at(number);
					expect(d.scene === "landmark").toBe(number === 1);
					expect(d.scene).not.toBe(last);
					last = d.scene;
					series.push(last);
					const stage = greekStage(t, { number, scene: "auto" });
					const [a, b] = stage.approach;
					const axis = map.axis(a[0]);
					expect(a).toEqual([axis.x, axis.y, axis.z]);
					for (const { eye } of stage.shots)
						expect(map.floor(eye[0], eye[2])).toBeDefined();
					expect(map.floor(stage.entry[0], stage.entry[2])).toBeCloseTo(
						stage.entry[1] - 1.6,
						6,
					);
					let h = a[1];
					for (let k = 1; k <= 120; k++) {
						const x = a[0] + ((b[0] - a[0]) * k) / 120,
							z = a[2] + ((b[2] - a[2]) * k) / 120;
						const y = map.floor(x, z)!;
						expect(Math.abs(y - h)).toBeLessThanOrEqual(0.161);
						h = y;
					}
					expect(h).toBeCloseTo(b[1], 6);
					for (const [x, y, z] of stage.marks)
						expect(map.floor(x, z)).toBeCloseTo(y, 6);
					shots.add(
						JSON.stringify(
							stage.shots.map(({ eye }) =>
								eye.map((v, k) => Math.round(v - stage.walk[0]![k]!)),
							),
						),
					);
				}
			}
			expect(new Set(series).size).toBe(scenes.length - 1);
			expect(shots.size).toBeGreaterThan(12);
			sequences.add(series.join(","));
		}
		expect(sequences.size).toBe(poleis.length);
	}
	expect(names.size).toBe(poleis.length);
});

test("同じ番地でも植生が土地を映し、幹線、舞台への道、岸壁を塞がない", () => {
	const patterns = new Set<string>();
	for (const polis of poleis) {
		const t = greekTown({ polis });
		const grove = district(t, 8, "garden");
		expect(grove.grove).toBe(true);
		const rows = grove.trees.filter(
			(p) =>
				p.z < grove.middle.z &&
				p.z > grove.middle.z - 27 &&
				p.x >= 16 &&
				p.x <= 48,
		);
		const sequence = rows.map((p) => p.kind);
		patterns.add(sequence.join());
		expect(district(t, 8, "garden").trees).toEqual(grove.trees);
		const count = (kind: string) => sequence.filter((k) => k === kind).length;
		if (polis === "athens")
			expect(count("olive")).toBeGreaterThan(rows.length * 0.7);
		if (polis === "corinth")
			expect(count("laurel")).toBeGreaterThan(count("olive"));
		if (polis === "thebes") expect(count("cypress")).toBeGreaterThanOrEqual(8);
		if (polis === "syracuse")
			expect(Math.max(...rows.map((p) => p.high))).toBeLessThan(5.3);
		if (polis === "sparta") {
			const water = district(t, 3, "local").trees;
			expect(water.filter((p) => p.kind === "willow")).toHaveLength(4);
			expect(water.some((p) => p.kind === "poplar")).toBe(true);
		}
		for (const scene of scenes) {
			for (const number of [1, -14, 8]) {
				const d = district(t, number, scene);
				const [from, to] = greekStage(t, { number, scene }).approach;
				for (const tree of d.trees) {
					const a = roadAt(d, tree.x);
					expect(Math.abs(tree.z - a.z)).toBeGreaterThan(a.half + 1);
					expect(tree.y).toBeCloseTo(a.y, 6);
					if (d.quay) expect(tree.z).toBeLessThan(a.z);
					const x = tree.x + startOf(number);
					const z = tree.z + centre.z;
					const dx = Math.max(0, from[0] - x, x - to[0]);
					const dz = Math.max(
						0,
						Math.min(from[2], to[2]) - z,
						z - Math.max(from[2], to[2]),
					);
					expect(Math.hypot(dx, dz)).toBeGreaterThan(1);
				}
			}
		}
	}
	expect(patterns.size).toBe(poleis.length);
});
