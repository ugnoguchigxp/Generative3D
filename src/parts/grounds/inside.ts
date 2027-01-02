/** The rooms behind the windows of ../../algorithms/house: what one sees of them from the street, by day and with their lamps lit. */
import { masonryGlsl } from "../masonry/glsl";
import { stuffs } from "../../algorithms/house/stuffs";
import { skin } from "./built";
import { lampsGlsl } from "./lamps";

/**
 * `light`: as in ./built.ts, whose vertex shader goes with it. Of a corner in a room `open` says two things: from 128 up its
 * lamp is lit when it gets dark; and the 127 steps of either half are how much of the daylight gets there.
 */
export const insideFragment = (light: string) => /* glsl */ `
${light}
${masonryGlsl}
${lampsGlsl}
varying vec3 vWorld;
varying vec3 vNormal;
varying vec2 vGrain;
varying vec3 vTint;
varying float vOpen;
flat varying vec2 vStuff;
${skin}
void main() {
	int stuff = int(vStuff.x);
	vec3 flat_ = normalize(vNormal);
	vec3 toEye = cameraPosition - vWorld;
	float dist = length(toEye);
	vec3 view = toEye / dist;
	vec2 spread = fwidth(vGrain);
	float px = max(max(spread.x, spread.y), 1e-4);
	Skin s = skinOf(stuff, vGrain, vTint, vStuff.y, px, view, flat_);
	vec3 n = reliefNormal(flat_, dFdx(vWorld), dFdy(vWorld), dFdx(s.relief), dFdy(s.relief), 1.0);
	float home = step(0.501, vOpen);
	float near_ = clamp(vOpen * 2.008 - home, 0.0, 1.0);
	// The sun gets in where nothing of the house is before it: as far as anybody knows, nowhere beyond its shadows.
	vec3 on = onShadowMap(vWorld);
	float shade = shadowAt(vWorld, flat_);
	vec3 in_ = step(vec3(0.0), on) * step(on, vec3(1.0));
	float sun = in_.x * in_.y * in_.z * (1.0 - shade) * smoothstep(0.1, 0.5, uShadowStrength);
	vec3 fall = (uSkyAmbient * 0.7 + uGroundAmbient * 0.3 + uSunColour * uSunStrength * max(uSunDir.y, 0.0) * vec3(0.8, 0.71, 0.58)) * near_ * (0.8 + 0.2 * n.y);
	fall += uSunColour * uSunStrength * sunFacing(n) * sun;
	// A lamp hangs under the ceiling in the middle of it: what looks up or out to the street has most of that.
	float lit = home * clamp(uLampColour.r, 0.0, 1.0);
	fall += lit * vec3(1.12, 0.77, 0.43) * (0.34 + 0.62 * near_) * (0.72 + 0.28 * n.y + 0.12 * abs(n.x));
	vec3 seen = s.colour * fall + s.own;
	if (stuff == ${stuffs.indexOf("glass")} && vStuff.y == 2.0) {
		// A mirror: in it is the wall that one looks out of, with the street in its door and its windows; and the lamp.
		vec3 back = reflect(-view, flat_);
		// (It leans forward, as those behind a bar do: what one sees in it lies lower.)
		vec2 there = vGrain + vec2(dot(back, cross(vec3(0.0, 1.0, 0.0), flat_)), back.y) / max(dot(back, flat_), 0.2) * 3.2 - vec2(0.0, 0.8);
		vec2 off = abs(vec2(abs(there.x) - 2.6, there.y - 1.75)) - vec2(0.75, 0.85);
		vec2 door = abs(vec2(there.x, there.y - 1.2)) - vec2(0.62, 1.25);
		float open_ = max(smoothstep(0.05, -0.05, max(off.x, off.y)), smoothstep(0.05, -0.05, max(door.x, door.y)));
		vec3 street = mix(uSkyAmbient * 0.42, uSkyAmbient * 0.8, smoothstep(1.4, 2.6, there.y)) + uSunColour * uSunStrength * max(uSunDir.y, 0.0) * 0.42;
		vec3 wall = vec3(0.33, 0.25, 0.18) * (0.85 + 0.3 * noise2(vec2(there.x * 0.7, there.y * 9.0))) * (fall + lit * vec3(0.5, 0.34, 0.19));
		seen = mix(wall, street, open_);
		seen += lit * vec3(1.0, 0.72, 0.4) * exp(-9.0 * dot(there - vec2(0.6, 2.5), there - vec2(0.6, 2.5)));
		// Its silver has gone a little brown towards the edge.
		seen *= vec3(0.9, 0.86, 0.78) * (0.82 + 0.18 * noise2(vGrain * 6.0));
	}
	gl_FragColor = vec4(fogged(seen, dist, view), 1.0);
}
`;
