/** Stage headwear for the Eddas. The nose guard follows the brow of each wearer. */
import { add, dirOf, type P } from "../hair-head";
import type { Shape } from "../hat-shapes";

const brow = 70;
export const asgardHats = {
	wayfarerHat: {
		label: "旅人のつば広のフェルト帽",
		weave: "felt",
		sits: [62, 79, 94],
		crown: [
			[0.022, 1.03],
			[0.063, 0.92],
			[0.093, 0.69],
			[0.112, 0.39],
			[0.123, 0.12],
			[0.124, 0],
		],
		ribbon: 0.018,
		lean: 0.029,
		tilt: 0.12,
		brim: { wide: [0.084, 0.095, 0.08], fall: [0.16, 0.27, 0.34], wave: 0.006 },
	},
	nasalHelm: {
		label: "鼻当てと鉢金の鉄兜",
		weave: "bronze",
		sits: [brow, 87, 107],
		crown: [
			[0.021, 1.04],
			[0.052, 0.97],
			[0.079, 0.78],
			[0.102, 0.48],
			[0.12, 0.14],
			[0.124, 0],
		],
		ribbon: 0.021,
		ribs: true,
		button: true,
		finish(all, skull) {
			const anchor = skull.at(dirOf(brow, 0), 0.01);
			const path: P[] = [
				[0, 0.019, 0.004],
				[0, 0, 0.005],
				[0, -0.03, 0.012],
				[0, -0.061, 0.021],
				[0, -0.066, 0.021],
			];
			all.lock(
				path.map((p) => add(anchor, p, skull.big)),
				{ wide: 0.009, thick: 0.004, strip: 3, root: 1, full: 16, line: 0.25 },
			);
		},
	},
	asgardDiadem: {
		label: "七つの山の透かし冠",
		weave: "gold",
		sits: [62, 73, 83],
		crown: [
			[0.011, 1.022],
			[0.058, 1.055],
		],
		points: 7,
	},
} satisfies Record<string, Shape>;
