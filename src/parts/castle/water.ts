/** The water of a moat, a river or a lake: the shared still water (../waters), and in it the castle upside down. */
import {
	BufferAttribute,
	BufferGeometry,
	Mesh,
	ShaderMaterial,
	Vector2,
	Vector3,
	type IUniform,
	type Texture,
	type WebGLRenderer,
} from "three";
import type { Castle } from "../../algorithms/castle";
import { HALF, STEP } from "../../algorithms/castle/ground";
import type { Atmosphere } from "../climate/atmosphere";
import { tiledNoiseGlsl } from "../noise";
import { waterGlsl, waterKinds } from "../waters";
import { REPEAT } from "../waters/kinds";
import { createSceneWaters } from "../waters/three";
import { castleLight } from "./light-glsl";

const kind = waterKinds.pond;
/** Where the land's finer squares end, and how far out there is water. */
const [MIDDLE, OUT] = [420, 3600] as const;

const vertex = /* glsl */ `
attribute float aDepth;
varying vec3 vWorld;
varying float vDepth;
void main() {
	vec4 world = modelMatrix * vec4(position, 1.0);
	vWorld = world.xyz;
	vDepth = aDepth;
	gl_Position = projectionMatrix * viewMatrix * world;
}
`;
const fragment = /* glsl */ `
${castleLight}
uniform mat4 projectionMatrix;
uniform float uWaves;
uniform float uTime;
/** The eye, and the scene's middle, in metres from a corner of the noise's tile. */
uniform vec3 uCam;
uniform vec2 uOrigin;
uniform ivec2 uNoiseTile;
/** The scene's light, linear: the sun's or the moon's, the sky's and the ground's. */
uniform vec3 uWaterSun;
uniform vec3 uWaterSky;
uniform vec3 uWaterGround;
uniform sampler2D uSkyPicture;
uniform sampler2D uMirror;
uniform vec4 uMirrorAt;
varying vec3 vWorld;
varying float vDepth;
${tiledNoiseGlsl(REPEAT)}
vec3 noised(vec2 p, int m) { return noisedIn(p, m, uNoiseTile); }
float shows(float wavelength, float footprint) { return 1.0 - smoothstep(0.15, 0.35, footprint / wavelength); }
vec3 sunLight() { return uWaterSun; }
vec3 skyLight() { return uWaterSky; }
vec3 ambientOn(vec3 n) { return mix(uWaterGround, uWaterSky, n.y * 0.5 + 0.5); }
/** What it throws back: the castle and its banks out of their own picture, and where that is empty the sky. */
vec3 mirrored(vec3 r) {
	vec3 sky = skyAt(r);
	vec4 at = projectionMatrix * viewMatrix * vec4(r, 0.0);
	if (at.w > 0.01) {
		vec2 uv = at.xy / at.w * 0.5 + 0.5;
		vec2 off = max(abs(uv - 0.5) - 0.46, 0.0) / 0.035;
		sky = mix(texture2D(uSkyPicture, clamp(uv, 0.004, 0.996)).rgb, sky, clamp(max(off.x, off.y), 0.0, 1.0));
	}
	if (uMirrorAt.y > 0.0) {
		vec3 view = normalize(cameraPosition - vWorld);
		vec3 still = reflect(-view, vec3(0.0, 1.0, 0.0));
		// (Seen flat along the water a ripple draws things out up and down more than aside.)
		vec3 side = normalize(vec3(view.z, 0.0, -view.x));
		vec3 bent = r - still;
		vec2 off = clamp(vec2(-dot(bent, side) * 0.14, bent.y * 0.3), -0.05, 0.05);
		vec2 on = gl_FragCoord.xy * uMirrorAt.zw;
		on = vec2(on.x, 1.0 - on.y) + off;
		vec4 sum = vec4(0.0);
		for (int i = 0; i < 5; i++) sum += texture2D(uMirror, clamp(on + vec2(0.0006, 0.0016) * vec2(mod(float(i), 2.0) - 0.5, float(i) - 2.0), 0.002, 0.998));
		sum *= 0.2;
		sky = sky * (1.0 - min(sum.a, 1.0)) + sum.rgb;
	}
	return pow(max(sky, vec3(0.0)), vec3(2.2));
}
vec3 bedAt(vec2 p, float depth, float footprint) {
	return mix(vec3(0.15, 0.13, 0.095), vec3(0.06, 0.07, 0.04), smoothstep(-0.3, 0.3, noised(p, 307).x));
}
${waterGlsl(kind)}
void main() {
	vec2 q = vWorld.xz + uOrigin;
	vec2 dx = dFdx(q);
	vec2 dy = dFdy(q);
	vec3 toEye = cameraPosition - vWorld;
	float dist = length(toEye);
	vec3 view = toEye / dist;
	float footprint = max(abs(dx.x) + abs(dy.x), abs(dx.y) + abs(dy.y));
	float gust = gustAt(q);
	Wet w;
	w.at = q;
	w.laid = q;
	w.dx = dx;
	w.dy = dy;
	w.under = vec2(0.0);
	w.state = clamp(gust * (0.4 + uWaves), 0.0, 1.0);
	w.amount = mix(0.07, 0.5, w.state) * smoothstep(0.0, 0.8, vDepth);
	w.depth = max(vDepth, 0.02);
	float shade = shadowAt(vWorld, vec3(0.0, 1.0, 0.0)) * uWideStrength;
	vec3 colour = pow(max(waterLit(w, view, dist, footprint, uGlint * (1.0 - shade)), vec3(0.0)), vec3(1.0 / 2.2));
	// (Of flames one sees the glitter alone.)
	vec3 way;
	vec3 flame = lampsAt(vWorld, way);
	if (dot(flame, flame) > 0.0) {
		vec3 n = normalize(vec3((noise2(q * 3.1 + uTime * 0.7) - 0.5) * 0.24, 1.0, (noise2(q * 2.3 - uTime * 0.6) - 0.5) * 0.24));
		colour += flame * pow(max(dot(n, normalize(way + view)), 0.0), 60.0) * 1.2;
	}
	gl_FragColor = vec4(fogged(colour, dist, view), 1.0);
}
`;

/** Squares of water between so far in and so far out, wherever the ground lies low enough. */
function pool(
	c: Castle,
	pieces: readonly (readonly [number, number, number])[],
) {
	const [position, depth, index]: [number[], number[], number[]] = [[], [], []];
	for (const [from, to, step] of pieces) {
		const many = Math.round((2 * to) / step);
		const ids = new Map<number, number>();
		const corner = (i: number, j: number) => {
			const key = j * (many + 1) + i;
			let own = ids.get(key);
			if (own === undefined) {
				ids.set(key, (own = depth.length));
				const [x, z] = [i * step - to, j * step - to];
				position.push(x, c.water, z);
				depth.push(c.water - c.ground(x, z));
			}
			return own;
		};
		for (let j = 0; j < many; j++)
			for (let i = 0; i < many; i++) {
				const [x, z] = [(i + 0.5) * step - to, (j + 0.5) * step - to];
				if (Math.max(Math.abs(x), Math.abs(z)) < from) continue;
				const under = [0, 1].some((a) =>
					[0, 1].some(
						(b) =>
							c.ground((i + a) * step - to, (j + b) * step - to) <
							c.water + step * 0.05,
					),
				);
				if (!under) continue;
				const [k, l, m, n] = [
					corner(i, j),
					corner(i + 1, j),
					corner(i, j + 1),
					corner(i + 1, j + 1),
				];
				index.push(k, m, l, l, m, n);
			}
	}
	const geometry = new BufferGeometry();
	geometry.setAttribute(
		"position",
		new BufferAttribute(new Float32Array(position), 3),
	);
	geometry.setAttribute(
		"aDepth",
		new BufferAttribute(new Float32Array(depth), 1),
	);
	geometry.setIndex(index);
	return geometry;
}
const linear = (c: readonly number[]) =>
	c.map((v) => Math.max(0, v) ** 2.2) as [number, number, number];

/** `picture`: the sky as last drawn for the whole picture; `mirror`: the castle as it is seen from under the water (../floor-mirror.ts). */
export function createWater(
	renderer: WebGLRenderer,
	shared: Record<string, IUniform>,
	picture: Texture,
	mirror: Record<string, IUniform>,
) {
	const waters = createSceneWaters(renderer);
	const own = {
		uWaves: { value: 0.05 },
		uTime: { value: 0 },
		uCam: { value: new Vector3() },
		uOrigin: { value: new Vector2(REPEAT / 2, REPEAT / 2) },
		uNoiseTile: { value: new Vector2() },
		uWaterSun: { value: new Vector3() },
		uWaterSky: { value: new Vector3() },
		uWaterGround: { value: new Vector3() },
		uSkyPicture: { value: picture },
	};
	const material = new ShaderMaterial({
		uniforms: { ...shared, ...own, ...mirror, ...waters.uniforms(kind) },
		vertexShader: vertex,
		fragmentShader: fragment,
	});
	return {
		/** The water of one castle, if it has any. */
		of(c: Castle) {
			if (c.water < -50) return undefined;
			// (A moat's water does not lie under the fields beyond it.)
			const mesh = new Mesh(
				pool(
					c,
					c.values.land === "flat"
						? [[0, HALF - 14 * STEP, STEP]]
						: [
								[0, HALF, STEP],
								[HALF, MIDDLE, 7.5],
								[MIDDLE, OUT, 60],
							],
				),
				material,
			);
			mesh.frustumCulled = false;
			return mesh;
		},
		/** Before each picture with water in it: the light, and the waves `clock` seconds on. */
		update(light: Atmosphere, eye: Vector3, clock: number) {
			own.uTime.value = clock % 1e5;
			own.uCam.value.set(REPEAT / 2 + eye.x, eye.y, REPEAT / 2 + eye.z);
			const sky = linear(light.skyAmbient);
			const both = linear(
				light.skyAmbient.map(
					(v, i) => v + light.sunColour[i]! * light.sunStrength,
				),
			);
			own.uWaterSky.value.set(...sky);
			own.uWaterGround.value.set(...linear(light.groundAmbient));
			own.uWaterSun.value.set(
				both[0] - sky[0],
				both[1] - sky[1],
				both[2] - sky[2],
			);
			waters.move(kind, clock, 0);
		},
		dispose() {
			waters.dispose();
			material.dispose();
		},
	};
}
