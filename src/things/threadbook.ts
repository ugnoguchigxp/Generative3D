import { block, meshOf, solid } from "../algorithms/solid";
import { alike, thing } from "./kit/thing";

/** How thick a cover is, and how far its thread runs from the edge that is sewn. */
const COVER = 0.0011;
const SEWN = 0.013;
const THREAD = 0.0009;

export const threadbook = thing({
	means:
		"A book of old East Asia with soft covers, sewn with a thread along its right edge: it lies before whoever reads it, and its front cover turns over",
	values: {
		wide: { means: "how wide it is", usual: 0.17, least: 0.1, most: 0.24 },
		tall: {
			means: "how long it is from its head to its foot",
			usual: 0.26,
			least: 0.14,
			most: 0.36,
		},
		thick: {
			means: "how thick it is",
			usual: 0.018,
			least: 0.008,
			most: 0.06,
		},
		holes: {
			means: "how many holes the thread goes through",
			usual: 4,
			least: 3,
			most: 8,
		},
		slip: {
			means: "whether a slip for its title is pasted on the cover",
			usual: "yes",
			of: ["yes", "no"],
		},
		stuff: {
			means: "what its covers are of: blue or brown paper, or cloth",
			usual: "book-cloth",
			of: ["book-cloth", "kraft", "print-blue", "sack", "green-glaze"],
		},
	},
	make({ wide, tall, thick, holes, slip, stuff }) {
		const [covers, front, pages, thread, title] = [
			solid(),
			solid(),
			solid(),
			solid(),
			solid(),
		];
		const [x, z] = [wide / 2, tall / 2];
		const seam = x - SEWN;
		const top = thick - COVER;
		block(covers, [-x, 0, -z], [x, COVER, z], 0.0003);
		// (Behind the seam the front cover stays where it is.)
		block(covers, [seam, top, -z], [x, thick, z], 0.0003);
		block(
			pages,
			[-x + 0.0015, COVER, -z + 0.0015],
			[x - 0.0008, top, z - 0.0015],
			0,
		);
		block(front, [-x, top + 0.0001, -z], [seam, thick, z], 0.0003);
		if (slip === "yes")
			block(
				title,
				[-x + 0.008, thick - 0.0002, -z + 0.01],
				[-x + 0.008 + wide * 0.17, thick + 0.0003, -z + 0.01 + tall * 0.62],
				0,
				["-y"],
			);
		const many = Math.round(holes);
		const ends = z - Math.min(0.02, tall * 0.1);
		const at = (k: number) => -ends + (2 * ends * k) / (many - 1);
		const over = (
			from: readonly [number, number],
			to: readonly [number, number],
		) =>
			block(
				thread,
				[from[0], thick - 0.0002, from[1]],
				[to[0], thick + THREAD * 0.6, to[1]],
				0,
				["-y"],
			);
		over([seam, -z + 0.0004], [seam + THREAD, z - 0.0004]);
		for (let k = 0; k < many; k++) {
			const own = at(k);
			over([seam + THREAD, own - THREAD / 2], [x, own + THREAD / 2]);
			// (Round the edge, and down to its back.)
			block(
				thread,
				[x - 0.0006, 0.0002, own - THREAD / 2],
				[x + THREAD * 0.5, thick + THREAD * 0.6, own + THREAD / 2],
				0,
			);
		}
		return {
			parts: [
				{ name: "covers", stuff, shape: meshOf(covers) },
				{ name: "pages", stuff: "pages", shape: meshOf(pages) },
				{ name: "thread", stuff: "thread", shape: meshOf(thread) },
				{ name: "front", stuff, shape: meshOf(front), on: "front" },
				...(slip === "yes"
					? [
							{
								name: "title",
								stuff: "paper" as const,
								shape: meshOf(title),
								on: "front",
							},
						]
					: []),
			],
			joints: [
				{
					name: "front",
					at: [seam, thick, 0],
					turns: { about: [0, 0, -1], most: 2.9 },
				},
			],
			grips: { both: alike({ palm: [x, thick / 2, 0], into: [-1, 0, 0] }) },
			spots: {
				page: {
					at: [(seam - x) / 2, top, 0],
					wide: wide - SEWN - 0.008,
					deep: tall - 0.01,
				},
			},
		};
	},
});
