/** Water that runs out over a lip of cut stone and falls into the clouds: what ../waterfall makes it of. */
import { fitted, type WaterfallForm, waterfallKinds } from "../waterfall";
import type { Fall } from "./ledges";

/** `high`: metres down to where it is lost from sight. */
export function formOf({ half, flow }: Fall, high: number): WaterfallForm {
	return {
		...fitted(waterfallKinds.ribbon, { high, wide: 2 * half, flow }),
		// (Its lip is straight and smooth, and what comes to it is a channel, no river over the land.)
		lip: [
			[-half, 0],
			[half, 0],
		],
		banks: [
			[
				[-half - 1, 0.3],
				[-half - 4, 0.6],
			],
			[
				[half + 1, 0.3],
				[half + 4, 0.6],
			],
		],
		ragged: [0.01, 0.3],
		lean: 0,
		fan: 0.02,
		rock: { cap: high, under: 0, block: [0.6, 0.4], push: 0.02 },
		talus: 0,
		river: [1, 0.01, 0.05],
		rise: 0.1,
		fine: 0.08,
	};
}
