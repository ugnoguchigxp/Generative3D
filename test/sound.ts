/** What is wrong with the shapes of a ground or a hall, for their tests. */
import type { Mesh } from "../src/algorithms/mesh";

/** How many corners and sides of a shape are not as they should be. */
export function faults({ position, normal, index, extra }: Mesh) {
	const corners = position.length / 3;
	let wrong = 0;
	for (const v of position)
		if (!Number.isFinite(v) || Math.abs(v) > 600) wrong++;
	for (const v of extra.tint!.data) if (!(v >= 0 && v <= 1)) wrong++;
	for (const i of index) if (i >= corners) wrong++;
	for (let i = 0; i < index.length; i += 3) {
		const [a, b, c] = [index[i]! * 3, index[i + 1]! * 3, index[i + 2]! * 3];
		const d = (p: number, k: number) => position[p + k]! - position[a + k]!;
		const n = [
			d(b, 1) * d(c, 2) - d(b, 2) * d(c, 1),
			d(b, 2) * d(c, 0) - d(b, 0) * d(c, 2),
			d(b, 0) * d(c, 1) - d(b, 1) * d(c, 0),
		];
		const size = Math.hypot(...n);
		// (A sliver along a line has no side.)
		if (
			size <
			1e-4 *
				Math.max(
					1,
					Math.hypot(d(b, 0), d(b, 1), d(b, 2)),
					Math.hypot(d(c, 0), d(c, 1), d(c, 2)),
				)
		)
			continue;
		const faces =
			n[0]! * normal[a]! + n[1]! * normal[a + 1]! + n[2]! * normal[a + 2]!;
		if (faces / size < 0.2) wrong++;
	}
	return wrong;
}
/** Where two floors of other colours lie at one height, so that neither is seen for sure: looked for every few metres. */
export function fighting(shapes: readonly Mesh[], every: number) {
	const tops = new Map<string, { y: number; colour: string }[]>();
	for (const { position, index, extra } of shapes) {
		for (let i = 0; i < index.length; i += 3) {
			const [a, b, c] = [0, 1, 2].map((k) => {
				const at = index[i + k]! * 3;
				return [position[at]!, position[at + 1]!, position[at + 2]!];
			}) as [number[], number[], number[]];
			const y = a[1]!;
			if (Math.abs(b[1]! - y) > 1e-5 || Math.abs(c[1]! - y) > 1e-5) continue;
			const [xs, zs] = [0, 2].map((k) => [a[k]!, b[k]!, c[k]!]) as [
				number[],
				number[],
			];
			const colour = [0, 1, 2]
				.map((k) => extra.tint!.data[index[i]! * 3 + k]!.toFixed(2))
				.join();
			for (
				let u = Math.ceil(Math.min(...xs) / every);
				u * every <= Math.max(...xs);
				u++
			)
				for (
					let v = Math.ceil(Math.min(...zs) / every);
					v * every <= Math.max(...zs);
					v++
				) {
					const [x, z] = [u * every + 0.013, v * every + 0.017];
					// (Of two that look up; what looks down is not seen from above.)
					const in2 = [
						[a, b],
						[b, c],
						[c, a],
					].every(
						([p, q]) =>
							(q![0]! - p![0]!) * (z - p![2]!) -
								(q![2]! - p![2]!) * (x - p![0]!) <
							-1e-3,
					);
					if (!in2) continue;
					const key = `${u},${v}`;
					const here = tops.get(key);
					if (here) here.push({ y, colour });
					else tops.set(key, [{ y, colour }]);
				}
		}
	}
	let wrong = 0;
	for (const here of tops.values()) {
		const top = Math.max(...here.map(({ y }) => y));
		if (
			new Set(here.filter(({ y }) => top - y < 1e-4).map((it) => it.colour))
				.size > 1
		)
			wrong++;
	}
	return wrong;
}
