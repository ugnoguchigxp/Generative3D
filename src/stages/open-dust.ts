/**
 * Dust in the air over a street of dry earth: thin sheets of it across the street, one behind the other, that the sun shines
 * through where no house stands in its way. The lower the sun, the more one sees of it.
 */
import {
	BufferAttribute,
	BufferGeometry,
	Mesh,
	ShaderMaterial,
	Vector4,
} from "three";
import type { Atmosphere } from "../parts/climate/atmosphere";
import { lighting, type Shared } from "./open-light";

/** Metres between two sheets, and how high they reach. */
const [APART, HIGH] = [4.5, 7.5] as const;

/** `half`: from the middle of the street to its houses; `from` and `to`: along z. */
export function createDust(
	shared: Shared,
	{ half, from, to }: { half: number; from: number; to: number },
) {
	const uMuch = { value: 0 };
	const many = Math.floor((from - to) / APART);
	const position = new Float32Array(many * 12);
	const index: number[] = [];
	for (let k = 0; k < many; k++) {
		// (The furthest first: each lies over those behind it.)
		const z = to + k * APART;
		position.set(
			[-half, 0, z, half, 0, z, half, HIGH, z, -half, HIGH, z],
			k * 12,
		);
		const v = k * 4;
		index.push(v, v + 1, v + 2, v, v + 2, v + 3);
	}
	const geometry = new BufferGeometry();
	geometry.setAttribute("position", new BufferAttribute(position, 3));
	geometry.setIndex(index);
	const mesh = new Mesh(
		geometry,
		new ShaderMaterial({
			uniforms: {
				...shared,
				uMuch,
				uStreet: { value: new Vector4(half, HIGH, from, to) },
			},
			transparent: true,
			depthWrite: false,
			vertexShader: /* glsl */ `
varying vec3 vWorld;
void main() {
	vWorld = position;
	gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}`,
			fragmentShader: /* glsl */ `
${lighting}
uniform float uMuch;
uniform vec4 uStreet;
varying vec3 vWorld;
void main() {
	vec3 toEye = cameraPosition - vWorld;
	float dist = length(toEye);
	vec3 view = toEye / dist;
	// It drifts, thicker here and there, and thins out upwards and towards the houses.
	vec2 p = vec2(vWorld.x * 0.21 + vWorld.z * 0.37 + uClock * 0.05, vWorld.y * 0.42 - uClock * 0.012);
	float thick = smoothstep(0.2, 0.8, fbm2(p)) * exp(-0.34 * vWorld.y) * smoothstep(uStreet.y, 0.5 * uStreet.y, vWorld.y);
	thick *= smoothstep(uStreet.x, uStreet.x - 3.0, abs(vWorld.x));
	// (None right before the eye, and none where one looks along a sheet.)
	thick *= smoothstep(5.0, 13.0, dist) * smoothstep(0.15, 0.5, abs(view.z));
	vec3 on = onShadowMap(vWorld);
	vec3 in_ = step(vec3(0.0), on) * step(on, vec3(1.0));
	float open = mix(1.0, texture(uShadowMap, on), in_.x * in_.y * in_.z);
	// Seen against the sun it shines.
	float ahead = max(dot(-view, uSunDir), 0.0);
	vec3 light = uSkyAmbient * 0.55 + uSunColour * uSunStrength * open * (0.5 + 1.1 * pow(ahead, 5.0));
	gl_FragColor = vec4(vec3(0.72, 0.6, 0.46) * light, uMuch * thick * (0.16 + 0.84 * open));
}`,
		}),
	);
	mesh.frustumCulled = false;
	return {
		mesh,
		/** Rain and snow lay it; at night one hardly sees it. */
		light({ sun, night, wet, cover }: Atmosphere) {
			const low = 1 - Math.min(1, Math.max(0, (sun[1] - 0.35) / 0.3));
			uMuch.value =
				(0.03 + 0.055 * low) * (1 - wet) * (1 - cover) * (night < 1 ? 1 : 0.3);
			mesh.visible = uMuch.value > 0.005;
		},
		dispose() {
			mesh.geometry.dispose();
			mesh.material.dispose();
		},
	};
}
