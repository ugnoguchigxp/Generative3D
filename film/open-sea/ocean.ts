import * as T from "three";
import { createSceneWaters } from "../../src/parts/waters/three";
import { displacement, scale, sea, surface } from "./offshore";
import { tide, spray } from "./surf";
import * as rowing from "./rowing";
export { wave } from "./rowing";
export const ease = (v: number) => {
	const a = Math.max(0, Math.min(1, v));
	return a * a * (3 - 2 * a);
};
export const mix = (a: number, b: number, u: number) => a + (b - a) * u;
export type Point = [number, number, number];
export const V = (...p: Point) => new T.Vector3(...p);
export const noise = `
float hash(vec2 v){
 vec3 a=fract(vec3(v.xyx)*vec3(.143,.167,.213));
 a+=dot(a,a.yzx+19.19);
 return fract(a.x*a.y+a.z);
}
float n(vec2 p){
 vec2 q=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash(q),hash(q+vec2(1.,0.)),f.x),mix(hash(q+vec2(0.,1.)),hash(q+1.),f.x),f.y);
}
float mist(vec2 p){return n(p)*.52+n(p*2.35)*.27+n(p*5.6)*.14+n(p*11.6)*.07;}
`;
const vertex = (waves: string) => `
varying vec3 here;
uniform float second, swell;
#ifdef SEA
${waves}
#endif
void main(){
 here=(modelMatrix*vec4(position,1.)).xyz;
 #ifdef SEA
 here = displace(here);
 #endif
 gl_Position=projectionMatrix*viewMatrix*vec4(here,1.);
}`;
const fragment = (lighting: string) => `
uniform vec3 top, horizon, deep, uSunDir, light;
uniform float second, swell, haze;
varying vec3 here;
${noise}
#ifdef SEA
${spray}
${lighting}
#endif
void main(){
 vec3 ray=normalize(here-cameraPosition);
 float dist=distance(here,cameraPosition);
 vec3 c;
 #ifdef SEA
 c=openSea(-ray, dist);
 float foam=mist(here.xz*vec2(1.7,3.8)-vec2(.13,.19)*second);
 c=beside(breakWave(c,here,horizon,foam,second),here,foam);
 c=mix(c,horizon,1.-exp(-dist*dist*haze*haze));
 #else
 vec2 cloud=ray.xz/(max(ray.y,0.)+.1)*1.8+vec2(second*.022,0.);
 float fleck=mist(cloud*vec2(.56,1.4));
 float heat=max(0.,dot(ray,uSunDir));
 c=mix(horizon,top,smoothstep(0.,.73,ray.y));
 c=mix(c,mix(horizon*.69,horizon*1.27,fleck),smoothstep(.37,.73,fleck)*smoothstep(0.,.13,ray.y));
 c+=light*(pow(heat,13.)*.32+pow(heat,530.)*.41+smoothstep(.99913,.99926,heat)*1.55)*(1.2-.85*fleck);
 #endif
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`;
export type Sky = "day" | "ice" | "rain" | "dusk" | "night" | "sun" | "inside";
const colors = {
	day: [0x3678a1, 0xc1d9df, 0x23657a, 0xffedcc],
	ice: [0x417098, 0xd4e4ef, 0x1b526a, 0xfff8e5],
	rain: [0x4c5766, 0x94a6af, 0x224455, 0xccdbdc],
	dusk: [0x566389, 0xffb57e, 0x3a5e6d, 0xffac58],
	night: [0x172542, 0x647793, 0x133249, 0x83a7d7],
	sun: [0x4378a0, 0xffdfb2, 0x2b6875, 0xffcd87],
	inside: [0x475974, 0xa3b3c4, 0x375a74, 0xffab56],
} as const;
export function ocean(scene: T.Scene, renderer?: T.WebGLRenderer) {
	const waters = renderer && createSceneWaters(renderer);
	const coast = tide();
	const uniforms = {
		...coast.uniforms,
		...waters?.uniforms(sea),
		uNight: { value: 0 },
		sunStrength: { value: 1 },
		top: { value: new T.Color() },
		horizon: { value: new T.Color() },
		deep: { value: new T.Color() },
		light: { value: new T.Color() },
		second: { value: 0 },
		swell: { value: 0 },
		haze: { value: 0 },
		uSunDir: { value: V(0.43, 0.48, -0.81).normalize() },
	};
	const material = (ocean: boolean) =>
		new T.ShaderMaterial({
			uniforms,
			vertexShader: vertex(waters ? displacement : rowing.displacement),
			fragmentShader: fragment(waters ? surface : rowing.surface),
			defines: ocean ? { SEA: 1 } : {},
			side: ocean ? T.DoubleSide : T.BackSide,
		});
	const dome = new T.Mesh(new T.SphereGeometry(520, 36, 22), material(false));
	const plane = new T.PlaneGeometry(2, 2, 350, 350);
	plane.rotateX(-Math.PI / 2);
	const pos = plane.getAttribute("position");
	// Spend the vertices where the lens sees the water break.
	const spread = (a: number) => a * (23 + 293 * a ** 4);
	const spacing = new T.BufferAttribute(new Float32Array(pos.count), 1);
	for (let i = 0; i < pos.count; i++) {
		const x = pos.getX(i),
			z = pos.getZ(i);
		const d = Math.max(Math.abs(x), Math.abs(z));
		spacing.setX(i, (23 + 1465 * d ** 4) / 175);
		pos.setXYZ(i, spread(x), 0, spread(z));
	}
	plane.setAttribute("spacing", spacing);
	const water = new T.Mesh(plane, material(true));
	water.frustumCulled = false;
	const key = new T.DirectionalLight(),
		fill = new T.HemisphereLight(),
		edge = new T.DirectionalLight();
	key.position.set(-4, 6, 5);
	edge.position.set(4, 3, -5);
	const fog = (scene.fog = new T.FogExp2(0xc1d9df, 0.009));
	scene.add(dome, water, key, fill, edge);
	return {
		water,
		coast,
		// Cut 15 looks out over open water. The droplet and the sea use
		// the same low sun, which reaches the next shot's angle at dawn.
		sun: uniforms.uSunDir.value,
		passage(night: number, dawn: number) {
			const { top, horizon, deep, light, uSunDir, uNight, haze } = uniforms;
			for (const [i, colour] of [top, horizon, deep, light].entries()) {
				colour.value
					.lerp(new T.Color(colors.night[i]!), night)
					.lerp(new T.Color(colors.sun[i]!), dawn);
			}
			uSunDir.value.set(0.43, mix(0.03, 0.24, dawn), -1).normalize();
			uNight.value = night * (1 - dawn);
			light.value.multiplyScalar(dawn);
			haze.value = mix(0.051, 0.0095, dawn);
			uniforms.sunStrength.value = dawn;
		},
		move() {
			if (water.visible)
				waters?.move(sea, uniforms.second.value * Math.sqrt(scale));
		},
		dispose() {
			waters?.dispose();
			coast.dispose();
		},
		light(
			s: Sky,
			t: number,
			swell = 0.73,
			haze = s === "rain" ? 0.067 : 0.0095,
		) {
			const [zenith, sky, blue, sun] = colors[s];
			const dark = s === "night",
				inside = s === "inside",
				wet = s === "rain";
			uniforms.top.value.setHex(zenith);
			uniforms.deep.value.setHex(blue);
			uniforms.light.value.setHex(sun);
			uniforms.horizon.value.setHex(sky);
			uniforms.second.value = t;
			uniforms.swell.value = swell;
			uniforms.haze.value = haze;
			uniforms.uNight.value = dark ? 1 : 0;
			uniforms.sunStrength.value = dark ? 0.13 : wet ? 0.21 : 1;
			uniforms.uSunDir.value
				.set(0.43, s === "dusk" ? 0.12 : s === "sun" ? 0.24 : 0.56, -1)
				.normalize();
			fog.color.setHex(sky);
			fog.density = haze;
			key.color.setHex(sun);
			key.intensity = dark ? 0.48 : inside ? 1.68 : wet ? 0.87 : 1.98;
			fill.color.setHex(inside ? 0xccb7a7 : 0xd8edff);
			fill.groundColor.setHex(inside ? 0xc17953 : 0x988979);
			fill.intensity = dark ? 0.74 : inside ? 0.92 : wet ? 1.35 : 1.64;
			edge.color.setHex(s === "dusk" || inside ? 0xffab5e : 0xffeaca);
			edge.intensity = dark ? 0.74 : wet ? 0.36 : 1.45;
			water.visible = true;
			water.position.set(0, 0, 0);
		},
	};
}
