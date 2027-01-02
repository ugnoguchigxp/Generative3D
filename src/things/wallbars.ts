import { block, meshOf, post, solid } from "../algorithms/solid";
import { thing } from "./kit/thing";
import { woods } from "./kit/woods";

export const wallbars = thing({
	means:
		"One length of the wooden bars on a gymnasium's wall, to climb and to hang from; its back is at the wall",
	values: {
		wide: { means: "how wide it is", usual: 0.9, least: 0.6, most: 1.2 },
		high: { means: "how high it is", usual: 2.5, least: 1.8, most: 3 },
		wood: { means: "what wood it is of", usual: "beech", of: woods },
	},
	make({ wide, high, wood }) {
		const body = solid();
		const half = wide / 2;
		for (const s of [-1, 1])
			block(body, [s * half, 0, 0], [s * (half - 0.035), high, 0.1], 0.004);
		const many = Math.floor((high - 0.25) / 0.155);
		const each = (high - 0.25) / many;
		for (let k = 0; k <= many; k++) {
			const y = 0.15 + k * each;
			// (The uppermost stands out: one hangs from it clear of the others.)
			const z = k === many ? 0.095 : 0.06;
			post(body, [-half + 0.03, y, z], [half - 0.03, y, z], [0.036, 0.036], {
				sides: 6,
				bevel: 0,
			});
		}
		return { parts: [{ name: "bars", stuff: wood, shape: meshOf(body) }] };
	},
});
