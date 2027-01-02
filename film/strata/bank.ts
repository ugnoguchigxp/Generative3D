/**
 * くずれた川岸の、深い土の下から出てきた、石の竹の子の林。『夢渓筆談』巻21の記録をもとにした想像。
 * 岸は手前（+z）を向き、川は手前を右へ流れる。
 */
import * as T from "three";
import {
	bar,
	joined,
	mesh,
	noise,
	rolls,
	rough,
	skinned,
	soft,
	type V3,
	woven,
} from "./kit";
import { airs, setOf, type Air } from "./set";
import { clamp, mix } from "../ease";

const [HIGH, SHELF] = [13, 0.55];
/** 竹の子。先のとがった皮が、右左から、たがいちがいに包む。高さ 1。 */
function shoot(seed: number) {
	const sheaths = 7;
	const it = woven(18, 44, (u, v) => {
		const a = -u * Math.PI * 2;
		const y = v * 1.04 - 0.1;
		const cone = 0.145 * (1 - Math.max(0, y) ** 2.1) * soft(1.0, 0.5, y * 0.94);
		// いちばん外に見えているのは、先がまだ上にある、いちばん下の皮。
		let left = 1;
		for (let k = 0; k < sheaths; k++) {
			const side = Math.cos(a - k * 2.75 - seed);
			const tip =
				(k + 0.62) / sheaths + 0.12 * side * (1 - (0.6 * k) / sheaths);
			if (tip < y) continue;
			left = clamp((tip - y) * 9);
			break;
		}
		const r = cone * (1 + 0.2 * (1 - left) ** 2) + 0.004;
		const bend = 0.07 * Math.sin(y * 2 + seed) * y;
		return [Math.cos(a) * r + bend, y, Math.sin(a) * r];
	});
	// 根もとで、となりとつながる、太い根。
	const roots = [0.4, 2.3, 4.4].map((a) =>
		bar(
			[0, 0.02, 0],
			[Math.cos(a + seed) * 0.42, -0.03, Math.sin(a + seed) * 0.42],
			0.045,
			0.03,
			8,
		),
	);
	return joined([it, ...roots]);
}
export function bank() {
	const light: Air = {
		...airs.day,
		from: [-0.5, 0.62, 0.75],
		power: 2.9,
		fog: 0.004,
	};
	const place = setOf(light);
	const { scene } = place;
	const now = new T.Group();
	const second = { value: 0 };
	const wallAt = (x: number, y: number) =>
		-3.4 -
		0.16 * Math.max(0, y) -
		1.8 * (rough(x * 0.16, y * 0.1) - 0.5) -
		0.5 * (rough(x * 0.9, y * 0.35 + 4) - 0.5) +
		6.5 * soft(9, 24, Math.abs(x - 1));
	// くずれて、なまなましい土の面。
	const earth = skinned({
		color: "#a98a5e",
		bump: 0.09,
		side: T.DoubleSide,
		paint: `float g=f3(p*.5);float d=f3(p*3.);float e=f3(p*11.);float y=p.y+.4*(n3(p*.4)-.5);
float k=n3(vec3(2.,y*1.2,1.));vec3 a=vec3(.46,.38,.265),q=vec3(.385,.305,.225),r=vec3(.345,.335,.30);c=mix(a,q,smoothstep(.4,.6,k));c=mix(c,r,smoothstep(2.4,1.2,y));
c*=.7+.42*g+.2*d;c*=.92+.16*e;float gully=smoothstep(.16,.0,abs(n3(vec3(p.x*.9,p.y*.09,3.))-.5))*(1.-smoothstep(.02,.08,length(fwidth(p))));c*=1.-.2*gully;
c=mix(c,vec3(.33,.35,.18)*(.7+.6*d),smoothstep(${(HIGH - 0.4).toFixed(1)},${HIGH.toFixed(1)},p.y));b=.8*g+.6*d+.2*e-.5*gully;`,
	});
	now.add(
		mesh(
			woven(190, 90, (u, v) => {
				const x = mix(-34, 36, u);
				const y = mix(-0.6, HIGH + 0.3, Math.min(1, v * 1.15));
				const over = Math.max(0, v - 1 / 1.15) * 90;
				return [x, y + 0.05 * over, wallAt(x, y) - over];
			}),
			earth,
		),
		// 竹の子の出た、段。くずれた土が、両わきに残る。
		mesh(
			woven(200, 80, (u, v) => {
				const [x, z] = [mix(-34, 36, u), mix(9, -6, v)];
				const heap =
					3.4 *
					soft(6, 13, Math.abs(x - 1)) *
					soft(7, 0, z) *
					(0.4 + 0.9 * rough(x * 0.3, z * 0.4));
				return [
					x,
					mix(-0.7, SHELF, soft(4.4, 2.6, z + 0.8 * Math.sin(x * 0.4))) +
						heap +
						0.14 * (rough(x * 1.3, z * 1.3) - 0.5),
					z,
				];
			}),
			earth,
		),
	);
	const water = mesh(
		woven(60, 20, (u, v) => [mix(-60, 60, u), -0.2, mix(3, 40, v)]),
		skinned({
			color: "#a38350",
			roughness: 0.3,
			bump: 0.1,
			side: T.DoubleSide,
			uniforms: { second },
			paint: `float a=f3(vec3(p.x*.5-second*.9,p.z*1.1,second*.1));float k=n3(vec3(p.x*1.5-second*2.2,p.z*4.,2.));c*=.7+.5*a;c=mix(c,vec3(.60,.50,.33),.5*smoothstep(.62,.86,k)*a);b=a+.6*k;`,
		}),
	);
	water.castShadow = false;
	now.add(water);
	// 石の竹の子。奥の物は、半分、土の中。
	const rnd = rolls(21);
	const spots: { at: V3; size: number }[] = [];
	for (let tries = 0; spots.length < 230 && tries < 4000; tries++) {
		const [x, z] = [mix(-7.6, 9.4, rnd()), mix(-4.2, 2.4, rnd())];
		if (spots.some((it) => Math.hypot(it.at[0] - x, it.at[2] - z) < 0.36))
			continue;
		spots.push({ at: [x, SHELF - 0.02, z], size: 0.5 + 0.8 * rnd() ** 1.4 });
	}
	const grove = (stuff: T.Material) => {
		const root = new T.Group();
		const m = new T.Matrix4();
		for (const k of [0, 1, 2]) {
			const own = spots.filter((_, i) => i % 3 === k);
			const it = new T.InstancedMesh(shoot(k * 2.1), stuff, own.length);
			for (const [i, { at, size }] of own.entries())
				it.setMatrixAt(
					i,
					m
						.makeRotationFromEuler(
							new T.Euler(
								0.2 * (noise(i, k) - 0.5),
								i * 2.4,
								0.24 * (noise(k, i) - 0.5),
							),
						)
						.scale(new T.Vector3(size, size, size))
						.setPosition(...at),
				);
			it.castShadow = it.receiveShadow = true;
			it.frustumCulled = false;
			root.add(it);
		}
		return root;
	};
	now.add(
		grove(
			skinned({
				color: "#8f8b80",
				bump: 0.012,
				roughness: 0.9,
				paint: `float g=f3(p*4.);float d=f3(p*22.);float s=n3(vec3(p.x*60.,p.y*3.,p.z*60.));c*=.62+.42*g+.22*d;c*=.86+.24*s;c=mix(c,vec3(.44,.34,.215),.5*smoothstep(.55,.75,f3(p*1.7+5.)));b=.5*d+.5*s;`,
			}),
		),
	);
	scene.add(now);
	return {
		...place,
		show(t: number) {
			second.value = t;
			place.air(light, t);
		},
	};
}
