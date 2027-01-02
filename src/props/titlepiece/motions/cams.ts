/** Boards with bumps go round on either side of the name, and push up a rod each: the letters come from the left to the right, as the bumps do. */
import type { Flat } from "../../../algorithms/solid";
import { smooth } from "../../../algorithms/vector";
import {
	box,
	BRASS,
	CREAM,
	type Moves,
	ordered,
	round,
	stock,
	towards,
	WOOD,
} from "../kit";
import { grounds } from "../plan";

/** Two boards on either side of the plate with the name, by how far they are from the middle, of how wide it is. */
const SIDES = [-0.67, -0.45, 0.45, 0.67];
/** How large a board is, how much further its bump goes, and how many seconds one round takes. */
const [LARGE, BUMP, ROUND] = [0.078, 0.045, 1.75];
/** The edge of such a board, its bump to the right. */
const edge = Array.from({ length: 48 }, (_, i): Flat => {
	const a = (i / 48) * 2 * Math.PI;
	const off = Math.min(a, 2 * Math.PI - a);
	const r = LARGE + BUMP * (1 - smooth(0.25, 0.75, off));
	return [Math.cos(a) * r, Math.sin(a) * r];
});

export const cams: Moves = ({ laid, on, colour }) => {
	const own = stock();
	const { wide, high } = grounds[on];
	const y = -high * 0.57;
	const places = SIDES.map((x) => x * wide);
	const far = places.at(-1)!;
	/** When the bump of each is up: from the left to the right, as the letters come. */
	const ups = places.map((x) => 1.05 + (0.65 * x) / far);
	const rods = places.map((x) => {
		const it = own.made([
			{
				of: [[box([-0.012, 0], [0.012, 0.16])]],
				z: [0, 0.012],
				colour: towards(colour, CREAM, 0.45),
				quiet: true,
			},
			{
				of: [[round(0.028, [0, 0.17], 18)]],
				z: [0, 0.016],
				colour: towards(colour, CREAM, 0.7),
				quiet: true,
			},
		]);
		it.position.set(x, y, 0);
		return it;
	});
	own.made([
		{
			of: [[box([-far - 0.05, y - 0.013], [far + 0.05, y + 0.013])]],
			z: [0, 0.01],
			colour: WOOD,
			quiet: true,
		},
	]);
	const boards = places.map((x, i) => {
		const it = own.made([
			{
				of: [[edge]],
				z: [0.004, 0.026],
				colour: towards(BRASS, CREAM, i % 2 ? 0.28 : 0.05),
				bevel: 0.005,
			},
			{ of: [[round(0.02, [0, 0], 14)]], z: [0.02, 0.032], colour: WOOD },
		]);
		it.position.set(x, y, 0);
		return it;
	});
	return {
		...own,
		// (From the first bump to the last, each letter by where it stands.)
		when: ordered(laid, ({ x }) => (x + far) / (2 * far), [
			ups[0]!,
			ups.at(-1)!,
		]),
		set(second) {
			for (const [i, at] of ups.entries()) {
				const turned = ((at - Math.max(0, second)) / ROUND) * 2 * Math.PI;
				boards[i]!.rotation.z = Math.PI / 2 + turned;
				const off = Math.abs(Math.atan2(Math.sin(turned), Math.cos(turned)));
				rods[i]!.position.y = y + LARGE + BUMP * (1 - smooth(0.25, 0.75, off));
			}
		},
	};
};
