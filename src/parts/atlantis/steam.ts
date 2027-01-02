/** Steam over warm water: soft puffs that rise from it, spread and are gone. */
import {
	InstancedBufferAttribute,
	InstancedBufferGeometry,
	Mesh,
	PlaneGeometry,
	ShaderMaterial,
	type IUniform,
} from "three";
import { randomOf } from "../../algorithms/random";

/** A round of warm water: its middle, and how far it goes. */
export type Warm = { x: number; y: number; z: number; r: number };
const PUFFS = 26;

const vertex = (light: string) => /* glsl */ `
#define dFdx(x) ((x) * 0.0)
#define dFdy(x) ((x) * 0.0)
${light}
/** Where it rises; and how large it is, how long it lasts, a chance of its own. */
attribute vec3 aAt;
attribute vec3 aOwn;
varying vec2 vAcross;
varying vec3 vLit;
varying vec3 vWorld;
varying vec2 vThick;
void main() {
	// (Each comes round a whole number of times while the clock does.)
	float age = fract(uClock / aOwn.y + aOwn.z);
	vec3 at = aAt + vec3(0.5 * age * sin(aOwn.z * 40.0), 2.9 * age * (0.6 + 0.6 * aOwn.z), 0.5 * age * cos(aOwn.z * 31.0));
	at.xz += vec2(0.35, 0.12) * age * age * 2.0;
	vec3 way = cameraPosition - at;
	vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), way) + vec3(1e-4, 0.0, 0.0));
	vec3 up = normalize(cross(way, right));
	float size = aOwn.x * (0.7 + 1.5 * age);
	vWorld = at + (right * position.x + up * position.y * 1.15) * size;
	vAcross = position.xy;
	float shade = shadowAt(aAt + vec3(0.0, 0.5, 0.0), vec3(0.0, 1.0, 0.0));
	vLit = uSkyAmbient * 0.95 + uGroundAmbient * 0.3 + uSunColour * uSunStrength * 0.42 * (1.0 - shade * uShadowStrength);
	vThick = vec2(smoothstep(0.0, 0.25, age) * pow(1.0 - age, 1.4) * smoothstep(0.6, 2.4, length(way)), aOwn.z * 60.0 + age * 0.7);
	gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
}
`;
const fragment = (light: string) => /* glsl */ `
${light}
varying vec2 vAcross;
varying vec3 vLit;
varying vec3 vWorld;
varying vec2 vThick;
void main() {
	float round_ = 1.0 - smoothstep(0.1, 1.0, length(vAcross) * (0.86 + 0.5 * fbm2(vAcross * 1.7 + vThick.y)));
	float own = round_ * (0.35 + 0.9 * fbm2(vAcross * 1.9 + vec2(vThick.y, -vThick.y))) * vThick.x;
	if (own < 0.004) discard;
	vec3 way = cameraPosition - vWorld;
	float far = length(way);
	gl_FragColor = vec4(fogged(vLit, far, way / far), min(own * 0.34, 0.5));
}
`;

export function createSteam(
	from: readonly Warm[],
	{ uniforms, light }: { uniforms: Record<string, IUniform>; light: string },
) {
	const plane = new PlaneGeometry(2, 2);
	const geometry = new InstancedBufferGeometry();
	geometry.setIndex(plane.getIndex());
	geometry.setAttribute("position", plane.getAttribute("position"));
	const [at, own]: [number[], number[]] = [[], []];
	for (const [k, { x, y, z, r }] of from.entries()) {
		const chance = randomOf(7700, k);
		for (let i = 0; i < PUFFS; i++) {
			const [a, far] = [chance() * 2 * Math.PI, r * 0.8 * Math.sqrt(chance())];
			at.push(x + far * Math.sin(a), y + 0.1, z + far * Math.cos(a));
			own.push(0.55 + 0.5 * chance(), 7 + 6 * chance(), chance());
		}
	}
	geometry.setAttribute(
		"aAt",
		new InstancedBufferAttribute(Float32Array.from(at), 3),
	);
	geometry.setAttribute(
		"aOwn",
		new InstancedBufferAttribute(Float32Array.from(own), 3),
	);
	geometry.instanceCount = at.length / 3;
	const material = new ShaderMaterial({
		uniforms,
		vertexShader: vertex(light),
		fragmentShader: fragment(light),
		transparent: true,
		depthWrite: false,
	});
	const mesh = new Mesh(geometry, material);
	mesh.frustumCulled = false;
	mesh.renderOrder = 6;
	return {
		mesh,
		dispose() {
			plane.dispose();
			geometry.dispose();
			material.dispose();
		},
	};
}
