/** The sun goes over again and again, and a tree gets tall meanwhile. */
import type { Flat } from "../../../algorithms/solid";
import { gently, smooth } from "../../../algorithms/vector";
import {
	band,
	BRASS,
	hoop,
	type Moves,
	moved,
	round,
	sized,
	stock,
	towards,
} from "../kit";
import { grounds } from "../plan";

/** How often it goes round, and when it slows down. */
const [TURNS, STILL] = [7, 2.4];

export const years: Moves = ({ on, colour, front }) => {
	const own = stock();
	const { wide, high } = grounds[on];
	const bark = towards(colour, [0.5, 0.38, 0.26], 0.6);
	const leaf = towards(colour, [0.5, 0.56, 0.34], 0.55);
	const rings = [0.25, 0.42, 0.59, 0.76].map((far) =>
		own.made([
			{
				of: [hoop(far * high, 0.012, [0, 0], 60)],
				z: [0, 0.006],
				colour: towards(colour, BRASS, 0.3),
				quiet: true,
			},
		]),
	);
	const tree = own.group();
	tree.position.set(0, -high * 0.86, 0);
	const boughs: Flat[][] = [
		[
			[0, 0],
			[0.02, 0.45],
			[-0.03, 0.9],
			[0, 1.3],
		],
		[
			[0, 0.5],
			[-0.28, 0.8],
			[-0.5, 0.95],
		],
		[
			[0, 0.62],
			[0.26, 0.92],
			[0.52, 1.08],
		],
		[
			[0, 0.95],
			[-0.18, 1.2],
			[-0.3, 1.42],
		],
	];
	own.made(
		[
			{
				of: boughs.map((it, i) => [
					band(it, (t) => (i ? 0.06 : 0.15) * (1 - 0.62 * t)),
				]),
				z: [0.006, 0.014],
				colour: bark,
				quiet: true,
			},
		],
		tree,
	);
	const crowns = (
		[
			[-0.5, 0.98, 0.27],
			[0.5, 1.1, 0.29],
			[-0.28, 1.42, 0.29],
			[0.16, 1.38, 0.33],
			[0, 1.12, 0.3],
		] as const
	).map(([x, y, r], i) => {
		// (Many round tufts and no ball.)
		const edge = Array.from({ length: 54 }, (_, k): Flat => {
			const a = (k / 54) * 2 * Math.PI;
			const far = r * (0.94 + 0.08 * Math.cos(a * 9));
			return [Math.cos(a) * far, Math.sin(a) * far * 0.8];
		});
		const it = own.made(
			[
				{
					of: [[edge]],
					z: [0.012, 0.018 + i * 0.002],
					colour: towards(leaf, colour, 0.12 * (i % 3)),
					quiet: true,
				},
			],
			tree,
		);
		it.position.set(x, y, 0);
		return it;
	});
	const rays = Array.from({ length: 12 }, (_, i) =>
		moved(
			[
				[0.1, -0.012],
				[0.145, 0],
				[0.1, 0.012],
			],
			[0, 0],
			(i / 12) * 2 * Math.PI,
		),
	);
	const sun = own.made([
		{
			of: [[round(0.082)], ...rays.map((it) => [it] as const)],
			z: [front, front + 0.02],
			colour: [0.86, 0.62, 0.34],
		},
	]);
	const far = wide - 0.13;
	return {
		...own,
		set(second) {
			const t = Math.min(1, second / STILL);
			// (Fast at first, and slower towards the end.)
			const turns = TURNS * (1 - (1 - t) ** 2) + 0.16;
			const a = Math.PI - turns * 2 * Math.PI;
			sun.position.set(Math.cos(a) * far, Math.sin(a) * (high - 0.13), 0);
			sun.rotation.z = -a * 0.5;
			const grown = 0.12 + 0.88 * gently(second / 2.1);
			tree.scale.set(grown, grown, 1);
			for (const [i, it] of crowns.entries())
				sized(it, 0.3 + 0.7 * smooth(0.2 + i * 0.22, 1.3 + i * 0.22, second));
			for (const [i, it] of rings.entries())
				sized(it, smooth(0.1 + i * 0.4, 0.7 + i * 0.4, second));
		},
	};
};
