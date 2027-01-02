import {
	Scene,
	PerspectiveCamera,
	DirectionalLight,
	HemisphereLight,
	Mesh,
	MeshStandardMaterial,
	PlaneGeometry,
	ShaderMaterial,
	DoubleSide,
	Fog,
	type WebGLRenderer,
} from "three";
import type { StageDrawn } from "../../src/player/drawn";
import { noiseGlsl } from "../../src/parts/value-noise";
import { made } from "../../src/parts/ship/three";
import { shaped } from "../../src/algorithms/boat/shaped";
import {
	submarineScale,
	type SubmarinePlan,
} from "../../src/algorithms/boat/submarine";

export function broadside(plan: SubmarinePlan) {
	const { long, freeboard, draught } = plan.asked;
	const h = (draught + freeboard) * 0.88;
	return {
		means: "潜水艦の全景",
		eye: [long * 1.319, h + long * 0.206, long * 0.415] as const,
		to: [0, h, 0] as const,
		fov: 26,
	};
}
export function dive(
	renderer: WebGLRenderer,
	plan: SubmarinePlan,
	under: boolean,
	moving: boolean,
): Pick<StageDrawn, "prepare" | "resize" | "draw" | "dispose"> {
	const { long } = plan.asked;
	const scene = new Scene(),
		camera = new PerspectiveCamera(26, 16 / 9, 0.4, long * 5);
	const time = { value: 0 };
	const backdrop = new Mesh(
		new PlaneGeometry(2, 2),
		new ShaderMaterial({
			depthWrite: false,
			depthTest: false,
			uniforms: { water: { value: under }, t: time },
			vertexShader: `varying vec2 q;
 void main(){q=uv;gl_Position=vec4(position.xy,1.,1.);}`,
			fragmentShader: `varying vec2 q;
 uniform bool water;
 uniform float t;
 void main(){
 vec2 d=q-vec2(.48,.53);
 vec3 c=mix(vec3(.202,.278,.36),vec3(.334,.425,.53),q.y);
 if(water){
 float r=(q.x-.27)/(2.-q.y);
 float x=r*48.+t*.13;
 float rays=.45+.16*sin(x)+.16*sin(x*2.31)+.12*sin(x*3.17)+.06*sin(x*13.47);
 c=mix(vec3(.002,.028,.055),vec3(.039,.32,.391),pow(q.y,1.4));
 c+=vec3(.14,.43,.47)*rays*pow(q.y,2.45)*exp(-r*r*4.);
 }
 gl_FragColor=vec4(c*(1.-.53*dot(d,d)),1.);
 #include <colorspace_fragment>
 }`,
		}),
	);
	backdrop.frustumCulled = false;
	backdrop.renderOrder = -10;
	const material = new MeshStandardMaterial({
		vertexColors: true,
		roughness: 0.55,
		metalness: 0.14,
		side: DoubleSide,
	});
	// Paint variation follows the model when orbiting. Filter plate joints at grazing angles.
	material.onBeforeCompile = (shader) => {
		shader.uniforms.old = { value: plan.asked.kind === "u-boat" };
		shader.uniforms.water = { value: under };
		shader.uniforms.t = time;
		const { across, along } = submarineScale(plan);
		shader.uniforms.units = { value: [across, along] };
		shader.vertexShader =
			"varying vec3 part;\n" +
			shader.vertexShader.replace(
				"#include <begin_vertex>",
				`#include <begin_vertex>
 part=position;`,
			);
		shader.fragmentShader =
			`varying vec3 part;
 uniform bool old,water;
 uniform float t;
 uniform vec2 units;
 ${noiseGlsl}
 float joint(float k){
 float f=max(fwidth(k),.0001);
 return (1.-smoothstep(0.,f*.84+.005,abs(fract(k+.5)-.5)))*min(1.,.016/f);
 }
 ` +
			shader.fragmentShader.replace(
				"#include <color_fragment>",
				`#include <color_fragment>
 vec3 v=part/units.xxy;
 vec2 panel=vec2(v.z+.21*v.x,v.y+.33*v.x);
 float run=fbm2(panel*vec2(5.1,.68),33u);
 float grain=noise2(33.*panel,71u);
 float bloom=fbm2(panel*1.36,47u);
 float paint=1.+(grain-.5)*.14+(bloom-.5)*.28+(run-.5)*(old?.46:.23);
 if(v.y<(old?10.1:15.91)&&abs(v.x)>.66){
   float lines=joint((v.z+.38)/(old?2.47:2.12));
   float rows=joint(v.y/(old?1.46:1.07));
   paint*=1.-.43*max(lines,rows);
   if(old){
     float oxide=smoothstep(.56,.84,.62*run+.38*bloom)*(.19+lines*.24);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.214,.085,.049),oxide);
   }
 }
 if(water) paint*=1.+.44*smoothstep(.6,.91,fbm2(v.zx*.36+v.y*.11+t*.087,192u));
 diffuseColor.rgb*=paint;`,
			);
	};
	const body = made(shaped(plan), material, 0);
	for (const m of body.meshes) {
		m.castShadow = m.receiveShadow = true;
		scene.add(m);
	}
	const key = new DirectionalLight(
		under ? 0xbcecff : 0xfff6e7,
		under ? 3.5 : 2.93,
	);
	key.position.set(0.68, 1, 0.37).setLength(long * 1.8);
	key.castShadow = true;
	key.shadow.mapSize.set(2048, 2048);
	const r = long * 0.56;
	Object.assign(key.shadow.camera, {
		left: -r,
		right: r,
		top: r,
		bottom: -r,
		far: long * 4,
	});
	key.shadow.bias = -0.00014;
	key.shadow.normalBias = 0.019;
	const rim = new DirectionalLight(
		under ? 0x61e2fc : 0xd2edff,
		under ? 3.15 : 2.15,
	);
	rim.position.set(-0.8, 0.59, -0.41);
	const fill = new HemisphereLight(
		under ? 0x9edbf2 : 0xe1ecff,
		under ? 0x5188a1 : 0x939daf,
		under ? 1.37 : 1.52,
	);
	if (under) scene.fog = new Fog(0x115872, 0.84 * long, 2.91 * long);
	scene.add(key, rim, fill, backdrop);
	return {
		async prepare() {},
		resize(w, h, ratio) {
			renderer.setPixelRatio(ratio);
			renderer.setSize(w, h, false);
			camera.aspect = w / h;
		},
		draw({ eye, to, fov }, second) {
			camera.position.set(...eye);
			// Centre the projected endpoints, compensating for perspective at oblique angles.
			const dz = eye[2] - to[2];
			const shift =
				(long * long * 0.25 * dz) /
				Math.hypot(eye[0] - to[0], eye[1] - to[1], dz) ** 2;
			camera.lookAt(to[0], to[1], to[2] + shift);
			camera.fov = fov;
			camera.updateProjectionMatrix();
			time.value = second;
			body.rotate(moving ? second * 3.6 : 0);
			const { enabled, needsUpdate } = renderer.shadowMap;
			renderer.shadowMap.enabled = true;
			renderer.shadowMap.needsUpdate = moving || !key.shadow.map;
			try {
				renderer.render(scene, camera);
			} finally {
				renderer.shadowMap.enabled = enabled;
				renderer.shadowMap.needsUpdate = needsUpdate;
			}
		},
		dispose() {
			body.dispose();
			material.dispose();
			key.shadow.dispose();
			backdrop.material.dispose();
			backdrop.geometry.dispose();
		},
	};
}
