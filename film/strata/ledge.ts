/**
 * 貝の化石が顔を出す崖。白っぽい灰色の岩が、段々に重なる。赤茶けた崖は cliff.ts。
 * 崖は東（+x）を向き、貝は原点の近くにある。
 */
import * as T from "three";
import { bushSet } from "./cliff";
import {
	mesh,
	noise,
	rolls,
	rough,
	skinned,
	soft,
	type V3,
	woven,
} from "./kit";
import { airs, blend, setOf } from "./set";
import { dab, fossilStuff, shellShape, stony } from "./shell";
import { mix } from "../ease";

/** 一段の高さと、一段ごとに引っこむ長さ。 */
const [STEP, BACK] = [2.1, 0.95];
const [LOW, HIGH] = [-9, 27];
/** 貝の高さは、一つの段の、まん中あたり。 */
const HERO = [1.02, 0] as const;
function faceAt(y: number, z: number) {
	const k = Math.floor(y / STEP);
	const f = y / STEP - k;
	const own = noise(k * 5.3 + 2, z * 0.1);
	const calm = soft(0.5, 2.4, Math.hypot(y - HERO[0], z - HERO[1]));
	return (
		-BACK * (k + soft(0.86, 1, f)) +
		(0.9 * (own - 0.5) + 2.6 * (noise(z * 0.07, 3) - noise(0, 3))) * calm +
		(0.26 * (rough(z * 1.1, y * 2.2) - 0.5) +
			0.16 * (noise(y * 3.1 + 0.05 * z, k * 7) - 0.5)) *
			mix(0.3, 1, calm)
	);
}
/** 粗い所と細かい所のある、網の目の位置。 */
const spaced = (from: number, to: number, fine: V3, wide: number) => {
	const [a, b, step] = fine;
	const all: number[] = [];
	for (let v = from; v < to; v += v >= a && v < b ? step : wide) all.push(v);
	return [...all, to];
};
export function ledge() {
	const place = setOf({
		...blend(airs.day, airs.desk, 0.3),
		from: [0.7, 0.55, -0.38],
		power: 2.8,
		soft: 1.3,
		cloud: 0.4,
	});
	const { scene } = place;
	const ys = spaced(LOW, HIGH, [0, 2.2, 0.04], 0.14);
	const zs = spaced(-60, 44, [-1.6, 1.6, 0.04], 0.3);
	const [wide, high] = [zs.length - 1, ys.length - 1];
	const wall = mesh(
		woven(wide, high, (u, v) => {
			// 面の表が、東を向く順に並べる。
			const z = zs[Math.round((1 - u) * wide)]!;
			const y = ys[Math.round(v * high)]!;
			return [faceAt(y, z), y, z];
		}),
		skinned({
			color: "#aaa89c",
			roughness: 0.94,
			bump: 0.06,
			side: T.DoubleSide,
			paint: `float w=length(fwidth(p));float mid=1.-smoothstep(.2,1.1,w);float near=1.-smoothstep(.02,.16,w);
float k=floor(p.y/${STEP.toFixed(2)});float f=fract(p.y/${STEP.toFixed(2)});
vec3 a=vec3(.52,.515,.475),d=vec3(.40,.405,.39);c=mix(a,d,step(.55,h3(vec3(k,3.,1.))));
float lam=.6*n3(vec3(p.x*.3,p.y*3.4+.3*n3(p*.5),p.z*.2))+.4*n3(vec3(p.x*.4,p.y*11.,p.z*.35));float big=f3(p*.4);float fine=f3(p*3.4);float dust=f3(p*17.);
c*=.8+.32*mix(.5,lam,mid);c*=.74+.5*big;c*=mix(1.,.8+.36*fine,mid);c*=mix(1.,.86+.28*dust,near);
float shale=smoothstep(.84,.88,f)*(1.-smoothstep(.95,.99,f));c=mix(c,vec3(.23,.225,.21)*(.7+.6*fine),shale*.75);
float ju=p.z*.8+4.*h3(vec3(k,5.,2.))+.4*(fine-.5);float joint=smoothstep(.05,.0,abs(fract(ju)-.5))*step(.45,h3(vec3(floor(ju),k,4.)));c*=1.-.3*joint*mid*near;
float green=smoothstep(.9,1.,f)*smoothstep(.42,.6,big);c=mix(c,vec3(.29,.32,.18)*(.7+.6*fine),green*.8);
b=.5*lam*mid+.7*big+.4*fine*mid+.12*dust*near-.3*joint*near-.5*shale;`,
		}),
	);
	// 段の上の草むらと、崖の上のしげみ。
	const rnd = rolls(41);
	const greens: { at: V3; size: number }[] = [];
	for (let i = 0; i < 150; i++) {
		const k = Math.floor(mix(-3, 12, rnd()));
		const z = mix(-54, 38, rnd());
		if (k < 2 && Math.abs(z) < 3) continue;
		const y = k * STEP + 0.04;
		greens.push({
			at: [faceAt(y + 0.3, z) + 0.3, y, z],
			size: 0.14 + 0.36 * rnd() ** 2,
		});
	}
	for (let i = 0; i < 80; i++) {
		const z = mix(-60, 44, rnd());
		greens.push({
			at: [faceAt(HIGH, z) - 3 * rnd(), HIGH + 0.2, z],
			size: 0.7 + rnd(),
		});
	}
	scene.add(wall, bushSet(greens, "#6b7752"));
	// 向こうへつづく、同じ段々の山。
	for (const [far, tall, tone] of [
		[-34, 52, "#9a9a92"],
		[-95, 88, "#9fa5a6"],
	] as const)
		scene.add(
			mesh(
				woven(170, 60, (u, v) => {
					const z = mix(30, -620, u);
					const y =
						tall * v * (0.6 + 0.6 * rough(z * 0.012 + far, 2)) - 8 * (1 - v);
					const s = Math.floor(y / 6) + soft(0.7, 1, (y / 6) % 1);
					return [far - 3.4 * s + 14 * (rough(z * 0.03, far) - 0.5), y, z];
				}),
				skinned({
					color: tone,
					side: T.DoubleSide,
					paint: `float g=f3(p*vec3(.05,.2,.05));c*=.7+.6*g;`,
				}),
			),
		);
	const at: V3 = [faceAt(HERO[0], HERO[1]), HERO[0], HERO[1]];
	const hero = mesh(shellShape(stony, 1.5), fossilStuff());
	hero.scale.setScalar(0.24);
	hero.rotation.set(-0.3, 0.45, 1.05);
	hero.position.set(at[0] + 0.05, at[1], at[2]);
	// そのまわりに、小さな貝のかけら。
	const bits = new T.InstancedMesh(shellShape(stony, 0.4), fossilStuff(), 34);
	const m = new T.Matrix4();
	for (let i = 0; i < 34; i++) {
		const [y, z] = [mix(0.35, 1.7, rnd()), mix(-2.6, 2.6, rnd())];
		const near = Math.hypot(y - HERO[0], z) < 0.24;
		m.makeRotationFromEuler(new T.Euler(rnd() * 6, rnd() * 6, rnd() * 6))
			.scale(new T.Vector3().setScalar(near ? 1e-4 : 0.05 + 0.05 * rnd()))
			.setPosition(faceAt(y, z) + 0.004, y, z);
		bits.setMatrixAt(i, m);
	}
	const mark = dab(0.18, 0.09);
	mark.rotation.y = Math.PI / 2;
	mark.position.set(at[0] + 0.12, at[1] + 0.01, at[2]);
	scene.add(hero, bits, mark);
	return { ...place, at, mark };
}
