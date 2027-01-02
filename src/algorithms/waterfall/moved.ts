import type { Mesh } from "../mesh";
import type { V } from "../vector";
import type { Water } from "./index";
import type { Foot } from "./pool";

/** The same water elsewhere: `x` and `z` metres on, and turned by `turn` from +z towards +x. */
export function moved(water: Water, x: number, z: number, turn: number): Water {
	const [c, s] = [Math.cos(turn), Math.sin(turn)];
	const round = ([a, up, b]: V): V => [a * c + b * s, up, b * c - a * s];
	const on = (at: V): V => {
		const [a, up, b] = round(at);
		return [a + x, up, b + z];
	};
	const each = (list: Float32Array, how: (one: V) => V) => {
		const out = new Float32Array(list.length);
		for (let i = 0; i < list.length; i += 3)
			out.set(how([list[i]!, list[i + 1]!, list[i + 2]!]), i);
		return out;
	};
	const mesh = (one: Mesh): Mesh => ({
		...one,
		position: each(one.position, on),
		normal: each(one.normal, round),
	});
	/** What is on the pool goes its way along x and z. */
	const pool = mesh(water.pool);
	const { data, size } = pool.extra.water!;
	const ways = data.slice();
	for (let i = 0; i < ways.length; i += size) {
		const [a, , b] = round([ways[i]!, 0, ways[i + 1]!]);
		ways.set([a, b], i);
	}
	const feet = (list: Foot[]) =>
		list.map((one): Foot => {
			const [px, , pz] = on([one.x, 0, one.z]);
			const [nx, , nz] = round([one.nx, 0, one.nz]);
			return { ...one, x: px, z: pz, nx, nz };
		});
	const [fx, , fz] = round([water.from[0], 0, water.from[1]]);
	return {
		...water,
		sheet: mesh(water.sheet),
		behind: mesh(water.behind),
		pool: {
			...pool,
			extra: { ...pool.extra, water: { data: ways, size } },
		},
		...(water.springs && { springs: mesh(water.springs) }),
		foot: feet(water.foot),
		seeps: feet(water.seeps),
		spray: water.spray.map((one) => ({
			...one,
			at: on(one.at),
			fast: round(one.fast),
		})),
		from: [fx, fz],
	};
}
