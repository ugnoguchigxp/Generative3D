/** The land round the bay, the bed under all the water, and the faces of that water, as nets of corners. Numbers alone. */
import type { Plan } from "./plan";
import { smooth } from "../vector";
import { angleOf, around } from "./plan";

export type Net = {
	position: Float32Array;
	index: Uint32Array;
	/** What each corner has beside its place, so many numbers each. */ extra: Float32Array;
};
/** How far out the sea is drawn. */
const FAR = 2600;
/** Corners round the outermost water and all outside it: as many in both, so that they meet. */
const ROUND = 440;

/** A net between two radii: rows that lie at `radii`, `many` corners round. */
function rounds(radii: readonly number[], many: number) {
	const at: (readonly [number, number])[] = [];
	const index: number[] = [];
	for (const [j, r] of radii.entries()) {
		for (let k = 0; k <= many; k++) {
			at.push(around(r, (2 * Math.PI * k) / many));
			if (!j || !k) continue;
			const v = j * (many + 1) + k;
			const u = v - many - 1;
			index.push(u - 1, v - 1, u, u, v - 1, v);
		}
	}
	return { at, index };
}
/** A net in an oblong that is turned by `angle`: along it from `z0` to `z1`, and across it by the places in `xs`. */
function oblong(xs: readonly number[], zs: readonly number[], angle = 0) {
	const [s, c] = [Math.sin(angle), Math.cos(angle)];
	const at: (readonly [number, number])[] = [];
	const index: number[] = [];
	for (const [j, z] of zs.entries())
		for (const [k, x] of xs.entries()) {
			at.push([x * c + z * s, -x * s + z * c]);
			if (!j || !k) continue;
			const v = j * xs.length + k;
			const u = v - xs.length;
			index.push(u - 1, v - 1, u, u, v - 1, v);
		}
	return { at, index };
}
const steps = (a: number, b: number, long: number) => {
	const n = Math.max(1, Math.ceil(Math.abs(b - a) / long));
	return Array.from({ length: n + 1 }, (_, k) => a + ((b - a) * k) / n);
};
/** Radii further and further from each other. */
const outward = (from: number, to: number, first: number, by: number) => {
	const all = [from];
	for (let step = first; all.at(-1)! < to; step *= by)
		all.push(all.at(-1)! + step);
	return all;
};
type Part = ReturnType<typeof rounds>;
/** All parts in one, each corner with what is told of it; corners that `drop` names keep out every face that has only such. */
function net(
	parts: readonly {
		part: Part;
		y(x: number, z: number): number;
		extra(x: number, z: number): readonly number[];
		keep?(x: number, z: number): boolean;
	}[],
	size: number,
): Net {
	const position: number[] = [];
	const extra: number[] = [];
	const index: number[] = [];
	for (const { part, y, extra: told, keep } of parts) {
		const first = position.length / 3;
		for (const [x, z] of part.at) {
			position.push(x, y(x, z), z);
			extra.push(...told(x, z));
		}
		for (let i = 0; i < part.index.length; i += 3) {
			const three = part.index.slice(i, i + 3);
			if (!keep || three.some((v) => keep(...part.at[v]!)))
				index.push(...three.map((v) => first + v));
		}
	}
	if (extra.length !== (position.length / 3) * size)
		throw new Error("every corner is told as much as the next");
	return {
		position: Float32Array.from(position),
		index: Uint32Array.from(index),
		extra: Float32Array.from(extra),
	};
}

export function landOf(plan: Plan) {
	const { arcAt, lands, harbour, shore, passages, landAt, sea } = plan;
	const whole = () => 1;
	/** The harbour's bed is laid with slabs, and the canal's in the town by the sea; in the gaps sand lies over them. */
	const laid = (x: number, z: number) => {
		const [r, a] = [Math.hypot(x, z), angleOf(x, z)];
		return arcAt(a, r)
			? 1 - smooth(shore - 14, shore - 6, r)
			: 1 - smooth(harbour - 50, harbour - 6, r);
	};
	const moats = (
		[
			[lands.island.r1 - 0.5, lands.inner.r0 + 0.5],
			[lands.inner.r1 - 0.5, lands.outer.r0 + 0.5],
		] as const
	).map(([r0, r1]) => ({
		part: rounds(steps(r0, r1, 2.6), Math.round(r1 * 1.1)),
		laid: whole,
	}));
	const roads = {
		part: rounds(steps(lands.outer.r1 - 0.5, harbour, 2.6), ROUND),
		laid,
	};
	const throughs = passages.map(({ angle, half, r0, r1 }) => ({
		part: oblong(
			[-half - 0.4, 0, half + 0.4],
			steps(r0 - 0.4, r1 + 0.4, 6),
			angle,
		),
		laid: whole,
	}));
	const beyond = rounds(
		[
			...steps(harbour, shore + 60, 5),
			// (The mountains need as many rows as they have ridges; the open sea beyond them does not.)
			...outward(shore + 66, 1900, 6.3, 1.03),
			...outward(2000, FAR, 120, 1.2),
		],
		ROUND,
	);
	const beds = [...moats, roads, ...throughs];
	const ground = net(
		[
			...beds.map(({ part, laid }) => ({
				part,
				y: landAt,
				extra: (x: number, z: number) => [laid(x, z)],
			})),
			{ part: beyond, y: landAt, extra: (x, z) => [laid(x, z)] },
		],
		1,
	);
	// The water goes slowly round the rings, and in the open as the sea does.
	const flows = (x: number, z: number) => {
		const r = Math.hypot(x, z);
		const t = smooth(harbour - 30, shore, r);
		return [
			((-0.17 * z) / r) * (1 - t) + 0.05 * t,
			((0.17 * x) / r) * (1 - t) + 0.16 * t,
		];
	};
	const face = (deep: (x: number, z: number) => number) => ({
		y: () => sea,
		extra: (x: number, z: number) => [deep(x, z), ...flows(x, z), 0],
	});
	const deep = (x: number, z: number) => sea - landAt(x, z);
	const wet = beds.map(({ part }) => ({ part, ...face(deep) }));
	const open = {
		part: beyond,
		...face(deep),
		keep: (x: number, z: number) => landAt(x, z) < sea + 0.4,
	};
	// Where the sea stands over their floors the rings are under water too.
	// (That by the sea is under the open water's own net.)
	const drowned = ([lands.outer, lands.inner] as const)
		.filter(({ y }) => sea > y + 0.01)
		.map(({ r0, r1, y }) => ({
			part: rounds(steps(r0 + 0.5, r1 - 0.5, 4), Math.round(r1 * 1.1)),
			...face(() => sea - y),
		}));
	return {
		ground,
		water: net([...wet, open, ...drowned], 4),
	};
}
