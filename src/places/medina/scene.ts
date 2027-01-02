import { Group, Mesh } from "three";
import { joined } from "../../algorithms/house/pieces";
import { HOME, yard, type At, type Yard } from "../../algorithms/medina/build";
import {
	courtyard,
	dwelling,
	foundation,
	outline,
} from "../../algorithms/medina/courts";
import {
	district,
	keyOf,
	local,
	offset,
	size,
	type Address,
	type Block,
	type Rect,
	type World,
} from "../../algorithms/medina/district";
import { horizon } from "../../algorithms/medina/street";
import { walkable } from "../../algorithms/medina/walk";
import { medinaKit, type MedinaModels } from "../../parts/medina/three";

export type Job = { world: World; at: Address; index: number };
/** Negative indices are courtyards. Detailed geometry can be prepared in a worker. */
export function buildDetail(w: World, b: Block, index: number) {
	return index < 0
		? courtyard(w, b.courts[-1 - index]!)
		: dwelling(b, index, true);
}
const distance = ([l, t, r, b]: Rect, x: number, z: number) =>
	Math.hypot(Math.max(l - x, x - r, 0), Math.max(t - z, z - b, 0));
const whole: Rect = [0, 0, size, size];

export async function createMedinaPlace(
	w: World,
	study: {
		fixed: Yard;
		leaf: Yard;
		pivot: readonly [number, number, number];
		angle: number;
	},
	models?: MedinaModels,
) {
	const kit = await medinaKit(models);
	const group = new Group();
	const far = yard();
	horizon(far, { ...district(w).town, seed: w.key });
	const sky = kit.build([["land", far]]);
	group.add(sky.group);
	type Geometry = ReturnType<typeof kit.build>;
	function block(at: Address) {
		const plan = district(w, at),
			base = foundation(plan);
		const rough = yard();
		function append(index: number, box: Rect, simple: Yard) {
			const begin = rough.shape.index.length;
			joined(rough.shape, HOME, simple.shape);
			return {
				index,
				box,
				begin,
				end: rough.shape.index.length,
				detail: undefined as Geometry | undefined,
				door: undefined as Group | undefined,
			};
		}
		const parts = [
			...plan.courts.map((c, i) => append(-i - 1, c.box, outline(c))),
			...plan.plots.map((p, i) => append(i, p, dwelling(plan, i, false))),
		];
		const built = kit.build([
			["ground", base],
			["fronts", rough],
		]);
		const faces = (built.group.getObjectByName("fronts") as Mesh).geometry
			.index!;
		const indices = faces.array.slice();
		function put(p: (typeof parts)[number], own?: Geometry) {
			if (p.detail) kit.release(p.detail.group);
			p.detail = own;
			if (!own) p.door = undefined;
			if (own) {
				built.group.add(own.group);
				faces.array.fill(0, p.begin, p.end);
			} else faces.array.set(indices.subarray(p.begin, p.end), p.begin);
			faces.addUpdateRange(p.begin, p.end - p.begin);
			faces.needsUpdate = true;
		}
		group.add(built.group);
		return { plan, built, parts, put };
	}
	type Kept = ReturnType<typeof block>;
	type Task = { cell: Kept; part: Kept["parts"][number]; range: number };
	const cells = new Map<string, Kept>();
	let work: Task[] = [],
		missing: { at: Address; x: number; z: number; range: number }[] = [];
	let anchor: Address | undefined,
		last: At = [Infinity, Infinity];
	let closed = false;
	const wanted = new Set<Kept["parts"][number]>();
	function queue(cell: Kept) {
		const { x, z } = cell.built.group.position;
		for (const part of cell.parts) {
			const d = distance(part.box, last[0] - x, last[1] - z);
			const limit =
				part.index < 0
					? 66
					: cell.plan.town.plots[part.index]?.use === "mosque"
						? 125
						: 39;
			if (d <= limit) {
				wanted.add(part);
				if (!part.detail) work.push({ cell, part, range: d });
			} else if (part.detail) cell.put(part);
		}
	}
	function add({ at, x, z }: (typeof missing)[number]) {
		const cell = block(at);
		cell.built.group.position.set(x, 0, z);
		cells.set(keyOf(at), cell);
		queue(cell);
	}
	/** Rebase without moving anything relative to the eye. Only a 5 by 5 square can be resident. */
	function view(at: Address, eye: At, force = false) {
		if (closed) throw new Error("閉じた町です");
		sky.group.position.set(eye[0], 0, eye[1]);
		const moved = !anchor || keyOf(anchor) !== keyOf(at);
		if (!force && !moved && Math.hypot(eye[0] - last[0], eye[1] - last[1]) < 4)
			return false;
		anchor = at;
		last = eye;
		work = [];
		missing = [];
		wanted.clear();
		for (const [id, cell] of cells) {
			const dx = cell.plan.at.ix - at.ix,
				dz = cell.plan.at.iz - at.iz;
			if (dx < -2n || dx > 2n || dz < -2n || dz > 2n) {
				cells.delete(id);
				kit.release(cell.built.group);
				continue;
			}
			cell.built.group.position.set(Number(dx) * size, 0, Number(dz) * size);
			queue(cell);
		}
		for (let a = -2; a <= 2; a++)
			for (let b = -2; b <= 2; b++) {
				const next = offset(at, a, b);
				if (cells.has(keyOf(next))) continue;
				const x = size * a,
					z = size * b;
				missing.push({
					at: next,
					x,
					z,
					range: distance(whole, eye[0] - x, eye[1] - z),
				});
			}
		missing.sort((a, b) => a.range - b.range);
		// Always prepare the ground underfoot and through the nearest junction before returning.
		while (missing[0] && missing[0].range < 12) add(missing.shift()!);
		work.sort((a, b) => a.range - b.range);
		return true;
	}
	function more() {
		const next = missing.shift();
		if (!next) return false;
		add(next);
		work.sort((a, b) => a.range - b.range);
		return true;
	}
	function task() {
		const next = work.shift();
		if (!next) return;
		const { cell, part } = next;
		const job: Job = { world: w, at: cell.plan.at, index: part.index };
		return {
			job,
			build: () => buildDetail(w, cell.plan, part.index),
			apply(y: Yard) {
				if (closed || !wanted.has(part) || part.detail) return false;
				const detail = kit.build([["house", y]]);
				if (part.index < 0) {
					const c = cell.plan.courts[-part.index - 1]!;
					const room = kit.build([["study", study.fixed]]);
					const leaf = kit.build([["door", study.leaf]]).group;
					leaf.position.set(...study.pivot);
					leaf.rotation.y = study.angle;
					room.group.add(leaf);
					part.door = leaf;
					const dx = c.box[2] - 4.2;
					room.group.position.set(dx, 0, c.z);
					detail.group.add(room.group);
					detail.lamps.push([dx, 2.85, c.z]);
				}
				cell.put(part, detail);
				return true;
			},
		};
	}
	/** A shot freezes every LOD choice before it renders, independent of the previous seek. */
	function settle() {
		while (more()) {}
		for (let t = task(); t; t = task()) t.apply(t.build());
	}
	return {
		group,
		view,
		task,
		more,
		settle,
		setDoor(at: Address, name: string, opening: number) {
			if (!(opening >= 0 && opening <= 1))
				throw new RangeError("開き具合は0から1です");
			const cell = cells.get(keyOf(at));
			const door = cell?.parts.find(
				(p) => p.index < 0 && cell.plan.courts[-p.index - 1]?.name === name,
			)?.door;
			if (!door) return false;
			door.rotation.y = study.angle * opening;
			return true;
		},
		night: kit.night,
		get stats() {
			let details = 0;
			for (const cell of cells.values())
				for (const p of cell.parts) if (p.detail) details++;
			return {
				blocks: cells.size,
				details,
				pending: work.length + missing.length,
			};
		},
		get lamps() {
			const out: At3[] = [];
			for (const { built, parts } of cells.values()) {
				const { x, z } = built.group.position;
				for (const p of [built, ...parts.map((p) => p.detail)]) {
					if (p) for (const [u, v, k] of p.lamps) out.push([x + u, v, z + k]);
				}
			}
			return out;
		},
		groundAt(x: number, z: number) {
			if (!anchor || closed) return;
			const { at, point } = local(anchor, [x, z]);
			const b = cells.get(keyOf(at))?.plan ?? district(w, at);
			return walkable(b, point) ? 0 : undefined;
		},
		dispose() {
			if (closed) return;
			closed = true;
			work = [];
			missing = [];
			wanted.clear();
			cells.clear();
			kit.release(group);
			group.clear();
			kit.dispose();
		},
	};
}
type At3 = readonly [number, number, number];
