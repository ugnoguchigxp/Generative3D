/** Water in the air round a fall (../../algorithms/waterfall/spray.ts): sheaves of drops, pieces torn off, and mist. */
import {
	DoubleSide,
	Float32BufferAttribute,
	InstancedBufferAttribute,
	InstancedBufferGeometry,
	type IUniform,
	Mesh,
	ShaderMaterial,
} from "three";
import type { Spray } from "../../algorithms/waterfall";
import { ROUND, valleyGlsl, whiteGlsl } from "./glsl";

const kinds = {
	veil: 0,
	bank: 1,
	wisp: 2,
	jet: 3,
} as const satisfies Record<Spray["how"], number>;
const f = (n: number) => n.toFixed(4);

/** `light`: as the others have it. All light on one piece is told once for it: none is large enough to be half in the shade. */
const vertex = (light: string) => /* glsl */ `
// (A corner knows of no neighbours.)
#define dFdx(x) ((x) * 0.0)
#define dFdy(x) ((x) * 0.0)
${light}
${whiteGlsl}
${valleyGlsl}
uniform float uFall;
/** Where, and metres across; how fast it goes at first, and for how long; how thick, which kind, and a chance of its own. */
attribute vec4 aAt;
attribute vec4 aFast;
attribute vec3 aOwn;
varying vec2 vAcross;
varying vec3 vWorld;
varying vec3 vLit;
varying float vThick;
flat varying vec3 vKind;
/** Of what is thrown up: where in the picture of it a place lies, in metres a second at first. */
varying vec2 vThrown;
void main() {
	float kind = aOwn.y;
	float turn = aOwn.z;
	// (Each lasts so long that all is as it was when the clock comes round.)
	float lasts = ${f(ROUND)} / ceil(${f(ROUND)} / aFast.w);
	float age = fract(uFall / lasts + turn);
	float t = age * lasts;
	vec3 at = aAt.xyz;
	vec3 fast = aFast.xyz;
	vec2 size = vec2(aAt.w);
	vec3 up = vec3(0.0, 1.0, 0.0);
	float thick = aOwn.x;
	vec2 middle = vec2(0.0);
	vThrown = vec2(0.0);
	if (kind > 2.5) {
		// (Its picture stands where it is thrown up; all in it goes as it was thrown.)
		thick *= smoothstep(0.0, 0.05, age) * (1.0 - smoothstep(0.45, 1.0, age));
	} else if (kind > 1.5) {
		// The air takes hold of it: it ends up sinking no faster than spray does.
		const float HOLDS = 0.7;
		float gone = HOLDS * (1.0 - exp(-t / HOLDS));
		vec3 last = vec3(0.35 * fast.x, -7.0, 0.35 * fast.z);
		at += last * t + (fast - last) * gone;
		up = -normalize(last + (fast - last) * exp(-t / HOLDS));
		size *= vec2(0.7 + 1.5 * age, 2.6 + 1.6 * age);
		middle.y = 0.25;
		thick *= smoothstep(0.0, 0.16, age) * pow(1.0 - age, 1.1);
	} else {
		bool low = kind > 0.5;
		at += fast * t;
		size *= low ? vec2(0.6 + 0.9 * age, 0.3 + 0.42 * age) : vec2(0.7 + 0.9 * age, 0.75 + 0.95 * age);
		middle.y = low ? 0.28 : 0.1;
		thick *= smoothstep(0.0, low ? 0.22 : 0.3, age) * pow(1.0 - age, low ? 0.9 : 1.3);
	}
	vec3 foot = (modelMatrix * vec4(at, 1.0)).xyz;
	vec3 toEye = cameraPosition - foot;
	float dist = length(toEye);
	vec3 right = normalize(cross(up, toEye) + vec3(1e-4, 0.0, 0.0));
	// (Mist is round to one who looks down on it.)
	vec3 over = kind < 1.5 ? normalize(cross(toEye / dist, right)) : normalize(up);
	if (kind < 1.5) size.y = mix(size.y, size.x, abs(toEye.y) / dist);
	vec2 p = position.xy;
	if (kind > 2.5) {
		// Wide enough for the furthest of it, and from under its foot to its highest.
		float most = length(fast);
		float high = fast.y * fast.y / 19.62;
		vec2 span = vec2(1.3 * most * t + 0.3 * high, high);
		p = vec2(p.x * 2.0 * span.x, (p.y + 0.5) * 1.7 * span.y - 0.3 * span.y);
		p.x += dot(fast, right) * t;
		vThrown = vec2(p.x, p.y + 4.905 * t * t) / max(t, 0.02) / fast.y;
		vThrown.x -= 0.5 * dot(fast, right) / fast.y;
	} else p = (p + middle) * size;
	vWorld = foot + right * p.x + over * p.y;
	vAcross = position.xy * 2.0;
	vKind = vec3(kind, turn, age);
	// (Going through one it thins out, and never lies flat on the eye.)
	float wide = max(size.x, size.y);
	vThick = thick * (kind > 1.5 ? smoothstep(0.4, 3.0, dist) : smoothstep(0.15 * wide, 0.9 * wide, dist));
	gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
	// (As deep as it is wide: what stands within it does not cut it off in a line, nor does the water that it comes from.)
	vec4 before = projectionMatrix * viewMatrix * vec4(vWorld + toEye * min(0.5, (kind < 1.5 ? 0.35 : 1.0) * wide / dist), 1.0);
	gl_Position.z = before.z / before.w * gl_Position.w;
	float shade = shadowAt(foot + vec3(0.0, 0.3 * size.y, 0.0), uSunDir) * uShadowStrength;
	float through = 0.42 + 0.5 * pow(max(dot(-toEye / dist, uSunDir), 0.0), 3.0);
	vLit = (uSkyAmbient + sunInWhite() * uSunStrength * through * (1.0 - 0.75 * shade)) * inValley();
}
`;

const fragment = (light: string) => /* glsl */ `
${light}
uniform sampler2D uTorn;
uniform sampler2D uVeil;
varying vec2 vAcross;
varying vec3 vWorld;
varying vec3 vLit;
varying float vThick;
flat varying vec3 vKind;
varying vec2 vThrown;
void main() {
	if (vThick < 0.004) discard;
	float kind = vKind.x;
	float turn = vKind.y;
	float age = vKind.z;
	float a = 0.0;
	float lit = 1.0;
	if (kind > 2.5) {
		// Each drop of it keeps the way that it was thrown: so in metres a second its picture stands still.
		vec2 v = vThrown;
		float r = length(v * vec2(1.25, 1.0));
		float way = atan(v.x, max(v.y, 0.02)) * 1.3;
		vec4 drops = texture2D(uTorn, vec2(v.x * 0.7 + turn * 7.3, -v.y * 0.55 + turn * 3.1));
		// (In sheaves, some of which go further than others.)
		float sheaf = texture2D(uVeil, vec2(way * 0.9 + turn * 5.7, 0.13 * r + turn)).b;
		float far = 0.35 + 0.8 * sheaf;
		float within = smoothstep(far, far * 0.35, r) * smoothstep(-0.1, 0.12, v.y);
		float apart = mix(0.1, 0.62, smoothstep(0.05, 0.8, age));
		a = within * 1.6 * (0.3 * (1.0 - age) + smoothstep(apart, apart + 0.3, 0.5 * drops.g + 0.65 * drops.b));
		lit = 0.95 + 0.35 * drops.r;
	} else if (kind > 1.5) {
		// Torn to threads that trail behind its points; those thin out first.
		vec2 q = vec2(vAcross.x, 0.5 - 0.5 * vAcross.y);
		vec4 torn = texture2D(uTorn, vec2(q.x * 0.17 + turn * 9.1, -q.y * 0.3 + turn * 4.3 + age * 0.12));
		float thread = texture2D(uVeil, vec2(q.x * 0.22 + turn * 3.7, q.y * 0.12 + turn)).b;
		float wide = 0.35 + 0.65 * smoothstep(1.0, 0.25, q.y);
		float mask = (1.0 - smoothstep(0.25, 1.0, abs(q.x) / wide)) * smoothstep(1.0, 0.72, q.y) * smoothstep(0.0, 0.6, q.y);
		a = mask * smoothstep(0.25 + 0.4 * age, 0.85 + 0.2 * age, 0.6 * torn.g + 0.5 * thread) * 1.3;
		lit = 0.82 + 0.4 * torn.r;
	} else {
		float off = length(vAcross);
		if (off >= 1.0) discard;
		float slow = age * (kind > 0.5 ? 0.16 : 0.22);
		vec2 q = vAcross * (kind > 0.5 ? vec2(0.34, 0.22) : vec2(0.24));
		float broad = texture2D(uVeil, q + turn * vec2(7.7, 3.3) - vec2(0.0, slow)).r;
		vec2 fine = texture2D(uVeil, q * 2.3 + turn * vec2(3.1, 8.9) - vec2(0.4 * slow, 2.2 * slow)).rb;
		float mist = 0.6 * broad + 0.28 * fine.x + 0.2 * fine.y;
		float soft = 1.0 - off * off;
		a = soft * soft * smoothstep(0.12 + 0.3 * off, 0.8 + 0.3 * off, mist);
		lit = 0.8 + 0.36 * mist + 0.08 * vAcross.y;
	}
	a = min(a * vThick, 0.92);
	if (a < 0.004) discard;
	vec3 toEye = cameraPosition - vWorld;
	float dist = length(toEye);
	gl_FragColor = vec4(fogged(vec3(0.83, 0.865, 0.885) * lit * vLit, dist, toEye / dist), a);
}
`;

/** All of it as one mesh, what is far off the fall first. `uniforms`: those of ./three.ts. */
export function sprayMesh(
	spray: readonly Spray[],
	uniforms: Record<string, IUniform>,
	light: string,
) {
	const all = spray.toSorted((a, b) => kinds[a.how] - kinds[b.how]);
	const geometry = new InstancedBufferGeometry();
	geometry.setAttribute(
		"position",
		new Float32BufferAttribute(
			[-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0],
			3,
		),
	);
	geometry.setIndex([0, 1, 2, 0, 2, 3]);
	const set = (name: string, values: number[], size: number) =>
		geometry.setAttribute(
			name,
			new InstancedBufferAttribute(new Float32Array(values), size),
		);
	set(
		"aAt",
		all.flatMap(({ at, wide }) => [...at, wide]),
		4,
	);
	set(
		"aFast",
		all.flatMap(({ fast, lasts }) => [...fast, lasts]),
		4,
	);
	set(
		"aOwn",
		all.flatMap(({ thick, how, turn }) => [thick, kinds[how], turn]),
		3,
	);
	geometry.instanceCount = all.length;
	return new Mesh(
		geometry,
		new ShaderMaterial({
			uniforms,
			vertexShader: vertex(light),
			fragmentShader: fragment(light),
			transparent: true,
			depthWrite: false,
			side: DoubleSide,
		}),
	);
}
