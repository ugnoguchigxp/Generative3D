/**
 * 数のついた星空。星の一つ一つが 0、1、2、3 …。問題に合う数だけを残し、ほかを消し、一つだけ残った星を太陽のように
 * ふくらませる。明るさは毎回 `set` に渡すので、前のコマを覚えない。
 */
import * as T from "three";
import { chances, clamp, drawn, mix, put } from "./kit";

/** 空の球の半径。町や人は、この中に置く。 */
const FAR = 400;
/** 数を書く星と、そのまわりの、数の読めない遠い星。 */
const READ = 24;
export type SkyLook = {
	seed?: number;
	/** 数の付いた星の数。0 から始まる。 */
	many?: number;
	/** そのほかに、見える所へ置く数。 */
	also?: readonly number[];
	/** 星の広がりの向き。度。`up` は空の高さ。 */
	yaw?: number;
	up?: number;
	/** 数の読める星の広がり。横と縦、度。 */
	spread?: readonly [number, number];
};
export type Star = { n: number; yaw: number; up: number; size: number };

/** どの数が、空のどこにあるか。小さい数ほど、近くて、まんなかにある。 */
export function starsOf({
	seed = 628,
	many = 900,
	also = [1000],
	yaw = 0,
	up = 27,
	spread = [58, 26],
}: SkyLook = {}): Star[] {
	const roll = chances(seed, 4 * many + 4000);
	let at = 0;
	const next = () => roll[at++ % roll.length]!;
	const placed: Star[] = [];
	const [wide, high] = spread;
	/** 0〜4 は、台本で一つずつ消える数。左から右へ、読む順に並べる。 */
	const first = [
		[-0.34, 0.02],
		[-0.17, 0.2],
		[0, -0.06],
		[0.17, 0.17],
		[0.35, -0.02],
	] as const;
	const apart = (x: number, y: number, room: number) =>
		placed.every(
			(it) =>
				Math.hypot((it.yaw - x) * Math.cos((y * Math.PI) / 180), it.up - y) >
				room + it.size * 1.6,
		);
	const read = [
		...Array.from({ length: Math.min(READ, many) }, (_, n) => n),
		...new Set(also.filter((n) => n >= Math.min(READ, many))),
	];
	for (const n of read) {
		const own = first[n];
		if (own) {
			placed.push({
				n,
				yaw: yaw + own[0] * wide,
				up: up + own[1] * high,
				size: 1.5,
			});
			continue;
		}
		const size = n < 10 ? 1.05 : n < 100 ? 0.78 : 0.95;
		for (let k = 0; k < 400; k++) {
			// 読める数は、まんなかの五つを囲む。
			const [x, y] = [
				(next() - 0.5) * 1.25 * wide,
				(next() - 0.42) * 1.25 * high,
			];
			const inner = (x / (0.46 * wide)) ** 2 + (y / (0.34 * high)) ** 2;
			if (k < 300 && inner < 1) continue;
			if (up + y < 7 || !apart(yaw + x, up + y, 3.4 - k * 0.006)) continue;
			placed.push({ n, yaw: yaw + x, up: up + y, size });
			break;
		}
	}
	for (let n = READ; n < many; n++) {
		if (also.includes(n)) continue;
		// 残りは、空ぜんぶに。帯のように濃い所を一本、作る。
		const band = next() < 0.45;
		const x = (next() - 0.5) * (band ? 190 : 230);
		const y = band
			? 38 + 0.28 * x + (next() + next() - 1) * 17
			: 3 + 84 * next() ** 1.25;
		if (y < 2 || y > 88) continue;
		placed.push({ n, yaw: yaw + x, up: y, size: mix(0.16, 0.42, next() ** 3) });
	}
	return placed;
}

export type SkyNow = {
	/** 数ごとの明るさ。0 で消え、1 でふつう、2 くらいまで強くできる。 */
	bright(n: number, star: Star): number;
	/** 太陽のようにふくらむ数と、その進み。0〜1。 */
	swells?: readonly { n: number; by: number }[];
	/** 空の白み。0 は夜、1 は朝。 */
	dawn?: number;
	/** 数の字の見え方。0〜1。 */
	named?: number;
	t: number;
};
const spotOf = ({ yaw, up }: Pick<Star, "yaw" | "up">) => {
	const [a, b] = [(yaw * Math.PI) / 180, (up * Math.PI) / 180];
	return new T.Vector3(
		Math.sin(a) * Math.cos(b),
		Math.sin(b),
		-Math.cos(a) * Math.cos(b),
	).multiplyScalar(FAR);
};

/** 空の球と星。`root` をカメラの所へ動かすと、星は遠いまま動かない。 */
export function numberSky(look: SkyLook = {}) {
	const stars = starsOf(look);
	const root = new T.Group();
	const roll = chances((look.seed ?? 628) + 1, stars.length);

	const own = {
		low: { value: new T.Color() },
		high: { value: new T.Color() },
		warm: { value: new T.Color() },
		sun: { value: new T.Vector4(0, 1, 0, 0) },
	};
	const dome = new T.Mesh(
		new T.SphereGeometry(FAR * 1.5, 48, 24),
		new T.ShaderMaterial({
			uniforms: own,
			side: T.BackSide,
			depthWrite: false,
			fog: false,
			vertexShader:
				"varying vec3 r;void main(){r=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
			fragmentShader: `uniform vec3 low,high,warm;uniform vec4 sun;varying vec3 r;
float h(vec2 p){return fract(52.98*fract(dot(p,vec2(.0671,.00584))));}
void main(){vec3 d=normalize(r);
vec3 c=mix(low,high,pow(smoothstep(-.03,.75,d.y),.55));
float k=max(dot(d,sun.xyz),0.);
c+=warm*sun.w*(.5*pow(k,7.)+.8*pow(k,60.));
c+=(h(gl_FragCoord.xy)-.5)/255.;
gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`,
		}),
	);
	dome.renderOrder = -10;

	/** 大きい星から小さい星まで、同じ四角に描く。明るさと大きさは星ごと。 */
	const quad = new T.InstancedBufferGeometry();
	quad.setAttribute(
		"position",
		new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3),
	);
	quad.setIndex([0, 1, 2, 0, 2, 3]);
	quad.instanceCount = stars.length;
	const [spot, tint] = [
		new Float32Array(stars.length * 4),
		new Float32Array(stars.length * 3),
	];
	for (const [i, star] of stars.entries()) {
		spotOf(star).toArray(spot, i * 4);
		spot[i * 4 + 3] = star.size;
		// 白を中心に、わずかに青か金。
		const warm = roll[i]! - 0.5;
		tint.set([1 + 0.12 * warm, 0.96, 1 - 0.22 * warm], i * 3);
	}
	const lit = new T.InstancedBufferAttribute(
		new Float32Array(stars.length * 2),
		2,
	);
	quad.setAttribute("spot", new T.InstancedBufferAttribute(spot, 4));
	quad.setAttribute("tint", new T.InstancedBufferAttribute(tint, 3));
	quad.setAttribute("lit", lit);
	const glow = new T.Mesh(
		quad,
		new T.ShaderMaterial({
			transparent: true,
			depthWrite: false,
			fog: false,
			blending: T.AdditiveBlending,
			vertexShader: `attribute vec4 spot;attribute vec3 tint;attribute vec2 lit;
varying vec2 p;varying vec3 c;varying vec2 l;
void main(){p=position.xy;c=tint;l=lit;
vec4 m=modelViewMatrix*vec4(spot.xyz,1.);
// 光の輪は星の芯の何倍も広い。ふくらむと、輪ごと大きくなる。
m.xy+=position.xy*spot.w*(9.+lit.y*92.)*step(.001,lit.x);
gl_Position=projectionMatrix*m;}`,
			fragmentShader: `varying vec2 p;varying vec3 c;varying vec2 l;
void main(){float d=length(p);if(d>1.)discard;
float edge=1.-smoothstep(.55,1.,d);
float core=mix(1.-smoothstep(.06,.16,d),1.-smoothstep(.15,.19,d),l.y);
float halo=(.05/(d*d+.03)-.045)*mix(.34,.55,l.y)*edge;
vec3 sun=mix(c,vec3(1.,.86,.6),l.y*.8);
gl_FragColor=vec4((vec3(1.,.985,.95)*core+sun*max(halo,0.))*l.x,1.);
#include <colorspace_fragment>
}`,
		}),
	);
	glow.frustumCulled = false;
	glow.renderOrder = -8;

	/** 数の字。星の少し下に、星と同じだけ光る。 */
	const read = stars.flatMap((star, i) =>
		star.size >= 0.6 ? [{ ...star, i }] : [],
	);
	const [across, cell] = [8, 160];
	const down = Math.ceil(read.length / across);
	const { map } = drawn(across * cell, down * cell, (pen) => {
		for (const [k, { n }] of read.entries())
			put(
				pen,
				`${n}`,
				[((k % across) + 0.5) * cell, (Math.floor(k / across) + 0.5) * cell],
				n > 99 ? 58 : 84,
				{
					colour: "#ffffff",
					heavy: 600,
					face: '"Avenir Next","Hiragino Sans",sans-serif',
				},
			);
	});
	const names = new T.InstancedMesh(
		new T.PlaneGeometry(1, 1),
		new T.ShaderMaterial({
			uniforms: { map: { value: map } },
			transparent: true,
			depthWrite: false,
			fog: false,
			vertexShader: `attribute vec3 place;attribute vec4 cell;attribute vec2 seen;varying vec2 u;varying float a;
void main(){u=cell.xy+uv*cell.zw;a=seen.x;
vec4 m=modelViewMatrix*vec4(place,1.);
m.xy+=vec2(position.x,position.y)*seen.y+vec2(0.,-seen.y*.62);
gl_Position=projectionMatrix*m;}`,
			fragmentShader: `uniform sampler2D map;varying vec2 u;varying float a;
void main(){float k=texture2D(map,u).a*a;if(k<.004)discard;gl_FragColor=vec4(vec3(.93,.94,.97),k);
#include <colorspace_fragment>
}`,
		}),
		read.length,
	);
	const seen = new T.InstancedBufferAttribute(
		new Float32Array(read.length * 2),
		2,
	);
	names.geometry.setAttribute(
		"place",
		new T.InstancedBufferAttribute(
			Float32Array.from(read.flatMap((it) => spotOf(it).toArray())),
			3,
		),
	);
	names.geometry.setAttribute(
		"cell",
		new T.InstancedBufferAttribute(
			Float32Array.from(
				read.flatMap((_, k) => [
					(k % across) / across,
					1 - (Math.floor(k / across) + 1) / down,
					1 / across,
					1 / down,
				]),
			),
			4,
		),
	);
	names.geometry.setAttribute("seen", seen);
	names.frustumCulled = false;
	names.renderOrder = -7;
	root.add(dome, glow, names);

	const [night, day] = [
		{ low: "#22304d", high: "#0a1024" },
		{ low: "#e8c39a", high: "#7f9fc4" },
	].map(({ low, high }) => ({
		low: new T.Color(low),
		high: new T.Color(high),
	})) as [{ low: T.Color; high: T.Color }, { low: T.Color; high: T.Color }];
	const set = ({ bright, swells = [], dawn = 0, named = 1, t }: SkyNow) => {
		const strong = [...swells].sort((a, b) => b.by - a.by)[0];
		const by = clamp(strong?.by ?? 0);
		// 太陽になった星が、空も明るくする。
		const day1 = clamp(dawn + 0.34 * by);
		own.low.value.lerpColors(night.low, day.low, day1);
		own.high.value.lerpColors(night.high, day.high, day1);
		own.warm.value.set("#ffb56a").multiplyScalar(0.5);
		const at = strong && stars.find(({ n }) => n === strong.n);
		if (at) own.sun.value.set(...spotOf(at).normalize().toArray(), by);
		else own.sun.value.w = 0;
		for (const [i, star] of stars.entries()) {
			const swell = clamp(swells.find(({ n }) => n === star.n)?.by ?? 0);
			const much = Math.max(0, bright(star.n, star));
			const flicker =
				1 + 0.13 * Math.sin(t * (1.3 + 2.2 * roll[i]!) + 40 * roll[i]!);
			lit.setXY(i, much * flicker * (1 - dawn * (1 - swell)), swell);
		}
		lit.needsUpdate = true;
		for (const [k, star] of read.entries()) {
			const swell = clamp(swells.find(({ n }) => n === star.n)?.by ?? 0);
			const much = clamp(bright(star.n, star)) * named * (1 - dawn);
			seen.setXY(k, much * (1 - swell * 0.999), star.size * 11);
		}
		seen.needsUpdate = true;
	};
	set({ bright: () => 1, t: 0 });
	return {
		root,
		stars,
		set,
		/** 数の星がある向き。カメラを向ける所。 */
		at(n: number) {
			const star = stars.find((it) => it.n === n);
			if (!star) throw new Error(`その数の星はありません ${n}`);
			return spotOf(star);
		},
		dispose() {
			for (const mesh of [dome, glow, names]) {
				mesh.geometry.dispose();
				mesh.material.dispose();
			}
			names.dispose();
			map.dispose();
		},
	};
}

/** まんなかの星から外へ、`from` から `to` 秒に広がる、消え方と点き方。0 から 1 へ。 */
export function spreading(
	{ yaw, up }: Pick<Star, "yaw" | "up">,
	t: number,
	[from, to]: readonly [number, number],
	middle: Pick<Star, "yaw" | "up"> = { yaw: 0, up: 27 },
	quick = 0.35,
) {
	const far = Math.hypot(yaw - middle.yaw, up - middle.up) / 120;
	const each = Math.min(quick, to - from) || 1e-6;
	return clamp((t - from - clamp(far) * (to - from - each)) / each);
}
