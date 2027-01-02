import { bent, block, meshOf, solid } from "../algorithms/solid";
import { about, type V } from "../algorithms/vector";
import { type Part, thing } from "./kit/thing";

/** How far one that is propped up leans back, in radians. */
const LEAN = 0.2;

export const glassplate = thing({
	means:
		"A photograph on a plate of glass, as astronomers took them for a hundred years: grey, clear along its edges where it was held, with a slip of paper in its corner",
	values: {
		wide: { means: "how wide it is", usual: 0.2, least: 0.06, most: 0.5 },
		tall: {
			means: "how long it is from its foot to its head",
			usual: 0.25,
			least: 0.06,
			most: 0.5,
		},
		thick: {
			means: "how thick the glass is",
			usual: 0.002,
			least: 0.0012,
			most: 0.006,
		},
		stands: {
			means: "whether it lies flat, or leans back on a strut behind it",
			usual: "lies",
			of: ["lies", "propped"],
		},
		slip: {
			means: "whether a slip of paper is on its corner",
			usual: "yes",
			of: ["yes", "no"],
		},
	},
	make({ wide, tall, thick, stands, slip }) {
		const [glass, film, paper, strut] = [solid(), solid(), solid(), solid()];
		const [x, z] = [wide / 2, tall / 2];
		const rim = Math.min(0.006, Math.min(wide, tall) * 0.05);
		const lies = stands === "lies";
		block(glass, [-x, 0, -z], [x, thick, z], Math.min(0.0004, thick * 0.25));
		block(
			film,
			[rim - x, thick - 0.0001, rim - z],
			[x - rim, thick + 0.0002, z - rim],
			0,
		);
		const label = Math.min(0.05, wide * 0.28);
		if (slip === "yes")
			block(
				paper,
				[rim - x + 0.002, thick, z - rim - 0.002 - label * 0.42],
				[rim - x + 0.002 + label, thick + 0.0005, z - rim - 0.002],
				0,
			);
		/** From lying to standing on its foot, its face to the front. */
		const up = ([a, b, c]: V): V => {
			const [p, q, r] = about([1, 0, 0], Math.PI / 2 - LEAN, [
				a,
				b - thick,
				c - z,
			]);
			return [p, q + thick * Math.sin(LEAN), r];
		};
		if (!lies) {
			for (const it of [glass, film, paper]) bent(it, up);
			const half = Math.min(0.02, wide * 0.2);
			const at = tall * 0.6;
			const [y, back] = [
				at * Math.cos(LEAN),
				-at * Math.sin(LEAN) - thick / Math.cos(LEAN),
			];
			block(strut, [-half, 0, back - 0.0035], [half, y, back - 0.0005], 0.0006);
		}
		const parts: Part[] = [
			{ name: "glass", stuff: "glass", shape: meshOf(glass) },
			{ name: "film", stuff: "smoke-lens", shape: meshOf(film) },
			...(slip === "yes"
				? [{ name: "slip", stuff: "paper" as const, shape: meshOf(paper) }]
				: []),
			...(lies
				? []
				: [{ name: "strut", stuff: "brass" as const, shape: meshOf(strut) }]),
		];
		return { parts };
	},
});
