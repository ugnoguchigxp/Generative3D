/** 立体の場所を一つ作る。空、日の光、まわりの明るさ、影の届く広さ。 */
import * as T from "three";
import { painted, rolls, type Pen, type V3, type View } from "./kit";
import { mix } from "../ease";

export type Air = {
	low: string;
	high: string;
	glow?: string;
	stars?: number;
	/** 雲の多さ。 */
	cloud?: number;
	/** 日の来る方。 */
	from: V3;
	sun: string;
	power: number;
	above: string;
	below: string;
	soft: number;
	fog?: number;
};
export const airs = {
	day: {
		low: "#d3d3c6",
		high: "#7596b4",
		glow: "#f0d3a0",
		cloud: 0.55,
		from: [0.62, 0.66, 0.42],
		sun: "#ffe9cb",
		power: 3,
		above: "#c6d6e2",
		below: "#a08c70",
		soft: 1.25,
		fog: 0.0011,
	},
	evening: {
		low: "#dfb48c",
		high: "#6d7a9c",
		glow: "#ffab6a",
		cloud: 0.8,
		from: [-0.82, 0.32, 0.4],
		sun: "#ffbd84",
		power: 2.7,
		above: "#b4bad0",
		below: "#8f7560",
		soft: 1.05,
		fog: 0.0016,
	},
	night: {
		low: "#26344e",
		high: "#0e1728",
		stars: 1,
		from: [0.5, 0.72, 0.5],
		sun: "#8fa8d2",
		power: 0.5,
		above: "#566888",
		below: "#4a3b2f",
		soft: 0.55,
	},
	old: {
		low: "#d5cfb4",
		high: "#8fa8ac",
		glow: "#efd79e",
		cloud: 0.9,
		from: [0.45, 0.62, 0.5],
		sun: "#fbe6bd",
		power: 2.7,
		above: "#c3d2cd",
		below: "#8a8461",
		soft: 1.35,
		fog: 0.004,
	},
	desk: {
		low: "#dcdedb",
		high: "#c3cccf",
		from: [-0.5, 0.82, 0.42],
		sun: "#fff3e0",
		power: 2.6,
		above: "#dfe5e8",
		below: "#bba98e",
		soft: 1.5,
	},
	void: {
		low: "#232833",
		high: "#12151d",
		from: [0.35, 0.8, 0.55],
		sun: "#fff0d8",
		power: 2.8,
		above: "#a9b6c6",
		below: "#6f6252",
		soft: 1.15,
	},
} as const satisfies Record<string, Air>;
const both = (p = "#000000", q = "#000000", u = 0) =>
	`#${new T.Color(p).lerp(new T.Color(q), u).getHexString()}`;
export const blend = (a: Air, b: Air, u: number): Air => ({
	low: both(a.low, b.low, u),
	high: both(a.high, b.high, u),
	glow: both(a.glow, b.glow, u),
	stars: mix(a.stars ?? 0, b.stars ?? 0, u),
	cloud: mix(a.cloud ?? 0, b.cloud ?? 0, u),
	from: a.from.map((v, i) => mix(v, b.from[i]!, u)) as unknown as V3,
	sun: both(a.sun, b.sun, u),
	power: mix(a.power, b.power, u),
	above: both(a.above, b.above, u),
	below: both(a.below, b.below, u),
	soft: mix(a.soft, b.soft, u),
	fog: mix(a.fog ?? 0, b.fog ?? 0, u),
});

export function setOf(first: Air) {
	const scene = new T.Scene();
	const key = new T.DirectionalLight();
	key.castShadow = true;
	key.shadow.mapSize.set(2048, 2048);
	key.shadow.normalBias = 0.03;
	key.shadow.bias = -0.0003;
	const fill = new T.HemisphereLight();
	const uniforms = {
		low: { value: new T.Color() },
		high: { value: new T.Color() },
		glow: { value: new T.Color() },
		way: { value: new T.Vector3() },
		cloud: { value: 0 },
		drift: { value: 0 },
	};
	const dome = new T.Mesh(
		new T.SphereGeometry(1500, 32, 20),
		new T.ShaderMaterial({
			uniforms,
			side: T.BackSide,
			depthWrite: false,
			fog: false,
			vertexShader:
				"varying vec3 r;void main(){r=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
			fragmentShader: `uniform vec3 low,high,glow,way;uniform float cloud,drift;varying vec3 r;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 d=normalize(r);vec3 a=mix(low,high,pow(smoothstep(-.02,.8,d.y),.55));
vec2 p=d.xz/(max(d.y,0.)+.17)+vec2(drift,0.);float w=n(p*1.1+n(p*2.))*.58+n(p*4.6)*.27+n(p*11.)*.15;
float k=max(dot(d,way),0.);
vec3 lit=mix(low*1.1,vec3(1.),.24)+glow*.12*pow(k,3.);
a=mix(a,lit,cloud*smoothstep(.5,.82,w)*smoothstep(.02,.26,d.y));
a+=glow*(.16*pow(k,8.)+.42*pow(k,90.));
gl_FragColor=vec4(a,1.);
#include <colorspace_fragment>
}`,
		}),
	);
	dome.renderOrder = -10;
	const rnd = rolls(1074);
	const spots: number[] = [];
	const tints: number[] = [];
	for (let i = 0; i < 1100; i++) {
		const y = 0.02 + 0.98 * rnd();
		const a = 2 * Math.PI * rnd();
		const r = Math.sqrt(1 - y * y);
		spots.push(1400 * r * Math.cos(a), 1400 * y, 1400 * r * Math.sin(a));
		const bright = 0.22 + 0.7 * rnd() ** 3;
		tints.push(bright, bright * 0.97, bright);
	}
	const field = new T.BufferGeometry();
	field.setAttribute("position", new T.Float32BufferAttribute(spots, 3));
	field.setAttribute("color", new T.Float32BufferAttribute(tints, 3));
	const stars = new T.Points(
		field,
		new T.PointsMaterial({
			size: 2.8,
			sizeAttenuation: false,
			vertexColors: true,
			transparent: true,
			depthWrite: false,
			fog: false,
			blending: T.AdditiveBlending,
		}),
	);
	scene.add(dome, stars, key, key.target, fill);
	const fog = new T.FogExp2("#fff", 0);
	scene.fog = fog;
	let now: Air = first;
	function air(next: Air, second = 0) {
		now = next;
		uniforms.low.value.set(next.low);
		uniforms.high.value.set(next.high);
		uniforms.glow.value.set(next.glow ?? "#000");
		uniforms.way.value.set(...next.from).normalize();
		uniforms.cloud.value = next.cloud ?? 0;
		uniforms.drift.value = second * 0.006;
		stars.material.opacity = next.stars ?? 0;
		stars.visible = !!next.stars;
		key.color.set(next.sun);
		key.intensity = next.power;
		fill.color.set(next.above);
		fill.groundColor.set(next.below);
		fill.intensity = next.soft;
		fog.color.set(next.low);
		fog.density = next.fog ?? 0;
	}
	air(first);
	return {
		scene,
		key,
		fill,
		dome,
		stars,
		fog,
		air,
		/** 影の届く所の真ん中と、そこからの広さ。寄りでは小さくすると、影のふちが細かい。 */
		focus(at: V3, half: number) {
			const way = new T.Vector3(...now.from).normalize();
			key.target.position.set(...at);
			key.position.set(...at).addScaledVector(way, half * 3 + 6);
			const box = key.shadow.camera;
			Object.assign(box, {
				left: -half,
				right: half,
				top: half,
				bottom: -half,
				near: 0.1,
				far: half * 7 + 14,
			});
			box.updateProjectionMatrix();
		},
	};
}
export type Place = ReturnType<typeof setOf>;

export function lens(renderer: T.WebGLRenderer, aspect: number) {
	const camera = new T.PerspectiveCamera(35, aspect, 0.03, 3200);
	renderer.shadowMap.enabled = true;
	renderer.shadowMap.type = T.PCFShadowMap;
	const it = {
		camera,
		renderer,
		aim({ eye, to, fov, roll = 0 }: View, near = 0.03) {
			camera.position.set(...eye);
			camera.up.set(0, 1, 0);
			camera.fov = fov;
			camera.near = near;
			camera.updateProjectionMatrix();
			camera.lookAt(...to);
			if (roll) camera.rotateZ(roll);
			camera.updateMatrixWorld(true);
		},
		/** 今のカメラの向きのままで、一枚を撮る。 */
		take(c: Pen, place: Place) {
			place.dome.position.copy(camera.position);
			place.stars.position.copy(camera.position);
			renderer.setRenderTarget(null);
			renderer.render(place.scene, camera);
			c.drawImage(renderer.domElement, 0, 0, 1920, 1080);
		},
		shoot(c: Pen, place: Place, view: View, near?: number) {
			it.aim(view, near);
			it.take(c, place);
		},
		/** 今の画の中で、その点がある所。1920×1080 で。 */
		spot([x, y, z]: V3): readonly [number, number] {
			const p = new T.Vector3(x, y, z).project(camera);
			return [960 * (1 + p.x), 540 * (1 - p.y)];
		},
	};
	return it;
}
export type Lens = ReturnType<typeof lens>;

let glow: T.CanvasTexture | undefined;
/** まんなかが明るく、縁で消える光。 */
export function halo(colour: string, size: number) {
	glow ??= painted(128, 128, (c) => {
		const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
		g.addColorStop(0, "rgba(255,255,255,1)");
		g.addColorStop(0.2, "rgba(255,255,255,.48)");
		g.addColorStop(0.5, "rgba(255,255,255,.12)");
		g.addColorStop(1, "rgba(255,255,255,0)");
		c.fillStyle = g;
		c.fillRect(0, 0, 128, 128);
	});
	const it = new T.Sprite(
		new T.SpriteMaterial({
			map: glow,
			color: colour,
			transparent: true,
			blending: T.AdditiveBlending,
			depthWrite: false,
			fog: false,
		}),
	);
	it.scale.setScalar(size);
	return it;
}
