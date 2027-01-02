import { expect, test } from "bun:test";
import * as T from "three";
import { gallery } from "../film/mine";
import { section, width, checkLoad, lamp } from "../film/mine/section";
import { lining, span } from "../film/mine/rock";
import { readPart } from "../scripts/film/json/source";
import type { Mine } from "../scripts/film/bernissart/parts";

const { tunnel } = await readPart<Mine>("works/bernissart/mine.json");

function signature(obj: T.Object3D) {
	const out: number[] = [];
	obj.traverse((m) => {
		if (m instanceof T.Mesh) {
			const geo: T.BufferGeometry = m.geometry;
			for (const k of ["position", "normal", "color", "uv"]) {
				const a = geo.getAttribute(k);
				if (a) out.push(Bun.hash.crc32(a.array));
			}
			if (geo.index) out.push(Bun.hash.crc32(geo.index.array));
		}
	});
	return out;
}
test("境の断面は独立に作っても隣の縁と位置・法線・色・模様が一致する", () => {
	const p = section({
		through: true,
		base: 3.14,
		top: 2.37,
		spacing: 1.34,
		ties: 0.67,
	});
	for (const s of [-span, 0, 100000]) {
		const a = lining(p, 731, s),
			b = lining(p, 731, s + span);
		const last = a.getAttribute("position"),
			first = b.getAttribute("position");
		let n = 0;
		while (n < first.count && first.getZ(n) === 0) n++;
		expect(n).toBeGreaterThan(70);
		for (let i = 0; i < n; i++) {
			const j = last.count - n + i;
			expect(last.getZ(j)).toBe(span);
			expect(last.getX(j)).toBe(first.getX(i));
			expect(last.getY(j)).toBe(first.getY(i));
			for (const key of ["normal", "color", "uv"]) {
				const before = a.getAttribute(key),
					after = b.getAttribute(key);
				for (let k = 0; k < before.itemSize; k++) {
					const diff = before.getComponent(j, k) - after.getComponent(i, k);
					expect(key === "uv" ? diff % 1 : diff).toBeCloseTo(0, 6);
				}
			}
		}
		a.dispose();
		b.dispose();
	}
});
test("両方向の移動、原点の変更、100 km 先からの帰りで共通部分を維持し、圏外を捨てる", () => {
	// The lamps at −8 and 12 lie exactly on section boundaries.
	const route = gallery({ through: true, reach: 8, spacing: 1 }, 1878);
	const visit = (s: number) => {
		const origin = route.at(s);
		expect(s - origin).toBeGreaterThanOrEqual(0);
		expect(s - origin).toBeLessThan(span);
		expect(route.g.children.map((o) => o.position.z)).toEqual([
			-8, -4, 0, 4, 8,
		]);
		expect(route.face).toBeUndefined();
		const lights = route.g.children.flatMap((chunk) =>
			chunk.children
				.filter((c) => c instanceof T.Group)
				.map((c) => [
					c.position.x,
					c.position.y,
					c.position.z + chunk.position.z + origin,
				]),
		);
		const first = Math.ceil((origin - 8 - 2) / 5);
		expect(lights).toEqual(
			Array.from({ length: 4 }, (_, i) => {
				const { x, y, s } = lamp(route.values, first + i);
				return [x, y, s];
			}),
		);
		return route.g.children[2]!;
	};
	const a = visit(0),
		before = signature(a);
	let disposed = 0;
	(a.children[0] as T.Mesh).geometry.addEventListener(
		"dispose",
		() => disposed++,
	);
	expect(visit(3.99)).toBe(a);
	visit(4);
	expect(route.g.children[1]).toBe(a);
	expect(disposed).toBe(0);
	const far = signature(visit(100001.2));
	expect(disposed).toBe(1);
	expect(signature(visit(-100001.2))).not.toEqual(far);
	visit(99999);
	expect(signature(visit(100001.2))).toEqual(far);
	visit(-0.01);
	expect(signature(visit(0))).toEqual(before);
	expect(visit(0)).not.toBe(a);
	route.dispose();
	expect(route.g.children).toHaveLength(0);
}, 15000);
test("切羽を離れた後も同じ種で同じ壁に戻る。種で地層が変わる", () => {
	const mine = gallery({ reach: 4 }, 8);
	expect(() => mine.at(-1)).toThrow();
	expect(() => mine.at(Infinity)).toThrow();
	expect(() => mine.at(Number.MAX_SAFE_INTEGER)).toThrow();
	mine.at(0);
	const a = signature(mine.face!);
	mine.at(20);
	expect(mine.face).toBeUndefined();
	mine.at(0);
	expect(signature(mine.face!)).toEqual(a);
	mine.dispose();
	const p = section({});
	const l = lining(p, 1, 0),
		r = lining(p, 2, 0);
	expect(l.getAttribute("position").array).not.toEqual(
		r.getAttribute("position").array,
	);
	l.dispose();
	r.dispose();
}, 15000);
test("荷の高さで測る幅とランプの張り出し。通らない組合せを禁止する", () => {
	const p = section({});
	expect(width(p, p.height)).toBeCloseTo(p.top);
	expect(checkLoad(p, 1.99, 1.41)).toBeCloseTo(0.2046, 3);
	expect(lamp(p, 0).s).toBeCloseTo(2.2);
	expect(() => checkLoad(p, 2.6, 1.41)).toThrow("柱");
	expect(() => checkLoad(p, 2.13, 2.14)).toThrow("灯具");
	expect(() => checkLoad(p, 1.2, 2.4)).toThrow("梁");
	for (const o of [
		{ spacing: 0 },
		{ ties: 0 },
		{ track: 3 },
		{ reach: Infinity },
		{ height: -1 },
		{ dip: NaN },
		{ dip: Math.PI / 2 },
		{ clay: -1 },
		{ timber: 0 },
	])
		expect(() => section(o)).toThrow();
});
test("切羽は両端を覆い、つるはしの先は土に届く。搬出時だけ掘り跡に替わる", () => {
	const m = tunnel();
	m.show("strike", 0.356);
	m.g.updateMatrixWorld(true);
	const tip = m.pick.localToWorld(new T.Vector3(-0.133, 0.494, 0));
	const probe = new T.Raycaster(
		new T.Vector3(tip.x, tip.y, 0),
		new T.Vector3(0, 0, -1),
	);
	expect(probe.intersectObject(m.crust)[0]!.point.z).toBeCloseTo(tip.z, 5);
	m.show("joint", 0.5);
	expect(m.crust.visible).toBe(false);
	function seesBone(x: number, y: number) {
		probe.ray.origin.set(x, y, 0);
		const ray = probe.intersectObject(m.g).filter((h) => {
			for (let q: T.Object3D | null = h.object; q; q = q.parent)
				if (!q.visible) return false;
			return true;
		});
		return ray[0]!.object.parent === m.seam;
	}
	expect(seesBone(-1.19, 1.073)).toBe(false);
	expect(seesBone(-0.39, 1.39)).toBe(true);
	expect(seesBone(0.33, 1.68)).toBe(true);
	expect(seesBone(1.18, 1.4)).toBe(false);
	expect(m.cart.space).toBeGreaterThan(0.15);
	m.show("blocks", 0.75);
	expect(m.seam.visible).toBe(false);
	expect(m.cart.g.visible).toBe(true);
	const before = new T.Box3().setFromObject(m.cart.g, true);
	expect(before.min.y).toBeCloseTo(0.15, 2);
	m.show("blocks", 0.08);
	expect(new T.Box3().setFromObject(m.cart.g, true).max.z).toBeLessThan(
		before.min.z,
	);
	m.show("blocks", 0.75);
	expect(new T.Box3().setFromObject(m.cart.g, true).equals(before)).toBe(true);
	m.show("gold", 0);
	expect(m.seam.visible && m.crust.visible && !m.cart.g.visible).toBe(true);
	m.dispose();
}, 15000);
