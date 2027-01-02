import { expect, test } from "bun:test";
import {
	Group,
	InstancedMesh,
	Vector3,
	Mesh,
	Raycaster,
	MeshBasicMaterial,
	DoubleSide,
	type BufferGeometry,
} from "three";
import { builtGeometry } from "../src/parts/grounds/shape";
import { district } from "../src/algorithms/grounds/capitals/site";
import {
	capital,
	cities,
	deck,
	floor,
	walkOn,
} from "../src/algorithms/grounds/capitals";
import {
	blockAt,
	blockLength,
	streetBlock,
	streetFloor,
	streetPlan,
} from "../src/algorithms/grounds/capitals/street";
import {
	settingsFor,
	capitalSetting,
	createCapitalStage,
} from "../src/stages/capitals";
import { createCapitalPlace } from "../src/places/capitals/scene";
import { readProp, distances } from "../src/parts/models/read";
import { sceneFrom } from "../scripts/capitals/scene";

test("5都市で南北2 kmを往復する。継ぎ目と橋の傾斜が連続し、同じ場所に戻る", () => {
	for (const city of cities) {
		for (const street of [9, 13]) {
			const p = capital({ city, street }, -712);
			const height = (x: number, z: number) => streetFloor(p, x, z);
			let prev = p.water ? deck(city === "dadu", 0) : 0;
			expect(height(0.95, -1024)).toBe(prev);
			for (let i = -10240; i <= 10240; i++) {
				const z = i / 10;
				const y = height(0.95, z);
				if (y === undefined || Math.abs(y - prev) > 0.04)
					throw new Error([city, street, z, y, prev].join("/"));
				prev = y;
			}
			const north = walkOn(height, [0, 1024], 0, -2048);
			expect(north[1]).toBeCloseTo(-1024, 5);
			expect(walkOn(height, north, 0, 2048)[1]).toBeCloseTo(1024, 5);
			for (const n of [-1000000, -12, 0, 32, 1000000]) {
				const z = -n * blockLength;
				expect(blockAt(z + 32)).toBe(n);
				expect(blockAt(z - 32)).toBe(n + 1);
				if (p.water) {
					for (const dz of [-11.99, -6.13, 0, 8.21, 11.904]) {
						expect(height(0, z + dz)).toBeCloseTo(deck(city === "dadu", dz), 6);
						expect(height(3.3, z + dz)).toBeUndefined();
					}
					expect(height(-43, z + 14)).toBe(0);
					expect(height(-43, z + 9)).toBeUndefined();
				}
			}
			expect(height(2.9, 128)).toBeUndefined();
			expect(height(0, 128)).toBe(0);
		}
	}
});
test("同じ種と番号で同じ街並み、異なる種では別の配置になる", () => {
	for (const city of cities) {
		const p = capital({ city }),
			other = capital({ city }, 14);
		const shape = (town: typeof p, n: number) => {
			const { all, trees } = streetBlock(town, n);
			return [all.map(({ key, x, z, turn }) => [key, x, z, turn]), trees];
		};
		const a = shape(p, 1);
		expect(shape(other, 1)).not.toEqual(a);
		expect(shape(p, -17)).not.toEqual(a);
		expect(shape(p, 1)).toEqual(a);
		expect(streetPlan(p, -2).kind).toBe("gate");
	}
	expect(() => blockAt(Infinity)).toThrow(RangeError);
});
test("25の舞台と散歩道の傾斜、門の下で、演者・小道具・移動経路が歩行面から外れない", () => {
	for (const city of cities) {
		for (const street of [9, 13]) {
			const town = capital({ city, street });
			const settings = Object.keys(settingsFor(town));
			expect(settings).toHaveLength(5);
			for (const key of [
				...settings,
				-128,
				-12,
				-9,
				0,
				7.7,
				12,
				31.98,
				900001.2,
			]) {
				const { plan, site } = capitalSetting(town, key);
				const [x, z] = site.at!;
				const foot = (a: number, b: number) =>
					(site.street ? streetFloor : floor)(town, x + a, z + b);
				for (const { at, spot } of Object.values(plan.marks)) {
					expect(foot(...at)).toBeDefined();
					expect(foot(...spot)).toBeDefined();
				}
				for (const {
					between: [a, b],
					by,
				} of plan.ways) {
					const path = [plan.marks[a]!.at, ...(by ?? []), plan.marks[b]!.at];
					for (let i = 1; i < path.length; i++) {
						const [u, v] = path[i - 1]!,
							[du, dv] = path[i]!;
						for (let j = 0; j <= 10; j++)
							expect(
								foot(u + ((du - u) * j) / 10, v + ((dv - v) * j) / 10),
							).toBeDefined();
					}
				}
				for (const {
					eye: [a, b, c],
				} of Object.values(plan.shots)) {
					expect(b).toBeGreaterThan((foot(a, c) ?? 0) + 0.53);
				}
				if (key === -128) expect(plan.shots.above.eye[1]).toBeLessThan(4.3);
			}
		}
	}
	expect(() => capitalSetting(capital(), "石橋の上")).toThrow(RangeError);
});
test("固定舞台の4つの画角から全員の顔と足元に建築がかぶらない", () => {
	const material = new MeshBasicMaterial({ side: DoubleSide });
	const geometry = new Map<string, BufferGeometry>();
	const sight = new Raycaster();
	for (const city of cities)
		for (const street of [9, 13]) {
			const town = capital({ city, street });
			const meshes = district(town).all.map(({ key, build, x, z, turn }) => {
				let shape = geometry.get(key);
				if (!shape) {
					shape = builtGeometry([
						{ shape: build().shape, x: 0, y: 0, z: 0, turn: 0 },
					]);
					geometry.set(key, shape);
				}
				const mesh = new Mesh(shape, material);
				mesh.name = key;
				mesh.position.set(x, 0, z);
				mesh.rotation.y = turn;
				mesh.updateMatrixWorld();
				return mesh;
			});
			for (const setting of Object.keys(settingsFor(town))) {
				const { site, plan } = capitalSetting(town, setting);
				const [x, z] = site.at!;
				for (const [angle, { eye }] of Object.entries(plan.shots)) {
					sight.ray.origin.set(x + eye[0], eye[1], z + eye[2]);
					for (const {
						at: [u, v],
					} of Object.values(plan.marks)) {
						for (const h of [0.12, 1.54]) {
							const target = new Vector3(
								x + u,
								floor(town, x + u, z + v)! + h,
								z + v,
							);
							sight.far = sight.ray.origin.distanceTo(target);
							sight.ray.direction
								.copy(target)
								.sub(sight.ray.origin)
								.normalize();
							const hit = sight.intersectObjects(meshes, false)[0];
							if (hit)
								throw Error(
									[
										city,
										setting,
										angle,
										street,
										h,
										hit.object.name,
										hit.distance,
									].join("/"),
								);
						}
					}
				}
			}
		}
	for (const shape of geometry.values()) shape.dispose();
	material.dispose();
});

test("直接シークと逆行で7街区に保ち、橋・樹木・近景GLBの姿勢を復元。舞台原点にも同じ床が来る", async () => {
	const get = async (name: string) =>
		readProp(
			name,
			await Bun.file(
				new URL(
					"../src/parts/han-market/assets/" + name + ".glb",
					import.meta.url,
				),
			).arrayBuffer(),
		);
	const stock = {
		jar: await get("jar"),
		ewer: await get("ewer"),
		drum: await get("drum"),
		tile: await get("tile"),
	};
	const town = capital({ city: "kaifeng" });
	const place = await createCapitalPlace({ town, street: true }, stock);
	const eye = new Vector3(0, 3.93, 0);
	place.view(eye);
	const snapshot = () =>
		place.group.children
			.map((mesh) => {
				if (!(mesh instanceof InstancedMesh)) throw Error(mesh.name);
				return [
					mesh.name,
					mesh.count,
					Array.from(mesh.instanceMatrix.array.slice(0, mesh.count * 16)),
				];
			})
			.sort((a, b) => String(a[0]).localeCompare(String(b[0])));
	const first = snapshot();
	const bridge = place.group.getObjectByName("rainbow") as InstancedMesh;
	expect(bridge.count).toBe(1);
	let released = false;
	bridge.addEventListener("dispose", () => {
		released = true;
	});
	expect(place.view(eye.setZ(-31.98))).toBe(false);
	expect(place.view(eye.setZ(-32.01))).toBe(true);
	expect(released).toBe(true);
	expect(
		(place.group.getObjectByName("rainbow") as InstancedMesh).geometry,
	).toBe(bridge.geometry);
	for (const n of [2, 20, -300, 1000000, -1000000, 0]) {
		expect(place.view(eye.setZ(-blockLength * n))).toBe(true);
		expect(place.blocks).toEqual(
			Array.from({ length: 7 }, (_, i) => n - 3 + i),
		);
		expect(place.groundAt(0, eye.z)).toBe(n % 4 === 0 ? 2.28 : 0);
	}
	expect(snapshot()).toEqual(first);
	place.set({ town });
	expect(place.blocks).toEqual([]);
	expect(place.group.getObjectByName("gate/kaifeng")).toBeDefined();
	place.dispose();
	expect(place.group.children).toHaveLength(0);
	const cut = capitalSetting(town, blockLength * 1000000 + 6);
	const stage = await createCapitalStage(cut, stock);
	const stand = new Group();
	stage.actors.add(stand);
	expect(stage.groundAt(0, 0)).toBeCloseTo(deck(false, 6), 6);
	stage.view(new Vector3(...stage.plan.shots.wide.eye));
	expect(stage.group.getObjectByName("rainbow")!.parent!.position.z).toBe(6);
	stage.dispose();
	expect(stand.parent).toBeNull();
	for (const props of Object.values(stock))
		for (const d of distances) props[d].dispose();
});
test("保存した舞台・距離の復元。別の都市の舞台、未知の画角や不正な距離を読み込まない", () => {
	const p = capital({ city: "shangdu" }, 41);
	const current = { version: 2, values: p.values, seed: p.seed };
	const shot = { mode: "stage", setting: "幕舎の前", shot: "reverse" } as const;
	for (const select of [
		shot,
		{ ...shot, setting: 354.4 },
		{ mode: "path", distance: -1255.8 } as const,
	]) {
		expect(sceneFrom({ ...current, ...select })).toEqual({ town: p, select });
	}
	for (const select of [
		{ ...shot, setting: "東市の店先" },
		{ ...shot, shot: "all" },
		{ mode: "path", distance: null },
		{ mode: "path", distance: NaN },
	]) {
		expect(() => sceneFrom({ ...current, ...select })).toThrow(RangeError);
	}
});
