/** The way through a grove of bamboo in a temple's garden, straight on between two low fences. */
import type { StagePlan } from "../../play";
import { longWay } from "../long-way";

const grove = longWay({
	version: 1,
	means:
		"A path of trodden earth through a grove of high bamboo in a temple's garden, with a low fence on either side: twenty-four metres to walk",
	called: "grove",
	way: "the path through the bamboo",
	side: -1,
	row: 0.55,
	lane: -0.35,
	out: 2.1,
	over: 6,
});

const straight: StagePlan = {
	...grove,
	ways: grove.ways.map(({ between }) => ({ between })),
};

export const bambooPath: StagePlan = {
	...grove,
	values: {
		walk: {
			means:
				"Walk along the row of marks when the path is clear, or use the lane to pass others",
			usual: "lane",
			of: ["lane", "straight"],
		},
	},
	as: ({ walk }) => (walk === "straight" ? straight : grove),
};
