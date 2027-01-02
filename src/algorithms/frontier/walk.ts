/** The boards that one walks on before the houses of a frontier town, with a step along them. */
import { board, type Built, type Frame, type Of } from "../house/pieces";
import { repeated } from "../split";
import { UP } from "./building";
import { GREY, RAW } from "./trades";

/** The step is so deep, and half as high as the boards. */
export const STEP = 0.3;

/** `long` metres along x from the middle to either side, from the houses' foot at z = 0 out to `deep`. */
export function boardwalk(
	out: Built,
	f: Frame,
	long: number,
	deep: number,
	seed: number,
) {
	const { many, each } = repeated(long, 2.4);
	const half = long / 2;
	for (let k = 0; k < many; k++) {
		const own = (seed * 13 + k * 37) % 256;
		// (Some have been laid anew: those are not yet grey.)
		const pale = 0.94 + 0.1 * ((own % 7) / 7);
		const from = own % 11 === 0 ? RAW : GREY;
		const of: Of = {
			stuff: "old-boards",
			tint: [from[0] * pale, from[1] * pale, from[2] * pale],
			seed: own,
		};
		const [a, b] = [-half + k * each, -half + (k + 1) * each];
		const lies = UP - 0.004 * (own % 3);
		board(out, f, [a, lies - 0.05, 0], [b - 0.006, lies, deep], of, {
			but: "bd",
			laid: true,
		});
		board(
			out,
			f,
			[a, UP / 2 - 0.05, deep - 0.05],
			[b - 0.006, UP / 2, deep + STEP],
			{ ...of, stuff: "old-wood", seed: (own + 90) % 256 },
			{ but: "bd" },
		);
	}
	const beam: Of = { stuff: "old-wood", tint: GREY, seed: seed % 256 };
	// What it lies on, seen under its edge and under that of the step.
	board(out, f, [-half, -0.05, 0], [half, UP - 0.05, deep - 0.05], beam, {
		but: "btd",
		open: 0.55,
	});
	board(
		out,
		f,
		[-half, -0.05, deep - 0.05],
		[half, UP / 2 - 0.05, deep + STEP - 0.04],
		beam,
		{ but: "btd", open: 0.55 },
	);
	// And a step at either end.
	for (const side of [-1, 1]) {
		const [a, b] = side < 0 ? [-half - STEP, -half] : [half, half + STEP];
		board(
			out,
			f,
			[a, -0.05, 0.05],
			[b, UP / 2, deep + STEP],
			{ stuff: "old-wood", tint: GREY, seed: (seed + 5) % 256 },
			{ but: "d" },
		);
	}
}
