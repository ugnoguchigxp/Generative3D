/**
 * How the city on the rings looks near by: large stones set without mortar, wet slabs that show what stands over them, metal that
 * the sea air has touched, cloth and leaves with the sun behind them, and thin water that runs, stands and falls.
 */
import { stuffs } from "../../algorithms/house/stuffs";
import { skin } from "../grounds/built";
import { lampsGlsl } from "../grounds/lamps";
import { masonryGlsl } from "../masonry/glsl";

const no = (...names: (typeof stuffs)[number][]) =>
	names.map((name) => `stuff == ${stuffs.indexOf(name)}`).join(" || ");

/** What all of it shares: `light` has the land's light and `shadowAll(at, n)`, the shadows near by and those of the whole city. */
const shared = (light: string) => /* glsl */ `
${light}
${lampsGlsl}
/** How high the sea stands, and how much water runs. */
uniform float uSea;
/** The hill of the island: how high its foot is, how high a terrace, how many there are, and how far out all of it goes. */
uniform vec4 uHill;
/** How high the floors of the outer ring of land and of the inner one are, and how far out the inner one goes. */
uniform vec3 uRings;
/** How high the floors of the town by the sea are, and from how far out one is in it. */
uniform vec2 uPort;
/** What sunlight pale paving and water throw up again. */
vec3 thrown(vec3 n) {
	return uSunColour * uSunStrength * max(0.0, uSunDir.y) * vec3(0.33, 0.29, 0.22) * (1.0 - 0.8 * n.y);
}
/** The bright net that waves gather: on the bed under them, and thrown up on what stands beside them. */
float netted(vec2 p) {
	vec2 q = p + 0.35 * vec2(noise2(p * 1.3 + uClock * 0.21), noise2(p * 1.3 - uClock * 0.17 + 9.0));
	float a = 1.0 - abs(2.0 * noise2(q * 1.9 + uClock * vec2(0.31, 0.13)) - 1.0);
	float b = 1.0 - abs(2.0 * noise2(q * 2.3 - uClock * vec2(0.17, 0.27) + 31.0) - 1.0);
	return pow(a * b, 5.0) * 2.6;
}
vec4 finished(vec3 at, vec3 colour) {
	vec3 way = cameraPosition - at;
	float far = length(way);
	return vec4(fogged(colour, far, way / far), 1.0);
}
`;

export const stone = /* glsl */ `
/** The four ways a wall is cut: by the rest of its seed over 4. The last is all of a piece. */
Skin cutStone(vec2 g, vec3 tint, float seed, float px, vec3 n) {
	Skin s = Skin(tint, 0.0, 0.05, vec3(0.0), 1.0);
	int size = int(mod(seed, 4.0) + 0.5);
	float own = floor(seed / 4.0);
	vec2 q = g + own * vec2(3.17, 0.0);
	float dark_ = 1.0 - smoothstep(0.2, 0.42, tint.g);
	float red_ = smoothstep(0.08, 0.16, tint.r - tint.g);
	float inside = 1.0;
	float mine = fract(own * 0.618);
	if (size < 3) {
		vec2 cut_ = size == 0 ? vec2(1.35, 0.86) : size == 1 ? vec2(2.2, 1.36) : vec2(3.7, 2.3);
		Block b = coursed(q, cut_, size == 0 ? 0.008 : 0.012, px);
		mine = b.own;
		float seen = distinct(cut_.y * 0.6, px);
		s.colour *= mix(1.0, 0.85 + 0.3 * b.own, seen);
		// (Here and there one in another of the city's stones.)
		s.colour = mix(s.colour, tint * mix(vec3(1.22, 1.2, 1.14), vec3(0.72, 0.73, 0.76), step(0.5, fract(b.own * 17.0))), step(0.9, b.own) * 0.6 * seen);
		s.colour *= 1.0 - (0.62 - 0.2 * dark_) * b.joint;
		// Their edges are cut off a finger's breadth, and catch the light.
		float edge = b.inside * (1.0 - b.inside) * 4.0;
		s.colour *= 1.0 + 0.16 * edge * distinct(0.03, px) * (1.0 + dark_);
		s.relief = b.inside * 0.021 + (b.own - 0.5) * 0.008 * seen;
		inside = b.inside;
	}
	vec2 r = q + mine * vec2(37.0, 19.0);
	float broad = fbm2(r * 0.7);
	float mid = distinct(0.2, px) > 0.0 ? fbm2(r * 4.3) : 0.5;
	s.colour *= 0.87 + 0.2 * broad + 0.1 * (mid - 0.5);
	float close = distinct(0.022, px);
	if (close > 0.0) {
		// Holes where shells or gas have been, and what the chisel has left.
		// (They lie in beds, some beds have none, and no two are alike.)
		vec2 bent = r + 0.05 * vec2(noise2(r * 5.3), noise2(r * 3.1 + 7.0));
		float holes = smoothstep(0.56, 0.88, noise2(bent * mix(vec2(23.0, 97.0), vec2(83.0, 79.0), dark_)) * (0.6 + 0.6 * noise2(bent * vec2(61.0, 143.0)))) * smoothstep(0.56, 0.86, noise2(bent * vec2(0.6, 4.3) + 11.0)) * close;
		s.colour *= 1.0 - 0.16 * holes;
		s.colour *= 1.0 + (noise2(r * 130.0) - 0.5) * 0.2 * distinct(0.008, px);
		s.relief += (-0.0011 * holes + 0.004 * noise2(r * 11.0) + 0.0016 * noise2(r * vec2(9.0, 71.0))) * close;
	}
	if (red_ > 0.0) {
		float beds = noise2(vec2(r.x * 0.35 + noise2(r * 1.1), r.y * 5.7));
		s.colour = mix(s.colour, s.colour * mix(vec3(0.82, 0.77, 0.76), vec3(1.2, 1.16, 1.1), beds), red_ * 0.75 * distinct(0.12, px));
	}
	if (dark_ > 0.0) s.colour = mix(s.colour, vec3(0.36, 0.37, 0.355), 0.34 * dark_ * smoothstep(0.52, 0.8, mid * 0.6 + broad * 0.4));
	s.gloss = 0.05 + 0.13 * dark_ * inside;
	return s;
}
/** Underfoot: slabs worn hollow, with earth in their joints. */
Skin laidSlabs(vec2 g, vec3 tint, float seed, float px) {
	Skin s = Skin(tint, 0.0, 0.12, vec3(0.0), 1.0);
	bool large = seed > 127.5;
	vec2 size = large ? vec2(1.7, 1.16) : vec2(0.62, 0.42);
	Block b = coursed(g, size * 1.45, large ? 0.012 : 0.008, px);
	float seen = distinct(size.y * 0.8, px);
	s.colour *= mix(1.0, 0.8 + 0.34 * b.own, seen);
	s.colour = mix(s.colour, tint * vec3(0.7, 0.72, 0.74), step(0.86, b.own) * 0.6 * seen);
	s.colour *= 0.88 + 0.22 * fbm2(g * 0.61) - 0.13 * smoothstep(0.5, 0.75, fbm2(g * 2.1 + b.own * 9.0)) * distinct(0.3, px);
	s.colour *= 1.0 + (noise2(g * 91.0) - 0.5) * 0.16 * distinct(0.011, px);
	s.colour = mix(s.colour, vec3(0.3, 0.29, 0.235), b.joint * 0.72);
	s.relief = b.inside * (0.011 + 0.006 * noise2(g * 3.1)) + 0.0016 * noise2(g * 31.0) * distinct(0.03, px);
	return s;
}
float line_(float d, float w, float px) { return smoothstep(w + px, w - px, abs(d)); }
/** The trades' signs, drawn with a broad brush: jar, shuttle, fish, fruit, flame, shell, and the city's rings. */
float signed_(int mark, vec2 p, float px) {
	p /= 0.27;
	px /= 0.27;
	float w = 0.085;
	float r = length(p);
	float a = atan(p.x, p.y);
	float ring_ = line_(r - 1.0, 0.05, px);
	if (mark == 2) {
		float wide = 0.42 * sqrt(max(0.0, 1.0 - pow((p.y + 0.12) / 0.6, 2.0)));
		float jar_ = max(line_(abs(p.x) - wide, w, px) * step(abs(p.y + 0.12), 0.6), step(abs(p.x), 0.14) * step(abs(p.y - 0.56), 0.16));
		return max(ring_, max(jar_, line_(length(vec2(abs(p.x) - 0.3, p.y - 0.42)) - 0.17, 0.05, px)));
	}
	if (mark == 3) {
		float weave = max(step(abs(p.x), 0.55) * line_(fract(p.y * 2.6) - 0.5, 0.2, px * 2.6), step(abs(p.y), 0.55) * line_(abs(p.x) - 0.55, 0.06, px));
		return max(ring_, weave * step(abs(p.y), 0.6));
	}
	if (mark == 4) {
		float lens = max(length(p - vec2(-0.08, 0.42)), length(p - vec2(-0.08, -0.42))) - 0.72;
		float tail = max(abs(p.y) - (p.x - 0.36) * 0.9, abs(p.x - 0.56) - 0.2);
		return max(ring_, max(line_(lens, 0.05, px), max(smoothstep(px, -px, tail), smoothstep(0.07 + px, 0.07 - px, length(p - vec2(-0.36, 0.06))))));
	}
	if (mark == 5) {
		float f = min(min(length(p - vec2(-0.27, -0.2)), length(p - vec2(0.27, -0.2))), length(p - vec2(0.0, 0.2))) - 0.24;
		return max(ring_, max(smoothstep(px, -px, f), line_(length(p - vec2(0.24, 0.42)) - 0.24, 0.06, px) * step(p.x, 0.3)));
	}
	if (mark == 6) {
		float t = clamp((p.y + 0.5) / 1.15, 0.0, 1.0);
		float flame = abs(p.x - 0.07 * sin(t * 5.0)) - 0.36 * sin(3.1416 * pow(t, 0.7)) * (1.0 - 0.4 * t);
		return max(ring_, smoothstep(px, -px, flame) * step(-0.5, p.y) * step(p.y, 0.65) * (1.0 - smoothstep(0.17 + px, 0.17 - px, length(p + vec2(0.0, 0.24)))));
	}
	if (mark == 7) {
		vec2 q = p + vec2(0.0, 0.5);
		float fan = step(length(q), 1.0) * step(abs(atan(q.x, q.y)), 0.95);
		return max(ring_, fan * (0.25 + 0.75 * step(0.32, fract(atan(q.x, q.y) * 3.2 + 0.5))));
	}
	float rings = max(line_(r - 0.2, 0.09, px), max(line_(r - 0.55, 0.09, px), line_(r - 0.92, 0.09, px)));
	return rings * (1.0 - step(abs(p.x), 0.1) * step(p.y, 0.0));
}
Skin woven(vec2 g, vec3 tint, float seed, float px) {
	Skin s = Skin(tint, 0.0, 0.0, vec3(0.0), 1.0);
	int mark = int(seed + 0.5);
	vec3 pale = vec3(0.735, 0.7, 0.62);
	if (mark == 1) s.colour = mix(tint, pale, smoothstep(-0.02 - px * 2.0, 0.02 + px * 2.0, abs(fract(g.x / 0.5) - 0.5) - 0.27));
	else if (mark > 1 && g.y < 5.0) {
		float ink = signed_(mark, g, px);
		// (A border along both sides, and three lines under the sign.)
		ink = max(ink, line_(abs(g.x) - 0.32, 0.012, px));
		ink = max(ink, line_(fract((g.y + 0.62) / 0.1) - 0.5, 0.18, px / 0.1) * step(abs(g.y + 0.62), 0.15) * step(abs(g.x), 0.27));
		s.colour = mix(tint, pale, ink * 0.92);
	}
	float close = distinct(0.012, px);
	s.colour *= 0.9 + 0.2 * noise2(g * 2.3 + seed) + 0.1 * (noise2(g * vec2(210.0, 23.0)) + noise2(g * vec2(23.0, 210.0)) - 1.0) * close;
	return s;
}
`;

/** All that is built, over `builtVertex` (../grounds/built.ts). */
export const cityFragment = (light: string) => /* glsl */ `
${shared(light)}
${masonryGlsl}
varying vec3 vWorld;
varying vec3 vNormal;
varying vec2 vGrain;
varying vec3 vTint;
varying float vOpen;
flat varying vec2 vStuff;
/** What wet slabs throw back: the city from under the floor that the eye stands over, how high that is, and whether it is there. */
uniform sampler2D uFloorMirror;
uniform mat4 uFloorSeen;
uniform vec2 uFloor;
${skin}
${stone}
/** Thin water: \`how\` 0 stands, 1 runs along x, 2 falls along y, 3 is churned. */
vec3 thin(int how, vec2 g, vec3 at, vec3 n, vec3 view, float px, vec3 lit, float shade, out float gloss) {
	vec3 bed = vec3(0.47, 0.54, 0.5) * (0.86 + 0.24 * noise2(at.xz * 5.0));
	vec3 white = vec3(0.83, 0.87, 0.87);
	gloss = 1.0;
	if (how == 2) {
		// It comes down in strands, torn as it goes, ever faster.
		float strands = noise2(vec2(g.x * 17.0, g.y * 0.8 + uClock * 3.1)) * 0.55 + noise2(vec2(g.x * 43.0 + 7.0, g.y * 2.3 + uClock * 5.3)) * 0.45;
		float torn = noise2(vec2(g.x * 9.0 + 3.0, g.y * 3.7 + uClock * 6.1));
		float foam = smoothstep(0.34, 0.74, strands * 0.75 + torn * 0.3);
		gloss = 0.3;
		return mix(vec3(0.3, 0.4, 0.38), white, foam) * lit;
	}
	float speed = how == 1 ? 0.85 : how == 3 ? 0.3 : 0.05;
	vec2 p = vec2(g.x - uClock * speed, g.y);
	float net = netted(how == 1 ? vec2(g.x - uClock * 0.4, g.y) * 1.1 : at.xz * 1.1);
	vec3 c = bed * (lit * 0.8 + 1.1 * net * uSunColour * uSunStrength * max(uSunDir.y, 0.0) * (1.0 - shade) * distinct(0.3, px));
	if (how == 1) {
		float drawn = noise2(vec2(p.x * 1.3, p.y * 13.0)) * 0.6 + noise2(vec2(p.x * 3.7, p.y * 31.0)) * 0.4;
		c = mix(c, white * lit, 0.24 * smoothstep(0.62, 0.86, drawn));
	}
	if (how == 3) {
		float bubbles = noise2(g * 9.0 + vec2(uClock * 0.9, -uClock * 1.3)) * 0.6 + noise2(g * 23.0 - uClock * 1.7) * 0.4;
		c = mix(c, white * lit, 0.75 * smoothstep(0.4, 0.7, bubbles));
		gloss = 0.5;
	}
	return c;
}
void main() {
	int stuff = int(vStuff.x);
	vec3 flat_ = normalize(vNormal);
	bool thinned = ${no("cloth", "leaves")};
	if (thinned && !gl_FrontFacing && ${no("cloth")}) flat_ = -flat_;
	vec3 way = cameraPosition - vWorld;
	float dist = length(way);
	vec3 view = way / dist;
	float px = max(1e-4, max(fwidth(vGrain.x), fwidth(vGrain.y)));
	Skin s;
	bool walls = ${no("ashlar")};
	bool slabs_ = ${no("paving")};
	bool metal = ${no("iron")};
	if (walls) s = cutStone(vGrain, vTint, vStuff.y, px, flat_);
	else if (slabs_) s = laidSlabs(vGrain, vTint, vStuff.y, px);
	else if (${no("cloth")}) s = woven(vGrain, vTint, vStuff.y, px);
	else if (${no("water")}) s = Skin(vTint, 0.0, 0.0, vec3(0.0), 0.0);
	else if (${no("leaves")}) {
		float rib = abs(vGrain.y) + abs(vGrain.x);
		s = Skin(vTint * (0.8 + 0.4 * fract(vStuff.y * 0.137)) * (0.88 + 0.24 * noise2(vGrain * 60.0) * distinct(0.02, px)), 0.0, 0.06, vec3(0.0), 1.0);
	} else if (${no("paper")}) {
		s = Skin(vTint * (0.8 + 0.3 * fbm2(vGrain * 3.0 + vStuff.y)), 0.0, 0.1, vec3(0.0), 0.0);
		s.own = vec3(1.0, 0.7, 0.4) * min(uNight * 1.5, 1.0) * 0.8 * step(0.3, fract(vStuff.y * 0.618)) * (0.7 + 0.5 * fbm2(vGrain * 2.1 + 5.0));
	} else if (${no("lamp")}) {
		// Under a roof it burns by day too.
		s = Skin(vTint, 0.0, 0.1, vec3(0.0), 0.0);
		s.own = vec3(1.25, 0.95, 0.58) * mix(vStuff.y > 0.5 ? 0.0 : 0.72, 1.35, min(uNight * 1.5, 1.0));
	} else s = skinOf(stuff, vGrain, vTint, vStuff.y, px, view, flat_);
	vec3 n = reliefNormal(flat_, dFdx(vWorld), dFdy(vWorld), dFdx(s.relief), dFdy(s.relief), 0.85);
	float upright = 1.0 - abs(flat_.y);
	bool rock = walls || slabs_ || ${no("plaster")};
	// How high it is over the floor that it stands on, and over the sea.
	float r_ = length(vWorld.xz);
	float floor_ = r_ < uRings.z ? uRings.y : r_ < uPort.y ? uRings.x : uPort.x;
	floor_ *= step(floor_ - 0.06, vWorld.y);
	if (vWorld.y > uHill.x - 0.06 && r_ < uHill.w) floor_ = uHill.x + uHill.y * min(floor((vWorld.y - uHill.x + 0.06) / uHill.y), uHill.z);
	float up_ = vWorld.y - floor_;
	float sea = vWorld.y - uSea;
	float damp = 0.0;
	if (rock) {
		vec2 along = vec2(vWorld.x + vWorld.z * 0.8, vWorld.y);
		// Rain has drawn dark lines down it, from every edge.
		float run = noise2(vec2(along.x * 5.3, along.y * 0.21)) * 0.5 + noise2(vec2(along.x * 19.0, along.y * 0.6)) * 0.5;
		s.colour *= 1.0 - 0.07 * upright * smoothstep(0.5, 0.82, run);
		s.colour *= 1.0 - 0.2 * upright * smoothstep(0.55, 0.0, up_ + 0.3 * noise2(along * 2.3)) * step(3.3, vWorld.y);
		float edge = 0.32 * (noise2(along * vec2(1.7, 0.7)) - 0.5) + 0.12 * noise2(along * 7.0);
		// By the sea: green where it is always wet, dark where waves lap, and over that a pale line of salt.
		float laps = smoothstep(0.62, 0.3, sea + edge);
		s.colour = mix(s.colour, s.colour * vec3(0.52, 0.55, 0.5), laps);
		s.colour = mix(s.colour, vec3(0.17, 0.215, 0.13) * (0.7 + 0.7 * noise2(along * 13.0)), smoothstep(0.24, -0.05, sea + edge * 0.7) * 0.8);
		s.colour = mix(s.colour, vec3(0.7, 0.69, 0.65), 0.26 * upright * smoothstep(0.55, 0.68, sea + edge) * smoothstep(0.95, 0.72, sea + edge));
		s.gloss += 0.3 * laps;
		damp = laps;
	}
	float open = mix(0.3, 1.0, vOpen);
	float shade = shadowAll(vWorld, flat_);
	float veiled = shade * uShadowStrength;
	vec3 light_ = (litWith(n, shade) + thrown(flat_)) * open + lampsOn(vWorld, n);
	if (vWorld.y < 3.2 && sea > -0.3) {
		// The net of light that the canals throw up on walls and under the bridges.
		vec2 at_ = vec2(dot(vWorld.xz, normalize(vec2(flat_.z, -flat_.x) + 1e-4)), vWorld.y * 1.4);
		at_ = mix(vWorld.xz, at_, smoothstep(0.3, 0.7, upright));
		float got = netted(at_ * 0.9) * exp(-max(sea, 0.0) * 0.42) * smoothstep(0.55, -0.1, flat_.y) * distinct(0.3, px);
		light_ += got * uSunColour * uSunStrength * (0.16 + 0.34 * max(uSunDir.y, 0.0));
	}
	vec3 colour;
	vec3 back = reflect(-view, n);
	if (metal) {
		// Hardly a colour of its own, but the sky's and the sun's in it; and in its hollows the green of the sea air.
		float worn = fbm2(vGrain * 3.1 + vStuff.y);
		float green = smoothstep(0.5, 0.78, fbm2(vWorld.xz * 1.7 + vWorld.y * 2.3)) * 0.5;
		vec3 tone = mix(s.colour * (0.8 + 0.34 * worn), vec3(0.31, 0.4, 0.355), green);
		vec3 seen = back.y > 0.0 ? skyAt(normalize(vec3(back.x, abs(back.y) + 0.05, back.z))) : mix(uGroundAmbient, uSkyAmbient, 0.5);
		float bright = pow(max(dot(back, uSunDir), 0.0), 24.0) * uSunStrength * (1.0 - veiled);
		colour = tone * (0.55 * light_ + 0.5 * seen * open * (1.0 - green) + 2.0 * uSunColour * bright * (1.0 - green));
	} else if (${no("water")}) {
		int how = int(vStuff.y + 0.5);
		float gloss;
		float r = how == 1 ? 0.1 : 0.05;
		vec2 p = how == 1 ? vec2(vGrain.x - uClock * 0.9, vGrain.y) * vec2(4.0, 9.0) : vWorld.xz * 6.0 + uClock * 0.4;
		if (how < 2) n = normalize(flat_ + vec3(noise2(p) - 0.5, 0.0, noise2(p + 17.0) - 0.5) * r * 2.0 * distinct(0.25, px));
		back = reflect(-view, n);
		colour = thin(how, vGrain, vWorld, n, view, px, light_, veiled, gloss);
		float thrown_ = 0.03 + 0.97 * pow(1.0 - max(dot(view, n), 0.0), 5.0);
		colour = mix(colour, skyAt(normalize(vec3(back.x, abs(back.y) + 0.03, back.z))) * open, thrown_ * gloss * step(flat_.y * 10.0, 100.0) * max(flat_.y, 0.25));
		colour += uSunColour * uSunStrength * (1.0 - veiled) * pow(max(dot(back, uSunDir), 0.0), 260.0) * 2.4 * gloss;
	} else {
		colour = s.colour * light_;
		if (thinned) {
			// The sun comes through it from behind.
			float through = max(dot(-flat_, uSunDir), 0.0) * (1.0 - veiled);
			colour += s.colour * (${no("leaves")} ? vec3(1.25, 1.35, 0.6) : vec3(1.15, 0.95, 0.75)) * uSunColour * uSunStrength * through * 0.5;
		}
		if (s.gloss > 0.0) {
			float edge = pow(1.0 - max(dot(view, n), 0.0), 4.0);
			if (back.y > 0.0) colour = mix(colour, skyAt(normalize(back)) * open, min(s.gloss * edge, 0.6));
			colour += s.gloss * uSunColour * uSunStrength * (1.0 - veiled) * pow(max(dot(back, uSunDir), 0.0), 44.0) * 0.7;
		}
	}
	if (slabs_ && flat_.y > 0.9 && vOpen > 0.7) {
		// So much runs and splashes here that the slabs are never all dry.
		float pools = fbm2(vWorld.xz * 0.31 + 3.0) * 0.65 + fbm2(vWorld.xz * 1.3) * 0.35;
		float wet = max(smoothstep(0.44, 0.62, pools), uWet);
		float lies = max(smoothstep(0.56, 0.61, pools), 0.7 * uWet) * smoothstep(0.0, 0.004, 0.0135 - s.relief + 0.012 * smoothstep(0.56, 0.7, pools));
		colour *= 1.0 - 0.36 * wet;
		vec3 up = normalize(mix(n, vec3(0.0, 1.0, 0.0), 0.75 * lies + 0.2));
		vec3 ray = reflect(-view, up);
		vec3 seen = skyAt(normalize(vec3(ray.x, abs(ray.y) + 0.02, ray.z)));
		if (uFloor.y > 0.5 && abs(vWorld.y - uFloor.x) < 0.09) {
			vec4 clip = uFloorSeen * vec4(vWorld, 1.0);
			vec2 uv = clip.xy / clip.w + (n.xz - flat_.xz) * vec2(0.05, 0.16) * (1.0 - 0.6 * lies);
			vec4 mirrored = texture2D(uFloorMirror, clamp(uv, 0.002, 0.998));
			seen = mix(seen, mirrored.rgb / max(mirrored.a, 1e-3), mirrored.a);
		}
		float thrown_ = 0.03 + 0.97 * pow(1.0 - max(dot(up, view), 0.0), 4.4);
		colour = mix(colour, seen, clamp(thrown_ * (0.42 * wet + 0.58 * lies), 0.0, 0.86));
	}
	gl_FragColor = finished(vWorld, colour + s.own);
}
`;

export const landVertex = /* glsl */ `
/** 1 under the canals, where it is laid with stone; 0 on the land and under the sea. */
attribute float aLaid;
varying vec3 vWorld;
varying vec3 vNormal;
varying float vLaid;
void main() {
	vWorld = position;
	vNormal = normal;
	vLaid = aLaid;
	gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}
`;
/** The hills about the harbour, the beach, and the bed under all the water. */
export const landFragment = (light: string) => /* glsl */ `
${shared(light)}
${masonryGlsl}
varying vec3 vWorld;
varying vec3 vNormal;
varying float vLaid;
void main() {
	vec3 n = normalize(vNormal);
	vec3 p = vWorld;
	float px = length(fwidth(p)) * 0.6;
	float broad = fbm2(p.xz * 0.021);
	float mid = fbm2(p.xz * 0.17);
	float fine = distinct(0.4, px) > 0.0 ? mix(0.5, noise2(p.xz * 3.1), distinct(0.4, px)) * 0.6 + mix(0.5, noise2(p.xz * 17.0), distinct(0.06, px)) * 0.4 : 0.5;
	float up_ = p.y - uSea;
	// (Between the corners of its net a mountain has gullies too.)
	float high_ = smoothstep(12.0, 60.0, up_);
	float folds = high_ > 0.0 ? fbm2(p.xz * 0.043 + 0.6 * broad) * 9.0 * distinct(9.0, px) : 0.0;
	n = reliefNormal(n, dFdx(p), dFdy(p), dFdx(folds), dFdy(folds), high_);
	vec3 sand = mix(vec3(0.66, 0.6, 0.48), vec3(0.74, 0.7, 0.6), mid) * (0.9 + 0.2 * fine);
	vec3 colour;
	if (up_ > 0.0) {
		float steep = 1.0 - smoothstep(0.62, 0.86, n.y + 0.42 * (mid - 0.42));
		// Dry grass with thyme and mastic in it, and terraces of olives further up.
		vec3 grass = mix(vec3(0.375, 0.345, 0.225), vec3(0.262, 0.285, 0.172), smoothstep(0.35, 0.65, broad + 0.35 * (mid - 0.5)));
		grass *= 0.72 + 0.56 * fine;
		float shrubs = smoothstep(0.4, 0.66, mid * 0.6 + fine * 0.25 + broad * 0.2);
		// (From afar single shrubs are no longer seen, but woods are, that lie in the hollows and up the slopes.)
		grass = mix(grass, vec3(0.172, 0.205, 0.128) * (0.7 + 0.6 * fine), mix(shrubs, 0.36, 0.75 * smoothstep(0.5, 2.4, px)) * 0.8);
		vec3 rock = mix(vec3(0.33, 0.315, 0.285), vec3(0.5, 0.465, 0.405), mid);
		if (up_ > 9.0) {
			float woods = smoothstep(0.44, 0.56, fbm2(p.xz * 0.0068 + 4.0) * 0.62 + broad * 0.38 + 0.05 * high_ - 0.12 * smoothstep(110.0, 210.0, up_)) * smoothstep(9.0, 34.0, up_);
			float close = distinct(3.0, px);
			float crowns = close > 0.0 ? mix(0.5, noise2(p.xz * 0.33) * 0.6 + noise2(p.xz * 0.81) * 0.4, close) : 0.5;
			grass = mix(grass, mix(vec3(0.118, 0.152, 0.098), vec3(0.205, 0.235, 0.14), crowns), woods * 0.9);
			float beds = noise2(vec2(broad * 7.0 + p.x * 0.004, p.y * 0.16));
			rock = mix(rock, mix(vec3(0.33, 0.315, 0.285), vec3(0.5, 0.465, 0.405), beds), 0.55 * high_);
		}
		rock *= 0.72 + 0.5 * fine;
		colour = mix(sand, mix(grass, rock, steep), smoothstep(0.35, 1.5, up_ + 1.1 * (mid - 0.5)));
		// Wet where the last wave has been.
		colour *= 1.0 - 0.3 * smoothstep(0.32, 0.05, up_ + 0.14 * (mid - 0.5));
	} else {
		colour = mix(sand * 1.05, vec3(0.26, 0.3, 0.2), 0.75 * smoothstep(0.56, 0.7, mid * 0.6 + broad * 0.45) * (1.0 - vLaid));
		if (vLaid > 0.5) {
			// Broad pale slabs, with silt and weed along their joints.
			Block b = coursed(p.xz, vec2(4.4, 3.4), 0.05, px);
			colour = vec3(0.7, 0.68, 0.6) * (0.82 + 0.3 * b.own) * (1.0 - 0.45 * b.joint) * (0.86 + 0.28 * fine);
			colour = mix(colour, vec3(0.3, 0.34, 0.22), 0.6 * smoothstep(0.56, 0.74, mid));
		}
	}
	vec3 rough = reliefNormal(n, dFdx(p), dFdy(p), dFdx(fine * 0.1), dFdy(fine * 0.1), 1.0 - smoothstep(0.05, 0.3, px));
	float shade = shadowAll(p, n);
	vec3 light_ = litWith(rough, shade) + thrown(n) * 0.6 + lampsOn(p, rough);
	if (up_ < 0.0) light_ += netted(p.xz * 0.62) * uSunColour * uSunStrength * max(uSunDir.y, 0.08) * (1.0 - shade * uShadowStrength) * exp(up_ * 0.3) * distinct(0.4, px) * 1.2;
	gl_FragColor = finished(p, colour * light_);
}
`;
