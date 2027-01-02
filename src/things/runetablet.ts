import { block, meshOf, solid } from "../algorithms/solid";
import { runes } from "./kit/northern";
import { alike, thing } from "./kit/thing";

export const runetablet = thing({
	means: "A hand-held stone tablet or a wooden tally with six runes in relief",
	values: {
		wide: {
			means: "width across the writing",
			usual: 0.29,
			least: 0.18,
			most: 0.42,
		},
		stuff: {
			means: "stone or wood of the tablet",
			usual: "granite",
			of: ["granite", "beech", "walnut"],
		},
		ink: {
			means: "inlay of the runes",
			usual: "black-steel",
			of: ["black-steel", "lacquer-red", "gold"],
		},
	},
	make({ wide, stuff, ink }) {
		const x = wide / 2,
			z = wide * 0.218,
			thick = stuff === "granite" ? 0.025 : 0.013;
		const board = solid(),
			marks = solid();
		block(board, [-x, 0, -z], [x, thick, z], thick * 0.28);
		// A sample of lettering, not words in any language.
		runes(
			marks,
			["ᚠ", "ᚢ", "ᚦ", "ᚨ", "ᚱ", "ᚲ"],
			(u, v) => [x * 0.84 * u, thick, z * 0.57 * v],
			wide * 0.022,
		);
		return {
			parts: [
				{ name: "tablet", stuff, shape: meshOf(board) },
				{ name: "runes", stuff: ink, shape: meshOf(marks) },
			],
			grips: {
				both: {
					...alike({ palm: [x - 0.014, 0, 0], into: [0, 1, 0] }),
					tilt: 1,
				},
			},
			uses: { show: { at: [0, thick, 0] } },
		};
	},
});
