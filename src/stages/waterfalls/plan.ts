/** A waterfall to act before, of any of the kinds there are: from an edge over it or from the shore of its pool. */
import { waterfallKinds, type WaterfallName } from "../../algorithms/waterfall";
import {
	mended,
	understood,
	type Values as Table,
} from "../../algorithms/values";
import type { StagePlan } from "../../play";
import { plansByName } from "../plans";
import { waysOf } from "../ways";
import { type Asked as Values, layoutOf, viewsOf } from "./site";

const kinds = Object.keys(waterfallKinds) as WaterfallName[];
const times = (what: string, least: number, most: number) => ({
	means: `how many times as ${what} as is usual for it`,
	usual: 1,
	least,
	most,
});
export const waterfallValues = {
	falls: {
		means:
			"which it is: `horseshoe` as at Niagara, half a mile round and 53 m high, seen from the cliff beside it; `american`, a straight one onto a heap of fallen rock; `ribbon`, thin and 90 m high; `steps`, down over four steps; `garden`, as high as a door; and after those of Japan `kegon`, one column of 97 m with threads out of the cliff beside it; `nachi`, 133 m in three streams that become one; `fukuroda`, spread over one bare face in four falls; `shiraito`, hundreds of white threads out of a cliff all round; `nabegataki`, a low curtain with a hollow behind it; `shomyo`, 350 m in four falls; `harajiri`, a broad bow across a plain; `ryuzu`, white down a long slope of rock",
		usual: "horseshoe",
		of: kinds,
	},
	width: times("wide", 0.3, 3),
	height: times("high", 0.4, 2.5),
	flow: times("much water comes", 0.05, 10),
} as const satisfies Table;
export const waterfallAsked = (
	asked: Readonly<Record<string, unknown>> = {},
): Values =>
	understood(waterfallValues, mended(waterfallValues, asked)) as Values;

const marks = {
	"fall-view": {
		means: "The middle, with the fall behind whoever stands there",
		at: [0, 0],
		open: true,
		spot: [0, 0.62],
	},
	"fall-view-beside": {
		means: "At the right hand of the one in the middle, within reach",
		at: [-0.97, 0],
		open: true,
		spot: [-0.97, 0.62],
	},
	"fall-view-left": {
		means: "A few steps aside, on the left",
		at: [-3.4, 1.4],
		open: true,
		spot: [-3.4, 2],
	},
	"fall-view-right": {
		means: "A few steps aside, on the right",
		at: [3.6, 1.2],
		open: true,
		spot: [3.6, 1.8],
	},
	"fall-view-edge": {
		means: "Nearest to the fall, to look at it",
		at: [0.6, -3.4],
		open: true,
		spot: [0.6, -4],
	},
	"fall-view-path": {
		means: "Behind whoever watches, where one comes from",
		at: [4.4, 4.4],
		open: true,
		spot: [4.1, 3.9],
	},
} satisfies StagePlan["marks"];
const walls = [
	[-6, -5],
	[6, -5],
	[6, 9],
	[-6, 9],
] as const;
let ways: StagePlan["ways"] | undefined;

const planFor = (asked: Values): StagePlan => ({
	version: 1,
	means:
		"Level ground before a waterfall, as large as in the world: the great horseshoe of Niagara from the cliff beside it, the best known of Japan, or another, by `falls`; and as wide, as high and with as much water as one likes",
	marks,
	ways: (ways ??= waysOf(
		marks,
		walls,
		([x, z]) => Math.min(x + 6, 6 - x, z + 5, 9 - z),
		{ wide: true },
	)!),
	reach: [["fall-view", "fall-view-beside"]],
	streams: {},
	roam: { walls, stands: [] },
	shots: {
		wide: {
			means: "Those who act, and the fall behind them",
			eye: [1.8, 2.3, 12.6],
			to: [0.2, 1.35, 0],
			fov: 34,
		},
		medium: {
			means: "The pair in the middle, and the fall behind them",
			eye: [0.4, 1.55, 4.4],
			to: [-0.45, 1.2, 0],
			fov: 30,
		},
		above: {
			means: "All that stand there, from above",
			eye: [3, 8, 11.4],
			to: [0.4, 0.4, 0.6],
			fov: 44,
		},
		...viewsOf(asked, layoutOf(asked)),
	},
	opening: "wide",
	values: waterfallValues,
	as: (more) => planned(waterfallAsked(more)),
});
/** Of the last few that were asked for. */
const plans = new Map<string, StagePlan>();
const KEPT = 24;
function planned(asked: Values) {
	const key = Object.values(asked).join("/");
	const known = plans.get(key);
	if (known) return known;
	const plan = planFor(asked);
	plans.set(key, plan);
	if (plans.size > KEPT) plans.delete(plans.keys().next().value!);
	return plan;
}
export const waterfallStages = plansByName(["waterfall"], () =>
	planned(waterfallAsked()),
);
