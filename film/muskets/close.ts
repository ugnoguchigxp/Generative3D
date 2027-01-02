import { Vector3 } from "three";
import { about, X, Y, Z, type Bones } from "../../src/acting/turns";
import type { Built } from "../../src/acting/built";
import { smooth } from "../../src/algorithms/vector";
import { weight } from "../battle/weight";
import type { Fight } from "./melee";

export type Close = Fight["cues"][number]["move"] | "press" | "bound";
const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
export function signal(d: number) {
	const up = smooth(-0.96, -0.56, d);
	const chop = smooth(-0.24, 0.04, d);
	const relax = smooth(0.41, 0.88, d);
	const rise = up - chop;
	const point = chop - relax;
	return {
		palm: v(
			-0.35 - 0.13 * rise,
			1.08 + 0.74 * rise + 0.32 * point,
			0.29 - 0.17 * rise + 0.37 * point,
		),
		pitch: 0.71 + 0.43 * rise - 0.81 * point,
		rise,
		point,
	};
}

/** Both hands follow the same shaft through the bind. The butt travels
 * forward as the left hand pulls the barrel back past the left shoulder. */
export function close(mode: Close, t: number, bones: Bones, built: Built) {
	const d = t - 0.5;
	const lunge = mode === "wide" || mode === "thrust";
	const butt = mode === "butt",
		beat = mode === "beat";
	const prep = smooth(-0.47, -0.28, d) - smooth(-0.27, -0.04, d);
	const blow = smooth(-0.28, 0.018, d) - smooth(0.106, 0.49, d);
	const reach = lunge ? blow : 0;
	const knock =
		mode === "wide" ? smooth(-0.025, 0.183, d) - smooth(0.236, 0.535, d) : 0;
	const swing = butt ? smooth(-0.456, -0.116, d) - smooth(0.091, 0.541, d) : 0;
	const strike = butt ? blow : 0;
	const catchBlade = beat
		? smooth(-0.36, -0.075, d) - smooth(0.215, 0.545, d)
		: 0;
	const sweep = beat ? smooth(-0.034, 0.185, d) - smooth(0.195, 0.53, d) : 0;
	const recoil =
		mode === "reel" ? smooth(0.01, 0.211, d) - smooth(0.26, 0.54, d) : 0;
	const mobile = mode === "press" || mode === "bound";
	const sway = mode === "guard" ? Math.sin(Math.PI * t) : 0;
	if (!mobile)
		weight(
			bones,
			built,
			0.97,
			{
				ready: 1,
				front: reach * 0.5 + strike * 0.39,
				back: recoil * 0.48,
				drive: 1 * reach + 0.76 * strike + 0.27 * sweep,
				load: lunge || butt ? 0.72 * prep : 0,
				brace: 0.49 + 0.38 * catchBlade,
				yielding: recoil * 0.92,
				stamp: 0.37 * strike,
			},
			sway * 0.025,
		);
	const twist =
		-24 +
		-4 * reach -
		32 * knock +
		39 * strike -
		29 * swing * prep +
		37 * sweep -
		22 * recoil;
	bones.add(
		"spine_1",
		about(X, (mobile ? 13 : 3) + 6 * strike - 18 * recoil + 4 * knock),
	);
	bones.add("spine_2", about(Y, twist));
	bones.add("spine_3", about(Z, -10 * swing + 14 * recoil + 7 * sweep));
	bones.add("neck", about(Y, -twist * 0.86));
	bones.add("neck", about(X, -8 + 6 * knock - 19 * recoil));
	const stock = v(-0.17, 1.055 + sway * 0.035, 0.28);
	const axis = v(0.35, 0.43, 0.84).normalize();
	if (mobile) {
		stock.add(
			v(
				0,
				0.039 *
					Math.cos(
						(4 * Math.PI * t) /
							(mode === "press" ? built.walk : built.run).seconds,
					),
				0.043,
			),
		);
		axis.set(0.16, 0.23, 0.96);
	}
	if (lunge) {
		stock.z -= 0.09 * prep;
		stock.lerp(v(-0.11, 1.066, 0.522), reach);
		axis.lerp(v(0.036, 0.046, 1), reach);
		stock.lerp(v(-0.205, 1.16, 0.319), knock);
		axis.lerp(v(-0.27, 0.45, 0.76), knock);
	} else if (beat) {
		stock
			.lerp(v(-0.226, 0.925, 0.292), catchBlade)
			.lerp(v(-0.058, 1.149, 0.415), sweep);
		axis
			.lerp(v(0.596, 0.616, 0.512), catchBlade)
			.lerp(v(0.84, 0.15, 0.51), sweep);
	} else if (butt) {
		stock
			.lerp(v(-0.124, 0.984, 0.34), swing)
			.lerp(v(0.108, 1.24, 0.593), strike);
		const spin = 1.66 * swing + 0.685 * strike + 0.395;
		axis.set(Math.sin(spin), 0.46 - 0.61 * swing, Math.cos(spin));
	} else if (mode === "reel") {
		const aside = smooth(-0.4, -0.1, d) - smooth(0.19, 0.48, d);
		stock.lerp(v(-0.33, 1, 0.19), aside);
		axis.lerp(v(-0.16, 0.82, 0.32), aside);
		stock.lerp(v(-0.35, 0.9, 0.2), recoil);
		axis.lerp(v(-0.19, 0.81, 0.46), recoil);
	}
	return { stock, axis: axis.normalize() };
}
