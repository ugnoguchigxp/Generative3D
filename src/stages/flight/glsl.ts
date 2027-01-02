/** What is round an aeroplane out of doors: the sky high up, and under it a sea of clouds, or the land and a runway. */
import { landBelowGlsl } from "../../parts/airfield/glsl";
import { landLight } from "../../parts/climate/glsl";
import { outGlsl, shownGlsl } from "../room-glsl";

export const flightSky = /* glsl */ `
varying vec3 vRay;
${outGlsl}
uniform vec3 uHorizon;
uniform vec3 uSkyTop;
uniform float uShadowStrength;
uniform float uClock;
uniform highp sampler3D uNoise;
/** What is below: 0 clouds, 1 fields, 2 a runway. */
uniform float uBelow;
/** Metres from where it is to the ground, and so many of the land's to one of the stage's. */
uniform float uHigh;
uniform float uLarge;
/** Metres a second that all of it goes by. */
uniform float uSpeed;
/** How broad a dot of the picture is, a metre off. */
uniform float uDot;
${landLight}
${shownGlsl}
${landBelowGlsl}
float heaped(vec2 at, vec2 off) {
	return textureLod(uNoise, vec3(at * 0.09 + off, 0.35), 0.0).r * 0.62 + textureLod(uNoise, vec3(at * 0.27 + off * 2.6, 0.6), 0.0).r * 0.38;
}
void main() {
	vec3 d = normalize(vRay);
	vec3 low = uHorizon * mix(vec3(1.0), LOW_SUN, dusk());
	vec3 colour = mix(low * 0.96, uSkyTop, smoothstep(-0.01, 0.42, d.y));
	// The sun itself, low, and the air round it.
	float near = max(dot(d, uSunDir), 0.0);
	colour += uSunColour * uSunStrength * (0.16 * pow(near, 14.0) + 0.3 * pow(near, 220.0));
	// Thin clouds, drawn out in rows.
	vec2 over = d.xz / max(d.y + 0.05, 0.03);
	float thin = textureLod(uNoise, vec3(over * vec2(0.045, 0.16) + vec2(0.0, uClock * 0.0006), 0.2), 0.0).r;
	float veil = smoothstep(0.5, 0.78, thin) * smoothstep(0.02, 0.2, d.y) * 0.5;
	colour = mix(colour, low * 1.04 + uSunColour * uSunStrength * 0.12 * pow(near, 3.0), veil);
	if (uBelow < 0.5) {
		vec3 lit_ = litWith(normalize(vec3(0.2, 0.8, 0.5)), 0.0);
		float down = max(-d.y - 0.004, 0.0);
		vec2 at = d.xz / (down + 0.03) + vec2(0.0, uClock * uSpeed * 0.0022);
		vec2 way = normalize(uSunDir.xz + vec2(1e-3)) * 0.02;
		float heap = heaped(at, vec2(0.0));
		float raised = heap - heaped(at, way);
		vec3 white = mix(uSkyAmbient * 1.15, uSkyAmbient * 0.95 + uSunColour * uSunStrength * 0.55, clamp(0.45 + raised * 3.4, 0.0, 1.0)) * (0.62 + 0.42 * smoothstep(0.32, 0.66, heap));
		vec3 sea = mix(white, low * 0.98, exp(-down * 9.0) * 0.85);
		colour = mix(colour, sea, smoothstep(0.0, 0.012, down));
	} else {
		vec3 from = vec3(0.0, uHigh, ${"300.0"}) + cameraPosition * uLarge;
		float flown = uBelow < 1.5 ? uClock * uSpeed : 0.0;
		float on = uBelow > 1.5 ? 1.0 : 0.0;
		float edge = hillsAt(d);
		colour = mix(landBelow(from, d, flown, on), colour, smoothstep(edge - uDot, edge + uDot, d.y));
		if (on > 0.5) colour += fieldLights(from, d) * uHorizon * 1.6;
	}
	gl_FragColor = vec4(shown(colour), 1.0);
}
`;
