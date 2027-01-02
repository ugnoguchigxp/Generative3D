import {
	InstancedMesh,
	BackSide,
	Color,
	DirectionalLight,
	FogExp2,
	HemisphereLight,
	Mesh,
	PointLight,
	Scene,
	ShaderMaterial,
	SphereGeometry,
	Vector3,
	type PerspectiveCamera,
	type WebGLRenderer,
} from "three";
import { daylight } from "../../parts/daylight/three";
import { noiseGlsl } from "../../parts/value-noise";
import type { Site } from "../../algorithms/india";
import type { Build } from "./builder";
import type { gwalior } from "./gwalior";

export const hours = { morning: "朝", day: "昼", evening: "夕" };
export type Hour = keyof typeof hours;
export function indiaPlace(
	site: Site,
	b: Build,
	record?: ReturnType<typeof gwalior>,
) {
	const scene = new Scene();
	const horizon = new Color(),
		zenith = new Color(),
		ray = b.sun;
	const sky = new Mesh(
		new SphereGeometry(177, 32, 16),
		new ShaderMaterial({
			side: BackSide,
			depthWrite: false,
			uniforms: {
				horizon: { value: horizon },
				zenith: { value: zenith },
				ray: { value: ray },
			},
			vertexShader:
				"varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);}",
			fragmentShader:
				noiseGlsl +
				`varying vec3 v;uniform vec3 horizon,zenith,ray;
 void main(){
 vec3 n=normalize(v);
 float h=max(n.y,0.),sun=max(0.,dot(n,ray));
 vec2 p=n.xz*vec2(1.97,3.42)/(h+.08);
 float cloud=.78*fbm2(p,17u)+.22*fbm2(p*7.,5u);
 vec3 col=mix(horizon*1.12,zenith,sqrt(min(1.,h*1.53)));
 col=mix(col,horizon*1.24,smoothstep(.46,.74,cloud)*.92);
 col+=vec3(1.,.714,.4)*(.44*pow(sun,24.)+1.03*pow(sun,315.)+15.*smoothstep(.99966,.99986,sun));
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`,
		}),
	);
	const sun = new DirectionalLight(),
		hemi = new HemisphereLight();
	const span = { calcutta: 43, kerala: 8, gwalior: 17, laboratory: 6 }[site];
	const origin = new Vector3(0, 1, site === "calcutta" ? 5 : 0);
	sun.target.position.copy(origin);
	sun.castShadow = true;
	sun.shadow.mapSize.setScalar(site === "calcutta" ? 3072 : 1536);
	Object.assign(sun.shadow.camera, {
		left: -span,
		right: span,
		top: span,
		bottom: -span,
		near: 1,
		far: 180,
	});
	sun.shadow.camera.updateProjectionMatrix();
	sun.shadow.normalBias = span * 0.00071;
	sun.shadow.bias = -0.00012;
	scene.add(sky, b.finish(), sun, sun.target, hemi);
	scene.fog = new FogExp2(0xf6e6d3, site === "calcutta" ? 0.0106 : 0.012);
	if (site === "laboratory" || site === "gwalior") {
		const fill = new PointLight(
			0xffdfaa,
			site === "laboratory" ? 12 : 5,
			7,
			1.55,
		);
		fill.position.set(-1, 2.48, site === "laboratory" ? 1 : -3.2);
		scene.add(fill);
	}
	function light(hour: Hour) {
		const late = hour === "evening",
			day = hour === "day";
		horizon.setHex(late ? 0xffd19c : 0xf7ead3);
		zenith.setHex(late ? 0x7e8ca6 : 0x4283af);
		scene.fog!.color.copy(horizon);
		ray
			.set(late ? -1 : 0.62, day ? 1.67 : late ? 0.38 : 0.74, day ? 0.74 : 0.87)
			.normalize();
		if (site === "calcutta")
			ray
				.set(
					late ? -1 : 1,
					late ? 0.27 : day ? 0.405 : 0.53,
					day ? 0.036 : late ? 0.12 : 0.71,
				)
				.normalize();
		sun.color.setHex(
			late
				? 0xffad68
				: day
					? site === "calcutta"
						? 0xffdda8
						: 0xfff1db
					: 0xffdeb1,
		);
		sun.position.copy(origin).addScaledVector(ray, 86);
		sun.intensity = late ? 2.45 : 2.88;
		hemi.color.setHex(late ? 0xffe1ca : 0xf3f6ff);
		hemi.groundColor.setHex(late ? 0xa49391 : 0xc9b398);
		hemi.intensity = (site === "laboratory" ? 1.59 : 1.28) * (late ? 0.84 : 1);
		sun.shadow.needsUpdate = true;
	}
	light("day");
	let glass: ReturnType<typeof daylight> | undefined;
	function draw(renderer: WebGLRenderer, camera: PerspectiveCamera) {
		if (!glass) {
			glass = daylight(renderer, {
				sun: ray,
				mirrored: site === "calcutta" || site === "kerala",
				reflection: b.reflection,
			});
		}
		return glass.render(scene, camera);
	}
	function dispose() {
		glass?.dispose();
		scene.traverse((o) => {
			if (o instanceof Mesh) {
				o.geometry.dispose();
				o.material.map?.dispose();
				o.material.dispose();
				if (o instanceof InstancedMesh) o.dispose();
			}
		});
		sun.shadow.dispose();
	}
	return {
		scene,
		load: record?.load,
		light,
		draw,
		dispose,
		showPrint: record?.showPrint,
	};
}
