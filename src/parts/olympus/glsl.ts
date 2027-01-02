/** How the city of the gods looks near by: its worked stone and its metals, the rock that carries it, and the mist in its gate. */
import { stuffs } from "../../algorithms/house/stuffs";
import { skin } from "../grounds/built";
import { lampsGlsl } from "../grounds/lamps";
import { masonryGlsl } from "../masonry/glsl";
import { rockGlsl } from "../rocks/glsl";
import { patternGlsl } from "./patterns";

const no = (name: (typeof stuffs)[number]) => stuffs.indexOf(name);

/** What all of it shares: `light` has the land's light and `shadowAll(at, n)`, the shadows near by and those of the whole city. */
const shared = (light: string) => /* glsl */ `
${light}
${lampsGlsl}
/** Light that pale stone and the clouds under it throw back: from below, and into the shade. */
vec3 thrown(vec3 n) {
	return uSunColour * uSunStrength * max(0.0, uSunDir.y) * vec3(1.0, 0.93, 0.8) * (0.1 + 0.17 * (1.0 - n.y));
}
vec4 finished(vec3 at, vec3 colour) {
	vec3 way = cameraPosition - at;
	float far = length(way);
	return vec4(fogged(colour, far, way / far), 1.0);
}
`;

/** The bronzes of ../greek-town, each a model with its colours on it, for `cityFragment`. */
export const figureVertex = /* glsl */ `
attribute vec4 aPaint;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec2 vGrain;
varying vec3 vTint;
varying float vOpen;
flat varying vec2 vStuff;
/** What it is of. */
uniform float uStuff;
void main() {
	vec4 world = modelMatrix * instanceMatrix * vec4(position, 1.0);
	vWorld = world.xyz;
	vNormal = mat3(modelMatrix) * mat3(instanceMatrix) * normal;
	vGrain = position.xy + position.z * vec2(0.66, -0.31);
	vTint = aPaint.rgb;
	vStuff = vec2(uStuff, 0.0);
	vOpen = 0.6 + 0.4 * smoothstep(-0.7, 0.3, normal.y);
	gl_Position = projectionMatrix * viewMatrix * world;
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
/** How much of it has stood empty: moss in its joints, rain down its walls. */
uniform float uFallow;
/** What is seen upside down in a polished floor: its height, and how much of it shows; what is empty there is sky. */
uniform sampler2D uMirror;
uniform vec4 uMirrorAt;
${skin}
${patternGlsl}
vec3 inFloor(vec3 back, vec2 off, float blur) {
	vec3 open_ = skyAt(normalize(vec3(back.x, max(back.y, 0.02), back.z)));
	if (uMirrorAt.y <= 0.0 || abs(vWorld.y - uMirrorAt.x) > 0.6) return open_;
	vec2 at = gl_FragCoord.xy * uMirrorAt.zw;
	at = vec2(at.x, 1.0 - at.y) + off;
	vec4 sum = vec4(0.0);
	for (int i = 0; i < 5; i++) sum += texture2D(uMirror, at + vec2(0.35 * (mod(float(i), 2.0) - 0.5), float(i) - 2.0) * blur);
	sum *= 0.2;
	return open_ * (1.0 - sum.a) + sum.rgb;
}
/** A floor of great panels, each with a lozenge of another marble in it. */
vec3 panelled(vec2 g, vec3 tint, float px, out float joint) {
	const float SIZE = 3.0;
	vec2 cell = floor(g / SIZE);
	vec2 q = (fract(g / SIZE) - 0.5) * SIZE;
	float edge = max(abs(q.x), abs(q.y));
	float own = hash(vec3(cell, 5.0));
	float odd = mod(cell.x + cell.y, 2.0);
	vec3 rose = vec3(0.6, 0.5, 0.445);
	vec3 slate_ = vec3(0.43, 0.46, 0.47);
	vec3 colour = tint * (0.93 + 0.12 * own);
	float d = abs(q.x) + abs(q.y);
	colour = mix(colour, odd > 0.5 ? rose : slate_, drawn_(d, 0.72, px));
	colour = mix(colour, tint * 0.98, drawn_(d, 0.3, px));
	colour = mix(colour, odd > 0.5 ? slate_ : rose, drawn_(-edge, -1.32, px) * 0.85);
	joint = max(max(drawn_(abs(edge - 1.32), 0.004, px), drawn_(abs(edge - 1.5), 0.004, px)), max(drawn_(abs(d - 0.72), 0.005, px), drawn_(abs(d - 0.3), 0.004, px)));
	joint = max(joint, drawn_(min(abs(q.x), abs(q.y)), 0.003, px) * step(0.72, d) * step(edge, 1.32)) * distinct(0.4, px);
	return colour * mix(1.0, 0.93 + 0.14 * hash(vec3(cell * 2.0 + step(vec2(0.0), q), 9.0)), distinct(1.5, px));
}
void main() {
	int stuff = int(vStuff.x);
	vec3 flat_ = normalize(vNormal);
	if (!gl_FrontFacing) flat_ = -flat_;
	vec3 way = cameraPosition - vWorld;
	vec3 view = normalize(way);
	float px = max(1e-4, max(fwidth(vGrain.x), fwidth(vGrain.y)));
	Skin s = skinOf(stuff, vGrain, vTint, vStuff.y, px, view, flat_);
	vec3 n = reliefNormal(flat_, dFdx(vWorld), dFdy(vWorld), dFdx(s.relief), dFdy(s.relief), 0.8);
	bool metal = stuff == ${no("iron")};
	int kind = int(vStuff.y + 0.5);
	float shine = metal ? 1.0 : 0.0;
	/** How much of what is over it a floor shows, and how far its slabs lean. */
	float polish = 0.0;
	if (stuff == ${no("tile")}) {
		s = Skin(vTint, 0.0, 0.1, vec3(0.0), 0.0);
		if (kind >= 128) {
			float w = 0.6 * px;
			float ink = strip_((kind - 128) % 8, vGrain, w);
			int which = (kind - 128) / 8;
			// (Paint wears off sooner than gold, and off stone that has stood empty sooner than off any.)
			float gone = smoothstep(0.6, 0.78, fbm2(vWorld.xz * 2.3 + vWorld.y * 1.9)) * (0.35 + 0.6 * uFallow);
			s.colour = mix(vTint * (0.9 + 0.2 * fbm2(vWorld.xy * 1.7 + vWorld.z)), vec3(0.74, 0.725, 0.69), gone);
			s.colour = mix(s.colour, inkOf(which), ink);
			if (which == 1) shine = ink * 0.9;
			s.relief = 0.004 * ink * distinct(0.3, w);
			if (flat_.y > 0.9) polish = 0.8;
		} else {
			if (kind > 0) s.colour = potted(kind, vGrain, vTint, px);
			s.colour *= 0.92 + 0.16 * fbm2(vec2(vWorld.y * 41.0, (vWorld.x + vWorld.z) * 6.0));
			s.gloss = 0.22;
		}
	} else if (stuff == ${no("cloth")}) {
		s = Skin(vTint, 0.0, 0.0, vec3(0.0), 0.0);
		if (kind > 0 && kind < 4) s.colour = woven(kind, vGrain, vTint, px);
		float thread = sin(vWorld.y * 700.0) * sin((vWorld.x + vWorld.z) * 700.0);
		s.colour *= 0.93 + 0.14 * fbm2(vWorld.xy * 3.0 + vWorld.z) + 0.05 * thread * distinct(0.006, length(fwidth(vWorld)));
	} else if (stuff == ${no("paving")} && kind >= 240) {
		float joint;
		s.colour = panelled(vGrain, vTint, px, joint) * (0.95 + 0.1 * fbm2(vGrain * 0.7));
		s.colour *= 1.0 - 0.45 * joint;
		s.relief = -0.002 * joint;
		polish = 1.0;
	} else if (stuff == ${no("paving")}) polish = 0.42;
	else if (stuff == ${no("water")}) polish = 1.0;
	else if (stuff == ${no("paint")}) {
		float gone = smoothstep(0.62, 0.8, fbm2(vWorld.xz * 2.3 + vWorld.y * 1.9)) * (0.3 + 0.6 * uFallow);
		s.colour = mix(s.colour, vec3(0.72, 0.7, 0.66), gone);
	}
	bool stone = stuff == ${no("ashlar")} || stuff == ${no("plaster")} || stuff == ${no("paving")};
	if (stone) {
		// Marble: slow grey veins that run through it, whatever its blocks are, and a warmth where the sun has been on it for long.
		vec3 q = vWorld * 0.31 + 4.0 * (vec3(noise2(vWorld.xy * 0.21), noise2(vWorld.yz * 0.23), noise2(vWorld.zx * 0.19)) - 0.5);
		float vein = abs(noise2(vec2(q.x + q.y * 0.7, q.z - q.y * 0.6) * 1.7) - 0.5);
		s.colour *= 1.0 - 0.09 * smoothstep(0.07, 0.0, vein) * distinct(0.2, px);
		s.colour *= mix(vec3(0.98, 0.985, 1.0), vec3(1.03, 1.0, 0.95), fbm2(vWorld.xz * 0.11 + vWorld.y * 0.07));
		// Rubbed smooth it lets a little light in; slabs underfoot are polished by those who gather there.
		s.gloss = max(s.gloss, 0.07);
		float left = uFallow * smoothstep(0.42, 0.7, fbm2(vWorld.xz * 0.5 + vWorld.y * 0.35));
		s.colour = mix(s.colour, vec3(0.33, 0.355, 0.24), left * (0.25 + 0.5 * max(flat_.y, 0.0)));
	}
	float open = mix(0.55, 1.0, vOpen);
	float shade = shadowAll(vWorld, flat_);
	vec3 light_ = (litWith(n, shade) + thrown(flat_)) * open + lampsOn(vWorld, n);
	// (The sun comes through a cloth from behind.)
	if (stuff == ${no("cloth")}) light_ += uSunColour * uSunStrength * (1.0 - shade) * 0.32 * max(dot(-flat_, uSunDir), 0.0);
	vec3 colour = s.colour * light_;
	vec3 back = reflect(-view, n);
	if (polish > 0.0 && flat_.y > 0.9) {
		// A floor rubbed smooth: what stands over it, the more the flatter one looks along it.
		float edge = pow(1.0 - max(dot(view, n), 0.0), 2.6);
		bool wet = stuff == ${no("water")};
		vec2 own = wet
			? vec2(noise2(vWorld.xz * 7.0 + uClock * 0.8), noise2(vWorld.zx * 8.0 - uClock * 0.7)) - 0.5
			: (vec2(noise2(floor(vGrain / vec2(0.9, 0.6)) * 3.1), noise2(vWorld.xz * 1.3)) - 0.5) * 0.35;
		vec3 seen = inFloor(back, own * vec2(0.012, 0.03), wet ? 0.0014 : 0.0035);
		float much = wet ? 0.16 + 0.8 * edge : polish * (0.045 + 0.62 * edge) * (0.72 + 0.4 * fbm2(vWorld.xz * 0.6));
		if (wet) { s.own = vec3(0.0); colour = vec3(0.17, 0.22, 0.225) * light_; }
		colour = mix(colour, seen * open, much);
	}
	if (shine > 0.0) {
		vec3 plain = colour;
		// Bronze and gold: hardly a colour of their own, but the sky's, the clouds' and the sun's in theirs.
		float worn = fbm2(vGrain * 3.1 + vStuff.y);
		vec3 up = vec3(back.x, abs(back.y) + 0.05, back.z);
		vec3 floor_ = (uGroundAmbient * 0.6 + uSkyAmbient * 0.25 + uSunColour * uSunStrength * 0.16) * (0.7 + 0.5 * noise2(back.xz * 5.0 + vWorld.xz));
		vec3 seen = mix(floor_, skyAt(normalize(up)), smoothstep(-0.16 - 0.2 * worn, 0.14, back.y));
		float bright = pow(max(dot(back, uSunDir), 0.0), 26.0) * uSunStrength * (1.0 - shade);
		vec3 tone = s.colour * (0.86 + 0.24 * worn);
		colour = tone * (0.42 * light_ + 0.85 * seen * open + 2.1 * uSunColour * bright);
		colour = mix(plain, colour, shine);
	} else if (s.gloss > 0.0 && polish <= 0.0) {
		float edge = pow(1.0 - max(dot(view, n), 0.0), 4.0);
		if (back.y > 0.0) colour = mix(colour, skyAt(normalize(back)) * open, s.gloss * edge * 0.85);
		colour += s.gloss * uSunColour * uSunStrength * (1.0 - shade) * pow(max(dot(back, uSunDir), 0.0), 40.0) * 0.5;
	}
	gl_FragColor = finished(vWorld, colour + s.own);
}
`;

export const rockVertex = /* glsl */ `
attribute float aGreen;
varying vec3 vWorld;
varying vec3 vNormal;
varying float vGreen;
void main() {
	vWorld = position;
	vNormal = normal;
	vGreen = aGreen;
	gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}
`;
/** The mountain: pale grey limestone in thick beds, streaked by water, with dry grass on what of it is level near the houses. */
export const rockFragment = (light: string) => /* glsl */ `
${shared(light)}
${masonryGlsl}
${rockGlsl("limestone")}
varying vec3 vWorld;
varying vec3 vNormal;
varying float vGreen;
void main() {
	vec3 n = normalize(vNormal);
	vec3 way = cameraPosition - vWorld;
	float far = length(way);
	vec3 p = vWorld;
	float px = length(fwidth(p)) * 0.6;
	float broad = fbm2(p.xz * 0.045 + p.y * 0.03);
	float mid = fbm2(vec2(p.x + p.z * 0.6, p.y * 1.4) * 0.23);
	// Beds a metre or three thick, that dip a little; each stands out as a ledge, with shade under it.
	float layer = p.y + 0.12 * p.x + 0.07 * p.z + 7.0 * broad + 2.4 * mid;
	float steep = 1.0 - smoothstep(0.5, 0.85, n.y);
	float bed = noise2(vec2(layer * 0.34, 3.0)) * 0.6 + noise2(vec2(layer * 1.3, 8.0)) * 0.4;
	// (They show here and there only: elsewhere the face has broken off along its cracks.)
	float shown = smoothstep(0.35, 0.65, noise2(vec2((p.x - p.z) * 0.07, p.y * 0.05 + 11.0)));
	bed = mix(noise2(vec2((p.x - 0.8 * p.z) * 0.5, p.y * 0.16)), bed, 0.25 + 0.75 * shown);
	float ledge = 0.5 * bed + 0.32 * mid + 0.18 * mix(0.5, noise2(vec2((p.x - p.z) * 0.9, layer * 2.6)), distinct(0.6, px));
	vec3 rough = reliefNormal(n, dFdx(p), dFdy(p), dFdx(ledge * 1.5), dFdy(ledge * 1.5), 0.7 * (1.0 - smoothstep(0.35, 1.6, px)));
	vec3 colour = mix(vec3(0.3, 0.292, 0.28), vec3(0.54, 0.515, 0.465), smoothstep(0.25, 0.75, 0.55 * mid + 0.45 * broad));
	colour *= 1.0 + 0.3 * (bed - 0.5) * steep;
	float streak = noise2(vec2((p.x - 0.7 * p.z) * 0.55, p.y * 0.035)) * noise2(vec2((p.x + p.z) * 1.3, p.y * 0.09 + 4.0));
	colour = mix(colour, vec3(0.225, 0.22, 0.215), steep * smoothstep(0.26, 0.56, streak) * 0.7);
	colour = mix(colour, vec3(0.53, 0.43, 0.31), 0.45 * smoothstep(0.55, 0.8, broad) * steep);
	float open = 1.0;
	if (px < 0.12) {
		Rock near_ = rockAt(p * 0.55, rough, layer, 3.0, 1.0, px * 0.55);
		float close_ = 1.0 - smoothstep(0.03, 0.12, px);
		rough = normalize(mix(rough, near_.normal, close_));
		colour *= mix(vec3(1.0), near_.colour / vec3(0.6, 0.57, 0.51), 0.7 * close_);
		open = mix(1.0, near_.open, close_);
	}
	// Soil in what holds it, with grass that the summer has bleached, and thyme.
	float tuft = noise2(p.xz * 2.7) * 0.6 + noise2(p.xz * 9.1) * 0.4;
	float bare = fbm2(p.xz * 0.21 + 7.0);
	float green = vGreen * smoothstep(0.4, 0.62, 0.45 * tuft + 0.75 * bare + 0.3 * (vGreen - 0.5)) * smoothstep(0.6, 0.86, n.y);
	vec3 grass = mix(vec3(0.42, 0.38, 0.255), vec3(0.265, 0.285, 0.18), smoothstep(0.3, 0.7, fbm2(p.xz * 0.37)));
	grass *= 0.78 + 0.44 * mix(0.5, noise2(p.xz * vec2(41.0, 33.0)), distinct(0.04, px)) + 0.16 * (tuft - 0.5);
	colour = mix(colour, grass, green);
	rough = normalize(mix(rough, n, green * 0.7));
	vec3 light_ = (litWith(rough, shadowAll(p, n)) + thrown(n)) * open + lampsOn(p, rough);
	gl_FragColor = finished(p, colour * light_);
}
`;
