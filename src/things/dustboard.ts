import {
	block,
	boxed,
	cornered,
	meshOf,
	rounds,
	solid,
} from "../algorithms/solid";
import { alike, thing } from "./kit/thing";

/** How thick its floor is, how wide the frame round it, and how far that stands over what lies in it. */
const FLOOR = 0.014;
const FRAME = 0.026;
const OVER = 0.012;

export const dustboard = thing({
	means:
		"A low board with a frame, strewn with fine sand, on which people reckoned with a finger before there was paper: what is written is smoothed away again",
	values: {
		wide: { means: "how wide it is", usual: 0.62, least: 0.3, most: 1.1 },
		deep: {
			means: "how far it goes from whoever sits before it",
			usual: 0.42,
			least: 0.24,
			most: 0.8,
		},
		sand: {
			means: "how deep the sand lies in it",
			usual: 0.012,
			least: 0.006,
			most: 0.03,
		},
		feet: {
			means: "how high it stands on two bars under it; 0: it lies on the floor",
			usual: 0.05,
			least: 0,
			most: 0.3,
		},
		wood: {
			means: "what wood it is of",
			usual: "walnut",
			of: ["walnut", "oak", "beech"],
		},
	},
	make({ wide, deep, sand, feet, wood }) {
		const [board, heap] = [solid(), solid()];
		const low = feet >= 0.01 ? feet : 0;
		const fill = low + FLOOR + sand;
		const top = fill + OVER;
		boxed(
			board,
			cornered(wide, deep, 0.012, 3),
			[
				...rounds([
					[-0.002, low],
					[0, low + 0.002, 0.001],
					[0, top - 0.005, 0.004],
					[-0.005, top, 0.004],
					[-FRAME + 0.004, top, 0.003],
					[-FRAME, top - 0.004, 0.003],
					[-FRAME, low + FLOOR],
				]),
			],
			{},
		);
		if (low)
			for (const s of [-1, 1]) {
				const x = s * (wide / 2 - 0.09);
				block(
					board,
					[x - 0.018, 0, 0.03 - deep / 2],
					[x + 0.018, low + 0.001, deep / 2 - 0.03],
					0.003,
					["+y"],
				);
			}
		// (A little higher along its edges, where it was pushed aside.)
		const [x, z] = [wide - 2 * FRAME - 0.0004, deep - 2 * FRAME - 0.0004];
		boxed(
			heap,
			cornered(x, z, 0.006, 3),
			[
				[0, fill + 0.003, 0.3, 0.95],
				[-0.012, fill, 0.12, 0.99],
				[-0.03, fill, 0, 1],
			],
			{ open: "below" },
		);
		return {
			parts: [
				{ name: "board", stuff: wood, shape: meshOf(board) },
				{ name: "sand", stuff: "beach-sand", shape: meshOf(heap) },
			],
			grips: {
				both: alike({
					palm: [wide / 2, (low + top) / 2, 0],
					into: [-1, 0, 0],
				}),
			},
			spots: {
				sand: { at: [0, fill, 0], wide: x - 0.07, deep: z - 0.07 },
			},
		};
	},
});
