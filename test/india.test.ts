import { expect, test } from "bun:test";
import { InstancedMesh, Mesh, Raycaster, Vector3 } from "three";
import {
	advance,
	along,
	circuit,
	indiaFloor,
	lengthOfWalk,
	podium,
	sites,
	type Site,
	type Point,
} from "../src/algorithms/india";
import {
	sets,
	views,
	walkingView,
	createIndiaStage,
} from "../src/stages/india";
import { Build } from "../src/places/india/builder";
import { gwalior } from "../src/places/india/gwalior";

test("カルカッタを両方向へ何周しても同じ道を通り、角で足元や視線が飛ばない", () => {
	expect(lengthOfWalk).toBeGreaterThan(120);
	expect(circuit[0]).toEqual(circuit.at(-1)!);
	let longest = 0;
	for (let i = 0; i < 2600; i++) {
		const m = (lengthOfWalk * i) / 2600;
		const [x, z] = along(m);
		expect(indiaFloor("calcutta", x, z)).toBe(0);
		const back = along(m - lengthOfWalk * 3);
		expect(back[0]).toBeCloseTo(x, 8);
		expect(back[1]).toBeCloseTo(z, 8);
		const v = walkingView(m),
			w = walkingView(m + 0.05);
		longest = Math.max(
			longest,
			Math.hypot(v.to[0] - w.to[0], v.to[2] - w.to[2]),
		);
		expect(Math.hypot(x - v.to[0], z - v.to[2])).toBeGreaterThan(2.5);
	}
	expect(longest).toBeLessThanOrEqual(0.050001);
});
test("正面から七段を上り下りでき、壁や実験台や輪をすり抜けない", () => {
	expect(advance("calcutta", [14, 0], 0, -8)[1]).toBeGreaterThan(-4.18);
	expect(advance("calcutta", [24, 9], -8, 0)[0]).toBeGreaterThan(22.09);
	expect(advance("calcutta", [24, 15], 7, 0)[0]).toBeLessThan(25.91);
	const up = advance("calcutta", [0, 2], 0, -14);
	expect(up[1]).toBeCloseTo(-12);
	expect(indiaFloor("calcutta", ...up)).toBeCloseTo(podium);
	expect(advance("calcutta", up, 0, 14)[1]).toBeCloseTo(2);
	expect(advance("calcutta", [5, 0], 0, -12)[1]).toBeGreaterThan(-5);
	expect(advance("laboratory", [0, 2], 0, -4)[1]).toBeGreaterThan(0.87);
	expect(advance("gwalior", [0, 3], 0, -7)[1]).toBeCloseTo(-4);
	expect(advance("kerala", [0, 2], 0, -4)[1]).toBeGreaterThan(0.79);
});
test("撮影の立ち位置・歩く道・目の高さを実際の床に照らす", async () => {
	for (const site of Object.keys(sites) as Site[]) {
		const { marks, walk } = sets[site];
		const [a, b] = walk as [Point, Point];
		const samples: Point[] = [...marks];
		for (let i = 0; i <= 8; i++)
			samples.push([
				a[0] + ((b[0] - a[0]) * i) / 8,
				a[1] + ((b[1] - a[1]) * i) / 8,
			]);
		if (site === "calcutta")
			samples.push(...circuit, [0, -7.15], [0, -8.2], [0, -10.3]);
		if (site === "gwalior") samples.push([0, 0.26], [0, -0.8]);
		let stage;
		const build = new Build(41);
		if (site === "gwalior") gwalior(build);
		else stage = await createIndiaStage(site);
		const group = stage?.scene ?? build.finish();
		group.updateMatrixWorld(true);
		for (const [x, z] of samples) {
			const floor = indiaFloor(site, x, z)!;
			expect(Number.isFinite(floor)).toBe(true);
			const ray = new Raycaster(
				new Vector3(x, floor + 1.83, z),
				new Vector3(0, -1, 0),
				0,
				2,
			);
			const hit = ray.intersectObject(group)[0];
			expect(hit?.point.y, `${site} at ${x},${z}`).toBeCloseTo(floor, 1);
		}
		for (const v of views[site]) {
			expect(v.eye.every(Number.isFinite)).toBe(true);
			expect(v.fov).toBeGreaterThan(10);
		}
		stage?.dispose();
	}
});

test("共通の樹木と舗装を使い、横丁と路面電車の通りで足場が切れない", async () => {
	for (const site of ["calcutta", "kerala", "gwalior"] as const) {
		const build = new Build(41);
		if (site === "gwalior") gwalior(build);
		const stage = site === "gwalior" ? undefined : await createIndiaStage(site);
		const place = stage?.scene ?? build.finish();
		place.updateMatrixWorld(true);
		const tree = place.getObjectByName("shade");
		expect(tree).toBeInstanceOf(InstancedMesh);
		expect(
			(tree as InstancedMesh).geometry.getAttribute("position").count,
		).toBeGreaterThan(200);
		expect(place.getObjectByName("path-stones")).toBeInstanceOf(Mesh);
		if (site !== "gwalior")
			expect(place.getObjectByName("coconut")).toBeInstanceOf(InstancedMesh);
		if (site === "calcutta") {
			for (const name of [
				"box",
				"fruit",
				"flowers",
				"seat",
				"folded",
				"cask",
				"wicker",
			])
				expect(place.getObjectByName(name)).toBeInstanceOf(InstancedMesh);
			const roads = place
				.getObjectsByProperty("isMesh", true)
				.filter((o) => o.name === "tramway" || o.name.startsWith("path-"));
			const main = place.getObjectByName("tramway") as Mesh;
			expect(main.geometry.getAttribute("aRoad").count).toBeGreaterThan(24);
			expect(main.geometry.getAttribute("aEdge").count).toEqual(
				main.geometry.getAttribute("aRoad").count,
			);
			expect(roads.length).toEqual(5);
			for (let i = 0; i < 640; i++) {
				const [x, z] = along((lengthOfWalk * i) / 640);
				const cast = new Raycaster(
					new Vector3(x, 1.7, z),
					new Vector3(0, -1, 0),
				);
				const hit = cast.intersectObjects(roads, false);
				expect(hit[0]?.point.y, `路面 ${x},${z}`).toBeCloseTo(0, 1);
			}
		}
		stage?.dispose();
	}
});
