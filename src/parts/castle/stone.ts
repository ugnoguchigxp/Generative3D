/** The stone, roofs and timber of a castle: the shared skins (../grounds/built.ts), and walls of larger stones that have stood in the rain. */
import { BackSide, ShaderMaterial, type IUniform } from "three";
import { type HouseStuff, stuffs } from "../../algorithms/house/stuffs";
import { mapped, noiseMapGlsl } from "../climate/noise-map";
import { builtVertex, skin } from "../grounds/built";
import { masonryGlsl } from "../masonry/glsl";
import { castleLight } from "./light-glsl";

const is = (...names: HouseStuff[]) =>
	names.map((name) => `stuff == ${stuffs.indexOf(name)}`).join(" || ");

/** Castle walls are of greater stones than houses are, and one is told from the next a good way off. */
const walls = /* glsl */ `
uniform float uMoss;
uniform float uRain;
Skin wallOf(int stuff, vec2 g, vec3 tint, float seed, float px) {
	vec2 q = g + seed * vec2(1.7, 0.31);
	// They were built over many years: from one summer to the next the courses change, and so does the stone.
	float year = floor(q.y / 2.3 + 0.7 * (fbm2(q * 0.09 + seed) - 0.5));
	float batch = hash(vec3(year, floor(seed), 5.0));
	Masonry m;
	float own;
	vec3 far = tint * (0.965 + 0.07 * batch);
	if (${is("ashlar")}) {
		vec2 size = vec2(0.78, 0.36) * (0.9 + 0.3 * batch);
		Block b = coursed(q, size, 0.013, px);
		own = b.own;
		float told = distinct(size.y * 1.9, px);
		vec3 c = tint * (granite(own, q + own * 23.0, px) / GRANITE);
		c = mix(c, tint * dot(c, vec3(0.333)) / dot(tint, vec3(0.333)), 0.6) * (0.86 + 0.28 * hash(vec3(own * 71.0, 3.0, 5.0)));
		float dressed = distinct(0.03, px) > 0.0 ? fbm2(q * 11.0 + own * 20.0) * 0.006 : 0.0;
		m = Masonry(mix(far * 0.985, c, told), b.joint, b.inside * (0.009 + dressed));
	} else if (${is("rubble")}) {
		vec2 size = vec2(0.46, 0.25) * (0.85 + 0.4 * batch);
		vec2 bent = q + (vec2(noise2(q * 1.9), noise2(q * 1.9 + 40.0)) - 0.5) * 0.05;
		Block b = coursed(bent, size, 0.03, px);
		own = b.own;
		float told = distinct(size.y * 1.9, px);
		vec3 c = tint * (granite(own, q + own * 23.0, px) / GRANITE);
		c = mix(c, tint * dot(c, vec3(0.333)) / dot(tint, vec3(0.333)), 0.35) * (0.84 + 0.31 * hash(vec3(own * 57.0, 4.0, 3.0)));
		float lumps = distinct(0.16, px) > 0.0 ? fbm2(q * 6.0 + own * 9.0) * 0.014 : 0.0;
		m = Masonry(mix(far * 0.96, c, told), b.joint, b.inside * (0.008 + lumps));
	} else {
		Block b = coursed(q, vec2(0.29, 0.088), 0.013, px);
		own = b.own;
		// (Burnt darker or paler, and here and there black at its end.)
		vec3 c = tint * (0.8 + 0.4 * own) * mix(1.0, 0.62, step(0.93, own));
		m = Masonry(mix(far, c, distinct(0.17, px)), b.joint, b.inside * 0.005);
	}
	vec3 mortar = mix(MORTAR, tint, 0.5) * (${is("brick")} ? 1.18 : 0.74);
	m.colour = mix(m.colour, mortar, m.joint * 0.72);
	// (Where a joint is narrower than what is drawn, its edges would flicker.)
	m.relief *= 1.0 - smoothstep(0.012, 0.045, px);
	return Skin(m.colour, m.relief, 0.0, vec3(0.0), 1.0);
}
/** Square holes that the scaffold's beams were let into, row over row: nobody has filled them. */
float holesAt(vec2 g, float px, float seed) {
	vec2 pitch = vec2(2.9, 1.55);
	vec2 cell = floor(g / pitch);
	vec2 off = abs(fract(g / pitch) - 0.5) * pitch;
	float there = step(0.42, hash(vec3(cell, seed)));
	float wide = 0.062;
	return there * smoothstep(wide + 0.6 * px, wide - 0.6 * px - 0.004, max(off.x, off.y)) * min(1.0, 0.09 / px);
}
`;

const fragment = /* glsl */ `
${castleLight}
${noiseMapGlsl}
varying vec3 vWorld;
varying vec3 vNormal;
varying vec2 vGrain;
varying vec3 vTint;
varying float vOpen;
flat varying vec2 vStuff;
${mapped(`${masonryGlsl}
${skin}
${walls}
void main() {
	int stuff = int(vStuff.x);
	vec3 flat_ = normalize(vNormal);
	vec3 toEye = cameraPosition - vWorld;
	float dist = length(toEye);
	vec3 view = toEye / dist;
	vec2 spread = fwidth(vGrain);
	float px = max(max(spread.x, spread.y), 1e-4);
	bool wall = ${is("ashlar", "rubble", "brick")};
	Skin s;
	if (wall) s = wallOf(stuff, vGrain, vTint, vStuff.y, px);
	else s = skinOf(stuff, vGrain, vTint, vStuff.y, px, view, flat_);
	float upright = 1.0 - abs(flat_.y);
	float broad = fbm2(vGrain * 0.21 + vStuff.y);
	float spot = fbm2(vGrain * 1.7 + vStuff.y);
	float above = vWorld.y - groundAt(vWorld.xz);
	if (wall || ${is("plaster")}) {
		// Black drawn down by hundreds of years of rain, from what stands out and from the battlements.
		float run = noise2(vec2(vGrain.x * 1.9, vGrain.y * 0.09)) * 0.6 + noise2(vec2(vGrain.x * 5.7, vGrain.y * 0.21)) * 0.4;
		s.colour *= 1.0 + 0.3 * (broad - 0.5) - 0.26 * uRain * upright * smoothstep(0.52, 0.86, run);
		s.colour *= mix(vec3(1.05, 1.0, 0.94), vec3(0.95, 0.985, 0.96), spot);
		if (wall && upright > 0.8 && above > 3.4) {
			float hole = holesAt(vGrain, px, vStuff.y);
			s.colour *= 1.0 - 0.72 * hole;
			s.relief -= 0.03 * hole * distinct(0.2, px);
		}
		float green = smoothstep(0.66 - 0.3 * uMoss, 0.9 - 0.24 * uMoss, 0.6 * spot + 0.4 * broad + 0.24 * max(0.0, flat_.y)) * uMoss;
		s.colour = mix(s.colour, vec3(0.33, 0.345, 0.235) * (0.7 + 0.6 * spot), 0.62 * green);
	} else if (${is("slate", "flat-tile", "clay", "shingle")}) {
		s.colour *= 0.84 + 0.32 * broad;
		s.colour = mix(s.colour, vec3(0.34, 0.36, 0.235) * (0.7 + 0.6 * spot), 0.6 * uMoss * smoothstep(0.55, 0.8, spot));
	}
	// Splashed and damp at its foot, wherever the land lies.
	float foot = smoothstep(1.5, 0.0, above + 1.1 * (spot - 0.5)) * upright;
	s.colour *= mix(vec3(1.0), vec3(0.7, 0.71, 0.62), 0.75 * foot);
	float wash = smoothstep(0.9, 0.1, vWorld.y - uLand.z + 0.5 * (spot - 0.5));
	s.colour *= mix(vec3(1.0), vec3(0.52, 0.56, 0.5), wash * upright);
	vec3 n = reliefNormal(flat_, dFdx(vWorld), dFdy(vWorld), dFdx(s.relief), dFdy(s.relief), wall ? 0.75 : 1.0);
	float shade = shadowAt(vWorld, flat_);
	vec3 fall = (litWith(n, shade) + thrownUp(flat_)) * mix(0.36, 1.0, vOpen) + lampsOn(vWorld, n);
	vec3 seen = weathered(s.colour * fall, flat_, view, fall, s.lies * vOpen);
	if (s.gloss > 0.0) seen += uSunColour * uSunStrength * pow(max(dot(n, normalize(uSunDir + view)), 0.0), 60.0) * s.gloss * (1.0 - shade * uWideStrength);
	seen += s.own;
	gl_FragColor = vec4(fogged(seen, dist, view), 1.0);
}`)}
`;

const casting = /* glsl */ `
void main() {
	vec4 at = vec4(position, 1.0);
	#ifdef USE_INSTANCING
	at = instanceMatrix * at;
	#endif
	gl_Position = projectionMatrix * modelViewMatrix * at;
}
`;

export const createStone = (uniforms: Record<string, IUniform>) => ({
	seen: new ShaderMaterial({
		uniforms,
		vertexShader: builtVertex,
		fragmentShader: fragment,
	}),
	/** What casts its shadows: the side that is turned from the sun, so that no face shades itself. */
	cast: new ShaderMaterial({
		vertexShader: casting,
		fragmentShader: "void main() { gl_FragColor = vec4(1.0); }",
		side: BackSide,
	}),
});
export type Stone = ReturnType<typeof createStone>;
