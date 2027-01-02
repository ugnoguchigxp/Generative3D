/** 西の、黄土の深い谷。川は東（+x）へ流れる。底から、上の地面まで30メートル。 */
import * as T from "three";
import { bushSet } from "./cliff";
import {
	ball,
	joined,
	mesh,
	plain,
	rod,
	rolls,
	rough,
	skinned,
	soft,
	tinted,
	type V3,
	woven,
} from "./kit";
import { airs, setOf } from "./set";
import { clamp, mix } from "../ease";

export const DEEP = 30;
const half = (x: number) =>
	7.5 + 2.6 * Math.sin(x * 0.041) + 1.2 * Math.sin(x * 0.11 + 1);
const middle = (x: number) => 9 * Math.sin(x * 0.026) - 9 * Math.sin(0);
/** 崖から割れて落ちる、角ばった土のかけら。 */
function clod() {
	const it = new T.IcosahedronGeometry(1, 1).toNonIndexed();
	const at = it.getAttribute("position") as T.BufferAttribute;
	const v = new T.Vector3();
	for (let i = 0; i < at.count; i++) {
		v.fromBufferAttribute(at, i);
		const k = 0.55 + 0.75 * rough(v.x * 1.7 + 4, v.y * 1.7 + v.z * 2.3);
		at.setXYZ(i, v.x * k * 1.15, v.y * k * 0.72, v.z * k);
	}
	it.computeVertexNormals();
	return it;
}
export function gorge() {
	const place = setOf({
		...airs.day,
		low: "#dccfae",
		high: "#8ba0ae",
		below: "#b08d57",
		soft: 1.5,
		from: [0.25, 0.8, 0.5],
		fog: 0.003,
	});
	const { scene } = place;
	const earth = skinned({
		color: "#b9945c",
		bump: 0.13,
		side: T.DoubleSide,
		paint: `float g=f3(p*vec3(.35,.12,.35));float d=f3(p*vec3(1.6,.5,1.6));float e=f3(p*7.);
c*=.72+.46*g;c*=.82+.34*d;c*=.93+.14*e;
float red=smoothstep(.56,.66,n3(vec3(2.,p.y*.34+.4*n3(p*.2),1.)));c=mix(c,c*vec3(.86,.68,.56),red*.7);
float gully=smoothstep(.13,.0,abs(n3(vec3(p.x*.55,p.y*.05,p.z*.55))-.5));c*=1.-.34*gully;
b=.9*g+.6*d+.2*e-.7*gully;`,
	});
	for (const s of [-1, 1])
		scene.add(
			mesh(
				woven(260, 34, (u, v) => {
					const x = mix(-150, 110, u);
					const y = mix(-0.6, DEEP, Math.min(1, v * 1.12));
					const over = clamp((v - 1 / 1.12) / (1 - 1 / 1.12));
					const wall =
						half(x) +
						2.4 * (rough(x * 0.13, y * 0.06 + s) - 0.5) +
						0.9 * (rough(x * 0.7, y * 0.2 + 3) - 0.5) +
						y * 0.1 +
						2.2 * (1 - soft(0, 4, y));
					return [x, y + over * 0.5, middle(x) + s * (wall + over * 90)];
				}),
				earth,
			),
		);
	const second = { value: 0 };
	const water = mesh(
		woven(160, 8, (u, v) => {
			const x = mix(-150, 110, u);
			return [x, 0.25, middle(x) + (v - 0.5) * 2 * (half(x) + 1)];
		}),
		skinned({
			color: "#ab8748",
			roughness: 0.32,
			bump: 0.16,
			side: T.DoubleSide,
			uniforms: { second },
			paint: `float a=f3(vec3(p.x*.34-second*.95,p.z*.9,second*.12));float k=n3(vec3(p.x*1.1-second*2.6,p.z*3.1,2.));c*=.7+.5*a;c=mix(c,vec3(.63,.52,.33),.55*smoothstep(.62,.86,k)*a);b=a+.6*k;`,
		}),
	);
	water.castShadow = false;
	scene.add(water);
	const rnd = rolls(9);
	const greens: { at: V3; size: number }[] = [];
	for (let i = 0; i < 90; i++) {
		const x = -140 + 240 * rnd();
		const s = rnd() < 0.5 ? -1 : 1;
		greens.push({
			at: [x, DEEP + 0.4, middle(x) + s * (half(x) + 5 + 24 * rnd())],
			size: 0.6 + 1.3 * rnd(),
		});
	}
	scene.add(bushSet(greens, "#7f8552"));
	// 上の縁に立つ、人の大きさの目安。
	const man = mesh(
		joined([
			tinted(rod(0.26, 1.15, 12, 0.19).translate(0, 0.62, 0), "#5d6c74"),
			tinted(ball(0.13, 14).translate(0, 1.42, 0), "#c79a78"),
			tinted(rod(0.13, 0.12, 12).translate(0, 1.54, 0), "#2b2a2e"),
		]),
		plain("#ffffff", 0.9, { vertexColors: true }),
	);
	man.position.set(-8, DEEP + 0.42, middle(-8) - half(-8) - 4.2);
	scene.add(man);
	// 川へ落ちる土。
	const lumps = Array.from({ length: 60 }, (_, i) => ({
		x: -9 + 5 * rnd(),
		out: rnd() * 1.6,
		size: 0.14 + 0.62 * rnd() ** 2,
		late: (i < 8 ? 0 : 0.9) * rnd() + (i < 8 ? i * 0.03 : 0.2),
		high: 7 + 7 * rnd(),
	}));
	const clods = new T.InstancedMesh(
		clod(),
		skinned({
			color: "#b08a50",
			own: true,
			bump: 0.05,
			paint: `c*=.66+.6*f3(p*2.);b=f3(p*3.);`,
		}),
		lumps.length,
	);
	clods.castShadow = true;
	clods.frustumCulled = false;
	const rings = lumps.slice(0, 18).map(() => {
		const it = new T.Mesh(
			new T.RingGeometry(0.82, 1, 40).rotateX(-Math.PI / 2),
			new T.MeshBasicMaterial({
				color: "#d9c08c",
				transparent: true,
				depthWrite: false,
			}),
		);
		scene.add(it);
		return it;
	});
	scene.add(clods);
	const m = new T.Matrix4();
	return {
		...place,
		middle,
		half,
		/** 土が落ちはじめてからの秒。 */
		fall(s: number, now: number) {
			second.value = now;
			for (const [i, { x, out, size, late, high }] of lumps.entries()) {
				const t = Math.max(0, s - late);
				const landed = Math.sqrt((2 * (high - 0.3)) / 9.8);
				const down = Math.max(0.25, high - 4.9 * t * t);
				const drift = Math.max(0, t - landed) * 1.5;
				const z = middle(x) - half(x) + 1.0 + out + Math.min(t, landed) * 1.1;
				const here =
					t > 0
						? size * (t > landed ? Math.max(0, 1 - (t - landed) * 0.3) : 1)
						: 1e-4;
				m.makeRotationFromEuler(new T.Euler(t * 3 + i, t * 2, i))
					.scale(new T.Vector3(here, here, here))
					.setPosition(x + drift, down - (t > landed ? 0.1 : 0), z);
				clods.setMatrixAt(i, m);
				const ring = rings[i];
				if (ring) {
					const r = t - landed;
					ring.visible = r > 0 && r < 1.5;
					ring.position.set(x + drift, 0.34, z);
					ring.scale.setScalar(0.4 + 2.2 * Math.max(0, r));
					ring.material.opacity = 0.6 * (1 - r / 1.5);
				}
			}
			clods.instanceMatrix.needsUpdate = true;
		},
	};
}
