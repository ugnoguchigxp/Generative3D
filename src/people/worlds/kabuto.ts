/** The bowl and overlapping neck guard are shared by the medieval and later helmets. */
import { add, type P, type Skull } from "../hair-head";
import type { Solids } from "../hair-mesh";
import type { Shape } from "../hat-shapes";

export function trim(all: Solids, skull: Skull, top: P) {
	return (path: P[], wide: number, thick: number, strip = 3) =>
		all.lock(
			path.map((p) => add(top, p, skull.big)),
			{ wide, thick, strip, root: 1, full: 16, line: 0.2 },
		);
}

export function neckGuard(all: Solids, skull: Skull, top: P) {
	const band = trim(all, skull, top);
	// Curved lames from temple to temple leave the face open.
	for (let i = 0; i < 5; i++) {
		const arc = Array.from({ length: 31 }, (_, j): P => {
			const a = 1.18 + j * 0.13;
			const r = 0.118 + i * 0.011;
			return [
				r * Math.sin(a),
				-0.117 - 0.021 * i + 0.015 * Math.cos(a),
				(r + 0.012) * Math.cos(a),
			];
		});
		band(arc, 0.031, 0.021, 3);
		band(
			arc.map(([x, y, z]) => [x * 1.07, y - 0.006, z * 1.07]),
			0.005,
			0.006,
			i === 4 ? 1 : 0,
		);
	}
}

function helmet(all: Solids, skull: Skull, top: P) {
	neckGuard(all, skull, top);
	const band = trim(all, skull, top);
	for (const s of [-1, 1]) {
		// Swept brass blades on the brow.
		band(
			[
				[0, -0.098, 0.134],
				[s * 0.063, -0.085, 0.132],
				[s * 0.109, -0.041, 0.122],
				[s * 0.15, 0.049, 0.105],
				[s * 0.17, 0.122, 0.086],
			],
			0.038,
			0.015,
			1,
		);
		band(
			[
				[s * 0.036, -0.085, 0.135],
				[s * 0.103, -0.023, 0.125],
				[s * 0.128, 0.042, 0.12],
			],
			0.023,
			0.01,
			1,
		);
		band(
			[
				[s * 0.102, -0.112, 0.038],
				[s * 0.144, -0.113, 0.068],
				[s * 0.166, -0.092, 0.052],
			],
			0.054,
			0.021,
			3,
		);
		band(
			[
				[s * 0.106, -0.112, 0.047],
				[s * 0.143, -0.113, 0.079],
				[s * 0.167, -0.088, 0.064],
			],
			0.011,
			0.009,
			1,
		);
	}
	band(
		[
			[0, -0.128, 0.141],
			[0, -0.091, 0.151],
			[0, -0.064, 0.138],
		],
		0.035,
		0.018,
		1,
	);
}

export const kabuto: Shape = {
		label: "鍬形と錣の兜",
		weave: "bronze",
		sits: [66, 86, 101],
		even: true,
		ribbon: 0.016,
		crown: [
			[0.016, 1.13],
			[0.05, 1.12],
			[0.093, 0.94],
			[0.127, 0.61],
			[0.144, 0.24],
			[0.147, 0],
		],
		ribs: true,
		button: true,
		peak: { long: 0.054, half: 57, fall: 0.26 },
		finish: helmet,
	};
