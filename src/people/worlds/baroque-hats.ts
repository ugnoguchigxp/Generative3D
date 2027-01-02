import { add, dirOf, type P, type Skull } from "../hair-head";
import type { Solids } from "../hair-mesh";
import type { Shape } from "../hat-shapes";

/** A bicorne worn across the head. The front and back of the brim fold up against
 * the crown and meet in the two points. The back is a little taller. */
function folded(all: Solids, skull: Skull, top: P) {
	const point = (x: number, y: number, z: number) =>
		add(top, [x, y, z], skull.big);
	const steps = 28;
	for (const side of [1, -1]) {
		const points: P[] = [];
		const faces: number[] = [];
		const uvs: number[] = [];
		for (let i = 0; i <= steps; i++) {
			const t = (2 * i) / steps - 1;
			const middle = 1 - t * t;
			const edge = (side === 1 ? 0.133 : 0.15) * Math.exp(-3.6 * t * t);
			const base = -0.094 - 0.017 * middle;
			const depth = side * Math.sqrt(middle);
			const start = points.length;
			for (const [up, out] of [
				[0, 0.087],
				[0.08, 0.12],
				[0.22, 0.13],
				[0.94, 0.11],
				[1, 0.106],
				[1, 0.099],
				[0.22, 0.123],
				[0.1, 0.112],
				[0, 0.087],
			] as const) {
				points.push(
					point(
						t * (0.228 + up * 0.014),
						base + up * (edge + 0.03),
						depth * out,
					),
				);
				uvs.push(0.207, up === 1 ? 0.52 : 0.4);
			}
			if (!i) continue;
			for (let j = start; j < points.length - 1; j++) {
				const a = j - 9;
				const pair = [a, j, j + 1, a, j + 1, a + 1];
				faces.push(...(side === 1 ? pair : pair.reverse()));
			}
		}
		all.plain(
			points,
			faces,
			uvs,
			points.map(() => 1),
		);
	}
	// A round cockade and its gilt fastening on the wearer's left.
	for (const [radius, u] of [
		[0.021, 0.09],
		[0.017, 0.03],
		[0.009, 0.09],
	] as const) {
		const z = 0.122 - radius * 0.14;
		const disc = [point(0.064, -0.031, z + 0.003)];
		const fan: number[] = [];
		for (let i = 0; i < 16; i++) {
			const a = (i * Math.PI) / 8;
			const x = radius * Math.cos(a),
				y = radius * Math.sin(a);
			disc.push(point(0.064 + x, -0.031 + y, z - 0.14 * x - 0.16 * y));
			fan.push(0, i + 1, ((i + 1) % 16) + 1);
		}
		all.plain(
			disc,
			fan,
			disc.flatMap(() => [u, 0.4]),
			disc.map(() => 0.25),
		);
	}
}
/** Paired leaves grow forward from the nape, following the tilt of the gold band. */
function leaves(all: Solids, skull: Skull) {
	for (const side of [-1, 1]) {
		for (let angle = 180; angle > 10; angle -= 14) {
			for (const rise of [-1, 1]) {
				const path = Array.from({ length: 7 }, (_, k) => {
					const t = k / 6;
					const a = angle - t * 18;
					const down =
						70 - 16 * Math.cos((a * Math.PI) / 180) - t * (4 + 9 * rise);
					return skull.at(dirOf(down, side * a), 0.01 + 0.008 * t);
				});
				all.lock(path, {
					wide: 0.016,
					thick: 0.005,
					strip: rise === 1 ? 3 : 1,
					root: 0.12,
					slim: true,
				});
			}
		}
	}
}
export const courtHats = {
	laurel: {
		label: "金の月桂冠",
		weave: "gold",
		sits: [56, 72, 88],
		crown: [
			[0.004, 1.025],
			[0.008, 1.01],
		],
		finish: leaves,
	},
	bicorne: {
		label: "横向きの二角帽",
		weave: "felt",
		sits: [61, 76, 89],
		even: true,
		crown: [
			[0.024, 1.04],
			[0.061, 1.02],
			[0.09, 0.84],
			[0.105, 0.56],
			[0.111, 0],
		],
		finish: folded,
	},
} satisfies Record<string, Shape>;
