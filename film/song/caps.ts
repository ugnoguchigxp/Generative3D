/** 宋の時代の、黒い布のかぶりもの。頭の関節に付けるので、関節の座標で作る。 */
import * as T from "three";
import {
	ball,
	box,
	joined,
	mesh,
	skinned,
	turned,
	woven,
	type V3,
} from "../strata/kit";

const gauze = () =>
	skinned({
		color: "#2b2a2e",
		roughness: 0.8,
		own: true,
		bump: 0.0008,
		side: T.DoubleSide,
		paint: `float g=n3(p*vec3(240.,240.,240.));c*=.8+.45*g;b=g;`,
	});
/** 角の丸い、上へ少し開く筒。 */
function crown(wide: number, deep: number, high: number, top: number) {
	const it = turned(
		[
			[0.94, 0],
			[1, 0.02],
			[1 * top, 0.9],
			[0.95 * top, 1],
			[0, 1.02],
		],
		48,
	);
	const at = it.getAttribute("position");
	for (let i = 0; i < at.count; i++) {
		const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)];
		const a = Math.atan2(z, x);
		// 円と四角の間の形にする。
		const k =
			1 /
			(Math.abs(Math.cos(a)) ** 3.2 + Math.abs(Math.sin(a)) ** 3.2) **
				(1 / 3.2);
		at.setXYZ(i, x * k * wide, y * high, z * k * deep);
	}
	it.computeVertexNormals();
	return it;
}
/** 宋の幅巾。頭の関節からの実寸。+z が額。前は眉を空け、後ろは髷の高さに合わせて包む。 */
export function scholarCap(bunHeight = 0.126) {
	const cap = new T.Group();
	const { sin, cos, PI } = Math;
	// 黒い布も、灯火をかすめる折り目には細い光が残る。
	const silk = (color: string) =>
		skinned({
			color,
			emissive: new T.Color(color).multiplyScalar(0.19),
			roughness: 0.58,
			own: true,
			bump: 0.00012,
			side: T.DoubleSide,
			paint: "float n=n3(p*420.);c*=.94+.12*n;b=n;",
		});
	const cloth = silk("#30374a"),
		fold = silk("#373f52"),
		edge = silk("#202434");
	// 下縁は額で高く耳の後ろへ下がる。両脇の細かいひだは後ろ側に集める。
	const at = (a: number, t: number, extra = 0): V3 => {
		const side = sin(a),
			front = cos(a);
		const low = 0.098 + 0.015 * front + 0.009 * front * front;
		const r = Math.sqrt(Math.max(0, 1 - t ** 2.65));
		const crease =
			(0.0008 + 0.0014 * (1 - front)) *
			sin(28 * t + 2.4 * front + 0.7 * side) *
			sin(PI * t);
		const dx = (0.116 + crease) * r + extra;
		const dz = (0.131 + crease) * r + extra;
		return [
			dx * side,
			low + (0.228 - low) * t,
			dz * front + 0.006 - 0.019 * t * t,
		];
	};
	cap.add(
		mesh(
			woven(64, 24, (u, t) => at(2 * PI * u, t)),
			cloth,
		),
		mesh(
			woven(64, 6, (u, v) =>
				at(2 * PI * u, 0.075 * v, 0.0009 + 0.0018 * sin(PI * v)),
			),
			edge,
		),
	);
	// 後頭部の髷を包む袋。頂は平らにせず、左右で少し張りを変える。
	cap.add(
		mesh(
			woven(64, 28, (u, v) => {
				const a = u * 2 * PI,
					h = sin((PI * Math.max(0, (v * 28 - 4) / 24)) / 2);
				const tuck = Math.max(0, 1 - 7 * v);
				const r = (1 - h * h) ** 0.37 * (1 - 0.54 * tuck * tuck);
				const pleat =
					0.003 * sin(8 * a + 1.6 * v) + 0.0022 * sin(13 * a + 2 * v);
				return [
					(0.079 + pleat) * r * sin(a) - 0.007 * h,
					0.169 + bunHeight * h + 0.008 * sin(a + 0.3) * r - 0.05 * tuck,
					-0.054 + (0.082 + pleat) * r * cos(a) + 0.014 * h,
				];
			}),
			cloth,
		),
	);
	// 布の両端を耳の上から斜めに引き上げ、髷の根元の前で結ぶ。
	for (const sign of [-1, 1]) {
		cap.add(
			mesh(
				woven(28, 20, (u, v) => {
					const a = sign * (1.03 + u * 1.27 - v * (0.96 - 0.17 * u));
					const t = 0.014 + v * (0.895 - 0.16 * u) + 0.025 * sin(PI * u);
					const ridge =
						0.0028 * sin(PI * (8 * u + 0.7 * v)) +
						0.0013 * sin(PI * (16 * u - v));
					return at(a, t, 0.005 + ridge * sin(PI * v) ** 0.5);
				}),
				fold,
			),
		);
		cap.add(
			mesh(
				woven(36, 6, (u, v) => {
					const t = 0.855 - 0.62 * u ** 1.64 + 0.066 * v;
					return at(sign * PI * u, t, 0.009 + 0.003 * sin(PI * v));
				}),
				edge,
			),
		);
	}
	cap.add(
		mesh(
			ball(0.012, 16)
				.scale(1.38, 0.81, 1)
				.rotateZ(-0.22)
				.translate(0, 0.218, 0.055),
			fold,
		),
		mesh(
			woven(12, 6, (u, v) => [
				0.004 + 0.043 * u,
				0.217 + 0.009 * u + 0.003 * sin(PI * v) - 0.002 * sin(PI * u),
				0.056 - u * 0.009 + (v - 0.5) * 0.015,
			]),
			edge,
		),
	);
	return cap;
}

const capSpot = { y: 0.092, z: 0.006 };
export function capOf(role: string): T.Object3D | undefined {
	if (role === "shen-old") return scholarCap();
	const root = new T.Group();
	if (role === "shen") {
		// 旅の幞頭。低い前と、高い後ろの二段。うしろに、うすい羽が左右へ出る。
		root.add(
			mesh(
				joined([
					crown(0.106, 0.128, 0.088, 0.99),
					crown(0.084, 0.07, 0.158, 1.03).translate(0, 0, -0.05),
					...[-1, 1].map((s) =>
						box(0.2, 0.022, 0.004)
							.translate(0.1, 0, 0)
							.rotateZ(-0.12)
							.applyMatrix4(new T.Matrix4().makeRotationY(s > 0 ? 0 : Math.PI))
							.translate(s * 0.03, 0.02, -0.125),
					),
				]),
				gauze(),
			),
		);
	} else if (role === "zhu" || role === "guest") {
		// やわらかい黒い頭巾。上が丸く、うしろに帯が二本たれる。
		root.add(
			mesh(
				joined([
					crown(0.108, 0.132, 0.07, 0.97),
					ball(0.1, 28).scale(1, 0.62, 1.16).translate(0, 0.068, -0.006),
					...[-1, 1].map((s) =>
						box(0.026, 0.2, 0.004)
							.translate(0, -0.1, 0)
							.rotateZ(s * 0.16)
							.translate(s * 0.028, 0.012, -0.138),
					),
				]),
				gauze(),
			),
		);
	} else return;
	root.position.set(0, capSpot.y, capSpot.z);
	root.rotation.x = -0.16;
	return root;
}
