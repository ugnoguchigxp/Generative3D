/** How the White City is painted: plaster and glass, gilt domes, lawns and water in the air, and a hundred thousand lamps. */
import {
	AdditiveBlending,
	BufferAttribute,
	BufferGeometry,
	DoubleSide,
	Points,
	ShaderMaterial,
} from "three";
import { lighting, type Shared } from "../open-light";
import { shadowGlsl, type ShadowMap } from "../../parts/sun-shadows";
import { Stuff } from "./kit";

/** One shadow map more, over the whole of the court: a texel to 23 cm. The stage's own only lies round whoever is near. */
export const wide: ShadowMap = {
	size: 4096,
	half: 470,
	away: 1100,
	far: 2300,
	soft: 0.34,
	lift: 0.5,
	bias: 0.35,
};
const far = shadowGlsl(wide).replace(
	/\b(uShadow\w+|sunDisc|onShadowMap|shadowThere|shadowAt)\b/g,
	"$1Wide",
);
const is = (...names: (keyof typeof Stuff)[]) =>
	names.map((name) => `stuff == ${Stuff[name]}`).join(" || ");

const vertexShader = /* glsl */ `
uniform float uClock;
attribute vec3 aAt;
attribute vec2 aPart;
attribute vec3 aTint;
attribute vec2 aOwn;
attribute vec4 aGoes;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vTint;
varying vec3 vAt;
varying vec4 vOwn;
void main() {
	vec3 at = position;
	float stuff = aPart.x < -0.5 ? aOwn.x : aPart.x;
	vec3 size = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
	vec4 world = instanceMatrix * vec4(at, 1.0);
	// A flag blows out more, the farther it is from its pole.
	if (stuff > ${Stuff.cloth}.0 - 0.5 && stuff < ${Stuff.cloth}.0 + 0.5) {
		float along = at.x;
		float beats = uClock * 5.0 + dot(instanceMatrix[3].xz, vec2(1.7, 2.3));
		world.xyz += normalize(instanceMatrix[2].xyz) * size.x * 0.13 * along * sin(along * 7.0 - beats);
		world.y -= size.x * 0.16 * along * along * (1.0 + 0.3 * sin(beats * 0.4));
	}
	if (aGoes.x > 0.01) {
		float gone = abs(mod(aGoes.z + aGoes.y * uClock, 2.0 * aGoes.x) - aGoes.x) - 0.5 * aGoes.x;
		world.xz += vec2(sin(aGoes.w), cos(aGoes.w)) * gone;
	}
	vWorld = world.xyz;
	vNormal = normalize(mat3(instanceMatrix) * (normal / (size * size)));
	vTint = aTint;
	vAt = aAt * size;
	vOwn = vec4(stuff, aPart.y, aOwn.y, size.y);
	gl_Position = projectionMatrix * viewMatrix * world;
}
`;
const fragmentShader = /* glsl */ `
${lighting}
${far}
uniform float uLamps;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vTint;
varying vec3 vAt;
varying vec4 vOwn;
/** What a thing so large still shows of itself, one pixel being so many metres. */
float fine(float size, float px) { return 1.0 - smoothstep(0.16, 0.5, px / size); }
/** 1 on a line so wide at every so many metres. */
float lineAt(float at, float each, float width, float px) {
	float off = abs(fract(at / each + 0.5) - 0.5) * each;
	float soft = max(px, 0.004);
	return mix(width / each, 1.0 - smoothstep(width * 0.5 - soft * 0.5, width * 0.5 + soft * 0.5, off), fine(each, px));
}
void main() {
	int stuff = int(vOwn.x + 0.5);
	vec3 n = normalize(vNormal);
	if (!gl_FrontFacing) n = -n;
	vec3 toEye = cameraPosition - vWorld;
	float dist = length(toEye);
	vec3 view = toEye / dist;
	float px = max(length(dFdx(vWorld)), length(dFdy(vWorld)));
	vec3 colour = vTint;
	float gloss = 0.0;
	float mirror = 0.0;
	float open = vOwn.y;
	// (Along a wall, whichever way it looks.)
	float along = abs(n.x) > abs(n.z) ? vWorld.z : vWorld.x;
	float side = 1.0 - smoothstep(0.5, 0.8, abs(n.y));
	if (${is("plaster", "stone")}) {
		// Laid on in one summer: each piece of it a little otherwise, with the streaks of its first winter.
		vec2 q = vec2(along, vWorld.y);
		colour *= 0.93 + 0.1 * noise2(q * 0.21) + 0.05 * (noise2(q * 1.9) - 0.5) * fine(0.5, px);
		colour *= 1.0 - 0.09 * side * smoothstep(0.55, 0.9, noise2(vec2(along * 1.3, vWorld.y * 0.09)));
		float courses = ${is("stone")} ? 0.7 : 1.45;
		colour *= 1.0 - 0.16 * side * lineAt(vWorld.y, courses, 0.05, px) * step(vWorld.y, 6.4);
	} else if (${is("rail")}) {
		// Balusters with the dark between them, under a coping.
		float up = vAt.y / vOwn.w;
		float gap = smoothstep(0.42, 0.5, abs(fract(vAt.x / vOwn.z) - 0.5) + 0.1);
		float between = side * step(0.17, up) * step(up, 0.82);
		colour *= mix(1.0, mix(0.62, 0.45 + 0.55 * (1.0 - gap), fine(vOwn.z, px)), between);
	} else if (${is("windows")}) {
		// Seen from afar: two rows of windows with an arch over each, between piers.
		float at = fract(along / 6.4) - 0.5;
		float high = vWorld.y / 9.0;
		float up = fract(high);
		float arch = 0.72 - 1.6 * at * at * at * at * 9.0;
		float pane = (1.0 - smoothstep(0.26, 0.3, abs(at))) * step(0.2, up) * step(up, arch) * side;
		colour *= mix(1.0 - 0.22 * side, 1.0 - 0.62 * pane, fine(6.4, px));
		colour *= 0.95 + 0.1 * noise2(vWorld.xz * 0.05);
	} else if (${is("glass")}) {
		// Panes in the shade of a wall as deep as it is.
		float bars = max(lineAt(along, 1.15, 0.1, px), lineAt(vWorld.y, 1.5, 0.09, px));
		colour = mix(vec3(0.2, 0.21, 0.22), vec3(0.62, 0.6, 0.55), bars);
		mirror = 0.3 * (1.0 - bars);
		gloss = 0.25;
	} else if (${is("pool")}) {
		float t = uClock * 1.1;
		vec2 lean = vec2(noise2(vWorld.xz * 1.6 + t) - 0.5, noise2(vWorld.xz * 1.6 - t + 9.0) - 0.5) * 0.3 * fine(0.7, px);
		n = normalize(vec3(lean.x, 1.0, lean.y));
		colour = vec3(0.24, 0.3, 0.31);
		mirror = 0.1 + 0.6 * pow(1.0 - max(dot(n, view), 0.0), 3.0);
	} else if (${is("gold")}) {
		colour *= 0.9 + 0.2 * noise2(vWorld.xz * 0.4 + vWorld.y * 0.3);
		gloss = 0.55;
		mirror = 0.1;
	} else if (${is("roof")}) {
		// Iron and glass: ribs with panes between them, some of them sooty.
		float ribs = max(lineAt(vAt.x, 7.6, 0.5, px), max(0.55 * lineAt(vAt.x, 1.27, 0.12, px), 0.7 * lineAt(vAt.y, 3.0, 0.16, px)));
		vec2 pane = floor(vec2(vAt.x / 1.27, vAt.y / 3.0));
		colour *= 0.82 + 0.26 * mix(0.5, hash(vec3(pane, 2.0)), fine(1.3, px));
		colour = mix(colour, vec3(0.74, 0.72, 0.67), 0.75 * ribs);
		mirror = 0.12 * (1.0 - ribs);
		gloss = 0.2;
	} else if (${is("slate")}) {
		float across = vOwn.z > 0.0 ? (atan(vAt.z, vAt.x) / 6.2831853) * vOwn.z * 3.0 : vAt.x;
		colour *= 0.94 + 0.1 * noise2(vWorld.xz * 0.3);
		colour *= 1.0 - 0.18 * lineAt(across, 3.0, 0.3, px * (vOwn.z > 0.0 ? 1.4 : 1.0));
	} else if (${is("grass")}) {
		colour *= 0.82 + 0.3 * fbm2(vWorld.xz * 0.5) + 0.12 * (noise2(vWorld.xz * 6.0) - 0.5) * fine(0.2, px);
	} else if (${is("leaf")}) {
		colour *= 0.7 + 0.55 * noise2(vWorld.xz * 0.9 + vWorld.y * 0.7) + 0.2 * (noise2(vWorld.xz * 4.0 + vWorld.y * 3.0) - 0.5) * fine(0.3, px);
		open *= 0.62 + 0.38 * smoothstep(-0.6, 0.7, n.y);
	} else if (${is("ground")}) {
		// Gravel, walked grey; slabs on the terrace; and grass wherever nobody goes.
		float worn = fbm2(vWorld.xz * 0.11);
		colour *= 0.9 + 0.16 * worn + 0.1 * (noise2(vWorld.xz * 7.0) - 0.5) * fine(0.15, px);
		float terrace = smoothstep(47.5, 46.8, length(vWorld.xz + vec2(0.0, 44.6))) * step(-44.6, vWorld.z) + step(-0.5, vWorld.z) * step(vWorld.z, 28.0) * step(abs(vWorld.x), 48.0);
		vec2 slab = vWorld.xz / vec2(1.7, 1.15);
		slab.x += 0.5 * mod(floor(slab.y), 2.0);
		float joints = max(lineAt(slab.x, 1.0, 0.014, px * 0.7), lineAt(slab.y, 1.0, 0.018, px * 0.8));
		vec3 laid = vec3(0.64, 0.61, 0.55) * (0.88 + 0.16 * hash(vec3(floor(slab), 5.0)) + 0.1 * (fbm2(vWorld.xz * 2.3) - 0.5));
		colour = mix(colour, laid * (1.0 - 0.45 * joints), clamp(terrace, 0.0, 1.0));
		float wild = max(max(max(smoothstep(332.0, 352.0, vWorld.x), smoothstep(-264.0, -284.0, vWorld.x)), smoothstep(-745.0, -775.0, vWorld.z)), smoothstep(-128.0, -142.0, vWorld.x) * smoothstep(-60.0, -40.0, vWorld.z));
		wild *= smoothstep(0.36, 0.5, fbm2(vWorld.xz * 0.021 + 4.0) + 0.16);
		colour = mix(colour, vec3(0.33, 0.335, 0.235) * (0.8 + 0.4 * worn), wild);
		// (The streets of the city beyond the fence.)
		float street = max(lineAt(vWorld.z + 905.0, 100.0, 13.0, px), lineAt(vWorld.x, 200.0, 11.0, px)) * step(vWorld.z, -860.0);
		colour = mix(colour, vec3(0.52, 0.49, 0.43), 0.8 * street);
	} else if (${is("spray")}) {
		// Drops thrown up: they thin out as they rise, and what is between them is seen through.
		float up = vAt.y / vOwn.w;
		float drops = noise2(vec2(atan(vNormal.x, vNormal.z) * 4.0, vAt.y * 1.3 - uClock * 9.0)) * 0.6 + 0.4 * noise2(vec2(atan(vNormal.x, vNormal.z) * 9.0, vAt.y * 3.1 - uClock * 13.0));
		if (drops < 0.3 + 0.36 * up) discard;
		n = normalize(mix(n, vec3(0.0, 1.0, 0.0), 0.6));
	}
	if (${is("plain", "cloth")}) colour *= open;
	float shade = max(shadowAt(vWorld, n), shadowAtWide(vWorld, n));
	// At its foot, and right under what stands out over it, a wall sees less of the sky.
	float foot = ${is("ground", "grass", "leaf", "spray")} ? 0.0 : (1.0 - smoothstep(0.0, 2.6, vWorld.y)) * side;
	float hidden = clamp(open, 0.0, 1.0) * (1.0 - 0.2 * foot) * (n.y < -0.5 ? 0.72 : 1.0);
	vec3 thrown = uSunColour * uSunStrength * max(uSunDir.y, 0.0) * vec3(0.24, 0.225, 0.19) * (0.5 - 0.5 * n.y);
	vec3 fall = litWith(n, shade) * mix(0.55, 1.0, hidden) + thrown * hidden;
	if (${is("cloth", "leaf")}) fall += 0.25 * uSunColour * uSunStrength * max(dot(-n, uSunDir), 0.0) * (1.0 - shade * uShadowStrength);
	if (uLamps > 0.001) {
		// The strings of lamps along the cornices, and the posts below, shine on what is about them.
		float near = exp(-abs(vWorld.y - 17.6) * 0.2) + 0.8 * exp(-max(vWorld.y, 0.0) * 0.22) + 0.42 * exp(-abs(vWorld.y - 40.0) * 0.06);
		float court = smoothstep(640.0, 420.0, length(vWorld.xz - vec2(20.0, -300.0)));
		vec3 warm = vec3(1.0, 0.72, 0.4) * uLamps * court;
		fall += warm * (0.05 + 0.46 * near * (${is("gold")} ? 0.35 : 1.0) * (${is("ground", "grass")} ? 0.5 : 1.0));
		if (${is("glass")}) colour += vec3(0.85, 0.52, 0.22) * uLamps * court * 0.75;
	}
	vec3 seen = colour * fall;
	vec3 back = reflect(-view, n);
	seen = mix(seen, skyAt(vec3(back.x, abs(back.y), back.z)), mirror * (0.35 + 0.65 * pow(1.0 - max(dot(n, view), 0.0), 2.0)));
	seen += gloss * uSunColour * uSunStrength * pow(max(dot(n, normalize(uSunDir + view)), 0.0), 36.0) * (1.0 - shade * uShadowStrength) * mix(vec3(1.0), vTint, 0.6);
	gl_FragColor = vec4(fogged(seen, dist, view), 1.0);
}
`;
export const paint = (shared: Shared) =>
	new ShaderMaterial({
		uniforms: shared,
		vertexShader,
		fragmentShader,
		side: DoubleSide,
	});

/** So many metres across a lamp's light is, and no smaller than so many pixels. */
const GLOW = { across: 0.8, least: 2.7 } as const;
/** All lamps, each a place and how large it is; one after the other they come on, from the Administration Building outwards. */
export function lampsOf(
	places: readonly number[],
	shared: Shared,
	from: readonly [number, number],
) {
	const shape = new BufferGeometry();
	const data = Float32Array.from(places);
	const many = data.length / 4;
	const [at, own] = [new Float32Array(many * 3), new Float32Array(many * 2)];
	for (let i = 0; i < many; i++) {
		const [x, y, z, large] = data.subarray(i * 4, i * 4 + 4) as unknown as [
			number,
			number,
			number,
			number,
		];
		at.set([x, y, z], i * 3);
		own.set(
			[
				large,
				Math.min(0.72, Math.hypot(x - from[0], z - from[1]) / 900) +
					0.1 * Math.abs(Math.sin(i * 12.9)),
			],
			i * 2,
		);
	}
	shape.setAttribute("position", new BufferAttribute(at, 3));
	shape.setAttribute("aOwn", new BufferAttribute(own, 2));
	const points = new Points(
		shape,
		new ShaderMaterial({
			uniforms: shared,
			transparent: true,
			depthWrite: false,
			blending: AdditiveBlending,
			premultipliedAlpha: true,
			vertexShader: /* glsl */ `
uniform float uLamps;
uniform float uHigh;
attribute vec2 aOwn;
varying float vLit;
void main() {
	vec4 seen = modelViewMatrix * vec4(position, 1.0);
	float far = max(length(seen.xyz), 0.1);
	// (A little nearer than the wall that it hangs on.)
	seen.xyz *= 1.0 - min(0.4 / far, 0.2) - 0.0012;
	gl_Position = projectionMatrix * seen;
	float size = uHigh * 0.5 * projectionMatrix[1][1] * ${GLOW.across} * aOwn.x / far;
	float least = ${GLOW.least} * uHigh / 1080.0 * (0.6 + 0.4 * aOwn.x);
	gl_PointSize = clamp(max(size, least), 1.0, 90.0);
	// What is smaller than that gives no more light than it has.
	vLit = smoothstep(0.0, 0.18, uLamps - aOwn.y) * mix(1.0, min(1.0, size / least), 0.5) * exp(-far * 0.0007);
	if (vLit <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`,
			fragmentShader: /* glsl */ `
varying float vLit;
void main() {
	float off = length(gl_PointCoord - 0.5) * 2.0;
	float core = smoothstep(0.42, 0.12, off);
	float halo = pow(max(1.0 - off, 0.0), 2.2);
	gl_FragColor = vec4((vec3(1.0, 0.9, 0.7) * core * 1.5 + vec3(1.0, 0.62, 0.28) * halo * 0.7) * vLit, 0.0);
}`,
		}),
	);
	points.frustumCulled = false;
	points.renderOrder = 30;
	return points;
}
