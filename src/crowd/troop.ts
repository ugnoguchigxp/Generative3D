/** Where a formation of the ranks (./ranks.ts) is to be looked for: whoever films it goes by that. */
import type { Crowd } from "../play/registered";
import { marches, onWay, type Side } from "./marches";
import { formation, measures } from "./riding";

/** Of which side a picture is, where the other comes far behind. */
const SEEN: Partial<Record<keyof typeof marches, Side>> = {
	rout: "pale",
	past: "pale",
};
/** Metres that one of them takes up from front to back, and up to the top of the helmet. */
const TAKES = {
	foot: { long: 0.8, tall: 1.9 },
	horse: { long: 1.6 * measures.high, tall: 1.62 * measures.high },
};

export function troopOf({
	does,
	mount,
}: {
	does: keyof typeof marches;
	mount: keyof typeof TAKES;
}): Crowd {
	const only = SEEN[does];
	const all = marches[does].filter(({ side }) => !only || side === only);
	const riderAt = formation(does);
	const middle = (axis: "x" | "z", since: number) => {
		const places = all.map((one) =>
			mount === "horse"
				? riderAt(one, since)[axis]
				: onWay(one.stops, since)[axis],
		);
		const [least, most] = [Math.min(...places), Math.max(...places)];
		return { at: (least + most) / 2, wide: most - least };
	};
	const { long, tall } = TAKES[mount];
	return {
		wide: middle("x", 0).wide + long,
		deep: middle("z", 0).wide + long / 2,
		tall,
		...(does === "under-fire" && { far: true as const }),
		at: (since) => [middle("x", since).at, middle("z", since).at],
	};
}
