import type { MotionFrame } from "./motion";
import { BONE_INDEX as B } from "./rig";

export const catGestures = {
	listen: "物音を聞く",
	blink: "ゆっくり瞬く",
	stalk: "獲物を追う",
	recoil: "身を引く",
	sleepy: "眠りかける",
	meow: "鳴く",
	sniff: "匂いを嗅ぐ",
	nuzzle: "すり寄る",
};
export type CatGesture = keyof typeof catGestures;
export type CatExpression = {
	left: number;
	right: number;
	gazeX: number;
	gazeY: number;
	dilation?: number;
	whiskers: number;
	mouth: number;
};

function ease(start: number, end: number, t: number) {
	const x = Math.min(1, Math.max(0, (t - start) / (end - start)));
	return x * x * (3 - 2 * x);
}

/** One three-second performance, additive to the supplied pose. The
 * director can reflect it by choosing a sound on the cat's right. */
export function catGesture(
	frame: MotionFrame,
	name: CatGesture,
	second: number,
	strength = 1,
	side: 1 | -1 = 1,
): MotionFrame {
	const t = Math.max(0, second);
	const power = Math.min(1, Math.max(0, strength));
	const beat = (start: number, peak: number, hold: number, end: number) =>
		power * ease(start, peak, t) * ease(end, hold, t);
	const r = { ...frame.rotations };
	const cat: CatExpression = {
		left: 0,
		right: 0,
		gazeX: 0,
		gazeY: 0,
		whiskers: 0,
		mouth: 0,
	};
	function turn(j: number, x: number, y: number, z = 0) {
		const original = r[j] ?? [0, 0, 0];
		r[j] = [x + original[0], y + original[1], z + original[2]];
	}
	const body = beat(0.12, 0.54, 1.52, 2.72);
	switch (name) {
		case "listen": {
			const near = beat(0.025, 0.14, 1.28, 2.16),
				far = beat(0.16, 0.36, 1.42, 2.35);
			turn(
				side === 1 ? B.ear_l_1 : B.ear_r_1,
				-0.18 * near,
				side * near * 0.78,
				-side * 0.32 * near,
			);
			turn(
				side === 1 ? B.ear_r_1 : B.ear_l_1,
				-0.13 * far,
				side * far * 0.36,
				-side * 0.18 * far,
			);
			cat.gazeX = side * beat(0.1, 0.21, 0.46, 1.96);
			cat.dilation = 0.39 * beat(0.07, 0.33, 0.75, 1.93);
			const look = beat(0.19, 0.62, 1.47, 2.55);
			turn(B.neck2, -0.082 * look, side * 0.21 * look);
			turn(B.head, -0.06 * look, side * 0.29 * look, side * 0.07 * look);
			break;
		}
		case "blink": {
			cat.left = cat.right =
				0.51 * beat(0.22, 0.69, 1.61, 2.35) +
				0.49 * beat(0.78, 1.12, 1.33, 1.91);
			cat.whiskers = -0.18 * body;
			turn(B.ear_l_1, 0, 0.14 * beat(0.86, 0.98, 1.07, 1.58));
			turn(B.head, 0.088 * body, 0);
			break;
		}
		case "stalk": {
			cat.gazeX = side * Math.sin(3.8 * t) * body * 0.84;
			cat.gazeY = -0.42 * body;
			cat.dilation = 0.79 * beat(0.05, 0.41, 1.59, 2.65);
			cat.whiskers = body;
			turn(B.head, 0.16 * body, 0.14 * cat.gazeX);
			turn(B.tail4, 0, 0.22 * Math.sin(11 * t) * body);
			turn(B.tail5, 0, 0.36 * Math.sin(11 * t - 0.67) * body);
			break;
		}
		case "recoil": {
			cat.dilation = beat(0.09, 0.32, 1.68, 2.77);
			cat.whiskers = -body;
			cat.left = cat.right = 0.21 * body;
			turn(B.ear_l_1, 0.52 * body, -0.31 * body, -0.62 * body);
			turn(B.ear_r_1, 0.52 * body, 0.31 * body, 0.62 * body);
			turn(B.neck1, -0.24 * body, 0);
			turn(B.head, 0.32 * body, 0);
			break;
		}
		case "sleepy": {
			const droop = (lag: number) =>
				beat(0.06 + lag, 0.85 + lag, 2.36 + lag, 2.98) -
				0.45 * beat(1.06, 1.25, 1.31, 1.79);
			cat.left = droop(0);
			cat.right = droop(0.115);
			turn(B.neck2, 0.184 * cat.left, 0);
			turn(B.head, 0.21 * cat.right, 0, 0.087 * cat.left);
			break;
		}
		case "sniff": {
			const lean = beat(0.13, 0.58, 1.72, 2.66);
			const breath =
				beat(0.4, 0.56, 0.64, 0.83) +
				beat(0.85, 1.02, 1.11, 1.28) +
				beat(1.37, 1.56, 1.67, 1.89);
			cat.left = cat.right = 0.12 * lean + 0.13 * breath;
			cat.gazeY = -0.46 * lean;
			cat.whiskers = 0.37 * lean + 0.35 * breath;
			turn(B.neck1, 0.16 * lean, 0);
			turn(B.head, -0.106 * lean - 0.06 * breath, side * lean * 0.121);
			turn(B.ear_r_1, 0, -0.17 * beat(0.81, 0.91, 1.07, 1.44));
			break;
		}
		case "nuzzle": {
			const reach = beat(0.06, 0.73, 1.14, 2.35);
			const slide = beat(0.4, 1.19, 1.57, 2.71);
			const rest = beat(0.17, 0.77, 1.76, 2.56);
			cat.left = 0.85 * rest + 0.15 * (side === 1 ? slide : reach);
			cat.right = 0.85 * rest + 0.15 * (side === 1 ? reach : slide);
			cat.whiskers = -0.54 * slide;
			turn(B.neck2, -0.15 * reach, side * 0.29 * reach);
			turn(B.head, -0.23 * slide, -side * 0.37 * slide, -side * 0.53 * slide);
			turn(
				side === 1 ? B.ear_l_1 : B.ear_r_1,
				0.26 * slide,
				0,
				-side * 0.32 * slide,
			);
			turn(B.tail5, 0, -side * 0.27 * slide);
			break;
		}
		case "meow": {
			cat.mouth = beat(0.39, 0.65, 0.89, 1.29);
			cat.left = cat.right = 0.21 * cat.mouth;
			cat.whiskers = 0.27 * cat.mouth;
			turn(B.head, -0.14 * beat(0.21, 0.59, 0.99, 1.54), 0);
			turn(B.jaw, 0.123 * cat.mouth, 0);
			break;
		}
	}
	return { ...frame, rotations: r, cat };
}
