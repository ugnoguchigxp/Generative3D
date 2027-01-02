/** The lacquered caps, court crown and helmet. The gold and cloth share the standard hat palette. */
import { type P, type Skull } from "../hair-head";
import type { Solids } from "../hair-mesh";
import type { Shape } from "../hat-shapes";

import {kabuto, trim} from "./kabuto";
const cap: Shape = {
	label: "立烏帽子",
	weave: "felt",
	sits: [64, 81, 97],
	ribbon: 0.018,
	even: true,
	lean: 0.053,
	crown: [
		[0.018, 1.02],
		[0.08, 1.01],
		[0.15, 0.89],
		[0.226, 0.73],
		[0.262, 0.52],
		[0.273, 0.21],
		[0.275, 0],
	],
	dent: 0.017,
};
function crown(all: Solids, skull: Skull, top: P) {
	const band = trim(all, skull, top);
	// The hair is bound inside the upright projection. A pin passes through it.
	band(
		[
			[0, -0.047, -0.058],
			[0, 0.006, -0.064],
			[0, 0.075, -0.05],
			[0, 0.121, -0.039],
			[0, 0.137, -0.033],
		],
		0.06,
		0.046,
	);
	band(
		[
			[-0.143, 0.02, -0.061],
			[0, 0.02, -0.061],
			[0.143, 0.02, -0.061],
		],
		0.006,
		0.006,
		0,
	);
	band(
		[
			[0, -0.036, -0.073],
			[0, -0.012, -0.126],
			[0, -0.021, -0.177],
			[0, -0.074, -0.205],
			[0, -0.181, -0.221],
			[0, -0.246, -0.23],
		],
		0.061,
		0.008,
	);
}

export const japanHats = {
	tateEboshi: cap,
	samuraiEboshi: {
		...cap,
		label: "侍烏帽子",
		lean: 0.061,
		rise: -0.038,
		dent: 0.014,
		crown: [
			[0.018, 1.04],
			[0.06, 1.12],
			[0.099, 1.04],
			[0.122, 0.73],
			[0.134, 0.32],
			[0.135, 0],
		],
		corners: [0.095, 0.009],
	},
	kanmuri: {
		...cap,
		label: "垂纓の冠",
		lean: 0,
		dent: 0,
		crown: [
			[0.018, 1.04],
			[0.045, 1.03],
			[0.068, 0.86],
			[0.082, 0.48],
			[0.085, 0],
		],
		finish: crown,
	},
	asukaCap: {
		...cap,
		label: "飛鳥の黒い冠",
		lean: 0.023,
		dent: 0.012,
		crown: [
			[0.018, 1.04],
			[0.057, 0.98],
			[0.087, 0.72],
			[0.116, 0.53],
			[0.125, 0],
		],
		finish(all, skull, top) {
			const band = trim(all, skull, top);
			for (const s of [-1, 1]) {
				band(
					[
						[0, -0.03, 0],
						[s * 0.016, 0.018, 0.014],
						[s * 0.044, 0.039, 0.012],
						[s * 0.065, 0.024, 0.02],
						[s * 0.057, 0.003, 0.026],
					],
					0.034,
					0.026,
				);
				band(
					[
						[s * 0.02, -0.021, -0.025],
						[s * 0.065, -0.059, -0.079],
						[s * 0.084, -0.117, -0.094],
						[s * 0.056, -0.121, -0.108],
						[s * 0.025, -0.077, -0.095],
					],
					0.024,
					0.012,
				);
			}
		},
	},
	kabuto,
} satisfies Record<string, Shape>;
