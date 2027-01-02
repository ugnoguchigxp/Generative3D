/** Rolls pinned over the ears, a queue tied at the nape and a high court coiffure. */
import type { Hairdo } from "../hair";
import { type Cut, grown, runOf, tight } from "../hair-cuts";
import { run } from "../hair-flow";
import { add, dirOf, type P, type Skull } from "../hair-head";
import type { Solids } from "../hair-mesh";

/** Roll a lock from behind the ear toward the temple and coil its end inward. */
function roll(
	all: Solids,
	skull: Skull,
	side: number,
	centre: P,
	radius: number,
	strip: number,
) {
	const point = (x: number, y: number, z: number) =>
		add(centre, [side * x, y, z], skull.big);
	const path = [-0.112, -0.09, -0.073, -0.05, -0.022, 0].map((z) =>
		point(-4.2 * (z + 0.025) ** 2, z * 0.16 + 0.007, z),
	);
	for (let i = 0; i <= 15; i++) {
		const a = i * 0.55;
		const r = radius * (1 - i / 17);
		path.push(point(r * Math.sin(a), r * Math.cos(a), 0.008 + 0.001 * i));
	}
	all.lock(path, {
		wide: radius * 2.5,
		thick: radius * 1.85,
		strip,
		root: 0.4,
		full: 5,
		line: 0.55,
	});
}

function coiffure(all: Solids, skull: Skull, how: Hairdo, next: () => number) {
	const high = how.kind === "pouf";
	const tied = how.kind === "powderedQueue";
	const { big, ear } = skull;
	const top = high ? 55 : tied ? 18 : 23;
	const cut: Cut = {
		...tight,
		lift: [top, high ? 38 : 20, high ? 32 : 21, 22],
		past: [1, 30, 13],
		peak: true,
		flat: false,
		fine: [48, 18],
	};
	grown(all, skull, how, cut, next);
	// Locks swept away from the forehead. Each follows the wearer's own hairline.
	for (let j = -10; j <= 10; j++) {
		const strand = runOf(skull, how, cut, j * 9);
		const from = run(skull, how, strand, 13).reverse();
		all.lock(from, {
			wide: 0.035,
			thick: 0.015 + next() * 0.009,
			root: 0.2,
			strip: j + 10,
			full: 3,
			line: 0.27,
		});
	}
	const radius = (tied ? 0.009 : 0.012) * (1 + how.full * 0.22);
	const longer = !tied && !high && how.long > 0.5;
	for (const side of [-1, 1]) {
		for (
			let i = longer ? -2 : 0;
			i < (tied ? 1 : high || longer ? 3 : 2);
			i++
		) {
			const centre: P = [
				side * (ear.x + (high ? 0.011 : tied ? 0 : 0.006) * big),
				ear.high + (0.002 + (i - 0.45) * radius * 1.87) * big,
				ear.z + (0.023 - Math.abs(i) * 0.006) * big,
			];
			roll(all, skull, side, centre, radius, i + 2);
		}
	}
	if (high) {
		// Pin loops across the crest. Two curled ends fall behind the ears.
		const crest = skull.at([0, 1, 0], 0.001 * top * (1 + 0.45 * how.full));
		for (const side of [-1, 1]) {
			for (let j = 0; j < 3; j++) {
				const loop = Array.from({ length: 15 }, (_, i) => {
					const a = (i * Math.PI) / 8;
					return add(
						crest,
						[
							side * (0.036 + 0.043 * Math.cos(a)),
							0.032 * Math.sin(a) - 0.021 + side * 0.008,
							0.032 * (j - 1),
						],
						big,
					);
				});
				all.lock(loop, { wide: 0.04, thick: 0.027, strip: j, full: 6 });
			}
			const end = Array.from({ length: 28 }, (_, i): P =>
				skull.clear(
					[
						side * (ear.x + big * (0.006 + 0.013 * Math.sin(i * 0.65))),
						ear.high - big * i * (0.006 + how.long * 0.001),
						ear.z + big * (-0.052 + 0.011 * Math.cos(i * 0.65)),
					],
					false,
					0.012,
				),
			);
			all.lock(end, { wide: 0.025, thick: 0.022, full: 3, strip: 2 });
		}
		return;
	}
	// The tail hangs down the back, clear of a raised coat collar.
	const tie = skull.at(dirOf(107, 180), 0.019);
	for (let k = -2; k <= 2; k++) {
		const tail = Array.from({ length: 12 }, (_, i) => {
			const t = i / 11;
			const p = add(
				tie,
				[
					k * (0.006 + 0.006 * t) + 0.009 * Math.sin(t * 6),
					-t * (0.164 + 0.043 * how.long - 0.013 * Math.abs(k)),
					-0.028 * Math.sin(t * 3.3),
				],
				big,
			);
			return skull.clear(p, false, 0.018);
		});
		all.lock(tail, { wide: 0.024, thick: 0.022, strip: k + 2, full: 2.5 });
	}
}
export const courtHair = {
	pouf: coiffure,
	powderedCurls: coiffure,
	powderedQueue: coiffure,
};
