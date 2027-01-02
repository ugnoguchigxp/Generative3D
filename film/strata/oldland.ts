/** 川の泥が来る前の土地と、恐竜のいたころの土地。左が西。見る人は、+z の側にいる。 */
import * as T from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { dinosaur } from "../iguanodon/animal";
import {
	broad,
	conifer,
	fern,
	planted,
	reeds,
	type Spot,
	stand,
} from "./plants";
import { mesh, rolls, rough, skinned, soft, woven } from "./kit";
import { airs, setOf } from "./set";
import { dab } from "./shell";
import { mix } from "../ease";

/** 空と草木のうつる、浅い水。 */
function still(wide: number, deep: number) {
	const it = new Reflector(new T.PlaneGeometry(wide, deep), {
		textureWidth: 1024,
		textureHeight: 576,
		multisample: 0,
		shader: {
			uniforms: {
				color: { value: null },
				tDiffuse: { value: null },
				textureMatrix: { value: null },
				second: { value: 0 },
			},
			vertexShader: `uniform mat4 textureMatrix;varying vec4 q;varying vec3 w;void main(){q=textureMatrix*vec4(position,1.);w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
			fragmentShader: `uniform sampler2D tDiffuse;uniform float second;varying vec4 q;varying vec3 w;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){float d=length(cameraPosition-w);float far=1.-smoothstep(20.,120.,d);
float a=n(w.xz*vec2(.7,3.2)+vec2(second*.5,second*.3))-.5;float b=n(w.xz*vec2(2.2,9.)-vec2(second*.8,0.))-.5;
vec2 uv=q.xy/q.w+vec2(a*.006,(a*.02+b*.012)*far);vec3 m=texture2D(tDiffuse,clamp(uv,.002,.998)).rgb;
vec3 v=normalize(cameraPosition-w);float f=.36+.56*pow(1.-max(v.y,0.),2.);
vec3 deep=vec3(.075,.085,.055);gl_FragColor=vec4(mix(deep,m,f)+.02*b,1.);
#include <colorspace_fragment>
}`,
		},
	});
	it.rotation.x = -Math.PI / 2;
	return it;
}
type Lie = (x: number, z: number) => number;
function terrain(heightAt: Lie, tones: readonly [string, string, string]) {
	const vec = (it: string) => {
		const { r, g, b } = new T.Color(it);
		return `vec3(${r.toFixed(3)},${g.toFixed(3)},${b.toFixed(3)})`;
	};
	const [grass, dry, wet] = tones.map(vec);
	return mesh(
		woven(220, 150, (u, v) => {
			const x = mix(-190, 230, u);
			const z = 34 - 300 * v ** 1.7;
			return [x, heightAt(x, z), z];
		}),
		skinned({
			color: "#ffffff",
			bump: 0.05,
			side: T.DoubleSide,
			paint: `float g=f3(p*.35);float d=f3(p*4.);float w=length(fwidth(p));c=mix(${grass},${dry},smoothstep(.35,.7,g))*(.66+.64*d);c=mix(${wet}*(.7+.5*d),c,smoothstep(.0,.34,p.y+.2*(g-.5)));c=mix(c,vec3(.25,.27,.19),.35*smoothstep(8.,24.,p.y));b=(d+.6*g)*(1.-smoothstep(.1,.9,w));`,
		}),
	);
}
/** 遠くの低い山。ところどころに、岩がのぞく。 */
function hills(high: number, far: number, tone: string) {
	const it = mesh(
		woven(150, 26, (u, v) => {
			const z = mix(40, -420, u);
			const crest = high * (0.5 + 0.75 * rough(z * 0.016 + far, 3));
			const back = v * 90;
			return [
				far - back + 9 * (rough(z * 0.04, v * 4) - 0.5),
				crest * Math.sin(Math.min(1, v * 1.25) * Math.PI * 0.5) +
					3.4 * (rough(z * 0.11, v * 9) - 0.5) -
					1.5,
				z,
			];
		}),
		skinned({
			color: tone,
			bump: 0.5,
			side: T.DoubleSide,
			paint: `float g=f3(p*.09);float d=f3(p*.5);c*=.6+.8*g*(.6+.7*d);float r=smoothstep(.55,.68,f3(p*vec3(.05,.16,.05)+3.));c=mix(c,vec3(.36,.29,.23)*(.7+.6*d),r*.75);b=d+g;`,
		}),
	);
	return it;
}
const scattered = (
	seed: number,
	many: number,
	run: (rnd: () => number, i: number) => Spot | undefined,
) => {
	const rnd = rolls(seed);
	return Array.from({ length: many }, (_, i) => run(rnd, i)).filter(
		(it) => it !== undefined,
	);
};

/** 数千万年前。低い山のとなりの、沼と草地。 */
export function marsh() {
	const place = setOf({ ...airs.old, fog: 0.0034 });
	const { scene } = place;
	const pool: Lie = (x, z) => {
		const a =
			1 -
			soft(
				0,
				1,
				Math.hypot((x - 2 - 0.2 * z) / 52, (z + 25) / 23) +
					0.5 * (rough(x * 0.07, z * 0.09) - 0.5),
			);
		const b =
			1 -
			soft(
				0,
				1,
				Math.hypot((x - 92) / 62, (z + 70) / 36) +
					0.5 * (rough(x * 0.05 + 7, z * 0.07) - 0.5),
			);
		return Math.max(a, b);
	};
	const heightAt: Lie = (x, z) =>
		0.5 +
		1.3 * (rough(x * 0.03, z * 0.05) - 0.35) -
		2.6 * soft(0.12, 0.6, pool(x, z)) +
		6 * soft(-46, -120, x);
	const water = still(420, 300);
	water.position.set(20, 0, -110);
	scene.add(
		terrain(heightAt, ["#7f8757", "#99925f", "#6d644a"]),
		water,
		hills(27, -78, "#77805a"),
		hills(44, -130, "#7f897b"),
	);
	const dry = (x: number, z: number, low = 0.35) => heightAt(x, z) > low;
	const place2 = (rnd: () => number) =>
		[mix(-70, 150, rnd()), -4 - 170 * rnd() ** 1.3] as const;
	const trees = [0, 1, 2].map((k) =>
		planted(
			broad(40 + k, 8 + k * 1.6),
			scattered(60 + k, 110, (rnd) => {
				const [x, z] = place2(rnd);
				return dry(x, z, 0.5) && z < -30
					? { at: [x, heightAt(x, z), z], size: 0.7 + 0.6 * rnd() }
					: undefined;
			}),
		),
	);
	const grass = [0, 1, 2].map((k) =>
		planted(
			reeds(80 + k, 26, 1.6, ["#8a8d5b", "#7d8855", "#9a9665"][k]),
			scattered(90 + k, 420, (rnd) => {
				const [x, z] = [mix(-40, 62, rnd()), 13 - 68 * rnd()];
				const y = heightAt(x, z);
				return y > -0.12 && y < 0.55
					? { at: [x, y, z], size: 0.6 + 0.7 * rnd() }
					: undefined;
			}),
		),
	);
	const low = planted(
		fern(7, 9, "#758453"),
		scattered(33, 320, (rnd) => {
			const [x, z] = [mix(-34, 50, rnd()), 14 - 50 * rnd()];
			return dry(x, z)
				? { at: [x, heightAt(x, z), z], size: 0.5 + 0.6 * rnd() }
				: undefined;
		}),
	);
	scene.add(stand([...trees, ...grass, low]));
	const mark = dab(3.2);
	const stuff = mark.material as T.MeshStandardMaterial;
	stuff.fog = false;
	mark.position.set(-78, 18.5, -72);
	mark.rotation.y = 0.9;
	scene.add(mark);
	return {
		...place,
		mark,
		wind(second: number) {
			for (const it of grass) it.sway(second, 0.075);
			low.sway(second, 0.03);
			for (const it of trees) it.sway(second, 0.008);
			(water.material as T.ShaderMaterial).uniforms.second!.value = second;
		},
	};
}

/** 恐竜の通る、川べりの林。恐竜は z=PATH を +x へ歩く。 */
export const PATH = -9;
export function beasts() {
	const place = setOf({
		...airs.old,
		low: "#d9cfae",
		high: "#93a9a6",
		fog: 0.006,
	});
	const { scene } = place;
	const heightAt: Lie = (x, z) => {
		const stream = 1 - soft(1.5, 6, Math.abs(z + 24 + 5 * Math.sin(x * 0.05)));
		return (
			0.35 +
			0.9 *
				(rough(x * 0.05, z * 0.06) - 0.4) *
				soft(1.5, 8, Math.abs(z - PATH)) -
			2 * stream
		);
	};
	const water = still(420, 60);
	water.position.set(20, -0.1, -30);
	scene.add(
		terrain(heightAt, ["#77804f", "#8d8557", "#75664a"]),
		water,
		hills(9, -120, "#76805c"),
	);
	const trees = [0, 1, 2].map((k) =>
		planted(
			conifer(20 + k, 13 + k * 3),
			scattered(10 + k, 130, (rnd) => {
				const [x, z] = [mix(-90, 215, rnd()), -15 - 90 * rnd()];
				return Math.abs(z + 24 + 5 * Math.sin(x * 0.05)) > 6
					? { at: [x, heightAt(x, z), z], size: 0.6 + 0.6 * rnd() }
					: undefined;
			}),
		),
	);
	const ferns = [0, 1].map((k) =>
		planted(
			fern(50 + k, 12, ["#6d8052", "#7c8a55"][k]),
			scattered(70 + k, 620, (rnd) => {
				const [x, z] = [mix(-40, 60, rnd()), 6 - 42 * rnd()];
				if (Math.abs(z - PATH) < 1.9 || heightAt(x, z) < 0.05) return undefined;
				return {
					at: [x, heightAt(x, z), z],
					size: (z > PATH ? 0.5 : 0.8) + 0.7 * rnd(),
				};
			}),
		),
	);
	scene.add(stand([...trees, ...ferns]));
	const herd = [0, 1, 2].map(() => {
		const root = new T.Group();
		const it = dinosaur(root, "living");
		root.traverse((o) => {
			if (o instanceof T.Mesh) {
				o.castShadow = o.receiveShadow = true;
				o.frustumCulled = false;
			}
		});
		scene.add(root);
		return { root, it };
	});
	return {
		...place,
		heightAt,
		/** `clock` が減れば、後ろ歩きになる。`many` 頭を出す。 */
		roam(clock: number, second: number, many = 3) {
			for (const [i, { root, it }] of herd.entries()) {
				root.visible = i < many;
				if (!root.visible) continue;
				const own = clock + i * 0.7;
				it.walk(own, true);
				const x = own * 0.92 * [1, 1, 0.72][i]! + [0, -12.5, 7][i]!;
				const z = PATH - [0, 0.8, 11][i]!;
				root.position.set(x, heightAt(x, z), z);
				root.scale.setScalar([1, 0.86, 0.72][i]!);
			}
			for (const it of ferns) it.sway(second, 0.03);
			(water.material as T.ShaderMaterial).uniforms.second!.value = second;
		},
	};
}
