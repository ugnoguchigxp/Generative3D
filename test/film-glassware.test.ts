import { expect, test } from "bun:test";
import { Group, Mesh, Raycaster, Vector3, type BufferGeometry } from "three";
import { built, released } from "../film/counting/kit";
import { glassware } from "../film/glassware";
import { contents } from "../film/glassware/liquid";
import { faultsOfShape } from "../scripts/models/check";
import { capacity } from "../src/algorithms/solid/capacity";
import { glassShape } from "../src/things/kit/glassware";
import { testtube } from "../src/things/testtube";
import { testtuberack } from "../src/things/testtuberack";

test("mL for straight, tapering and pointed sections, including the common boundary", () => {
	const cup = capacity([
		[0.01, 0.003],
		[0.01, 0.013],
		[0.02, 0.023],
	]);
	expect(cup.section(0.013).ml).toBeCloseTo(Math.PI, 10);
	expect(cup.fullMl).toBeCloseTo(Math.PI * (1 + 7 / 3), 10);
	expect(cup.heightAt(0.5 * Math.PI)).toBeCloseTo(0.008, 10);
	expect(cup.heightAt(cup.fullMl)).toBe(0.023);
	for (const ml of [0, 0.1, 1, Math.PI, 5, 9, 10])
		expect(cup.section(cup.heightAt(ml)).ml).toBeCloseTo(ml, 10);
	const cone = capacity([
		[0, 0],
		[0.03, 0.09],
	]);
	expect(cone.heightAt(cone.fullMl / 8)).toBeCloseTo(0.045, 10);
	expect(() =>
		capacity([
			[1, 1],
			[1, 1],
		]),
	).toThrow(RangeError);
	expect(() =>
		capacity([
			[1, 1],
			[-1, 2],
		]),
	).toThrow(RangeError);
	expect(() => cup.heightAt(Infinity)).toThrow(RangeError);
	expect(() => cup.section(0.024)).toThrow(RangeError);
});

/** Sum the tetrahedra of the actual drawn triangles, including the cut through the last band. */
function drawnMl(geometry: BufferGeometry) {
	const p = geometry.getAttribute("position");
	const idx = geometry.getIndex()!;
	const get = (v: Vector3, i: number) => v.fromBufferAttribute(p, idx.getX(i));
	const a = new Vector3(),
		b = new Vector3(),
		c = new Vector3();
	let total = 0;
	for (let i = 0; i < geometry.drawRange.count; i += 3)
		total += get(a, i).dot(get(b, i + 1).cross(get(c, i + 2)));
	return (total * 1e6) / 6;
}

for (const kind of ["beaker", "vial", "flask", "bottle"] as const) {
	test(
		kind +
			" has a recessed foot, a rounded lip above the last mark and a separate inner wall",
		() => {
			const { glass, cork, measure, marks, height, radius, capacityMl } =
				glassShape({ kind });
			expect(faultsOfShape(glass)).toEqual([]);
			if (cork) expect(faultsOfShape(cork)).toEqual([]);
			const { position: p, index } = glass;
			let lowest = Infinity,
				far = 0;
			for (let i = 0; i < p.length; i += 3) {
				lowest = Math.min(lowest, p[i + 1]!);
				far = Math.max(far, -p[i]!);
				if (p[i + 1] === 0)
					expect(Math.hypot(p[i]!, p[i + 2]!)).toBeGreaterThan(radius * 0.7);
			}
			expect(lowest).toBeCloseTo(0, 10);
			expect(p[1]).toBeGreaterThan(0);
			expect(p[1]).toBeLessThan(measure.bottom);
			if (kind === "beaker") expect(far).toBeGreaterThan(radius * 1.25);
			for (let i = 0; i < index.length; i += 3) {
				if ([0, 1, 2].every((k) => p[index[i + k]! * 3 + 1]! < 1e-8))
					throw new Error("coplanar with bench");
			}
			expect(measure.fullMl).toBeGreaterThan(capacityMl);
			expect(marks.at(-1)!.y).toBeLessThan(height);
			expect(marks.at(-1)!.ml).toBe(capacityMl);
			for (const { ml, y } of marks)
				expect(measure.section(y).ml).toBeCloseTo(ml, 9);
		},
	);
	test(
		kind +
			" keeps the charge within the wall at every mark, even when sought backwards",
		() => {
			const shape = glassShape({ kind, capacityMl: 125 });
			const vessel = contents(shape);
			const geo = vessel.mesh.geometry;
			const p = geo.getAttribute("position");
			for (const ml of [
				0,
				0.001,
				6.25,
				...shape.marks.map((mark) => mark.ml),
				62.5,
				125,
				2,
				0,
				62.5,
			]) {
				const h = vessel.set(ml, { meniscus: 0 });
				expect(vessel.mesh.visible).toBe(ml > 0);
				if (!ml) continue;
				expect(vessel.mesh.geometry).toBe(geo);
				// Measure the geometry itself, including both polygon and Float32 errors.
				expect(Math.abs(drawnMl(geo) / ml - 1)).toBeLessThan(0.001);
				const level = vessel.set(ml, { meniscus: 2 });
				expect(level).toBe(h);
				const { measure } = shape;
				let high = 0,
					overshoot = -Infinity;
				const last = geo.index!.getX(geo.drawRange.count - 1);
				for (let i = 0; i <= last; i++) {
					const y = p.getY(i);
					high = Math.max(high, y);
					const r = measure.section(Math.max(measure.bottom, y)).radius;
					overshoot = Math.max(overshoot, Math.hypot(p.getX(i), p.getZ(i)) - r);
				}
				expect(high).toBeGreaterThan(h);
				expect(overshoot).toBeLessThan(1e-7);
			}
			vessel.dispose();
		},
	);
}
test("a given volume reads at different heights, and doubling dimensions gives eight times as much", () => {
	const beaker = glassShape({ kind: "beaker" });
	const flask = glassShape({ kind: "flask" });
	expect(flask.measure.heightAt(100)).toBeLessThan(
		beaker.measure.heightAt(100),
	);
	expect(flask.marks[9]!.y - flask.marks[8]!.y).toBeGreaterThan(
		2 * (flask.marks[1]!.y - flask.marks[0]!.y),
	);
	const big = glassShape({ kind: "flask", capacityMl: 2000 });
	expect(big.measure.heightAt(800)).toBeCloseTo(
		2 * flask.measure.heightAt(100),
		10,
	);
});

test("shared bottle shapes have independent fills and stoppers, and release with the last user", () => {
	const first = glassware("bottle", { graduations: false, glass: "amber" });
	const next = glassware("bottle", { graduations: false, stoppered: false });
	const shell = (first.root.children[0] as Mesh).geometry;
	expect((next.root.children[0] as Mesh).geometry).toBe(shell);
	const fill = first.root.children[1] as Mesh;
	const other = next.root.children[1] as Mesh;
	expect(fill.geometry).not.toBe(other.geometry);
	expect(first.stopper!.visible).toBe(true);
	expect(next.stopper!.visible).toBe(false);
	const y = first.set(42);
	expect(first.volumeAt(y)).toBeCloseTo(42, 10);
	expect(other.visible).toBe(false);
	const before = fill.geometry.getAttribute("position").array.slice();
	first.set(99);
	first.set(0);
	expect(first.set(42, { color: 0xc3d7e0, cloudiness: 1 })).toBe(y);
	expect(fill.geometry.getAttribute("position").array).toEqual(before);
	expect(() => first.set(251)).toThrow(RangeError);
	expect(() => first.set(-1)).toThrow(RangeError);
	expect(() => first.set(100, { opacity: NaN })).toThrow(RangeError);
	expect(() => first.set(100, { cloudiness: 2 })).toThrow(RangeError);
	let disposed = 0;
	shell.addEventListener("dispose", () => disposed++);
	first.dispose();
	first.dispose();
	expect(disposed).toBe(0);
	next.set(12);
	next.dispose();
	expect(disposed).toBe(1);
});

for (const kind of ["beaker", "flask", "bottle", "vial"] as const) {
	test(
		kind + " cuts the actual wall horizontally under a scaled, rotated parent",
		() => {
			const parent = new Group();
			const v = glassware(kind, { graduations: false, stoppered: false });
			parent.add(v.root);
			parent.position.set(3, 0.7, -4);
			parent.rotation.set(0.23, 0.4, 0.16);
			parent.scale.set(1.05, 0.96, 1.12);
			v.root.scale.set(0.8, 1.4, 1 / 1.12);
			const mesh = v.root.children[1] as Mesh;
			const upright = mesh.geometry;
			const vertex = new Vector3();
			const check = (ml: number) => {
				const level = v.set(ml);
				const volume = Math.min(ml, v.retainedMl);
				expect(mesh.visible).toBe(volume > 0);
				if (!mesh.visible) return;
				const geo = mesh.geometry;
				expect(Math.abs(drawnMl(geo) - volume)).toBeLessThan(0.0002);
				const p = geo.getAttribute("position"),
					surface = geo.getAttribute("surface");
				const m = v.root.matrixWorld.elements;
				const worldY = m[13] + level * Math.hypot(m[1], m[5], m[9]);
				let error = 0,
					overshoot = -Infinity,
					top = 0;
				for (let j = 0; j < geo.drawRange.count; j++) {
					const i = geo.index!.getX(j);
					const y = vertex
						.fromBufferAttribute(p, i)
						.applyMatrix4(v.root.matrixWorld).y;
					overshoot = Math.max(overshoot, y - worldY);
					if (surface.getX(i)) {
						top++;
						error = Math.max(error, Math.abs(y - worldY));
					}
				}
				expect(top).toBeGreaterThan(2);
				expect(error).toBeLessThan(2e-8);
				expect(overshoot).toBeLessThan(2e-8);
			};
			for (const a of [0, -0.42, 0.71, 1.08, 1.3, -1.46]) {
				v.root.rotation.set(-0.14, 0.33, a);
				for (const ml of [0, 0.1, 0.42 * v.capacityMl, v.capacityMl]) check(ml);
			}
			parent.rotation.set(0, 0, 0);
			v.root.rotation.set(0, 0, Math.PI / 2);
			check(v.capacityMl);
			if (kind === "beaker") expect(v.retainedMl).toBe(0);
			else expect(v.retainedMl).toBeGreaterThan(0);
			v.root.rotation.z = Math.PI;
			check(1);
			expect(mesh.visible).toBe(false);
			v.root.rotation.z = 0;
			v.set(5);
			expect(mesh.geometry).toBe(upright);
			v.dispose();
		},
	);
}
test("a cork closes the neck even upside down; removing it exposes the mouth", () => {
	const jar = glassware("bottle", { graduations: false });
	jar.root.rotation.z = Math.PI;
	jar.set(150);
	const fill = jar.root.children[1] as Mesh;
	expect(drawnMl(fill.geometry)).toBeCloseTo(150, 4);
	const p = fill.geometry.getAttribute("position");
	let top = 0;
	for (let j = 0; j < fill.geometry.drawRange.count; j++)
		top = Math.max(top, p.getY(fill.geometry.index!.getX(j)));
	expect(top).toBeCloseTo(jar.height - 0.011, 7);
	jar.stopper!.removeFromParent();
	jar.set(150);
	expect(fill.visible).toBe(false);
	expect(jar.retainedMl).toBe(0);
	jar.root.add(jar.stopper!);
	jar.set(150);
	expect(drawnMl(fill.geometry)).toBeCloseTo(150, 4);
	jar.dispose();
});

test("setting the charge once also follows a parent animated at render time", () => {
	const flask = glassware("flask", { graduations: false });
	const parent = new Group();
	parent.add(flask.root);
	flask.set(40);
	const mesh = flask.root.children[1] as Mesh;
	const upright = mesh.geometry;
	parent.rotation.z = 1.35;
	parent.updateMatrixWorld();
	const cut = mesh.geometry;
	expect(cut).not.toBe(upright);
	expect(drawnMl(cut)).toBeCloseTo(40, 4);
	const p = cut.getAttribute("position");
	const surface = cut.getAttribute("surface");
	const h = new Vector3();
	let low = Infinity,
		high = -Infinity;
	for (let i = 0; i < cut.drawRange.count; i++) {
		const index = cut.index!.getX(i);
		if (!surface.getX(index)) continue;
		const { y } = h
			.fromBufferAttribute(p, index)
			.applyMatrix4(mesh.matrixWorld);
		low = Math.min(low, y);
		high = Math.max(high, y);
	}
	expect(high).toBeGreaterThanOrEqual(low);
	expect(high - low).toBeLessThan(1e-8);
	parent.rotation.z = 0;
	parent.updateMatrixWorld();
	expect(mesh.geometry).toBe(upright);
	flask.dispose();
});

test("round-bottom tubes keep the same wall thickness and measure small fills from the pole", () => {
	for (const dimensions of [
		{ diameter: 0.01, high: 0.075, wall: 0.0015, rim: "plain" },
		{ diameter: 0.016, high: 0.15, wall: 0.001, rim: "rolled" },
		{ diameter: 0.025, high: 0.2, wall: 0.00065, rim: "rolled" },
	] as const) {
		const shape = glassShape({ kind: "testTube", ...dimensions });
		const { glass, radius, height, inner, measure, marks } = shape;
		expect(faultsOfShape(glass)).toEqual([]);
		expect(radius).toBe(dimensions.diameter / 2);
		expect(height).toBe(dimensions.high);
		expect(measure.bottom).toBeCloseTo(dimensions.wall, 10);
		expect(glass.position[1]).toBe(0);
		const bore = radius - dimensions.wall;
		for (const [r, y] of inner)
			if (y <= radius) expect(Math.hypot(r, radius - y)).toBeCloseTo(bore, 10);
		const vessel = contents(shape);
		const geo = vessel.mesh.geometry;
		expect(vessel.set(0)).toBe(measure.bottom);
		expect(vessel.mesh.visible).toBe(false);
		for (const ml of [0.001, 0.05, ...marks.map((m) => m.ml), 0.05]) {
			const y = vessel.set(ml, { meniscus: 0 });
			expect(y).toBeLessThan(height);
			expect(measure.section(y).ml).toBeCloseTo(ml, 9);
			expect(Math.abs(drawnMl(geo) / ml - 1)).toBeLessThan(0.001);
		}
		vessel.dispose();
	}
});
test("tubes share glass only at matching dimensions, and an open tube drains horizontally", () => {
	const make = (diameter: number) =>
		glassware("testTube", { diameter, graduations: false });
	const a = make(0.016),
		b = make(0.016),
		wide = make(0.021);
	expect(a.shape).toBe(b.shape);
	expect(a.shape).not.toBe(wide.shape);
	expect(a.capacityMl).toBe(20);
	expect(wide.capacityMl).toBeGreaterThan(a.capacityMl);
	expect(() =>
		glassShape({ kind: "testTube", diameter: 0.01, capacityMl: 25 }),
	).toThrow(RangeError);
	expect(() => glassShape({ kind: "testTube", wall: 0 })).toThrow(RangeError);
	expect(() => glassShape({ kind: "flask", rim: "plain" })).toThrow(RangeError);
	const liquid = a.root.children[1] as Mesh;
	a.root.rotation.z = 0.6;
	const level = a.set(6);
	expect(drawnMl(liquid.geometry)).toBeCloseTo(6, 4);
	a.root.rotation.z = Math.PI / 2;
	a.set(6);
	expect(a.retainedMl).toBe(0);
	expect(liquid.visible).toBe(false);
	a.root.rotation.z = 0.6;
	expect(a.set(6)).toBe(level);
	for (const tube of [a, b, wide]) tube.dispose();
});

test("each rack opening clears the whole tube and leads to its own seat", () => {
	for (const [diameter, high, columns, rows] of [
		[0.01, 0.075, 1, 1],
		[0.016, 0.15, 6, 1],
		[0.025, 0.2, 10, 3],
	] as const) {
		const model = testtuberack({
			diameter,
			tubeHeight: high,
			columns,
			rows,
			clearance: 0.0006,
			gap: 0.009,
		});
		const rack = built(model);
		const tube = glassware("testTube", { diameter, high, graduations: false });
		const spots = Object.values(model.spots!);
		expect(spots).toHaveLength(columns * rows);
		const ray = new Raycaster();
		for (const {
			at: [x, y, z],
		} of spots) {
			const below = (offset: number) => {
				ray.set(new Vector3(x + offset, high + y, z), new Vector3(0, -1, 0));
				return ray.intersectObject(rack, true)[0]!;
			};
			const seat = below(0);
			expect(seat.object.name).toBe("seats");
			expect(seat.point.y).toBeCloseTo(y, 7);
			for (const side of [-1, 1]) {
				expect(below(side * (tube.radius + 0.0003)).point.y).toBeLessThan(y);
				expect(below(side * (tube.radius + 0.002)).point.y).toBeGreaterThan(
					y + 0.5 * high,
				);
			}
		}
		tube.dispose();
		released(rack);
	}
});

test("the ribbed tube cap fits the same mouth on the loose prop and the sealed liquid, at every size", () => {
	for (const size of [
		{
			diameter: 0.01,
			high: 0.075,
			wall: 0.0015,
			rim: "plain",
			cap: "white-plastic",
		},
		{
			diameter: 0.016,
			high: 0.15,
			wall: 0.001,
			rim: "rolled",
			cap: "blue-plastic",
		},
		{
			diameter: 0.025,
			high: 0.2,
			wall: 0.00065,
			rim: "rolled",
			cap: "green-plastic",
		},
		{
			diameter: 0.025,
			high: 0.075,
			wall: 0.0015,
			rim: "rolled",
			cap: "terra-plastic",
		},
	] as const) {
		const prop = testtube(size);
		const cap = prop.parts.find((p) => p.on === "cap")!;
		expect(cap.stuff).toBe(size.cap);
		expect(prop.size[1]).toBeCloseTo(size.high, 7);
		expect(prop.size[0]).toBeLessThan(size.diameter + 0.009);
		const tube = glassware("testTube", { ...size, graduations: false });
		expect(prop.joints![0]!.at[1]).toBe(tube.height);
		expect(tube.shape.cap!.position).toEqual(cap.shape.position);
		expect(cap.shape.position[1]).toBeCloseTo(tube.shape.measure.top, 7);
		const liquid = tube.root.children[1] as Mesh;
		tube.root.rotation.z = Math.PI;
		const amount = tube.capacityMl * 0.7;
		tube.set(amount);
		expect(tube.sealed).toBeTrue();
		expect(tube.retainedMl).toBe(tube.capacityMl);
		expect(drawnMl(liquid.geometry)).toBeCloseTo(amount, 4);
		const lid = tube.stopper!;
		lid.position.y = 0.016;
		tube.root.updateMatrixWorld();
		expect(tube.sealed).toBeFalse();
		expect(tube.retainedMl).toBe(0);
		expect(liquid.visible).toBeFalse();
		lid.position.y = 0;
		tube.root.updateMatrixWorld();
		expect(drawnMl(liquid.geometry)).toBeCloseTo(amount, 4);
		lid.removeFromParent();
		expect(tube.sealed).toBeFalse();
		tube.dispose();
	}
	const scaled = glassware("testTube", {
		capacityMl: 160,
		cap: "blue-plastic",
		graduations: false,
	});
	expect(scaled.shape.cap!.position[1]).toBeCloseTo(
		scaled.shape.measure.top,
		7,
	);
	scaled.dispose();
	expect(() => glassShape({ kind: "vial", cap: "blue-plastic" })).toThrow(
		RangeError,
	);
});
