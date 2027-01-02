/** 巻き貝。石の中の貝と、海の底で動く貝は、同じ巻き方をしている。 */
import * as T from "three";
import {
	ball,
	joined,
	mesh,
	plain,
	skinned,
	tinted,
	tube,
	type V3,
} from "./kit";

const TURNS = 5.2;
const GROW = 0.092;
/** 巻きの角と、管のまわりの角から、貝の面の点。口の半径が 1。軸は y。 */
function spiral(turn: number, around: number): V3 {
	const r = Math.exp(GROW * (turn - TURNS * 2 * Math.PI));
	const rib = 1 + 0.035 * Math.sin(turn * 13) + 0.02 * Math.sin(around * 9);
	const out = r * (1.02 + 0.98 * rib * Math.cos(around));
	return [
		out * Math.cos(turn),
		r * (2.35 + 1.06 * rib * Math.sin(around)) - 2.35,
		out * Math.sin(turn),
	];
}
/** 口の外側の幅がおよそ 1 の貝。とがった先が -y。 */
export function shellShape(
	colours: readonly [string, string, string],
	fine = 1,
) {
	const [turnSteps, aroundSteps] = [
		Math.round(230 * fine),
		Math.round(26 * fine),
	];
	const p: number[] = [];
	const c: number[] = [];
	const index: number[] = [];
	const [a, b, dark] = colours.map((it) => new T.Color(it)) as [
		T.Color,
		T.Color,
		T.Color,
	];
	const one = new T.Color();
	for (let i = 0; i <= turnSteps; i++)
		for (let j = 0; j <= aroundSteps; j++) {
			const turn = (i / turnSteps) * TURNS * 2 * Math.PI;
			const around = (j / aroundSteps) * 2 * Math.PI;
			const [x, y, z] = spiral(turn, around);
			p.push(x * 0.42, y * 0.42, z * 0.42);
			const band = 0.5 + 0.5 * Math.sin(around * 3 + 0.6);
			const line = 0.5 + 0.5 * Math.sin(turn * 13);
			one
				.copy(a)
				.lerp(b, 0.75 * band)
				.lerp(dark, 0.26 * line * line + (Math.cos(around) < -0.55 ? 0.4 : 0));
			c.push(one.r, one.g, one.b);
			if (i < turnSteps && j < aroundSteps) {
				const k = i * (aroundSteps + 1) + j;
				index.push(
					k,
					k + 1,
					k + aroundSteps + 2,
					k,
					k + aroundSteps + 2,
					k + aroundSteps + 1,
				);
			}
		}
	const it = new T.BufferGeometry();
	it.setAttribute("position", new T.Float32BufferAttribute(p, 3));
	it.setAttribute("color", new T.Float32BufferAttribute(c, 3));
	it.setIndex(index);
	it.computeVertexNormals();
	return it;
}
export const stony = ["#c9c0ab", "#a89f8c", "#77705f"] as const;
const fresh = ["#d9c7a0", "#a9835a", "#5f4a38"] as const;
/** 石になった貝の肌。 */
export const fossilStuff = (bump = 0.004) =>
	skinned({
		vertexColors: true,
		roughness: 0.88,
		own: true,
		bump,
		side: T.DoubleSide,
		paint: `float g=f3(p*14.);c*=.78+.42*g;c=mix(c,vec3(.36,.35,.32),.4*smoothstep(.5,.75,f3(p*5.+3.)));b=g+.5*n3(p*60.);`,
	});

/** うず巻きを見る人の側へ、とがった先を後ろの上へ、口を下へ向ける。 */
export function seat(shell: T.Object3D) {
	const mouth = TURNS * 2 * Math.PI;
	const tip = new T.Vector3(-0.5, 0.42, 0.76).normalize();
	const down = new T.Vector3(0.35, -1, 0);
	down.addScaledVector(tip, -down.dot(tip)).normalize();
	const own = new T.Matrix4().makeBasis(
		new T.Vector3(Math.cos(mouth), 0, Math.sin(mouth)),
		new T.Vector3(0, -1, 0),
		new T.Vector3(Math.sin(mouth), 0, -Math.cos(mouth)),
	);
	const next = new T.Matrix4().makeBasis(down, tip, down.clone().cross(tip));
	shell.quaternion.setFromRotationMatrix(next.multiply(own.transpose()));
	shell.scale.setScalar(1.02);
	shell.position.y = -0.03;
}
/** 海の底を、のそりと進む貝。前は +x。 */
export function creeper() {
	const root = new T.Group();
	const shell = mesh(
		shellShape(fresh),
		skinned({
			vertexColors: true,
			roughness: 0.5,
			own: true,
			bump: 0.002,
			side: T.DoubleSide,
			paint: `float g=f3(p*11.);c*=.84+.3*g;b=g;`,
		}),
	);
	// 口を下に、とがった先を後ろの上へ。
	const carried = new T.Group();
	carried.add(shell);
	seat(shell);
	carried.position.set(-0.12, 0.46, 0);
	const flesh = plain("#b6a184", 0.42);
	const foot = mesh(ball(1, 32), flesh);
	foot.scale.set(0.78, 0.13, 0.36);
	const head = new T.Group();
	const horns = [-1, 1].map((s) => {
		const it = mesh(
			tube(
				[
					[0, 0, 0],
					[0.12, 0.03, 0.07 * s],
					[0.27, 0.01, 0.15 * s],
				],
				(u) => 0.034 * (1 - 0.75 * u),
			),
			flesh,
		);
		it.position.set(0.14, 0.04, 0.1 * s);
		head.add(it);
		const eye = mesh(ball(0.022, 12), plain("#2a2725", 0.3));
		eye.position.set(0.12, 0.085, 0.115 * s);
		head.add(eye);
		return it;
	});
	const snout = mesh(ball(1, 24), flesh);
	snout.scale.set(0.25, 0.13, 0.17);
	head.add(snout);
	root.add(carried, foot, head);
	return {
		root,
		/** `out` 0 で殻の中、1 で全部出ている。`gone` は進んだ長さ。 */
		set(out: number, gone: number, second: number) {
			const wave = Math.sin(gone * 9);
			foot.scale.set(
				0.78 * (0.35 + 0.65 * out) * (1 + 0.05 * wave),
				0.13 * (0.3 + 0.7 * out),
				0.36 * (0.5 + 0.5 * out),
			);
			foot.position.set(0.16 * out + 0.02 * wave, 0.09 * out - 0.02, 0);
			head.visible = out > 0.05;
			head.position.set(0.28 + 0.6 * out + 0.03 * wave, 0.14, 0);
			head.scale.setScalar(0.3 + 0.7 * out);
			head.rotation.y = 0.16 * Math.sin(second * 0.9);
			for (const [i, it] of horns.entries()) {
				it.rotation.z = 0.2 * Math.sin(second * 1.3 + i * 1.9);
				it.rotation.y = 0.16 * Math.sin(second * 0.8 + i);
			}
			carried.position.y = 0.36 + 0.1 * out + 0.012 * wave;
			carried.rotation.z = 0.05 * wave;
		},
	};
}
/** 丸い石。鳥の卵のような形。 */
export function egg(colour: string, seed: number) {
	const it = new T.SphereGeometry(0.5, 26, 18);
	const at = it.getAttribute("position");
	for (let i = 0; i < at.count; i++) {
		const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)];
		const k =
			1 + 0.06 * Math.sin(x * 5 + seed) + 0.05 * Math.sin(z * 6 + seed * 2);
		at.setXYZ(i, x * 1.18 * k, y * 0.8 * k, z * 0.92 * k);
	}
	it.computeVertexNormals();
	return tinted(it, colour);
}
/** 割れた石。平らな面と、とがったかど。 */
export function shard(colour: string, seed: number) {
	const it = new T.IcosahedronGeometry(0.5, 1);
	const at = it.getAttribute("position");
	const jag = (x: number, y: number, z: number) =>
		0.72 + 0.55 * Math.abs(Math.sin(x * 12.9 + y * 7.8 + z * 3.7 + seed * 5.1));
	for (let i = 0; i < at.count; i++) {
		const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)];
		const k = jag(
			Math.round(x * 50) / 50,
			Math.round(y * 50) / 50,
			Math.round(z * 50) / 50,
		);
		at.setXYZ(i, x * k * 1.25, y * k * 0.85, z * k);
	}
	it.computeVertexNormals();
	return tinted(it, colour);
}
/** 追いかける貝の石に付ける、白い印。 */
export function dab(size = 0.1, thick = 0.17) {
	const it = mesh(
		joined([new T.TorusGeometry(size, size * thick, 10, 40)]),
		new T.MeshStandardMaterial({
			color: "#f3efe4",
			roughness: 0.75,
			emissive: "#8c8a80",
			emissiveIntensity: 0.35,
		}),
	);
	it.castShadow = false;
	return it;
}

/** 手のひらに乗る、貝の入った石。平らに割れた面に、うず巻きが出ている。`marked` なら、白い印がつく。面は上と +z の間を向く。 */
export function relic(marked = false) {
	const root = new T.Group();
	const lump = new T.IcosahedronGeometry(1, 6);
	const at = lump.getAttribute("position");
	for (let i = 0; i < at.count; i++) {
		const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)];
		const k =
			1 +
			0.09 * Math.sin(x * 4 + 1) +
			0.07 * Math.sin(z * 5 + y * 3) +
			0.03 * Math.sin(y * 13 + x * 9);
		at.setXYZ(
			i,
			x * 1.12 * k,
			Math.min(y * 0.8 * k, 0.3 + 0.02 * Math.sin(x * 7) * Math.sin(z * 6)),
			z * k,
		);
	}
	lump.computeVertexNormals();
	const body = mesh(
		lump,
		skinned({
			color: "#7d776b",
			own: true,
			bump: 0.0008,
			paint: `float g=f3(p*5.);float d=f3(p*17.);c*=.62+.44*g+.28*d;b=g+.5*d;`,
		}),
	);
	body.scale.setScalar(0.082);
	const shell = mesh(
		shellShape(["#e6dcc2", "#bfae8d", "#6f6450"], 1),
		plain("#ffffff", 0.7, { vertexColors: true, side: T.DoubleSide }),
	);
	// うず巻きの先を、面の上へ。半分は石の中。
	shell.scale.set(0.058, 0.04, 0.058);
	shell.rotation.set(Math.PI - 0.12, 0.7, 0.1);
	shell.position.set(-0.004, 0.012, 0.004);
	const face = new T.Group();
	face.add(body, shell);
	if (marked) {
		const ring = dab(0.066, 0.055);
		ring.rotation.x = Math.PI / 2;
		ring.position.y = 0.025;
		face.add(ring);
	}
	face.rotation.x = 0.34;
	face.position.y = 0.012;
	root.add(face);
	return root;
}
