import * as T from "three";
import {
	waterfall,
	waterfallKinds,
	type Mesh,
} from "../../../src/algorithms/waterfall";
import { mesh, type Build } from "./shapes";

function water(shape: Mesh, pool: boolean, clock: T.IUniform<number>) {
	const { data, size } = shape.extra.water!;
	const geometry = new T.BufferGeometry();
	geometry.setAttribute("position", new T.BufferAttribute(shape.position, 3));
	geometry.setAttribute("water", new T.BufferAttribute(data, size));
	geometry.setIndex(new T.BufferAttribute(shape.index, 1));
	// Use the computed time of flight on the sheet, and the local velocity and foam on the pool.
	return new T.Mesh(
		geometry,
		new T.ShaderMaterial({
			uniforms: { clock },
			side: T.DoubleSide,
			vertexShader: `
		attribute vec4 water;
		varying vec4 flow;
		varying vec3 at;
		void main(){
			at=position;
			flow=water;
			gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
		}`,
			fragmentShader: `
		varying vec4 flow;
		varying vec3 at;
		uniform float clock;
		float noise(vec2 p){
			vec2 b=floor(p),f=smoothstep(vec2(0.),vec2(1.),fract(p));
			vec4 n=dot(b,vec2(1.,157.))+vec4(0.,1.,157.,158.);
			n=fract(sin(n)*4375.65);
			return mix(mix(n.x,n.y,f.x),mix(n.z,n.w,f.x),f.y);
		}
		void main(){
			${
				pool
					? `
			vec2 u=(at.xz-flow.xy*clock*.16)*vec2(9.,17.);
			float w=noise(u)+.5*noise(u*3.2);
			float ripple=sin(49.*flow.w-clock*8.+w*4.);
			float foam=smoothstep(.34,1.03,flow.z*(.5+.58*w+.17*ripple));
			vec3 base=vec3(.043,.18,.22)*(.7+.45*w+.12*ripple);
			`
					: `
			vec2 u=vec2(flow.x*34.,(flow.y-clock)*6.);
			float w=noise(u)+.55*noise(u*2.3)+.42*noise(u*vec2(.4,.13));
			float foam=smoothstep(.39,1.66,w+flow.y*.53);
			vec3 base=vec3(.10,.35,.4);
			`
			}
			gl_FragColor=vec4(mix(base,vec3(.88,.97,1.),foam),1.);
			#include <colorspace_fragment>
		}`,
		}),
	);
}
export const build: Build = async () => {
	const body = new T.Group();
	const form = waterfallKinds.garden;
	const fall = waterfall(form, 8);
	const clock = { value: 0 };
	body.add(
		mesh(fall.cliff, 0x7b8174),
		water(fall.sheet, false, clock),
		water(fall.pool, true, clock),
	);
	for (const rock of fall.fallen) {
		if (Math.abs(rock.at[0]) > 4) continue;
		const m = new T.Mesh(
			new T.DodecahedronGeometry(rock.width * 0.56),
			new T.MeshLambertMaterial({ color: 0x686d64, flatShading: true }),
		);
		m.position.set(...rock.at);
		m.scale.set(1, rock.tall, 0.85);
		m.rotation.y = rock.yaw;
		body.add(m);
	}
	return {
		body,
		tick: (p) => {
			clock.value = p * 4;
		},
		shot: (view) =>
			view === "wide"
				? { eye: [2.7, 1.85, 5.5], to: [0, 1.15, 0.3], fov: 42 }
				: {
						inside: true,
						eye: [0, 0.49, 3.25],
						to: [0, view === "lookUpHere" ? 2.15 : 0.55, 0],
						fov: 63,
					},
	};
};
