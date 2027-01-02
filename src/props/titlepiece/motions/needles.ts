/** The end of a wire goes round and round; each needle on its way turns after it, and the letters come as it goes by. */
import type { Flat } from "../../../algorithms/solid";
import { mix } from "../../../algorithms/vector";
import { TIMES } from "../layout";
import {
	BRASS,
	CREAM,
	hoop,
	type Moves,
	ordered,
	round,
	stock,
	towards,
} from "../kit";
import { grounds } from "../plan";

const NEEDLES = 12;
const [LONG, FROM_EDGE, WAY] = [0.105, 0.135, 0.3];
/** What is left of a round for each second, once all letters are there. */
const SLOW = 0.22;

/** How many rounds it has made: one as the letters come, and slowly on from there. */
function rounds(second: number) {
	const { first, last } = TIMES;
	if (second < last) return Math.max(0, (second - first) / (last - first));
	const more = 1 / (last - first) - SLOW;
	const gone = second - last;
	return 1 + SLOW * gone + more * 0.25 * (1 - Math.exp(-gone / 0.25));
}
/** With the clock from the left on: that is over the first row, and back under the second. */
const angleAt = (share: number) => Math.PI * (1 - 2 * share);

export const needles: Moves = ({ laid, on, colour }) => {
	const own = stock();
	const { wide, high } = grounds[on];
	const at = (share: number, inward: number): Flat => [
		Math.cos(angleAt(share)) * (wide - inward),
		Math.sin(angleAt(share)) * (high - inward),
	];
	// Lines that nobody sees, all round the middle.
	own.made(
		[0.3, 0.52, 0.74].map((much, i) => ({
			of: [
				[0.006, -0.006].map((off) =>
					round(wide * much + off, [0, 0], 56, high * much + off),
				),
			],
			z: [0, 0.003] as const,
			colour: towards(colour, CREAM, 0.2 - i * 0.03),
			quiet: true,
		})),
	);
	const half = (side: 1 | -1): Flat[] => [
		[0, -0.026],
		[side * LONG, 0],
		[0, 0.026],
	];
	const all = Array.from({ length: NEEDLES }, (_, i) => {
		const share = (i + 0.5) / NEEDLES;
		const [x, y] = at(share, FROM_EDGE);
		const dish = own.made([
			{
				of: [[round(LONG * 1.12)]],
				z: [0, 0.008],
				colour: towards(colour, CREAM, 0.72),
				quiet: true,
			},
			{
				of: [hoop(LONG * 1.2, 0.014)],
				z: [0, 0.02],
				colour: BRASS,
				quiet: true,
			},
		]);
		dish.position.set(x, y, 0);
		const needle = own.made([
			{ of: [[half(1)]], z: [0.012, 0.022], colour: [0.68, 0.32, 0.26] },
			{ of: [[half(-1)]], z: [0.012, 0.022], colour: [0.24, 0.29, 0.36] },
		]);
		needle.position.set(x, y, 0);
		// All of them look to the north, until the wire goes by; then along its way.
		const along = angleAt(share) - Math.PI / 2;
		const north = Math.PI / 2;
		const swing = Math.atan2(Math.sin(along - north), Math.cos(along - north));
		return { needle, share, north, swing };
	});
	const wire = own.made([
		{ of: [[round(0.05)]], z: [0.01, 0.03], colour: [0.72, 0.44, 0.29] },
		{
			of: [hoop(0.082, 0.014)],
			z: [0.004, 0.012],
			colour: [0.93, 0.79, 0.5],
			quiet: true,
		},
	]);
	return {
		...own,
		when: ordered(
			laid,
			({ x, y }) => (Math.PI - Math.atan2(y, x)) / (2 * Math.PI),
		),
		set(second) {
			const [x, y] = at(rounds(second), WAY);
			wire.position.set(x, y, 0);
			for (const { needle, share, north, swing } of all) {
				const since =
					second - mix(TIMES.first, TIMES.last, Math.max(0, share - 0.02));
				const much =
					since <= 0 ? 0 : 1 - Math.exp(-since * 5.5) * Math.cos(since * 15);
				needle.rotation.z = north + swing * much;
			}
		},
	};
};
