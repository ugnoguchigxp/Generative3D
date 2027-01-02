import { mix, type V } from "../vector";
import { cap, lining } from "./heads";
import { Kit, pi, tau, type Detail, type Mount, type Profile } from "./kit";
import type { Part } from "./types";

type Item = Mount & { p: Part; side: boolean; r: number; h: number };
const eps = 1e-7;
function outer(k: Kit, { p, h, r }: Item): Profile {
	if (p.profile) return p.profile;
	if (p.of === "fairing") return cap(k, r, h, p.straight ?? 0.43 * h);
	if (p.of === "nose") return cap(k, r, h, p.straight ?? 0.025 * h);
	if (p.of === "side-booster")
		return cap(k, r, h, (p.style === "short" ? 0.716 : 0.834) * h);
	return [
		[r, 0],
		[r, h],
	];
}
function radiusAt(rows: Profile, y: number) {
	const i = rows.findIndex((row) => row[1] >= y);
	if (i < 0) return rows.at(-1)![0];
	if (i === 0) return rows[0]![0];
	const [a, t] = rows[i - 1]!,
		[b, u] = rows[i]!;
	return mix(a, b, (y - t) / (u - t));
}

// The sum of two piecewise linear radii reaches its maximum at an endpoint
// or at one of the original stations. Tangencies and shared decks are legal.
function intersects(a: Item, b: Item, first: Profile, second: Profile) {
	const start = Math.max(a.point[1], b.point[1]),
		end = Math.min(a.point[1] + a.h, b.point[1] + b.h);
	if (start + eps >= end) return false;
	const distance = Math.hypot(a.point[0] - b.point[0], a.point[2] - b.point[2]);
	const overlap = (y: number) =>
		y >= start &&
		y <= end &&
		radiusAt(first, y - a.point[1]) + radiusAt(second, y - b.point[1]) >
			distance + eps;
	return (
		overlap(start) ||
		overlap(end) ||
		first.some((row) => overlap(a.point[1] + row[1])) ||
		second.some((row) => overlap(b.point[1] + row[1]))
	);
}
function insideBranch(items: Map<string, Item>, item: Item, cover: Item) {
	const at = cover.p.at;
	// Follow the mechanical connection even when the animation has separate roots.
	for (
		let part: Item | undefined = item;
		part?.p.at;
		part = items.get(part.p.at[0])
	) {
		const [parent, socket] = part.p.at;
		if (parent === cover.p.id || (parent === at?.[0] && socket === at[1]))
			return true;
	}
	return (
		!at &&
		item.point[1] >= cover.point[1] &&
		Math.hypot(item.point[0] - cover.point[0], item.point[2] - cover.point[2]) <
			cover.r
	);
}

export function fit(items: Map<string, Item>, detail: Detail) {
	const kit = new Kit(detail);
	const all = [...items.values()];
	const covers = all
		.filter((x) => x.p.of === "fairing")
		.map((item) => ({ item, rows: lining(kit, item.p, item.r, item.h) }));
	const enclosed = new Map(
		all.map((a) => [
			a,
			covers.filter(
				(c) =>
					a !== c.item &&
					a.p.of !== "fairing" &&
					insideBranch(items, a, c.item),
			),
		]),
	);
	const round = all
		.filter(
			(a) =>
				a.side ||
				[
					"stage",
					"ship",
					"side-booster",
					"external-tank",
					"pencil",
					"fairing",
					"nose",
					"kick",
					"capsule",
				].includes(a.p.of),
		)
		.map((item) => ({ item, rows: outer(kit, item) }));
	for (const [i, { item: a, rows }] of round.entries()) {
		for (const { item: b, rows: other } of round.slice(i + 1)) {
			if (
				enclosed.get(a)!.some((c) => c.item === b) ||
				enclosed.get(b)!.some((c) => c.item === a)
			)
				continue;
			if (intersects(a, b, rows, other))
				throw new RangeError(a.p.id + " overlaps " + b.p.id);
		}
	}
	const neighbors = all.filter(
		(b) => b.p.of === "side-booster" || b.p.of === "external-tank",
	);
	return (item: Item, v: V, support: boolean) => {
		if (!support && (item.p.of === "winged-orbiter" || item.p.of === "asset")) {
			for (const b of neighbors) {
				if (
					v[1] > b.point[1] &&
					v[1] < b.point[1] + b.h &&
					Math.hypot(v[0] - b.point[0], v[2] - b.point[2]) < b.r - eps
				)
					throw new RangeError(item.p.id + " intersects " + b.p.id);
			}
		}
		for (const { item: cover, rows } of enclosed.get(item)!) {
			const y = v[1] - cover.point[1];
			if (y < 1e-6) continue;
			const dx = v[0] - cover.point[0],
				dz = v[2] - cover.point[2];
			const step = tau / kit.sides;
			const angle = Math.atan2(dx, dz) - cover.yaw;
			const projection =
				Math.hypot(dx, dz) *
				Math.cos(angle - (Math.floor(angle / step) + 0.5) * step);
			if (
				y > rows.at(-1)![1] + eps ||
				projection > radiusAt(rows, y) * Math.cos(pi / kit.sides) + eps
			)
				throw new RangeError(item.p.id + " protrudes through " + cover.p.id);
		}
	};
}
