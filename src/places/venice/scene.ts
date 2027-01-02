import { Group, Mesh, Vector3, type Texture } from "three";
import {
	around,
	length,
	sectionOf,
	type Itinerary,
	type Section,
} from "../../algorithms/venice/sections";
import {
	aged,
	canal,
	goods,
	shopSigns,
	type loadVeniceModels,
} from "../../parts/venice/three";
import { street } from "./street";

type Stock = Awaited<ReturnType<typeof loadVeniceModels>>;
function block(t: Section, wall: ReturnType<typeof aged>, stock: Stock) {
	const group = new Group(),
		props = new Group();
	const { items, lights, build } = street(t, { x: 0, y: 0, z: 0, turn: 0 });
	const signs = shopSigns(t);
	let ware: ReturnType<typeof goods> | undefined;
	function* raise() {
		for (const geometry of build()) {
			const m = new Mesh(geometry, wall);
			m.castShadow = m.receiveShadow = true;
			group.add(m);
			yield;
		}
		ware = goods(items, stock);
		props.add(ware.props);
		for (const sign of signs) group.add(sign);
	}
	const work = raise();
	return {
		group,
		props,
		t,
		lights,
		step: () => work.next().done,
		dispose() {
			work.return();
			group.removeFromParent();
			props.removeFromParent();
			ware?.dispose();
			for (const m of signs) {
				m.material.map?.dispose();
				m.material.dispose();
				m.geometry.dispose();
			}
			for (const m of group.children)
				if (m instanceof Mesh && m.material === wall) m.geometry.dispose();
		},
	};
}

/** The caller supplies an eye in block-local coordinates. Houses, lights, water and shadows change origin together. */
export function canals(
	route: Itinerary,
	stock: Stock,
	reflection: { value: Texture | null },
) {
	const { water, clock, night, shade } = canal(
		{ values: route.values, bridges: [] },
		reflection,
	);
	const wall = aged(route.values.tide);
	const group = new Group(),
		props = new Group(),
		lights: Vector3[] = [];
	group.add(water, props);
	const blocks = new Map<number, ReturnType<typeof block>>();
	const at = (n: number) => blocks.get(n)?.t ?? sectionOf(route, n);
	let centre: number | undefined;
	function align(n: number) {
		lights.length = 0;
		const visible = [...blocks.values()].filter(
			(b) => Math.abs(b.t.number - n) <= 1,
		);
		for (const b of visible) {
			const z = (n - b.t.number) * length;
			b.group.position.z = b.props.position.z = z;
			group.add(b.group);
			props.add(b.props);
			for (const p of b.lights) lights.push(new Vector3(p.x, p.y, p.z + z));
		}
		shade(
			visible.flatMap((b) =>
				b.t.bridges.map((a) => ({ ...a, z: a.z + b.group.position.z })),
			),
		);
	}
	function keep(n: number, z: number) {
		const wanted = around(n, z);
		for (const [i, b] of blocks)
			if (!wanted.includes(i)) {
				blocks.delete(i);
				b.dispose();
			}
		for (const i of wanted) {
			if (!blocks.has(i))
				blocks.set(i, block(sectionOf(route, i), wall, stock));
			const b = blocks.get(i)!;
			if (Math.abs(i - n) <= 1) {
				// Initial view or a direct jump. At walking speed the neighbours are ready long before entry.
				if (!b.group.parent) while (!b.step()) {}
			} else {
				b.group.removeFromParent();
				b.props.removeFromParent();
				b.step();
			}
		}
		if (centre === n) return false;
		centre = n;
		align(n);
		return true;
	}
	return {
		at,
		keep,
		group,
		props,
		lights,
		water,
		clock,
		count: () => blocks.size,
		night(share: number) {
			wall.night(share);
			night.value = share;
		},
		dispose() {
			for (const b of blocks.values()) b.dispose();
			blocks.clear();
			wall.dispose();
			water.material.dispose();
			water.geometry.dispose();
			group.removeFromParent();
		},
	};
}
