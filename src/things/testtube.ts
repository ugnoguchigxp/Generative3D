import { meshOf, solid, spun } from "../algorithms/solid";
import { tubeSection, tubeValues } from "./kit/test-tube";
import { type Part, thing } from "./kit/thing";

export const testtube = thing({
	means:
		"A round-bottom laboratory test tube with a rolled or plain lip and an optional removable press-fit cap",
	values: {
		...tubeValues,
		glass: {
			means: "the tint and finish of the glass",
			usual: "glass",
			of: ["glass", "glass-green", "frosted"],
		},
	},
	make(asked) {
		const { diameter, glass, cap } = asked;
		const { profile, high, cap: lid } = tubeSection(asked, 10);
		const body = solid();
		spun(body, profile, 40);
		const r = diameter / 2;
		const parts: Part[] = [{ name: "tube", stuff: glass, shape: meshOf(body) }];
		if (lid && cap !== "none")
			parts.push({ name: "cap", on: "cap", stuff: cap, shape: lid });
		return {
			parts,
			...(lid && { joints: [{ name: "cap", at: [0, high, 0] as const }] }),
			grips: {
				one: { palm: [-r, high * 0.76, 0], into: [1, 0, 0], about: diameter },
			},
			pours: { at: [-r, high, 0], way: [-1, 0, 0] },
		};
	},
});
