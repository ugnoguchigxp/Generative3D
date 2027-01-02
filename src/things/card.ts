import { bent, boxed, cornered, meshOf, solid } from "../algorithms/solid";
import { about, type V } from "../algorithms/vector";
import { type Part, thing } from "./kit/thing";

/** How far one that is propped up leans back, in radians, and how thick what holds it from behind is. */
const LEAN = 0.24;
const STRUT = 0.0022;

export const card = thing({
	means:
		"A stiff card with nothing on it, for a number or a word that somebody has only thought of: it lies, or stands",
	values: {
		wide: { means: "how wide it is", usual: 0.16, least: 0.05, most: 0.6 },
		tall: {
			means: "how long it is from its foot to its head",
			usual: 0.11,
			least: 0.05,
			most: 0.6,
		},
		thick: {
			means: "how thick it is",
			usual: 0.002,
			least: 0.001,
			most: 0.012,
		},
		stands: {
			means:
				"whether it lies flat (lies), leans back on a strut behind it (propped), or stands upright as on a wall (upright)",
			usual: "lies",
			of: ["lies", "propped", "upright"],
		},
		stuff: {
			means: "what it is of: white, old or brown board, or wood",
			usual: "paper",
			of: ["paper", "card", "kraft", "beech"],
		},
	},
	make({ wide, tall, thick, stands, stuff }) {
		const [body, strut] = [solid(), solid()];
		const edge = Math.min(0.0006, thick * 0.3);
		// Made lying, its head away from whoever reads it.
		boxed(body, cornered(wide, tall, Math.min(wide, tall) * 0.055, 4), [
			[-edge, 0, 0, -1],
			[-edge, 0, 0.7, -0.7],
			[0, edge, 1, 0],
			[0, thick - edge, 1, 0],
			[-edge, thick, 0.7, 0.7],
			[-edge, thick, 0, 1],
		]);
		const lies = stands === "lies";
		const lean = stands === "propped" ? LEAN : 0;
		/** From lying to standing on its foot, its face to the front. */
		const up = ([x, y, z]: V): V => {
			const [a, b, c] = about([1, 0, 0], Math.PI / 2 - lean, [
				x,
				y - thick,
				z - tall / 2,
			]);
			return [a, b + thick * Math.sin(lean), c];
		};
		if (!lies) bent(body, up);
		const parts: Part[] = [{ name: "card", stuff, shape: meshOf(body) }];
		/** Where its middle is, once it stands. */
		const middle: V = lies
			? [0, thick, 0]
			: [
					0,
					(tall / 2) * Math.cos(lean) + thick * Math.sin(lean),
					(-tall / 2) * Math.sin(lean),
				];
		if (lean) {
			// (From two thirds of its height straight down to what it stands on.)
			const at = tall * 0.66;
			const foot = -at * Math.sin(lean) - thick;
			const back = foot - tall * 0.26;
			const half = Math.min(0.03, wide * 0.16);
			const high = at * Math.cos(lean);
			boxed(strut, cornered(half * 2, STRUT, STRUT * 0.45, 1), [
				[0, 0, 1, 0],
				[0, high, 1, 0],
			]);
			bent(strut, ([x, y, z]) => {
				const t = y / high;
				return [x * (1 - 0.45 * t), y, back + (foot - back) * t + z];
			});
			parts.push({ name: "strut", stuff, shape: meshOf(strut) });
		}
		return {
			parts,
			grips: {
				one: lies
					? { palm: [wide * 0.3, thick, 0], into: [0, -1, 0] }
					: {
							palm: middle,
							into: [0, -Math.sin(lean), -Math.cos(lean)],
							along: [0, Math.cos(lean), -Math.sin(lean)],
						},
			},
			uses: { show: { at: middle } },
		};
	},
});
