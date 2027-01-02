/** What moves in the city of the gods: the flames in its bowls and the mist that hangs in its gate. */
import {
	BufferGeometry,
	CustomBlending,
	DoubleSide,
	Float32BufferAttribute,
	InstancedBufferAttribute,
	InstancedBufferGeometry,
	Mesh,
	OneFactor,
	OneMinusSrcAlphaFactor,
	ShaderMaterial,
	type IUniform,
} from "three";
import type { V } from "../../algorithms/vector";

type Shared = Record<string, IUniform>;
/** (Their colours come multiplied by how thick they are: light can be added as well.) */
const thin = {
	transparent: true,
	depthWrite: false,
	side: DoubleSide,
	blending: CustomBlending,
	blendSrc: OneFactor,
	blendDst: OneMinusSrcAlphaFactor,
} as const;

/** The clouds that lie over what is far down: the highest that they reach, and how far one sees in them. */
export type Under = { top: number; sees: number };
/** How much of what is at a place the clouds over it let through to an eye that has come out of them; one that is in them sees by the haze. */
const through = ({ top, sees }: Under) => /* glsl */ `
float through(vec3 at) {
	float rise = cameraPosition.y - at.y;
	float under = cameraPosition.y > ${top.toFixed(2)} ? clamp((${top.toFixed(2)} - at.y) / max(rise, 0.01), 0.0, 1.0) : 1.0;
	return exp(-(1.0 - uInCloud.a) * under * distance(cameraPosition, at) / ${sees.toFixed(2)});
}`;

/** `light` has the land's light and its noise. */
export function flames(
	shared: Shared,
	light: string,
	fires: readonly { at: V; high: number }[],
	clouds: Under,
) {
	const shape = new InstancedBufferGeometry();
	shape.setAttribute(
		"position",
		new Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3),
	);
	shape.setIndex([0, 1, 2, 0, 2, 3]);
	shape.setAttribute(
		"aAt",
		new InstancedBufferAttribute(
			new Float32Array(fires.flatMap(({ at, high }) => [...at, high])),
			4,
		),
	);
	shape.instanceCount = fires.length;
	const material = new ShaderMaterial({
		...thin,
		uniforms: shared,
		vertexShader: /* glsl */ `
attribute vec4 aAt;
varying vec3 vPlace;
varying vec2 vWhere;
varying vec3 vAt;
void main() {
	// Upright, and turned to the eye; the light round it is thrice as wide as the fire.
	vec2 to = normalize(cameraPosition.xz - aAt.xz + 1e-4);
	float s = aAt.w;
	vWhere = vec2(position.x * 1.5, position.y * 2.5 - 0.62);
	vPlace = vec3(aAt.xz, s);
	vec3 at = aAt.xyz + vec3(to.y, 0.0, -to.x) * vWhere.x * s + vec3(0.0, vWhere.y * s, 0.0);
	vAt = at;
	gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
}`,
		fragmentShader: /* glsl */ `
${light}
${through(clouds)}
varying vec3 vPlace;
varying vec2 vWhere;
varying vec3 vAt;
void main() {
	float own = fract(sin(dot(vPlace.xy, vec2(12.99, 78.23))) * 437.5) * 40.0;
	float t = uClock * 1.25 + own;
	float up = vWhere.y;
	// It leans and breathes as a whole; what is torn off it rises faster the higher it has got.
	vec2 p = vWhere;
	p.x += 0.24 * max(up, 0.0) * (noise2(vec2(up * 1.3 - t * 1.1, own)) - 0.5) * 2.0;
	float rise = t * 1.9;
	vec2 bent = vec2(noise2(vec2(p.x * 3.0 + own, up * 2.1 - rise)), noise2(vec2(p.x * 3.0 + 9.0, up * 2.1 - rise * 1.1 + own))) - 0.5;
	vec2 q = p + bent * 0.3 * smoothstep(-0.05, 0.5, up);
	float torn = noise2(vec2(q.x * 6.5 + own, q.y * 2.6 - rise * 1.35)) * 0.62 + noise2(vec2(q.x * 15.0, q.y * 6.0 - rise * 2.4 + own)) * 0.38;
	float tall = 0.86 + 0.24 * noise2(vec2(t * 1.6, own));
	float h = up / tall;
	float body = 1.0 - abs(q.x) / (0.34 * sqrt(max(1.0 - h, 0.0)) * smoothstep(-0.16, 0.1, h) + 1e-3);
	float heat = clamp(min(body, 1.0) * (1.2 - 0.5 * h) - (torn - 0.18) * (0.25 + 1.75 * max(h, 0.0)), 0.0, 1.0) * step(h, 1.0) * smoothstep(-0.1, 0.03, up);
	vec3 fire = mix(vec3(0.8, 0.2, 0.045), vec3(1.35, 0.62, 0.15), smoothstep(0.02, 0.26, heat));
	fire = mix(fire, vec3(1.7, 1.25, 0.62), smoothstep(0.2, 0.62, heat) * (1.0 - 0.55 * smoothstep(0.35, 0.9, h)));
	float thick = smoothstep(0.0, 0.34, heat) * mix(0.95, 0.6, smoothstep(0.2, 1.0, h));
	// By day a fire is hardly brighter than what is round it.
	float dark = clamp(uNight * 1.2, 0.0, 1.0);
	float off = length(vec2(vWhere.x, (up - 0.35) * 0.8));
	float halo = exp(-off * off * 3.6) * smoothstep(1.45, 0.8, off) * mix(0.05, 0.3, dark) * (0.9 + 0.2 * noise2(vec2(t * 2.0, own)));
	gl_FragColor = vec4(fire * thick * mix(1.0, 0.92, dark) + vec3(1.0, 0.45, 0.13) * halo, thick * 0.8);
	// (What lies behind it is in the haze already.)
	gl_FragColor *= exp(-pow(distance(cameraPosition, vAt) / uFogDistance, 1.15)) * through(vAt);
}`,
	});
	const mesh = new Mesh(shape, material);
	mesh.frustumCulled = false;
	mesh.renderOrder = 25;
	return mesh;
}

/** Mist that hangs in a doorway: the clouds themselves shut it, and make way for who may come in. Its frame: the middle of its foot, turned. */
export function veil(
	shared: Shared,
	light: string,
	{ at, turn, half, high }: { at: V; turn: number; half: number; high: number },
	clouds: Under,
) {
	// Sheet behind sheet: as one goes by, they slide over each other as something thick does. The outer ones lie on the floor before it.
	const SHEETS = 9;
	const [position, uv, index]: [number[], number[], number[]] = [[], [], []];
	for (let k = 0; k < SHEETS; k++) {
		const own = (k / (SHEETS - 1)) * 2 - 1;
		const z = 1.5 * own * Math.abs(own) ** 0.4;
		const top = high * (1 - 0.72 * Math.abs(own) ** 1.6);
		const wide = half * (1 + 0.16 * Math.abs(own));
		for (const [x, y] of [
			[-1, 0],
			[1, 0],
			[1, 1],
			[-1, 1],
		] as const) {
			position.push(x * wide, y * top, z);
			uv.push(x, y, own);
		}
		index.push(...[0, 1, 2, 0, 2, 3].map((i) => k * 4 + i));
	}
	const shape = new BufferGeometry();
	shape.setAttribute("position", new Float32BufferAttribute(position, 3));
	shape.setAttribute("aPlace", new Float32BufferAttribute(uv, 3));
	shape.setIndex(index);
	const material = new ShaderMaterial({
		...thin,
		uniforms: shared,
		vertexShader: /* glsl */ `
attribute vec3 aPlace;
varying vec3 vPlace;
varying vec3 vWorld;
varying vec2 vOwn;
void main() {
	vPlace = aPlace;
	vOwn = position.xy;
	vec4 world = modelMatrix * vec4(position, 1.0);
	vWorld = world.xyz;
	gl_Position = projectionMatrix * viewMatrix * world;
}`,
		fragmentShader: /* glsl */ `
${light}
${through(clouds)}
varying vec3 vPlace;
varying vec3 vWorld;
varying vec2 vOwn;
void main() {
	float near = length(cameraPosition.xz - vWorld.xz);
	float t = uClock * 0.05;
	float k = vPlace.z * 1.7;
	vec2 p = vOwn * vec2(0.5, 0.42) + vec2(k * 2.3, k);
	float curl = fbm2(p * 0.8 + vec2(t, -t * 1.5));
	float thick = fbm2(p * vec2(1.5, 1.0) + 1.3 * curl + vec2(k, -t * 2.2));
	float fine = fbm2(p * 3.4 - 1.1 * curl + vec2(0.0, -t * 4.0));
	thick = thick * 0.72 + fine * 0.28;
	// Billows, thicker at their foot; and they thin to nothing before one who comes near.
	float much = smoothstep(0.3, 0.68, thick + 0.26 * (1.0 - vPlace.y) - 0.1 * abs(vPlace.z));
	much *= smoothstep(1.0, 0.72, abs(vPlace.x)) * smoothstep(1.0, 0.7, vPlace.y);
	much *= 0.52 * smoothstep(1.4, 8.0, near);
	// Lit from above, and through: brighter where it is thick, blue in its hollows.
	float lit = smoothstep(0.25, 0.75, thick) * (0.72 + 0.28 * vPlace.y);
	vec3 air = uSkyAmbient * mix(0.7, 0.95, lit) + uSunColour * uSunStrength * mix(0.1, 0.52, lit);
	air = mix(air, uInCloud.rgb * mix(0.85, 1.25, lit), uInCloud.a * 0.6);
	much *= through(vWorld);
	vec3 way = cameraPosition - vWorld;
	float far = length(way);
	gl_FragColor = vec4(fogged(air, far, way / far) * much, much);
}`,
	});
	const mesh = new Mesh(shape, material);
	mesh.position.set(...at);
	mesh.rotation.y = turn;
	mesh.renderOrder = 23;
	return mesh;
}
