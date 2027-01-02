/** 迷宮の壁に映る、二つの影。ミノタウロスは影だけで見せ、体は作らない。 */
import * as T from "three";

const { sin, cos, PI } = Math;
type P = readonly [number, number];
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, t: number) => {
	const x = Math.max(0, Math.min(1, (t - a) / (b - a)));
	return x * x * (3 - 2 * x);
};
/** 関節の角。0 は真下、正は前（向いている側）。ひじとひざは、上の骨から測る。 */
type Pose = {
	at: P;
	/** 向き。1 で右、-1 で左。 */
	faces: 1 | -1;
	/** 体の前への傾き。 */
	lean: number;
	head: number;
	arms: readonly [P, P];
	legs: readonly [P, P];
	/** 体全体を、足もとを中心に倒す角。 */
	fall?: number;
};
/** 1 が人の背の高さ。先へ細くなる手足を、丸い端でつなぐ。 */
function limb(
	c: CanvasRenderingContext2D,
	a: P,
	b: P,
	from: number,
	to: number,
) {
	const turn = Math.atan2(b[1] - a[1], b[0] - a[0]);
	c.beginPath();
	c.arc(a[0], a[1], from, turn + PI / 2, turn - PI / 2);
	c.arc(b[0], b[1], to, turn - PI / 2, turn + PI / 2);
	c.closePath();
	c.fill();
}
const step = ([x, y]: P, angle: number, long: number): P => [
	x + sin(angle) * long,
	y - cos(angle) * long,
];

function figure(c: CanvasRenderingContext2D, pose: Pose, bull: boolean) {
	const { at, faces, lean, head, arms, legs, fall = 0 } = pose;
	const big = bull ? 1.24 : 1;
	const wide = bull ? 1.42 : 1;
	c.save();
	c.translate(...at);
	c.scale(faces * big, big);
	c.rotate(fall);
	const hip: P = [0, 0.5];
	const chest = step(hip, PI - lean, 0.27);
	const neck = step(hip, PI - lean, 0.35);
	for (const [thigh, knee] of legs) {
		const k = step(hip, thigh, 0.25);
		const f = step(k, thigh - knee, 0.24);
		limb(c, hip, k, 0.068 * wide, 0.046 * wide);
		limb(c, k, f, 0.046 * wide, 0.026 * wide);
		limb(
			c,
			f,
			[f[0] + (bull ? 0.05 : 0.085), f[1] - 0.004],
			0.026 * wide,
			0.015 * wide,
		);
	}
	limb(c, hip, chest, 0.082 * wide, 0.108 * wide);
	limb(c, chest, neck, 0.1 * wide, 0.05 * wide);
	if (!bull) {
		// 短い衣のすそ。
		c.beginPath();
		c.moveTo(-0.09, 0.56);
		c.lineTo(0.1, 0.56);
		c.lineTo(0.15, 0.33);
		c.quadraticCurveTo(0.01, 0.3, -0.14, 0.34);
		c.fill();
	}
	for (const [upper, elbow] of arms) {
		const e = step(neck, upper, 0.18);
		const h = step(e, upper + elbow, 0.17);
		limb(c, neck, e, 0.05 * wide, 0.034 * wide);
		limb(c, e, h, 0.034 * wide, 0.022 * wide);
		limb(c, h, step(h, upper + elbow, 0.045), 0.028 * wide, 0.018 * wide);
	}
	const top = step(neck, PI - lean - head, bull ? 0.1 : 0.115);
	c.translate(...top);
	c.rotate(-(lean + head));
	if (!bull) {
		limb(c, [0, -0.09], [0, 0], 0.04, 0.045);
		c.beginPath();
		c.ellipse(0.006, 0.02, 0.062, 0.078, 0, 0, PI * 2);
		c.fill();
		c.beginPath();
		c.moveTo(0.055, 0.035);
		c.lineTo(0.082, 0.002);
		c.lineTo(0.05, -0.02);
		c.fill();
		for (let k = 0; k < 7; k++) {
			c.beginPath();
			c.arc(
				-0.045 + 0.017 * k - 0.01,
				0.055 + 0.03 * sin((k / 6) * PI),
				0.025,
				0,
				PI * 2,
			);
			c.fill();
		}
	} else {
		limb(c, [-0.05, -0.13], [0, 0.01], 0.12, 0.085);
		limb(c, [0.01, 0.015], [0.15, -0.045], 0.08, 0.046);
		// 耳と、左右へ張り出して上へ反る二本の角。三日月の形が、牛だと分かる目印になる。
		limb(c, [-0.06, 0.02], [-0.15, -0.02], 0.026, 0.008);
		for (const [dir, s] of [
			[1, 0.92],
			[-1, 1],
		] as const) {
			const curve = new T.CubicBezierCurve(
				new T.Vector2(dir * 0.03 - 0.015, 0.05),
				new T.Vector2(dir * 0.2 * s, 0.03),
				new T.Vector2(dir * 0.3 * s, 0.16 * s),
				new T.Vector2(dir * 0.2 * s, 0.35 * s),
			).getPoints(18);
			for (let k = 1; k < curve.length; k++) {
				const [a, b] = [curve[k - 1]!, curve[k]!];
				const thick = (u: number) => 0.004 + 0.036 * (1 - u) ** 0.8;
				limb(c, [a.x, a.y], [b.x, b.y], thick((k - 1) / 18), thick(k / 18));
			}
		}
	}
	c.restore();
}
/**
 * 争いの進み。0 で角の影が立ち、0.25 で突っこみ、0.42 でテセウスが角をつかみ、0.8 までに一回り、1 で倒れている。
 * `breath` は息の秒。
 */
export function struggle(
	c: CanvasRenderingContext2D,
	u: number,
	breath: number,
) {
	const heave = 0.018 * sin(breath * 3.1);
	const rush = smooth(0.12, 0.36, u);
	const turn = smooth(0.42, 0.74, u) * PI;
	const down = smooth(0.8, 0.93, u);
	const gap =
		mix(1.7, 0.3, rush) * Math.abs(cos(turn)) + 0.12 * Math.abs(sin(turn));
	const side = cos(turn) >= 0 ? 1 : -1;
	const run = sin(u * 74) * rush * (1 - smooth(0.36, 0.42, u));
	const grip = smooth(0.33, 0.42, u);
	const strain = 0.06 * sin(breath * 13) * grip * (1 - down);
	const bull: Pose = {
		at: [side * gap * (1 - 0.1 * down), 0],
		faces: side > 0 ? -1 : 1,
		lean: mix(mix(0.12 + heave, 0.86, rush), 0.35, down) + strain,
		head: mix(0.1, 0.42, rush),
		arms: [
			[mix(mix(0.35, 1.2, rush), -0.25, down), mix(0.7, 0.15, down)],
			[mix(mix(-0.25, 0.7, rush), 0.12, down), mix(0.9, 0.1, down)],
		],
		legs: [
			[0.3 + 0.55 * run, 0.35],
			[-0.34 - 0.55 * run, 0.3],
		],
		fall: down * 1.5,
	};
	const hero: Pose = {
		at: [-side * gap * 0.92, 0],
		faces: side > 0 ? 1 : -1,
		lean: mix(-0.05, 0.42, grip) * (1 - 0.7 * down) - strain,
		head: -0.1,
		arms: [
			[mix(0.5, 1.75, grip) * (1 - 0.6 * down), 0.25],
			[mix(-0.2, 1.5, grip) * (1 - 0.7 * down), 0.35],
		],
		legs: [
			[mix(0.22, 0.62, grip), 0.4],
			[mix(-0.2, -0.55, grip), 0.12],
		],
	};
	figure(c, bull, true);
	figure(c, hero, false);
}
/** 壁に重ねる影。幅 wide、高さ high メートルで、下のふちが床。人の背は、`person` メートルに映る。 */
export function wallShadow(wide = 8, high = 3.1, person = 1.9) {
	const canvas = document.createElement("canvas");
	canvas.width = 2048;
	canvas.height = Math.round((2048 * high) / wide);
	const c = canvas.getContext("2d")!;
	const map = new T.CanvasTexture(canvas);
	const material = new T.MeshBasicMaterial({
		color: "#050302",
		alphaMap: map,
		transparent: true,
		depthWrite: false,
		opacity: 0.86,
		polygonOffset: true,
		polygonOffsetFactor: -4,
	});
	const root = new T.Mesh(
		new T.PlaneGeometry(wide, high).translate(0, high / 2, 0),
		material,
	);
	root.name = "wall-shadow";
	return {
		root,
		/** u は争いの進み。shift メートルだけ、影を横へずらす。 */
		set(u: number, second: number, shift = 0) {
			const px = canvas.width / wide;
			c.setTransform(1, 0, 0, 1, 0, 0);
			c.fillStyle = "#000";
			c.fillRect(0, 0, canvas.width, canvas.height);
			const sway = 1 + 0.02 * sin(second * 7.3) + 0.012 * sin(second * 17.1);
			// 灯から遠い所ほど、ふちがぼける。
			for (const [blur, tone] of [
				[13, "#777"],
				[5, "#fff"],
			] as const) {
				c.filter = `blur(${blur}px)`;
				c.fillStyle = tone;
				c.setTransform(
					px * person * sway,
					0,
					0,
					-px * person * sway,
					canvas.width / 2 + shift * px,
					canvas.height,
				);
				struggle(c, u, second);
			}
			c.filter = "none";
			map.needsUpdate = true;
		},
		dispose() {
			map.dispose();
			material.dispose();
			root.geometry.dispose();
		},
	};
}
