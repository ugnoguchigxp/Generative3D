import { meshOf, solid } from "../algorithms/solid";
import { bale } from "./kit/bale";
import { thing } from "./kit/thing";

export const ricebale = thing({
	means:
		"A straw bale of rice as old Japan carried it, tied round and along: one, or a stack of them",
	values: {
		many: {
			means:
				"how many there are: more than one lie side by side, and on each other",
			usual: 1,
			least: 1,
			most: 10,
			whole: true,
		},
		long: { means: "how long one is", usual: 0.76, least: 0.5, most: 0.95 },
		thick: {
			means: "how thick one is",
			usual: 0.44,
			least: 0.3,
			most: 0.55,
		},
	},
	make({ many, long, thick }, chance) {
		const all = { straw: solid(), lids: solid(), ropes: solid() };
		// So many lie on the ground that the rest find room on them.
		let floor = 1;
		while ((floor * (floor + 1)) / 2 < many) floor++;
		let left = many;
		// (Its ropes go a little beyond it.)
		const foot = thick / 2 + 0.0125 * thick + 0.012;
		for (let up = 0; left > 0; up++) {
			const here = Math.min(left, floor - up);
			for (let i = 0; i < here; i++)
				bale(
					all,
					[
						(i - (floor - up - 1) / 2) * thick * 1.03,
						foot + up * thick * 0.88,
						(chance() - 0.5) * 0.05 * (many > 1 ? 1 : 0),
					],
					{ long, thick, fine: many > 3 ? 0.6 : 1 },
				);
			left -= here;
		}
		let low = Infinity;
		for (const { position } of Object.values(all))
			for (let i = 1; i < position.length; i += 3)
				low = Math.min(low, position[i]!);
		for (const { position } of Object.values(all))
			for (let i = 1; i < position.length; i += 3) position[i]! -= low;
		return {
			parts: [
				{ name: "straw", stuff: "straw", shape: meshOf(all.straw) },
				{ name: "lids", stuff: "mat-weave", shape: meshOf(all.lids) },
				{ name: "ropes", stuff: "straw-dark", shape: meshOf(all.ropes) },
			],
		};
	},
});
