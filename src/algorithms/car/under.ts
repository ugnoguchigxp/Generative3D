/** What it has below, and round its wheels. */
import { block } from "../solid";
import { unit } from "../vector";
import { K, type Hull } from "./body";
import type { Arch, Frame } from "./frame";
import { both, type Add } from "./kit";
import { box, put, quad, type On } from "./panels";

/** The floor, and a dark shell round every wheel. */
export function underneath(f: Frame, put1: Add) {
	const floor = box();
	const { half, front, rear, clear } = f;
	const inner = half - 0.36;
	const back = f.loaded ? f.end + 0.03 : f.zr + 0.25;
	block(
		floor,
		[-inner, clear + 0.06, back],
		[inner, clear + 0.09, f.zf - f.bow - 0.22],
		0,
	);
	const mid = f.loaded ? back : rear.z + rear.r;
	if (front.z - front.r - mid > 0.1)
		block(
			floor,
			[-half + 0.13, clear + 0.03, mid],
			[half - 0.13, clear + 0.06, front.z - front.r],
			0,
		);
	// What is seen under an open bonnet: a dark box between the wheels
	if (!f.over)
		for (const s of [1, -1])
			block(
				floor,
				[s * (half - 0.4), clear + 0.06, f.a - 0.05],
				[
					s * (half - 0.43),
					Math.min(
						f.line(front.z + front.r * 0.5),
						f.line(f.zf - f.bow - 0.24),
						f.line(f.a),
					) - 0.1,
					f.zf - f.bow - 0.24,
				],
				0,
			);
	// (Between the wheels in front and the cabin)
	if (!f.over)
		block(
			floor,
			[
				-half + 0.12,
				clear + 0.05,
				Math.min(f.a - 0.02, front.z - front.r) - 0.03,
			],
			[half - 0.12, f.belt - 0.1, Math.min(f.a - 0.02, front.z - front.r)],
			0,
		);
	put1("floor", "dark", floor);
}
/** A dark shell over a wheel, from the edge of its opening as that has come out: so it never stands out of the skin. */
export function shelled(on: On, arch: Arch, x0: number) {
	const [out, lips] = [box(), box()];
	const N = 20;
	const hub = put(out, [x0, arch.y, arch.z], [1, 0, 0]);
	let before: number[] | undefined;
	for (let k = 0; k <= N; k++) {
		const [x, y, z] = on(k / N, 0).at;
		const look = unit([0, arch.y - y, arch.z - z]);
		// (Its edge goes on behind the skin, so that nobody looks in between the two.)
		const [lip, end] = [on(k / N, 0.45, 0.013), on(k / N, 1, 0.013)];
		const row = [
			put(out, [x0, y, z], look),
			put(out, [x - 0.012, y, z], look),
			put(out, [x0, y, z], [1, 0, 0]),
			put(lips, [x - 0.012, y, z], [1, 0, 0]),
			put(lips, lip.at, lip.look),
			put(lips, end.at, end.look),
		];
		if (before) {
			quad(out, before[0]!, row[0]!, row[1]!, before[1]!);
			quad(lips, before[3]!, row[3]!, row[4]!, before[4]!);
			quad(lips, before[4]!, row[4]!, row[5]!, before[5]!);
			out.index.push(hub, before[2]!, row[2]!);
		}
		before = row;
	}
	return [both(out), both(lips)] as const;
}
export const openingOf = (h: Hull, i: number) => {
	const own = h.columns.flatMap((c, k) =>
		c.b >= i - 1e-6 && c.b <= i + 1 + 1e-6 ? [K + k] : [],
	);
	return [
		[own[0]!, 0],
		[own.at(-1)! - 1, 0],
	] as const;
};
