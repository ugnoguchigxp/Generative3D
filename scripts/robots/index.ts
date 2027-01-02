import { Group, Vector3 } from "three";
import { motionOf } from "./motion";
import { understood } from "../../src/algorithms/values";
import type { Standing } from "../../src/player/drawn";
import { arm } from "./arms";
import { legs } from "./base";
import { headOf, layout } from "./head";
import { disc, joint, paints, release, shell } from "./parts";
import { robotValues, type Options } from "./values";

/** Feet at the origin, looking along +z. Only the inner group is scaled, so object.position is in stage metres. */
export function robot(given: Options = {}) {
	const v = understood(robotValues, given);
	const m = paints(v.color);
	const object = new Group();
	const frameOfBody = joint(object, "frame");
	frameOfBody.scale.setScalar(v.height);
	const frame = layout(v);
	const { bottom, depth: d, hip, split, chestTop: top, builtIn } = frame;
	const w = v.width,
		h = top - bottom,
		cy = (bottom + top) / 2;
	const hips = joint(frameOfBody, "hips", 0, hip, 0);
	const span = Math.max(0.054 * v.thickness + 0.014, w * 0.25);
	legs(hips, v, m, hip, span);
	const waist = split ? 0.082 : 0;
	const spine = joint(hips, "spine_1", 0, waist, 0);
	const chest = joint(joint(spine, "spine_2"), "spine_3");
	const root = joint(chest, "case", 0, -hip - waist, 0);
	const width = Math.max(w * 0.69, span * 1.75);
	shell(hips, m.dark, 0, 0.014, 0, width, 0.081, d * 0.77, 0.54, 0.19);
	if (split) {
		shell(hips, m.base, 0, 0.037, 0, width * 1.02, 0.044, d * 0.8, 0.4);
		disc(hips, m.dark, 0, 0.087, 0, width * 0.32, 0.09);
		for (const y of [0.066, 0.103])
			disc(hips, m.rubber, 0, y, 0, width * 0.34, 0.012);
	}
	// Leave a dark gasket between the top cover and the main case.
	const barrel = v.body === "円筒";
	const cap = h * 0.21;
	if (barrel) {
		disc(root, m.base, 0, cy, 0, w / 2, h);
		for (const y of [top - cap, bottom + h * 0.4])
			disc(root, m.dark, 0, y, 0, w * 0.504, 0.009);
	} else {
		const pod = v.head === "ドーム";
		const casing = shell(
			root,
			m.base,
			0,
			cy,
			0,
			w,
			h,
			d,
			pod ? 0.36 : 0.31,
			v.taper,
		);
		casing.name = "chest";
		if (pod) {
			shell(
				root,
				m.second,
				0,
				cy,
				d * 0.44,
				w * 0.44,
				h * 0.97,
				d * 0.15,
				0.25,
				v.taper,
			);
			shell(
				root,
				m.rubber,
				0,
				bottom + h * 0.33,
				0,
				w * 0.99,
				0.008,
				d * 1.04,
				0.22,
			);
		} else {
			const side = w * (1 + v.taper * 0.19);
			for (const s of [-1, 1]) {
				shell(
					root,
					m.second,
					s * side * 0.475,
					cy + h * 0.125,
					0,
					0.063 * w,
					h * 0.54,
					d * 0.7,
					0.38,
				).rotation.z = (-s * v.taper * w) / (2 * h);
			}
			shell(
				root,
				m.rubber,
				0,
				bottom + 0.009,
				0,
				w * (0.91 - 0.38 * v.taper),
				0.024,
				d * 0.87,
				0.36,
			);
			if (v.sensor === "黒ガラス") {
				shell(
					root,
					m.second,
					0,
					cy + h * 0.04,
					d * 0.494,
					0.24 * w,
					h * 0.94,
					0.015,
					0.11,
				).rotation.z = -0.64;
			}
		}
	}
	if (!barrel && v.head !== "ドーム" && v.sensor !== "黒ガラス") {
		// A removable lower cover seats on a slim gasket. Both taper with the body.
		const pw = w * (0.68 - v.taper * 0.24);
		const ph = h * (builtIn ? 0.32 : 0.31);
		const at = bottom + 0.25 * h;
		shell(root, m.rubber, 0, at, d * 0.477, pw, ph, 0.066 * d, 0.32, 0.2);
		shell(
			root,
			m.base,
			0,
			at,
			d * 0.496,
			pw * 0.967,
			ph * 0.92,
			0.055 * d,
			0.34,
			0.2,
		);
		if (v.taper > 0.35 || builtIn)
			for (const s of [-1, 1]) {
				disc(root, m.dark, s * pw * 0.38, at, d * 0.525, 0.005, 0.004, "z");
			}
	}
	if (v.sensor !== "波形" && v.sensor !== "縦の灯") {
		const x = builtIn
			? w * 0.27
			: v.sensor === "黒ガラス" && !barrel
				? -w * 0.24
				: 0;
		const y = top - h * (barrel ? 0.37 : 0.28);
		const vertical = barrel || v.arms === "フレーム";
		const lightWidth = vertical ? 0.012 : w * 0.134;
		const lightHeight = vertical ? h * 0.155 : 0.009;
		shell(
			root,
			m.dark,
			x,
			y,
			d / 2,
			lightWidth + 0.009,
			lightHeight + 0.008,
			0.012,
		);
		shell(root, m.glow, x, y, d / 2 + 0.007, lightWidth, lightHeight, 0.005);
	}
	const face = headOf(root, v, m, frame);
	const shoulder = top - Math.min(h * 0.34, 0.05 * v.thickness + 0.009);
	const half = w * 0.5 * (1 + (barrel ? 0 : v.taper) * ((shoulder - cy) / h));
	const left = arm(root, v, m, 1, shoulder, half),
		right = arm(root, v, m, -1, shoulder, half);
	const { clips, stand } = motionOf(hips, v.height, (open) => {
		left(open);
		right(open);
	});
	stand(clips[0]!.at(0));
	function standing(): Standing {
		const at = (part: Group, y = 0) =>
			part.localToWorld(new Vector3(0, y, 0)).toArray();
		return {
			object,
			head: {
				at: at(face),
				round: (v.height * (builtIn ? w : v.widthHead)) / 2,
				skin: 0.4,
			},
			bulks: [
				{
					from: at(root, hip * 0.45),
					to: at(root, top),
					round: (v.height * w) / 2,
				},
			],
		};
	}
	return {
		object,
		values: v,
		clips,
		stand,
		standing,
		dispose: () => release(object),
	};
}
