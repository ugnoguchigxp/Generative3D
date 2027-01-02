import { boxValues, makeBox } from "./kit/box";
import { thing } from "./kit/thing";

/** The filing preset also accepts the original lid and label choices. */
export const cardbox = thing({
	means: "A sorting box with an optional slip of paper in a brass holder",
	values: {
		...boxValues,
		wide: { ...boxValues.wide, usual: 0.24 },
		deep: { ...boxValues.deep, usual: 0.17 },
		high: { ...boxValues.high, usual: 0.16 },
		thick: { ...boxValues.thick, usual: 0.008 },
		lid: {
			means: "whether it has a hinged lid, and what shape",
			usual: "hinged",
			of: ["hinged", "none", "flat", "round", "panel"],
		},
		front: {
			means: "whether a label slides into a frame on the front",
			usual: "frame",
			of: ["frame", "plain"],
		},
		stuff: { ...boxValues.stuff, usual: "paint-blue" },
		kind: { ...boxValues.kind, usual: "sorting" },
	},
	make({ front, lid, ...ask }) {
		return makeBox(
			{ ...ask, lid: lid === "none" || lid === "hinged" ? "flat" : lid },
			{ open: lid === "none", frame: front === "frame" },
		);
	},
});
