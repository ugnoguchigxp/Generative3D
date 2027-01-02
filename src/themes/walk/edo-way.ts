import { edoBlock, span, stroll } from "../../algorithms/japan-streets";
import type { Way } from "../../parts/walking/way";
import type { WalkArea } from "./environment";

type Point = readonly [number, number];
type Segment = {
	from: number;
	to: number;
	x: number;
	z: number;
	heading: number;
};

/** Distances are along the route, including the trip down an alley and back. Only keep nearby turns. */
function along(points: (index: number) => readonly Point[]): Way {
	const pieces: Segment[] = [];
	let end = 0,
		next = 0;
	function extend(s: number) {
		while (end <= s) {
			const path = points(next++);
			for (let i = 1; i < path.length; i++) {
				const [x, z] = path[i - 1]!,
					[u, v] = path[i]!;
				const length = Math.hypot(u - x, v - z);
				if (length < 1e-6) continue;
				pieces.push({
					from: end,
					to: end + length,
					x,
					z,
					heading: Math.atan2(v - z, u - x),
				});
				end += length;
			}
		}
		// The walker's farthest look is 102 metres. Keep another whole turn behind.
		while (pieces[0]!.to < s - 200) pieces.shift();
	}
	function section(s: number) {
		if (s >= end) extend(s);
		return pieces.find((p) => p.to > s)!;
	}
	return {
		extend,
		at(s) {
			const p = section(s);
			const { heading } = p;
			const x = p.x + (s - p.from) * Math.cos(heading),
				z = p.z + (s - p.from) * Math.sin(heading);
			return { x, y: 0, z, heading, curve: 0, grade: 0 };
		},
		aheadAt(s, usual) {
			const p = section(s);
			const distance = p.to - s;
			if (distance >= usual) return usual;
			const turn = Math.cos(section(p.to).heading - p.heading);
			// Look into a corner, but never back through the walker on the way into a dead end.
			if (turn < -0.95) return Math.max(0.02, distance);
			return Math.min(usual, distance + Math.min(3, distance * 0.6 + 1.6));
		},
		slowAt(s) {
			const p = section(s);
			return p.to - s < 4 && Math.cos(section(p.to).heading - p.heading) < 0.65
				? 0.58
				: 1;
		},
		keepAt: () => 0,
		aimAt: () => 0,
		liftAt: () => 0.115,
		turn: 0.3,
		opennessAt: () => 0,
		moodAt: () => 0,
	};
}

/** The streets of Edo: along the shops, or down the alleys to the wells and back. */
export function edoRoad(seed: number, area: WalkArea<"edo">) {
	const course = { auto: "mixed", omote: "shops", wells: "wells" } as const;
	const way = along((i) => {
		const n = BigInt(i);
		return stroll(edoBlock(n, seed), n, course[area], seed, 1).map(
			({ x, z }) => [i * span + x, z] as const,
		);
	});
	return { seed, way, at: way.at };
}
export type EdoRoad = ReturnType<typeof edoRoad>;
