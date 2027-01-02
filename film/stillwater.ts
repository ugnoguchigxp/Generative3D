/**
 * しずかな水面。空と岸がうつり、真上に近いほど水の中がすける。船の通ったあとの波と、流れを足せる。
 * 水面は y = 0 に広がる。うつった画を描くので、同じ画に置くのは、見えている一枚か二枚にする。
 */
import * as T from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";

const WAKES = 4;
export type Wake = {
	/** 波の立つ所（水面の座標）。 */
	at: readonly [number, number];
	/** 波の高さ。0で無い。 */
	high: number;
	/** 波の輪が広がった所まで。 */
	reach?: number;
};
type Asked = {
	/** 水の色。深い所ほど、この色になる。 */
	colour?: T.ColorRepresentation;
	/** 水の中の見えにくさ。1で、何もすけない。 */
	thick?: number;
	/** さざ波の強さ。 */
	ripple?: number;
	/** 流れる向きと、毎秒の長さ。 */
	flow?: readonly [number, number];
	/** うつす画の幅。 */
	wide?: number;
};
/** `shape` は、x と z の面の上の形。寝かせた物を渡す。 */
export function stillWater(
	shape: T.BufferGeometry,
	{
		colour = "#33483f",
		thick = 0.72,
		ripple = 1,
		flow = [0.12, 0.05],
		wide = 1280,
	}: Asked = {},
) {
	// (うつす物は、自分の +z を面の向きと見なす。形を立てて渡し、物ごと寝かせる。)
	const it = new Reflector(shape.clone().rotateX(Math.PI / 2), {
		textureWidth: wide,
		textureHeight: Math.round((wide * 9) / 16),
		multisample: 0,
		clipBias: 0.002,
		shader: {
			name: "stillWater",
			uniforms: {
				color: { value: null },
				tDiffuse: { value: null },
				textureMatrix: { value: null },
				second: { value: 0 },
				deep: { value: new T.Color(colour) },
				thick: { value: thick },
				ripple: { value: ripple },
				flow: { value: new T.Vector2(...flow) },
				wakes: {
					value: Array.from({ length: WAKES }, () => new T.Vector4()),
				},
				sun: { value: new T.Vector3(0.4, 0.7, 0.3) },
				shine: { value: new T.Color("#fff1d8") },
				fogColor: { value: new T.Color() },
				fogMuch: { value: 0 },
			},
			vertexShader: `uniform mat4 textureMatrix;varying vec4 q;varying vec3 w;
void main(){q=textureMatrix*vec4(position,1.);w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
			fragmentShader: `uniform sampler2D tDiffuse;uniform float second,thick,ripple,fogMuch;uniform vec3 deep,sun,shine,fogColor;uniform vec2 flow;uniform vec4 wakes[${WAKES}];
varying vec4 q;varying vec3 w;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float wave(vec2 p){vec2 s=p-flow*second;
 float a=.62*n(s*vec2(.8,1.7)+second*.23)+.28*n(s*vec2(2.3,4.1)-second*.41)+.1*n(s*7.+second*.7);a*=.05*ripple;
 for(int i=0;i<${WAKES};i++){vec4 k=wakes[i];if(k.z<=0.)continue;float d=distance(p,k.xy);
  a+=k.z*sin(d*3.6-second*6.)*exp(-d*.24)*(1.-smoothstep(k.w*.7,k.w+.01,d));}
 return a;}
void main(){vec3 to=cameraPosition-w;float d=length(to);vec3 v=to/d;float fine=1.-smoothstep(12.,90.,d);
 float e=.05+.002*d;float a=wave(w.xz),b=wave(w.xz+vec2(e,0.)),c=wave(w.xz+vec2(0.,e));
 vec3 m=normalize(vec3((a-b)/e,1.,(a-c)/e));
 vec2 uv=q.xy/q.w+m.xz*vec2(.045,.09)*(.35+.65*fine);
 vec3 seen=texture2D(tDiffuse,clamp(uv,.002,.998)).rgb;
 float f=.08+.92*pow(1.-max(dot(v,m),0.),3.4);
 vec3 half_=normalize(v+normalize(sun));float g=pow(max(dot(m,half_),0.),260.)*.9;
 vec3 tone=mix(deep*(.8+.5*n(w.xz*.35)),seen,f)+shine*g;
 float fog=1.-exp(-fogMuch*fogMuch*d*d);
 gl_FragColor=vec4(mix(tone,fogColor,fog),clamp(max(f*1.05,thick)+g,0.,1.));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
		},
	});
	it.rotation.x = -Math.PI / 2;
	const material = it.material as T.ShaderMaterial;
	material.transparent = thick < 1;
	material.depthWrite = thick >= 1;
	it.renderOrder = 3;
	const { uniforms } = material;
	return {
		object: it,
		/** 日の来る向きと、かすみ。場所の空気に合わせる。 */
		light(
			from: readonly [number, number, number],
			colourOf: T.ColorRepresentation,
			fog?: { color: T.Color; density: number },
		) {
			uniforms.sun!.value.set(...from).normalize();
			uniforms.shine!.value.set(colourOf);
			if (!fog) return;
			uniforms.fogColor!.value.copy(fog.color);
			uniforms.fogMuch!.value = fog.density;
		},
		at(second: number, wakes: readonly Wake[] = []) {
			uniforms.second!.value = second;
			(uniforms.wakes!.value as T.Vector4[]).forEach((into, i) => {
				const { at: [x, z] = [0, 0], high = 0, reach = 14 } = wakes[i] ?? {};
				into.set(x, z, high, reach);
			});
		},
		dispose() {
			it.dispose();
			it.geometry.dispose();
		},
	};
}
