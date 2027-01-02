import {
	BufferGeometry,
	Float32BufferAttribute,
	Points,
	ShaderMaterial,
} from "three";
import type { ShipPlan } from "../../algorithms/boat/ship";
import { randomOf } from "../../algorithms/random";
import type { Shared } from "../open-light";

/** Analytic particle paths. No particles are carried over between seeks. */
export function trail(plan: ShipPlan, shared: Shared) {
	const random = randomOf(plan.seed, 43);
	const origin: number[] = [],
		speed: number[] = [],
		phase: number[] = [];
	const { long, wide, draught } = plan.asked;
	for (const {
		at: [x, h, z],
		height,
		diameter,
		lean,
	} of plan.stacks) {
		for (let i = 0; i < 64; i++) {
			origin.push(x, h + height - draught, z - lean);
			speed.push(
				(random() - 0.5) * diameter,
				2.1 + random(),
				-4 - random() * 2,
			);
			phase.push(random(), 1, Math.min(1.85, diameter * 0.55));
		}
	}
	// Spray is kicked up where the turning blades leave the water.
	if (plan.wheel) {
		const {
			at: [x, h, z],
			radius,
			thick,
		} = plan.wheel;
		const run = Math.sqrt(radius ** 2 - (h - draught) ** 2);
		for (const s of [-1, 1])
			for (let i = 0; i < 196; i++) {
				origin.push(
					s * (x + thick * (random() - 0.36)),
					0.045,
					z - run * (0.8 + random() * 0.37),
				);
				speed.push(
					s * random() * 0.97,
					0.099 + random() ** 3 * 0.646,
					-1.6 - random() * 1.99,
				);
				phase.push(random(), 0, 0.046 + random() * 0.108);
			}
	}
	for (const side of [-1, 1])
		for (let i = 0; i < 530; i++) {
			const bow = i < 154;
			origin.push(
				side * wide * (bow ? 0.018 : 0.26 * random()),
				0.065,
				(bow ? 0.493 : -0.48) * long,
			);
			speed.push(
				side * (bow ? 0.18 * wide : 0.49 + random()),
				bow ? 0.32 + random() : 0.081,
				-4 - random() * 1.8,
			);
			phase.push(random(), 0, bow ? 0.21 : 0.44);
		}
	const geometry = new BufferGeometry();
	for (const [k, v] of [
		["position", origin],
		["speed", speed],
		["phase", phase],
	] as const)
		geometry.setAttribute(k, new Float32BufferAttribute(v, 3));
	const time = { value: 0 },
		pixels = { value: 540 };
	const material = new ShaderMaterial({
		transparent: true,
		depthWrite: false,
		uniforms: {
			...shared,
			uSecond: time,
			uPixels: pixels,
			uSoot: { value: plan.rig === "nets" ? 0.32 : 0.048 },
		},
		vertexShader: `
 uniform float uSecond,uPixels;
 attribute vec3 speed,phase;
 varying vec2 life;
 void main(){
 float t=fract(phase.x+uSecond/(phase.y>0.5?5.:speed.y>.2?1.3:8.));
 float age=t*(phase.y>0.5?5.:speed.y>.2?1.3:8.);
 vec3 p=position+speed*age;
 if(phase.y<.5)p.y=position.y+4.*speed.y*t*(1.-t);
 vec4 at=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*at;
 gl_PointSize=clamp(uPixels*projectionMatrix[1][1]*phase.z*(1.+t*2.)/max(1.,-at.z),1.,160.);
 life=vec2(t,phase.y);
 }`,
		fragmentShader: `
 uniform float uNight,uSoot;
 varying vec2 life;
 void main(){
 float f=1.-smoothstep(.1,.5,length(gl_PointCoord-.5));
 vec3 tone=mix(vec3(.77,.88,.9),vec3(.37,.35,.33),life.y);
 gl_FragColor=vec4(tone*(1.-.7*uNight),f*(1.-life.x)*mix(.32,uSoot,life.y));
 }`,
	});
	const points = new Points(geometry, material);
	points.frustumCulled = false;
	return {
		points,
		update(second: number, height: number) {
			time.value = second;
			pixels.value = height;
		},
		dispose() {
			geometry.dispose();
			material.dispose();
		},
	};
}
