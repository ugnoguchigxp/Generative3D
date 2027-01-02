import {
	BackSide,
	Color,
	DirectionalLight,
	FogExp2,
	HemisphereLight,
	Mesh,
	PCFShadowMap,
	Scene,
	ShaderMaterial,
	SphereGeometry,
	Vector3,
	type PerspectiveCamera,
	type WebGLRenderer,
} from "three";
import { city } from "../../src/algorithms/grounds/han-market/city";
import { noise } from "../../src/parts/han-market/glsl";
import { shaded } from "./shade";

export function daylight(
	renderer: WebGLRenderer,
	camera: PerspectiveCamera,
	capital = false,
) {
	const scene = new Scene(),
		fill = new HemisphereLight(),
		sun = new DirectionalLight(),
		fog = new FogExp2(0xe2ddd3);
	scene.fog = fog;
	const draw = shaded(renderer, camera);
	const toward = new Vector3(),
		zenith = new Color(),
		clouds = new Color();
	const sky = new Mesh(
		new SphereGeometry(535, 32, 16),
		new ShaderMaterial({
			side: BackSide,
			depthWrite: false,
			uniforms: {
				toward: { value: toward },
				horizon: { value: fog.color },
				zenith: { value: zenith },
				clouds: { value: clouds },
			},
			vertexShader: `varying vec3 ray; void main(){ ray=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
			fragmentShader: `${noise}
varying vec3 ray;uniform vec3 horizon,zenith,clouds,toward;
void main(){
 vec3 r=normalize(ray);
 float up=max(r.y,0.), light=max(0.,dot(r,toward));
 vec3 sky=mix(horizon,zenith,pow(smoothstep(-.12,.89,up),.45));
 vec2 p=r.xz*1.85/(up+.095)+19.;
 float v=cloudlets(p+cloudlets(p*3.)*.36)+.27*cloudlets(p*12.)+.1*cloudlets(p*49.);
 sky=mix(sky,clouds,.77*smoothstep(.61,.91,v)*smoothstep(.02,.26,up));
 sky+=clouds*(.49*pow(light,12.)+.47*pow(light,114.)+5.*smoothstep(.99969,.99975,light));
 float peak=.012+.11*cloudlets(r.xz*7.)+.013*mottling(r.xz*77.);
 sky=mix(sky,.74*horizon,.8*(1.-smoothstep(peak-.001,peak+.001,up)));
 gl_FragColor=vec4(sky,1.);
}`,
		}),
	);
	sky.renderOrder = 1;
	renderer.shadowMap.enabled = true;
	renderer.shadowMap.type = PCFShadowMap;
	renderer.shadowMap.autoUpdate = false;
	sun.castShadow = true;
	sun.shadow.mapSize.set(4096, 4096);
	Object.assign(sun.shadow.camera, {
		left: -58,
		right: 58,
		top: 58,
		bottom: -58,
		near: 1,
		far: 195,
	});
	sun.shadow.camera.updateProjectionMatrix();
	sun.shadow.normalBias = 0.022;
	sun.shadow.bias = -0.000046;
	sun.shadow.radius = 1.05;
	sun.target.position.set(-10, 0, 0);
	scene.add(sky, fill, sun, sun.target);
	function change(late: boolean) {
		zenith.set(late ? 0x77839f : 0x4284be);
		clouds.set(late ? 0xffce95 : 0xfff5e3);
		fog.color.set(late ? 0xf4b67f : 0xe2ddd3);
		fill.color.set(late ? 0xe1e1fa : 0xfffaff);
		fill.groundColor.set(late ? 0xb99281 : 0xceb496);
		fill.intensity = late ? 1.42 : 1.73;
		toward.set(late ? -78 : 74, late ? 23 : 32, late ? 33 : 42).normalize();
		region = "";
		sun.color.set(late ? 0xffbd80 : 0xffe3bd);
		sun.intensity = late ? 5.3 : 5.62;
		renderer.shadowMap.needsUpdate = true;
	}
	let region = "";
	change(false);
	return {
		scene,
		change,
		draw(street = false) {
			sky.position.copy(camera.position);
			const { x, y, z } = camera.position;
			const far = y > 135,
				overhead = y > 48;
			fog.density = far
				? 0.00081
				: overhead
					? 0.0026
					: y > 15
						? 0.0041
						: x > 58
							? 0.0083
							: 0.0101;
			if (capital) {
				const cx = overhead ? 0 : Math.round(x / 38) * 38,
					cz = overhead ? 0 : Math.round(z / 38) * 38;
				const zone = [cx, cz, overhead].join("/");
				fog.density = street
					? 0.013
					: overhead
						? 0.00091
						: y > 12
							? 0.0032
							: 0.00652;
				if (region !== zone) {
					region = zone;
					const range = overhead ? 156 : 75;
					sun.target.position.set(cx, 0, cz);
					sun.position
						.copy(sun.target.position)
						.addScaledVector(toward, overhead ? 201 : 122);
					Object.assign(sun.shadow.camera, {
						left: -range,
						right: range,
						top: range,
						bottom: -range,
						far: overhead ? 420 : 254,
					});
					sun.shadow.camera.updateProjectionMatrix();
					renderer.shadowMap.needsUpdate = true;
				}
				draw(scene);
				return;
			}
			const zone = far
				? "all"
				: z < -46 && x > 56
					? "north"
					: x < 59
						? "market"
						: x < 99
							? "approach"
							: z > 56
								? "corner"
								: "gate";
			if (region !== zone) {
				region = zone;
				const range = far ? 163 : 58;
				sun.target.position.set(
					far
						? 0
						: zone === "market"
							? -10
							: zone === "approach"
								? 74
								: zone === "north"
									? city.north
									: city.x,
					0,
					zone === "corner" ? city.z - 10 : zone === "north" ? -city.z : 0,
				);
				sun.position
					.copy(sun.target.position)
					.addScaledVector(toward, far ? 201 : 95);
				Object.assign(sun.shadow.camera, {
					left: -range,
					right: range,
					top: range,
					bottom: -range,
					far: far ? 420 : 195,
				});
				sun.shadow.camera.updateProjectionMatrix();
				renderer.shadowMap.needsUpdate = true;
			}
			draw(scene);
		},
	};
}
