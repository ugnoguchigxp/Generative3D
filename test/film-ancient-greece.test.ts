import { expect, test } from "bun:test";
import { Box3, Quaternion, Raycaster, Vector3 } from "three";
import { galley } from "../film/ancient-greece/galley";
import { labyrinth, walk, way } from "../film/ancient-greece/maze";
import { prison } from "../film/ancient-greece/cell";
import { shed, stored } from "../film/ancient-greece/shed";

// 手形は canvas に描くので、画面の無い試験では、絵の代わりを置く。
const c = new Proxy({}, { get: () => () => {}, set: () => true });
Object.assign(globalThis, {
	document: { createElement: () => ({ getContext: () => c }) },
});
const ship = galley();

test("the galley has thirty oars and comes apart into planks, ribs, benches and keel", () => {
	const oars = ship.gear.children
		.flatMap((g) => g.children)
		.filter((g) => g.children.length === 2);
	expect(oars.length).toBeGreaterThanOrEqual(30);
	const many = (kind: string) =>
		ship.pieces.filter((p) => p.kind === kind).length;
	expect(["keel", "rib", "plank", "rail", "bench"].map(many)).toEqual([
		6, 15, 90, 10, 15,
	]);
	expect(ship.count).toBe(136);
	expect(new Set(ship.pieces.map((p) => p.built)).size).toBe(ship.count);
	expect(new Set(ship.pieces.map((p) => p.mended)).size).toBe(ship.count);
	for (const { mesh } of ship.pieces)
		expect(
			mesh.geometry.getAttribute("position").array.every(Number.isFinite),
		).toBe(true);
});
test("the plank with the small hand is the last to be taken out and the last to be put back", () => {
	expect(ship.printed.mended).toBe(ship.count - 1);
	expect(ship.printed.built).toBe(ship.count - 1);
	const old = (ship.state(1, 0), ship.printed.mesh.material);
	ship.state(1, ship.count - 1);
	expect(ship.pieces.filter((p) => p.mesh.material === old)).toEqual([
		ship.printed,
	]);
	expect(ship.printed.mesh.children[0]!.visible).toBe(true);
	ship.state(1, ship.count);
	expect(ship.printed.mesh.children[0]!.visible).toBe(false);
	expect(ship.pieces.some((p) => p.mesh.material === old)).toBe(false);
});
test("every piece goes from the shed to where it was in the first ship", () => {
	const places = stored(ship);
	const from = (p: (typeof ship.pieces)[number]) => places.get(p)!;
	ship.assemble(0, from);
	for (const p of ship.pieces) {
		expect(p.mesh.position.distanceTo(from(p).at)).toBeCloseTo(0, 5);
		const box = new Box3().setFromObject(p.mesh, true);
		expect(Math.max(Math.abs(box.min.x), box.max.x)).toBeLessThan(
			shed.wide / 2 + 0.05,
		);
		expect(box.min.y).toBeGreaterThan(0);
		expect(Math.max(Math.abs(box.min.z), box.max.z)).toBeLessThan(
			shed.deep / 2 + 0.05,
		);
	}
	ship.assemble(0.89, from);
	expect(
		ship.pieces.filter((p) => p.mesh.position.distanceTo(p.home) > 1e-4),
	).toEqual([ship.printed]);
	ship.assemble(1, from);
	for (const p of ship.pieces) {
		expect(p.mesh.position.distanceTo(p.home)).toBeCloseTo(0, 5);
		expect(p.mesh.quaternion.angleTo(new Quaternion())).toBeCloseTo(0, 5);
	}
});
test("one walks from the gate to the hall of the labyrinth without going through a wall", () => {
	const lab = labyrinth();
	lab.root.updateMatrixWorld(true);
	const path = walk(way());
	const steps = way().map((p, i, all) =>
		p.clone().sub(all[Math.max(0, i - 1)]!),
	);
	const turns = steps.filter(
		(s, i) => i > 1 && Math.abs(s.dot(steps[i - 1]!)) < 0.1,
	);
	expect(turns.length).toBeGreaterThanOrEqual(4);
	const ray = new Raycaster();
	const many = 60;
	for (let i = 0; i < many; i++) {
		const [a, b] = [
			path.at(i / many).setY(1.2),
			path.at((i + 1) / many).setY(1.2),
		];
		ray.set(a, b.clone().sub(a).normalize());
		ray.far = a.distanceTo(b);
		expect(ray.intersectObject(lab.root).length).toBe(0);
	}
});
test("the sun reaches the floor of the cell where it is asked to, through the window alone", () => {
	const jail = prison();
	jail.root.updateMatrixWorld(true);
	const ray = new Raycaster();
	const lit = (x: number, z: number, sun: Vector3) => {
		ray.set(new Vector3(x, 0.02, z), sun);
		return ray.intersectObject(jail.root).length === 0;
	};
	for (const [x, z] of [
		[0.2, -0.7],
		[0.6, 0.6],
	] as const) {
		const sun = jail.sunFor(x, z);
		expect(lit(x, z, sun)).toBe(true);
		expect(lit(x + 1.5, z, sun)).toBe(false);
		expect(lit(x, z + 1.6, sun)).toBe(false);
	}
});
