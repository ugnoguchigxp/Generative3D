/** The same signed districts for walking, looking back and jumping directly into a shot. */
import { Group } from "three";
import {
	centre,
	checkChoice,
	district,
	districtAt,
	districtFloor,
	greekFloor,
	neighbourhood,
	roadAt,
	skyline,
	span,
	startOf,
	type GreekTown,
	type District,
	type StreetChoice,
} from "../../algorithms/greek-town";
import {
	createGreekTown,
	type loadGreekModels,
} from "../../parts/greek-town/three";

export function streetMap(t: GreekTown, choice?: StreetChoice) {
	if (choice) checkChoice(choice);
	const plans = new Map<number, District>();
	function at(n: number) {
		let d = plans.get(n);
		if (!d) {
			d = district(t, n, n === choice?.number ? choice.scene : "auto");
			// A floor probe at a distant address must not retain every intervening map.
			if (plans.size >= 16) plans.delete(plans.keys().next().value!);
			plans.set(n, d);
		}
		return d;
	}
	function floor(x: number, z: number) {
		if (!Number.isFinite(x + z)) return;
		const n = districtAt(x);
		if (n) return districtFloor(at(n), x - startOf(n), z - centre.z);
		const south = t.streets[1]!;
		if (
			(x < south.x || x > south.x + south.wide) &&
			Math.abs(z - centre.z) < 2.1
		)
			return 0;
		return greekFloor(t, x, z);
	}
	function axis(x: number) {
		const n = districtAt(x);
		const section = n ? roadAt(at(n), x - startOf(n)) : { z: 0, y: 0 };
		return { x, y: section.y, z: section.z + centre.z };
	}
	return { at, floor, axis };
}

type Block = { plan: District; near: boolean; group: Group };
export type Stock = Awaited<ReturnType<typeof loadGreekModels>>;
export async function createGreekStreets(
	t: GreekTown,
	models?: Stock,
	choice?: StreetChoice,
) {
	let map = streetMap(t, choice);
	const core = await createGreekTown(t, models, true);
	const group = new Group();
	group.add(core.group);
	let sky = core.section(t, skyline(t.values.polis), "skyline");
	group.add(sky);
	const kept = new Map<number, Block>();
	function remove(n: number, block: Block) {
		core.release(block.group);
		kept.delete(n);
	}
	function update(next: GreekTown, chosen?: StreetChoice) {
		const nextMap = streetMap(next, chosen);
		const reset =
			t.seed !== next.seed ||
			t.values.polis !== next.values.polis ||
			t.values.roof !== next.values.roof ||
			t.values.upper !== next.values.upper;
		for (const [n, b] of kept)
			if (reset || nextMap.at(n).scene !== b.plan.scene) remove(n, b);
		if (t.values.polis !== next.values.polis) {
			core.release(sky);
			sky = core.section(next, skyline(next.values.polis), "skyline");
			group.add(sky);
		}
		core.update(next);
		t = next;
		map = nextMap;
	}
	function focus(x: number, z: number) {
		const left = districtAt(x - 240),
			right = districtAt(x + 240);
		const origin = x > 320 || x < -160 ? Math.trunc(x / 128) * 128 : 0;
		let changed = false;
		for (const [n, b] of kept)
			if (n < left || n > right) {
				remove(n, b);
				changed = true;
			}
		core.group.visible = left <= 0 && right >= 0;
		core.group.position.x = -origin;
		sky.position.set(x - origin, 0, z);
		for (let n = left; n <= right; n++) {
			if (n === 0) continue;
			const start = startOf(n);
			const near = Math.abs(x - (start + span / 2)) < span * 1.65;
			let b = kept.get(n);
			if (!b || b.near !== near) {
				const plan = map.at(n);
				const part = core.section(
					t,
					neighbourhood(plan, near),
					"district-" + n,
				);
				if (near) core.plant(plan.trees, part);
				if (b) remove(n, b);
				group.add(part);
				b = { plan, near, group: part };
				kept.set(n, b);
				changed = true;
			}
			b.group.position.set(start - origin, 0, centre.z);
		}
		return { changed, origin, count: kept.size };
	}
	function dispose() {
		for (const [n, b] of kept) remove(n, b);
		core.release(sky);
		core.dispose();
		group.removeFromParent();
	}
	return {
		group,
		update,
		focus,
		dispose,
		get map() {
			return map;
		},
	};
}
