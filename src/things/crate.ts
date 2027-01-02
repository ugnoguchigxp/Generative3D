import { boxValues, makeBox } from "./kit/box";
import { thing } from "./kit/thing";

/** Goods stacked in a vehicle or on a stall are drawn with the lid shut. */
export const crate = thing({
	means: "A shipping box made of boards, slats, cardboard or reusable plastic",
	values: {
		...boxValues,
		wide: { ...boxValues.wide, usual: 0.6, least: 0.25, most: 1.4 },
		deep: { ...boxValues.deep, usual: 0.45, least: 0.2, most: 1.2 },
		high: { ...boxValues.high, usual: 0.45, least: 0.15, most: 1.4 },
		thick: { ...boxValues.thick, usual: 0.018 },
		kind: {
			means: "how the goods are packed",
			usual: "boards",
			of: ["boards", "slats", "carton", "plastic"],
		},
		stuff: {
			...boxValues.stuff,
			of: [...boxValues.stuff.of, "blue-plastic", "green-plastic"],
		},
	},
	make({ kind, stuff, ...ask }) {
		const plastic =
			stuff === "blue-plastic" || stuff === "green-plastic" ? stuff : undefined;
		const wood =
			stuff === "blue-plastic" || stuff === "green-plastic" ? "usual" : stuff;
		const box = makeBox(
			{
				...ask,
				kind: "cargo",
				stuff: wood === "usual" && kind === "slats" ? "cedar" : wood,
			},
			{ packing: kind, plastic },
		);
		return {
			parts: box.parts,
			...(ask.wide <= 0.7 && { grips: box.grips }),
			// A curved lid or projecting straps offer no level surface for a load.
			...(ask.lid !== "round" &&
				(ask.bands === "none" || ask.bands === "usual") && {
					spots: {
						top: {
							at: [0, ask.high, 0] as const,
							wide: ask.wide * 0.55,
							deep: ask.deep * 0.55,
						},
					},
				}),
		};
	},
});
