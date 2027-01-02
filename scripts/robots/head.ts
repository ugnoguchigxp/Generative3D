import { Vector3, type Group } from "three";
import { ball, disc, hinge, joint, link, shell, type Paints } from "./parts";
import type { RobotValues } from "./values";

export function layout(v: RobotValues) {
	const { head, body, legs, width: w } = v;
	const builtIn = head === "胴に内蔵";
	const top = v.ears === "アンテナ" ? 0.86 : 1;
	const h = builtIn ? 0 : v.heightHead;
	const neck =
		head === "長い首"
			? 0.14
			: head === "ドーム" || builtIn
				? 0
				: head === "埋め込み"
					? -h * 0.34
					: 0.045;
	const chestTop = top - h - neck;
	const split = body === "分割";
	const hip = Math.min(legs, chestTop - (split ? 0.26 : 0.2));
	const bottom = hip + (split ? 0.114 : 0);
	const depth = body === "円筒" ? w : Math.max(0.13, w * 0.77);
	return { builtIn, top, h, neck, chestTop, split, hip, bottom, depth };
}
type Layout = ReturnType<typeof layout>;

export function headOf(
	root: Group,
	v: RobotValues,
	m: Paints,
	{ builtIn, top, h, neck, chestTop, bottom, depth }: Layout,
) {
	const { sensor, head } = v;
	const dome = head === "ドーム",
		turret = head === "回転台";
	const w = builtIn || dome ? v.width : v.widthHead;
	const d = turret
		? w
		: dome || builtIn
			? depth
			: Math.min(0.19, 0.1 + 0.36 * h);
	const cy = top - h / 2;
	const long = head === "長い首";
	const lift = joint(root, "neck", 0, chestTop, 0);
	if (long) {
		const a = new Vector3(0, 0, 0),
			b = new Vector3(0, 0.084, -0.056),
			c = new Vector3(0, 0.14, 0.015);
		for (const [u, t] of [
			[a, b],
			[b, c],
		] as const) {
			const length = u.distanceTo(t);
			const pivot = link(lift, "neck-link", u, t);
			hinge(pivot, m, 0.029);
			for (const s of [-1, 1])
				shell(pivot, m.dark, s * 0.018, -length / 2, 0, 0.022, length, 0.032);
		}
		disc(lift, m.rubber, 0, 0.14, 0.015, 0.034, 0.054);
	} else if (neck > 0) {
		disc(lift, m.rubber, 0, 0, 0, Math.min(w * 0.29, 0.064), 0.028);
		disc(
			lift,
			m.dark,
			0,
			neck * 0.55,
			0,
			Math.min(w * 0.21, 0.06),
			neck + 0.036,
		);
		disc(lift, m.steel, 0, neck * 0.58, 0, Math.min(w * 0.22, 0.062), 0.006);
	}
	const headPart = joint(lift, "head", 0, cy - chestTop, long ? 0.015 : 0);
	if (dome) {
		shell(
			headPart,
			m.glass,
			0,
			-0.38 * h,
			0,
			w * 0.98,
			1.76 * h,
			d * 0.98,
			0.98,
		);
		disc(headPart, m.rubber, 0, -h * 0.49, 0, w * 0.49, 0.018).scale.z = d / w;
	} else if (turret) {
		disc(headPart, m.glass, 0, 0, 0, w / 2, h * 0.86);
		for (const s of [-1, 1])
			disc(
				headPart,
				s > 0 ? m.base : m.dark,
				0,
				s * h * 0.36,
				0,
				w * 0.51,
				h * 0.28,
			);
	} else if (!builtIn) {
		if (long) disc(headPart, m.base, 0, 0, 0, w / 2, d, "z").scale.y = h / w;
		else
			shell(
				headPart,
				m.base,
				0,
				0,
				0,
				w,
				h,
				d,
				v.round,
				sensor === "黒ガラス" ? 0.52 : head === "埋め込み" ? -0.3 : 0,
			);
		if (v.ears === "円盤") {
			for (const s of [-1, 1]) {
				const r = Math.min(h, d) * 0.247;
				disc(headPart, m.rubber, s * w * 0.47, 0, 0, r, 0.026, "x");
				disc(headPart, m.trim, s * (w / 2 + 0.006), 0, 0, r * 0.96, 0.019, "x");
				disc(
					headPart,
					m.second,
					s * (w / 2 + 0.015),
					0,
					0,
					r * 0.74,
					0.008,
					"x",
				);
			}
		}
	}
	if (v.ears === "アンテナ") {
		const x = 0.29 * w;
		disc(headPart, m.dark, x, h * 0.38, -0.013, 0.014, h * 0.46 + 0.04);
		disc(headPart, m.rubber, x, h * 0.5 + 0.066, -0.013, 0.005, 0.136);
		ball(headPart, m.dark, x, h * 0.5 + 0.134, -0.013, 0.006);
	}

	const chest = builtIn || sensor === "縦の灯";
	const space = chest ? chestTop - bottom : h;
	const span = chest ? v.width : w;
	const y = chest ? chestTop - space * (sensor === "縦の灯" ? 0.4 : 0.24) : 0;
	const x = builtIn && sensor === "レンズ" ? -w * 0.18 : 0;
	const face = joint(
		chest ? root : headPart,
		"sensor",
		x,
		y,
		(chest ? depth : d) / 2,
	);
	if (sensor === "レンズ") {
		const r = Math.min(
			space * (builtIn ? 0.232 : 0.48),
			w * (builtIn ? 0.235 : 0.48),
		);
		const rings = [m.base, m.dark, m.rubber, m.steel, m.rubber, m.glass];
		rings.forEach((mat, i) =>
			disc(
				face,
				mat,
				0,
				0,
				r * (0.083 * i - 0.062),
				r * (1 - 0.09 * i),
				r * (i === 0 ? 0.46 : 0.142),
				"z",
			),
		);
		shell(face, m.glass, 0, 0, 0.38 * r, 0.96 * r, 0.96 * r, 0.45 * r, 0.98);
		ball(face, m.glow, -0.14 * r, 0.13 * r, r * 0.57, 0.057 * r);
	} else if (sensor === "縦の灯") {
		shell(face, m.dark, 0, 0, 0, 0.032, space * 0.37, 0.022, 0.46);
		shell(face, m.glow, 0, 0, 0.012, 0.016, space * 0.34, 0.005);
	} else if (!(sensor === "黒ガラス" && (turret || dome))) {
		const eyes = sensor === "両目",
			wave = sensor === "波形";
		const wide = span * (chest ? 0.6 : eyes ? 0.76 : 0.96);
		const high = Math.min(
			space * (chest ? 0.25 : eyes ? 0.81 : sensor === "走査線" ? 0.39 : 0.6),
			wide * 0.89,
		);
		const r = eyes ? v.round : 0.46;
		shell(face, m.rubber, 0, 0, -0.017, wide, high, 0.055, r);
		shell(face, m.glass, 0, 0, -0.003, wide * 0.94, high * 0.91, 0.04, r);
		if (eyes)
			for (const s of [-1, 1]) {
				const eye = shell(
					face,
					m.glow,
					s * wide * 0.181,
					0,
					0.018,
					Math.min(wide * 0.075, 0.016),
					high * 0.35,
					0.01,
					0.92,
				);
				eye.name = s > 0 ? "left_eye" : "right_eye";
			}
		if (wave)
			for (let i = -9; i <= 9; i++) {
				const a =
					0.06 +
					0.5 * (1 - Math.abs(i) / 10) * Math.abs(Math.cos(i * 1.2 + 0.45));
				shell(
					face,
					m.glow,
					i * wide * 0.032,
					0,
					0.018,
					wide * 0.019,
					high * a,
					0.005,
				);
			}
		if (sensor === "横の灯" || sensor === "走査線")
			shell(
				face,
				m.glow,
				0,
				0,
				0.019,
				wide * (sensor === "走査線" ? 0.87 : 0.54),
				high * 0.17,
				0.006,
			);
	}
	return face;
}
