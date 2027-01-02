/** Optional growth of a single tree. Work on the final, pruned skeleton, where a fork has a
 * permanent position. Times here are fractions of growth, independent of the clock or the season. */
import { add, clamp, length, mix, sub, type V } from "../vector";
import type { Skeleton } from "./grow";

type Wood = Pick<Skeleton, "at" | "parent" | "radius">;
export function growth(wood: Wood, delay = 0) {
	const { at, parent, radius } = wood;
	const distance: number[] = [];
	let longest = 0;
	for (const [n, p] of parent.entries()) {
		const d = p < 0 ? 0 : distance[p]! + length(sub(at[n]!, at[p]!));
		distance.push(d);
		longest = Math.max(longest, d);
	}
	// Slow down spreading lower branches, but never let a bud lead its parent.
	const reached: number[] = [];
	for (const [n, p] of parent.entries()) {
		const t = distance[n]! / (longest || 1);
		const [x, , z] = at[n]!;
		const wide = Math.hypot(x, z) / (longest || 1);
		const age = t + clamp(delay * wide) * t * (1 - t);
		reached.push(p < 0 ? 0 : Math.max(reached[p]!, age));
	}
	function fraction(n: number, u: number) {
		const b = reached[n]!,
			p = parent[n]!;
		if (p < 0 || u >= b) return 1;
		const a = reached[p]!;
		return u <= a ? 0 : (u - a) / (b - a);
	}
	function tip(n: number, u: number): V {
		while (parent[n]! >= 0 && reached[parent[n]!]! > u) n = parent[n]!;
		const p = parent[n]!;
		if (p < 0 || reached[n]! <= u) return at[n]!;
		return add(at[p]!, sub(at[n]!, at[p]!), fraction(n, u));
	}
	// A shoot starts thin even when its future load is large. Radial growth continues in later years.
	function thickness(n: number, u: number) {
		const b = reached[n]!;
		return radius[n]! * (b >= 1 ? 1 : mix(0.26, 1, clamp((u - b) / (1 - b))));
	}
	return { at, parent, radius, reached, fraction, tip, thickness };
}
export type Growth = ReturnType<typeof growth>;

/** The frontier of this summer, including shoots that will be inside the crown next summer. */
export function tipsAt(tree: Growth, u: number) {
	const interior = new Set<number>();
	for (const [i, p] of tree.parent.entries())
		if (tree.reached[i]! <= u) interior.add(p);
	return tree.parent.flatMap((p, i) =>
		p >= 0 && tree.reached[i]! <= u && !interior.has(i) ? [i] : [],
	);
}
