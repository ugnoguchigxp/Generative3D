/** The land and the runway before a cockpit's windows (./plan.ts), on a shell round all of it: what is within hides the rest. */
import {
	BackSide,
	BufferGeometry,
	Float32BufferAttribute,
	Group,
	Matrix3,
	Matrix4,
	Mesh,
	MeshBasicMaterial,
	ShaderMaterial,
	SphereGeometry,
	Vector3,
} from "three";
import { mended, understood } from "../../algorithms/values";
import { landBelowGlsl } from "../../parts/airfield/glsl";
import { atmosphere, inputsOf } from "../../parts/climate/atmosphere";
import { landLight } from "../../parts/climate/glsl";
import type { PropDrawn } from "../../player/drawn";
import { flownAt } from "./flown";
import { asks } from "./plan";

/** (Of the date only the moon and what grows hang on it.) */
const DAY = new Date(Date.UTC(2026, 3, 12, 3));
/** An evening's sun stands so low, beyond the runway and to its right. */
const SUN = { elevation: 6, way: [-0.62, 0.78] } as const;
/** So bright it is out there to whoever's eyes are used to what is in here. */
const EXPOSURE = { day: 0.95, night: 1.5 };
/** Metres to the shell: past all that is built. */
const FAR = 60;

const vertex = /* glsl */ `
varying vec3 vWay;
void main() {
	vec4 world = modelMatrix * vec4(position, 1.0);
	vWay = world.xyz - cameraPosition;
	gl_Position = projectionMatrix * viewMatrix * world;
}
`;
const fragment = /* glsl */ `
varying vec3 vWay;
uniform vec3 uSunDir;
uniform vec3 uSunColour;
uniform float uSunStrength;
uniform vec3 uSkyAmbient;
uniform vec3 uGroundAmbient;
uniform float uShadowStrength;
uniform vec3 uHorizon;
uniform vec3 uSkyTop;
uniform float uExposure;
uniform float uDot;
/** Where the eyes of whoever flies are, and how the aeroplane is turned. */
uniform vec3 uFrom;
uniform mat3 uTurned;
${landLight}
${landBelowGlsl}
void main() {
	vec3 d = uTurned * normalize(vWay);
	float near = max(dot(d, uSunDir), 0.0);
	vec3 low = uHorizon * mix(vec3(1.0), LOW_SUN, dusk());
	vec3 sky = mix(low * 0.96, uSkyTop, smoothstep(-0.01, 0.42, d.y));
	sky += uSunColour * uSunStrength * (0.14 * pow(near, 12.0) + 0.25 * pow(near, 200.0));
	float rows = landNoise(d.xz / max(d.y + 0.06, 0.03) * vec2(0.5, 1.7));
	sky = mix(sky, low * 1.04, 0.35 * smoothstep(0.55, 0.9, rows) * smoothstep(0.02, 0.2, d.y));
	float edge = hillsAt(d);
	vec3 colour = mix(landBelow(uFrom, d, 0.0, 1.0), sky, smoothstep(edge - uDot, edge + uDot, d.y));
	colour += fieldLights(uFrom, d) * uHorizon * 1.7;
	colour *= uExposure;
	colour /= 1.0 + 0.45 * dot(colour, vec3(0.2126, 0.7152, 0.0722));
	gl_FragColor = vec4(pow(max(colour, vec3(0.0)), vec3(1.0 / 2.2)), 1.0);
}
`;

export function createLanding(
	asked: Readonly<Record<string, unknown>> = {},
): PropDrawn {
	const { high, gust, time } = understood(asks, mended(asks, asked));
	const inputs = inputsOf(DAY, { time, season: "spring", weather: "clear" });
	if (time === "evening") inputs.elevation = SUN.elevation;
	const air = atmosphere(inputs);
	const evening = time === "evening";
	const up = evening ? Math.sin((SUN.elevation * Math.PI) / 180) : air.sun[1];
	const flat = Math.hypot(...SUN.way);
	const level = Math.sqrt(1 - up * up);
	const uniforms = {
		uSunDir: {
			value: evening
				? new Vector3(
						(SUN.way[0] / flat) * level,
						up,
						(SUN.way[1] / flat) * level,
					)
				: new Vector3(...air.sun),
		},
		uSunColour: { value: new Vector3(...air.sunColour) },
		uSunStrength: { value: air.sunStrength },
		uSkyAmbient: {
			value: new Vector3(...air.skyAmbient).multiplyScalar(evening ? 1.6 : 1),
		},
		uGroundAmbient: { value: new Vector3(...air.groundAmbient) },
		uShadowStrength: { value: 0 },
		uHorizon: { value: new Vector3(...air.horizon) },
		uSkyTop: { value: new Vector3(...air.skyTop) },
		uExposure: {
			value: EXPOSURE.day + (EXPOSURE.night - EXPOSURE.day) * air.night,
		},
		uDot: { value: 0.0007 },
		uNight: { value: air.night },
		uFrom: { value: new Vector3() },
		uTurned: { value: new Matrix3() },
	};
	const shell = new Mesh(
		new SphereGeometry(FAR, 24, 16),
		new ShaderMaterial({
			uniforms,
			vertexShader: vertex,
			fragmentShader: fragment,
			side: BackSide,
			depthWrite: false,
		}),
	);
	shell.frustumCulled = false;
	// (One of its parts throws a shadow, too small to be seen: or the whole shell would, on all that is in it.)
	const speck = new Mesh(
		new BufferGeometry().setAttribute(
			"position",
			new Float32BufferAttribute([0, 0, 0, 0.001, 0, 0, 0, 0.001, 0], 3),
		),
		new MeshBasicMaterial(),
	);
	speck.castShadow = true;
	const object = new Group();
	object.matrixAutoUpdate = false;
	object.add(shell, speck);
	const turned = new Matrix4();
	const set = (seconds: number) => {
		const { at, leans, nose } = flownAt(seconds, { high, gust });
		uniforms.uFrom.value.set(...at);
		turned.makeRotationX(-nose).multiply(new Matrix4().makeRotationZ(leans));
		uniforms.uTurned.value.setFromMatrix4(turned);
	};
	set(-Infinity);
	return {
		object,
		grips: {},
		lies: 0.01,
		floats: 0,
		runs: set,
		bulks: () => [],
		dispose() {
			for (const it of [shell, speck]) {
				it.geometry.dispose();
				it.material.dispose();
			}
		},
	};
}
