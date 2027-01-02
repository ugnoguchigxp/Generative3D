import type { Puff } from "../hair-curls";
import { add, type P, type Skull } from "../hair-head";
import type { Solids } from "../hair-mesh";
import type { Shape } from "../hat-shapes";

/** The forehead is clear. Most of the volume sits above the ears. */
export const painterCurls = {
	templeCurls: {
		lift: [12, 9, 28, 20],
		past: [-3, 8, 16],
		bump: [13, 9],
		curls: [104, 14],
		swept: true,
		round: 11,
	},
} satisfies Record<string, Puff>;

/** The short end left at the centre of the knitted crown. */
function stem(all: Solids, skull: Skull, top: P) {
	all.lock(
		[-0.004, 0.001, 0.009, 0.015, 0.016].map((y) =>
			add(top, [-0.32 * y, y, -0.22 * y], skull.big),
		),
		{ wide: 0.007, thick: 0.007, strip: 3, full: 10 },
	);
}

/** A spray of curved feathers pinned into the ribbon at the left temple. */
function plumes(all: Solids, skull: Skull, top: P) {
	for (const [reach, high, back] of [
		[0.065, 0.1, 0.19],
		[0.031, 0.117, 0.103],
		[-0.091, 0.095, 0.042],
	] as const) {
		const feather = (t: number, side = 0) =>
			add(
				top,
				[
					0.072 + reach * t + side * 0.019,
					-0.044 + high * Math.sin(2.12 * t) + side * 0.012,
					0.078 - back * t * t,
				],
				skull.big,
			);
		all.lock(
			Array.from({ length: 13 }, (_, i) => feather(i / 12)),
			{
				wide: 0.035,
				thick: 0.012,
				root: 0.28,
				full: 3,
				strip: 3,
			},
		);
		for (const side of [-1, 1])
			for (let i = 1; i <= 8; i++) {
				const t = i * 0.096;
				all.lock(
					[feather(t), feather(t + 0.086, side * 0.74), feather(t + 0.2, side)],
					{
						wide: 0.011,
						thick: 0.006,
						strip: 0,
						slim: true,
						line: 0.15,
					},
				);
			}
	}
}

export const painterHats = {
	beret: {
		label: "画家のベレー帽",
		weave: "felt",
		sits: [61, 75, 94],
		ribbon: 0.009,
		crown: [
			[0.009, 1.02],
			[0.024, 1.22],
			[0.047, 1.28],
			[0.061, 1.23],
			[0.081, 0.96],
			[0.093, 0.58],
			[0.096, 0],
		],
		tilt: 0.245,
		lean: 0.014,
		finish: stem,
	},
	plumedHat: {
		label: "羽根飾りの婦人帽",
		weave: "felt",
		sits: [58, 72, 87],
		ribbon: 0.03,
		crown: [
			[0.03, 1.04],
			[0.065, 1.08],
			[0.086, 0.99],
			[0.094, 0.79],
			[0.098, 0],
		],
		brim: {
			wide: [0.046, 0.057, 0.03],
			fall: [0.14, -0.12, 0.2],
			curl: [0.004, 0.017, 0.006],
			wave: 0.006,
		},
		finish: plumes,
	},
} satisfies Record<string, Shape>;
