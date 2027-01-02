/**
 * How the town of Hades looks: rock, worked stone, black water and fire in a hollow that has no sky. All its light is its own:
 * a pale shaft through the roof, the lamps (one picture of them all) and the river of fire.
 */
import { well } from "../../algorithms/hades/cave";
import { field } from "../../algorithms/hades/lamps";
import { river, spout, tartarus } from "../../algorithms/hades/plan";
import { stuffs } from "../../algorithms/house/stuffs";
import { asphodelGlsl } from "../grass/asphodel";
import { skin } from "../grounds/built";
import { masonryGlsl } from "../masonry/glsl";

const f = (n: number) => (Number.isInteger(n) ? `${n}.0` : `${n}`);
const vec = (...of: readonly number[]) =>
	`vec${of.length}(${of.map(f).join(", ")})`;
const no = (name: (typeof stuffs)[number]) => stuffs.indexOf(name);
/** The middle of the ring that the fire runs in. */
const RING = (tartarus.island + tartarus.bank) / 2;

/**
 * The light and the air down there. `light`: `common`, `groundNoise`, `landLight` and `shadowAll(at, n)`. `litDown(at, n, open)`:
 * what falls on a face; `glints(at, n, view, gloss)`: what it throws back like a wet one; `hazed(colour, at)`: seen through the air.
 */
export const downGlsl = (light: string) => /* glsl */ `
${light}
uniform sampler2D uLampPicture;
uniform vec3 uLampColour;
uniform float uFireMuch;
uniform float uMistMuch;
const vec3 FIRE = vec3(1.0, 0.44, 0.17);
float noise3(vec3 p) {
	vec3 i = floor(p);
	vec3 q = fract(p);
	q = q * q * (3.0 - 2.0 * q);
	vec4 low = vec4(hash(i), hash(i + vec3(1, 0, 0)), hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)));
	vec4 up = vec4(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)));
	vec4 a = mix(low, up, q.z);
	vec2 b = mix(a.xz, a.yw, q.x);
	return mix(b.x, b.y, q.y);
}
float offShaft(vec3 at) { return length(cross(at - ${vec(...well.foot)}, ${vec(...well.way)})); }
float flicker(float own) { return 0.9 + 0.2 * noise2(vec2(uClock * 1.7 + own, own)); }
/** The way to the nearest fire, and how strong it is there. */
vec4 fireAt(vec3 at) {
	vec2 out_ = at.xz - ${vec(tartarus.x, tartarus.z)};
	float r = max(length(out_), 0.01);
	vec3 way = vec3(${vec(tartarus.x, tartarus.z)} + out_ / r * ${f(RING)}, ${f(tartarus.fire)}).xzy - at;
	float d = length(way);
	// (Out of its cleft it shines up, and on what stands round it; low down behind the rim there is less of it.)
	float over = mix(0.35, 1.0, smoothstep(-2.0, 22.0, at.y + max(0.0, 58.0 - r)));
	float much = (1.5 / (1.0 + d * d / 120.0) + 0.42 * exp(-d / 62.0)) * over;
	vec3 fall = ${vec(spout.x - 14, spout.top * 0.55, spout.z)} - at;
	float e = length(fall);
	float more = 1.1 / (1.0 + e * e / 110.0) + 0.16 * exp(-e / 40.0);
	return vec4(normalize(way / d * much + fall / e * more), (much + more) * uFireMuch * flicker(3.0));
}
/** What the lamps' picture has for a place: how strong, and which way they are. */
vec4 lampsDown(vec3 at, vec3 n) {
	vec2 uv = (at.xz + n.xz * 0.55 - ${vec(field.x, field.z)}) / ${vec(field.wide, field.deep)};
	if (uv.x <= 0.0 || uv.x >= 1.0 || uv.y <= 0.0 || uv.y >= 1.0) return vec4(0.0, 1.0, 0.0, 0.0);
	vec4 m = texture2D(uLampPicture, uv);
	if (m.x < 1e-4) return vec4(0.0, 1.0, 0.0, 0.0);
	float over = m.w / m.x - at.y;
	float beside = max(abs(over + 0.6) - 2.0, 0.0) / 3.2;
	vec3 way = vec3(m.y / m.x, clamp(over * 0.45, -0.9, 0.9), m.z / m.x);
	return vec4(normalize(way + vec3(0.0, 0.02, 0.0)), m.x * exp(-beside * beside));
}
vec3 litDown(vec3 at, vec3 n, float open) {
	vec3 sum = mix(uGroundAmbient, uSkyAmbient, 0.5 + 0.5 * n.y) * open;
	// The town's own light on the roof over it.
	vec3 town = vec3(0.0, 14.0, 84.0) - at;
	float far = length(town);
	sum += uLampColour * 0.24 * exp(-far / 120.0) * max(0.25 + 0.75 * dot(n, town / far), 0.0) * open * min(1.0, max(at.y - 34.0, 0.0) / 30.0);
	float in_ = smoothstep(${f(well.wide + 34)}, ${f(well.wide - 4)}, offShaft(at));
	sum += uSunColour * uSunStrength * (0.75 + 2.1 * in_) * sunFacing(n) * (1.0 - shadowAll(at, n) * uShadowStrength);
	// (What the pale floor throws up again into the columns.)
	sum += uSunColour * uSunStrength * 0.55 * in_ * (0.5 - 0.5 * n.y) * open;
	vec4 lamp = lampsDown(at, n);
	// (Eyes do not see twice the light as twice as bright.)
	sum += uLampColour * lamp.w / (1.0 + 0.6 * lamp.w) * (0.24 + 0.76 * max(dot(n, lamp.xyz), 0.0));
	vec4 fire = fireAt(at);
	sum += FIRE * fire.w / (1.0 + 0.3 * fire.w) * (0.2 + 0.8 * max(dot(n, fire.xyz), 0.0)) * mix(0.55, 1.0, open);
	return sum;
}
/** Which light lies that way, for what shines: the hollow is dark above and below, and has its fires in it. */
vec3 roundAt(vec3 at, vec3 way) {
	vec3 dark = mix(uGroundAmbient, uSkyAmbient, smoothstep(-0.4, 0.5, way.y)) * 0.8;
	vec4 fire = fireAt(at);
	dark += FIRE * min(fire.w, 1.0) * pow(max(dot(way, fire.xyz), 0.0), 9.0) * 1.3;
	float in_ = smoothstep(${f(well.wide + 34)}, ${f(well.wide - 4)}, offShaft(at));
	return dark + uSunColour * uSunStrength * in_ * pow(max(dot(way, uSunDir), 0.0), 14.0) * 5.0;
}
vec3 glints(vec3 at, vec3 n, vec3 view, float gloss) {
	vec3 back = reflect(-view, n);
	float edge = 0.12 + 0.88 * pow(1.0 - max(dot(n, view), 0.0), 4.0);
	vec4 lamp = lampsDown(at, n);
	return gloss * (roundAt(at, back) * edge + uLampColour * min(lamp.w, 1.4) * pow(max(dot(back, lamp.xyz), 0.0), 22.0) * 0.9);
}
/** The colour of the air that way: cold, but towards the fire. */
vec3 airDown(vec3 way) {
	vec3 air = uInCloud.rgb;
	vec3 to = normalize(${vec(tartarus.x, 2, tartarus.z)} - cameraPosition);
	return air + FIRE * uFireMuch * (0.2 * pow(max(dot(way, to), 0.0), 18.0) + 0.05 * pow(max(dot(way, to), 0.0), 4.0));
}
vec3 hazed(vec3 colour, vec3 at) {
	vec3 off = at - cameraPosition;
	float d = length(off);
	// Thin everywhere, and thick over the river and the meadow: both along the whole way to the eye.
	float a = max(cameraPosition.y - ${f(river.y)}, 0.0) / 9.0;
	float b = max(at.y - ${f(river.y)}, 0.0) / 9.0;
	float low = abs(b - a) < 1e-3 ? exp(-a) : (exp(-min(a, b)) - exp(-max(a, b))) / abs(b - a);
	float valley = smoothstep(${f(river.from - 26)}, ${f(river.from + 10)}, mix(cameraPosition.z, at.z, 0.7));
	float thick = d / 470.0 + low * d * uMistMuch * valley / 165.0;
	return mix(colour, airDown(off / d), 1.0 - exp(-thick));
}
`;

/** All that is built, over `builtVertex` (../grounds/built.ts). */
export const townFragment = (light: string) => /* glsl */ `
${downGlsl(light)}
${masonryGlsl}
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
	if (!gl_FrontFacing) flat_ = -flat_;
	vec3 view = normalize(cameraPosition - vWorld);
	float px = max(1e-4, max(fwidth(vGrain.x), fwidth(vGrain.y)));
	Skin s = skinOf(stuff, vGrain, vTint, vStuff.y, px, view, flat_);
	bool metal = stuff == ${no("iron")};
	bool stone = stuff == ${no("ashlar")} || stuff == ${no("plaster")} || stuff == ${no("paving")} || stuff == ${no("rubble")};
	vec3 n = reliefNormal(flat_, dFdx(vWorld), dFdy(vWorld), dFdx(s.relief), dFdy(s.relief), 0.9);
	if (stone) {
		// Damp has run down it for as long as it has stood.
		float run = noise2(vec2((vWorld.x + vWorld.z) * 1.1, vWorld.y * 0.16)) * noise2(vec2((vWorld.x - vWorld.z) * 0.37, vWorld.y * 0.07 + 4.0));
		s.colour *= 1.0 - 0.42 * smoothstep(0.2, 0.55, run) * (1.0 - abs(flat_.y));
		s.colour *= 0.82 + 0.36 * fbm2(vWorld.xz * 0.23 + vWorld.y * 0.31);
		s.gloss = max(s.gloss, flat_.y > 0.9 ? 0.34 * smoothstep(0.35, 0.7, fbm2(vWorld.xz * 0.6)) + (vStuff.y > 209.0 ? 0.42 : 0.1) : 0.1);
	}
	float open = mix(0.4, 1.0, vOpen);
	vec3 light_ = litDown(vWorld, n, open);
	vec3 colour = s.colour * light_;
	if (metal) {
		vec3 back = reflect(-view, n);
		float worn = fbm2(vGrain * 2.7 + vStuff.y);
		colour = s.colour * (0.62 * light_ + roundAt(vWorld, back) * 1.7) * (0.8 + 0.4 * worn) + s.colour * glints(vWorld, n, view, 1.0);
	} else colour += glints(vWorld, n, view, s.gloss);
	if (stuff == ${no("lamp")}) s.own = vTint * vec3(1.5, 1.35, 1.2) * step(0.01, uLampColour.r);
	if (stuff == ${no("embers")}) s.own *= step(0.01, uLampColour.r);
	gl_FragColor = vec4(hazed(colour + s.own, vWorld), 1.0);
}
`;

/** Rock: \`aGreen\` more than 0 where something grows on it; -1 for what the water has built up drop by drop. */
export const rockVertex = /* glsl */ `
attribute float aOpen;
attribute float aGreen;
varying vec3 vWorld;
varying vec3 vNormal;
varying float vOpen;
varying float vGreen;
void main() {
	vec4 world = modelMatrix * vec4(position, 1.0);
	vWorld = world.xyz;
	vNormal = mat3(modelMatrix) * normal;
	vOpen = aOpen;
	vGreen = aGreen;
	gl_Position = projectionMatrix * viewMatrix * world;
}
`;
export const caveFragment = (light: string) =>
	/* glsl */ `
${downGlsl(light)}
varying vec3 vWorld;
varying vec3 vNormal;
varying float vOpen;
varying float vGreen;
void main() {
	vec3 p = vWorld;
	vec3 n = normalize(vNormal);
	if (!gl_FrontFacing) n = -n;
	vec3 view = normalize(cameraPosition - p);
	float px = length(fwidth(p)) * 0.6;
	float drip = step(vGreen, -0.5);
	float steep = 1.0 - smoothstep(0.55, 0.85, abs(n.y));
	float broad = noise3(p * 0.034);
	float mid = noise3(p * vec3(0.16, 0.2, 0.16) + 7.0);
	float small = noise3(p * 0.62 + 3.0 * broad);
	float fine = noise3(p * 2.3);
	// It has run down the walls and off the roof for ages, and left folds and ribs where it ran.
	float narrow = noise3(vec3(p.x * 0.75, p.y * 0.05, p.z * 0.75) + 1.6 * mid);
	float rib = mix(noise3(vec3(p.x * 0.15, p.y * 0.018, p.z * 0.15) + 1.3 * broad), narrow, 0.55 * distinct_(1.5, px * 4.0));
	float ribs = smoothstep(0.32, 0.68, noise3(p * 0.045 + 30.0)) * mix(steep, 1.0, drip) * (1.0 - step(0.001, vGreen));
	vec2 out_ = p.xz - ${vec(tartarus.x, tartarus.z)};
	float r = length(out_);
	float burnt = smoothstep(${f(tartarus.rim + 16)}, ${f(tartarus.bank)}, r) * step(${f(river.to - 4)}, p.z) * step(p.y, 60.0);
	float bed = noise2(vec2(p.y * 0.42 + 5.0 * broad + 1.2 * mid, 2.0));
	float high = 2.6 * mid + 0.62 * small * distinct_(1.6, px) + 0.16 * fine * distinct_(0.45, px) + 2.6 * abs(rib - 0.5) * ribs + 0.9 * bed * steep * (1.0 - ribs);
	high += 0.05 * noise3(p * 7.7) * distinct_(0.13, px) + (1.0 - steep) * (0.2 * abs(small - 0.5) + 0.12 * abs(fine - 0.5)) * distinct_(0.4, px);
	high += burnt * (0.7 * abs(small - 0.5) + 0.3 * abs(fine - 0.5) + 0.1 * noise3(p * 5.1)) * distinct_(0.4, px);
	vec3 rough = reliefNormal(n, dFdx(p), dFdy(p), dFdx(high), dFdy(high), mix(1.05, 0.5, drip) * (1.0 - smoothstep(0.7, 3.0, px)));
	vec3 colour = mix(vec3(0.25, 0.262, 0.295), vec3(0.45, 0.445, 0.44), smoothstep(0.2, 0.8, 0.5 * mid + 0.3 * broad + 0.2 * small));
	colour *= 0.78 + 0.44 * mix(0.5, fine, distinct_(0.45, px));
	colour = mix(colour, colour * vec3(1.13, 1.0, 0.84), smoothstep(0.5, 0.75, bed) * steep);
	// Lime where it dripped: paler, and wet.
	float lime = max(ribs * smoothstep(0.42, 0.7, rib + 0.3 * mid), 0.55 * drip);
	colour = mix(colour, vec3(0.49, 0.475, 0.44) * (0.8 + 0.35 * small), 0.62 * lime);
	float streak = noise3(vec3(p.x * 0.16, p.y * 0.022, p.z * 0.16) + 11.0) + 0.3 * (noise3(vec3(p.x * 0.9, p.y * 0.05, p.z * 0.9)) - 0.5) * distinct_(1.2, px * 5.0);
	colour *= 1.0 - 0.3 * smoothstep(0.5, 0.75, streak) * max(steep, drip);
	float hollow = mix(1.0, 0.55 + 0.9 * clamp(0.5 * mid + 0.5 * small, 0.0, 1.0), 0.65);
	float open = vOpen * hollow;
	float gloss = 0.16 + 0.5 * lime + 0.3 * smoothstep(3.0, -1.5, p.y) * step(${f(river.from - 8)}, p.z) * step(p.z, ${f(river.to + 5)});
	float green = max(vGreen, 0.0) * smoothstep(0.3, 0.55, 0.5 * small + 0.5 * fine + 0.35 * (vGreen - 0.5));
	if (green > 0.0) {
		// The meadow: short pale grass that has never seen the sun.
		float blade = mix(0.5, noise2(p.xz * vec2(39.0, 31.0)), distinct_(0.05, px));
		vec3 grass = mix(vec3(0.205, 0.235, 0.205), vec3(0.325, 0.345, 0.29), fbm2(p.xz * 0.31)) * (0.7 + 0.6 * blade);
		colour = mix(colour, grass, green);
		rough = normalize(mix(rough, n, 0.75 * green));
		gloss *= 1.0 - green;
		open = mix(open, vOpen, green);
	}
	// By the fire the rock is burnt black, and glows where that licks it.
	colour = mix(colour, vec3(0.115, 0.108, 0.11) * (0.45 + 1.1 * small * (0.4 + fine)), 0.9 * burnt);
	float hot = burnt * smoothstep(2.6, -0.4, p.y - ${f(tartarus.fire)} + 1.8 * (small - 0.5)) * smoothstep(${f(tartarus.island - 6)}, ${f(tartarus.island)}, r) * smoothstep(${f(tartarus.bank + 3)}, ${f(tartarus.bank - 1)}, r);
	vec3 seen = colour * litDown(p, rough, open) + glints(p, rough, view, gloss);
	seen += FIRE * hot * (0.45 + 0.5 * fine) * uFireMuch;
	// Where the pale light comes in, up in the shaft.
	seen = mix(seen, vec3(0.8, 0.88, 0.94), smoothstep(150.0, 178.0, p.y) * smoothstep(${f(well.wide + 16)}, ${f(well.wide + 4)}, offShaft(p)) * 0.8);
	gl_FragColor = vec4(hazed(seen, p), 1.0);
}
`.replace(
		"void main() {\n\tvec3 p",
		"/** 1 while a pixel is much smaller than what is so many metres wide, 0 once it is as wide. */\nfloat distinct_(float wide, float px) { return 1.0 - smoothstep(0.3, 0.9, px / wide); }\nvoid main() {\n\tvec3 p",
	);

const plainVertex = /* glsl */ `
varying vec3 vWorld;
varying vec3 vNormal;
varying vec2 vWhere;
void main() {
	vec4 world = modelMatrix * vec4(position, 1.0);
	vWorld = world.xyz;
	vNormal = normal;
	vWhere = uv;
	gl_Position = projectionMatrix * viewMatrix * world;
}
`;
export { plainVertex };
/** Black water. `uMirror`: what it throws back, by `uSeen`, from a place of the scene to one of that picture. */
export const riverFragment = (light: string) => /* glsl */ `
${downGlsl(light)}
uniform sampler2D uMirror;
uniform mat4 uSeen;
varying vec3 vWorld;
void main() {
	vec3 p = vWorld;
	vec3 way = cameraPosition - p;
	float d = length(way);
	vec3 view = way / d;
	// It goes slowly to the east, and turns round itself a little as it goes.
	vec2 q = p.xz * vec2(0.42, 0.9) - vec2(uClock * 0.16, 0.0);
	vec2 turn = vec2(noise2(q * 0.3), noise2(q * 0.3 + 9.0)) - 0.5;
	vec2 a = q + turn * 3.0;
	float near = 1.0 / (1.0 + d / 34.0);
	vec2 lean = vec2(fbm2(a + 3.0) - fbm2(a + vec2(3.7, 3.0)), fbm2(a + 5.0) - fbm2(a + vec2(5.0, 5.7)));
	lean += 0.6 * (vec2(noise2(p.xz * 3.1 - uClock * 0.35), noise2(p.zx * 3.3 + uClock * 0.3)) - 0.5) * near;
	vec4 at = uSeen * vec4(p, 1.0);
	vec2 uv = at.xy / at.w + lean * vec2(0.05, 0.16) * (0.16 + near);
	vec3 n = normalize(vec3(lean.x * 0.35, 1.0, lean.y * 0.35));
	float edge = 0.05 + 0.95 * pow(1.0 - max(dot(n, view), 0.0), 4.2);
	vec4 seen = texture2D(uMirror, clamp(uv, 0.002, 0.998));
	vec3 back = mix(airDown(reflect(-view, n)), seen.rgb, clamp(seen.a, 0.0, 1.0));
	vec3 deep = vec3(0.018, 0.026, 0.031) + vec3(0.03, 0.04, 0.042) * litDown(p, vec3(0.0, 1.0, 0.0), 1.0);
	vec3 colour = mix(deep, back, edge * 0.94);
	// Scum in long threads, where two currents meet.
	float thread = smoothstep(0.032, 0.0, abs(fbm2(p.xz * vec2(0.09, 0.2) + turn * 2.0 - vec2(uClock * 0.012, 0.0)) - 0.5)) * smoothstep(0.45, 0.7, noise2(p.xz * 0.9));
	colour += vec3(0.1, 0.11, 0.115) * thread * litDown(p, vec3(0.0, 1.0, 0.0), 1.0) * 1.6;
	gl_FragColor = vec4(hazed(colour, p), 1.0);
}
`;
/** The Styx between its rocks: `uv` is metres along it and how far aside, -1 to 1. */
export const streamFragment = (light: string) => /* glsl */ `
${downGlsl(light)}
varying vec3 vWorld;
varying vec3 vNormal;
varying vec2 vWhere;
void main() {
	vec3 p = vWorld;
	vec3 view = normalize(cameraPosition - p);
	float side = abs(vWhere.y);
	float along = vWhere.x - uClock * 2.6 * (1.15 - 0.5 * side * side);
	float a = fbm2(vec2(along * 0.75, vWhere.y * 5.5));
	float b = fbm2(vec2(along * 2.7 + 4.0 * a, vWhere.y * 15.0));
	float still = noise2(vec2(vWhere.x * 0.33, vWhere.y * 1.7 + 5.0));
	float white = 0.8 * smoothstep(0.5, 0.95, 0.42 * a + 0.34 * b + 0.42 * still) + 0.4 * smoothstep(0.62, 1.0, side) * b;
	vec3 n = normalize(normalize(vNormal) + vec3(b - 0.5, 0.0, a - 0.5) * 0.7);
	vec3 light_ = litDown(p, n, 1.0);
	vec3 colour = mix(vec3(0.075, 0.105, 0.12), vec3(0.66, 0.72, 0.75), clamp(white, 0.0, 1.0)) * (light_ * 1.5 + 0.035);
	colour += glints(p, n, view, 0.9);
	gl_FragColor = vec4(hazed(colour, p), smoothstep(1.0, 0.9, side));
}
`;

/** Fire that runs: \`uv\` is metres along it and metres from its middle; \`uFalls\` where it comes down free. */
export const fireFragment = (light: string) => /* glsl */ `
${downGlsl(light)}
uniform float uFalls;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec2 vWhere;
/** How far a place is from the crack between two plates, and a chance of the plate that it is on. */
vec2 plates(vec2 p) {
	vec2 cell = floor(p);
	float one = 9.0;
	float two = 9.0;
	float own = 0.0;
	for (int j = -1; j <= 1; j++)
		for (int i = -1; i <= 1; i++) {
			vec2 c = cell + vec2(float(i), float(j));
			float h = hash(vec3(c, 7.0));
			vec2 at = c + 0.5 + 0.42 * vec2(sin(h * 43.0), cos(h * 71.0)) - p;
			float d = dot(at, at);
			if (d < one) { two = one; one = d; own = h; } else if (d < two) two = d;
		}
	return vec2(sqrt(two) - sqrt(one), own);
}
void main() {
	vec3 p = vWorld;
	float px = length(fwidth(p));
	float side = vWhere.y;
	vec2 q = vec2(vWhere.x - uClock * mix(0.42, 5.5, uFalls), side);
	vec3 colour;
	if (uFalls > 0.5) {
		// Coming down it is torn into ropes, brightest where it is thickest, with skins of slag on them.
		float a = fbm2(vec2(q.x * 0.22, side * 1.1 + 3.0));
		float b = noise2(vec2(q.x * 0.8 + 2.0 * a, side * 3.1));
		float heat = clamp(1.25 - 1.3 * abs(a - 0.42) - 0.55 * b, 0.0, 1.0);
		heat *= smoothstep(1.0, 0.7, abs(side) / 4.2 + 0.35 * (b - 0.3));
		colour = mix(vec3(0.24, 0.07, 0.035), vec3(1.05, 0.36, 0.1), smoothstep(0.1, 0.55, heat));
		colour = mix(colour, vec3(1.5, 0.98, 0.5), smoothstep(0.6, 0.98, heat));
		if (heat < 0.06) discard;
		gl_FragColor = vec4(hazed(colour * uFireMuch, p), 1.0);
		return;
	}
	vec2 bent = q + 1.5 * (vec2(noise2(q * 0.35), noise2(q * 0.35 + 7.0)) - 0.5);
	vec2 big = plates(bent * 0.3);
	vec2 less = plates(bent * 1.15 + 11.0);
	float open = noise2(vWhere * vec2(0.11, 0.24) - vec2(uClock * 0.03, 0.0));
	// Where it is quick, in the middle, its skin has torn; by the banks it is thick and whole.
	float quick = smoothstep(8.0, 1.5, abs(side)) * 0.55 + 0.75 * smoothstep(0.42, 0.78, open);
	float crack = smoothstep(0.05 + 0.3 * quick, 0.0, big.x) + 0.55 * smoothstep(0.02 + 0.2 * quick, 0.0, less.x) * smoothstep(0.35, 0.8, quick + 0.3 * less.y);
	float melt = smoothstep(0.78, 1.12, quick + 0.35 * fbm2(bent * 0.9));
	float heat = clamp(max(crack, melt) * (0.8 + 0.4 * noise2(bent * 2.6)), 0.0, 1.0);
	float skin_ = 0.5 * fbm2(bent * 2.2) + 0.5 * noise2(bent * vec2(9.0, 5.0));
	vec3 n = reliefNormal(vec3(0.0, 1.0, 0.0), dFdx(p), dFdy(p), dFdx(0.35 * min(big.x, 0.5) + 0.16 * skin_), dFdy(0.35 * min(big.x, 0.5) + 0.16 * skin_), 1.0 - smoothstep(0.2, 0.9, px));
	vec3 view = normalize(cameraPosition - p);
	vec3 crust = vec3(0.105, 0.092, 0.09) * (0.6 + 0.9 * skin_) * (0.3 + uSkyAmbient + FIRE * 0.65 * (0.35 + 0.65 * max(n.y, 0.0)));
	crust += FIRE * 0.11 * smoothstep(0.35, 0.0, big.x) + 0.08 * pow(max(dot(reflect(-view, n), vec3(0.0, 1.0, 0.0)), 0.0), 8.0) * vec3(0.5, 0.42, 0.4);
	vec3 glow = mix(vec3(0.5, 0.1, 0.035), vec3(1.15, 0.43, 0.12), smoothstep(0.08, 0.5, heat));
	glow = mix(glow, vec3(1.5, 0.98, 0.5), smoothstep(0.62, 1.0, heat));
	colour = mix(crust, glow, smoothstep(0.05, 0.32, heat));
	gl_FragColor = vec4(hazed(colour * uFireMuch, p), 1.0);
}
`;

/** Asphodels (../grass/asphodel.ts) in this light. */
export const flowerFragment = (light: string) => /* glsl */ `
${downGlsl(light)}
${asphodelGlsl}
void main() {
	vec3 n = normalize(vNormal);
	if (dot(n, cameraPosition - vWorld) < 0.0) n = -n;
	vec3 seen = asphodelColour() * (litDown(vWorld, normalize(n + vec3(0.0, 1.2, 0.0)), 1.0) + (vPart > 1.5 ? 0.075 : 0.0));
	gl_FragColor = vec4(hazed(seen, vWorld), 1.0);
}
`;

/** Lights as one sees them from afar, and the souls: \`aGlow\` is how wide each is, and which it is: a lamp, 0, a soul, 1, or a puff of steam, 2. */
export const glowVertex = /* glsl */ `
attribute vec3 aGlow;
uniform float uTall;
uniform float uClock;
varying float vKind;
varying float vOwn;
varying float vFar;
varying float vFade;
void main() {
	vec3 at = position;
	vKind = aGlow.y;
	vOwn = aGlow.z;
	float rise = fract(uClock * 0.045 + vOwn);
	vFade = 1.0;
	if (vKind > 1.5) {
		at += vec3(4.0 * rise + 2.2 * sin(vOwn * 90.0), 13.0 * rise, 3.0 * sin(vOwn * 47.0));
		vFade = smoothstep(0.0, 0.2, rise) * (1.0 - rise) * (1.0 - rise);
	} else if (vKind > 0.5) at += vec3(sin(uClock * 0.13 + vOwn * 40.0) * 2.4, 0.35 * sin(uClock * 0.41 + vOwn * 17.0), cos(uClock * 0.11 + vOwn * 23.0) * 2.4);
	vec4 seen = viewMatrix * vec4(at, 1.0);
	// (A hand's breadth nearer than it is: else half of it would be in the wall that it hangs on.)
	seen.xyz *= 1.0 - 0.35 / max(-seen.z, 1.0);
	vFar = -seen.z;
	gl_Position = projectionMatrix * seen;
	gl_PointSize = clamp(aGlow.x * (vKind > 1.5 ? 0.5 + rise : 1.0) * uTall * projectionMatrix[1][1] * 0.5 / vFar, 2.0, 460.0);
}
`;
export const glowFragment = /* glsl */ `
uniform vec3 uLampColour;
uniform float uClock;
varying float vKind;
varying float vOwn;
varying float vFar;
varying float vFade;
uniform float uFireMuch;
void main() {
	float r = length(gl_PointCoord - 0.5) * 2.0;
	float soft = max(1.0 - r, 0.0);
	float beat = 0.88 + 0.12 * sin(uClock * (5.0 + 3.0 * vOwn) + vOwn * 60.0) * sin(uClock * 2.3 + vOwn * 20.0);
	vec3 colour = vKind > 0.5
		? vec3(0.42, 0.5, 0.56) * (0.42 * pow(soft, 2.6) + 0.5 * smoothstep(0.86, 1.0, soft)) * (0.6 + 0.4 * sin(uClock * 0.5 + vOwn * 30.0))
		: uLampColour * (0.32 * pow(soft, 3.4) + 1.1 * smoothstep(0.86, 0.97, soft) * smoothstep(12.0, 40.0, vFar)) * beat;
	if (vKind > 1.5) {
		float puff = pow(soft, 1.5) * vFade;
		gl_FragColor = vec4(vec3(0.42, 0.29, 0.22) * puff * 0.3 * uFireMuch, puff * 0.22 * uFireMuch);
		return;
	}
	gl_FragColor = vec4(colour * exp(-vFar / 520.0), 0.0);
}
`;
/** The pale light on its way down, seen in the dust. \`uv.y\`: 0 at its foot, 1 up in the roof. */
export const shaftFragment = /* glsl */ `
uniform vec3 uSunColour;
uniform float uClock;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec2 vWhere;
float h21(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float soft(vec2 p) { vec2 i = floor(p); vec2 q = fract(p); q = q * q * (3.0 - 2.0 * q); return mix(mix(h21(i), h21(i + vec2(1, 0)), q.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), q.x), q.y); }
void main() {
	vec3 view = normalize(cameraPosition - vWorld);
	float middle = pow(abs(dot(normalize(vNormal), view)), 1.7);
	float ray = 0.62 + 0.5 * soft(vec2(vWhere.x * 26.0, vWhere.y * 1.4)) + 0.25 * soft(vec2(vWhere.x * 61.0, vWhere.y * 2.0 - uClock * 0.02));
	float ends = smoothstep(0.0, 0.42, vWhere.y) * smoothstep(1.0, 0.8, vWhere.y);
	gl_FragColor = vec4(uSunColour * 0.085 * middle * ray * ends * smoothstep(3.0, 26.0, length(cameraPosition - vWorld)), 0.0);
}
`;
/** A fire in a bowl: \`uv\` across and up, 0 to 1, on a board that always looks at the eye. */
export const flameVertex = /* glsl */ `
attribute vec4 aAt;
varying vec2 vWhere;
varying float vOwn;
varying float vFar;
void main() {
	vec2 to = normalize(cameraPosition.xz - aAt.xz + 1e-4);
	vec3 at = aAt.xyz + vec3(to.y * position.x, position.y, -to.x * position.x) * aAt.w;
	vWhere = position.xy;
	vOwn = fract(aAt.x * 0.37 + aAt.z * 0.71);
	vFar = length(cameraPosition - at);
	gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
}
`;
export const flameFragment = /* glsl */ `
uniform float uClock;
varying vec2 vWhere;
varying float vOwn;
varying float vFar;
float h21(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float soft(vec2 p) { vec2 i = floor(p); vec2 q = fract(p); q = q * q * (3.0 - 2.0 * q); return mix(mix(h21(i), h21(i + vec2(1, 0)), q.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), q.x), q.y); }
void main() {
	float t = uClock * 1.5 + vOwn * 40.0;
	float up = vWhere.y;
	float x = vWhere.x + 0.3 * up * (soft(vec2(up * 1.6 - t * 1.3, vOwn * 9.0)) - 0.5) + 0.12 * up * (soft(vec2(vWhere.x * 5.0, up * 3.0 - t * 2.2)) - 0.5);
	float torn = 0.6 * soft(vec2(x * 6.0 + vOwn * 7.0, up * 2.6 - t * 2.0)) + 0.4 * soft(vec2(x * 15.0, up * 6.0 - t * 3.4));
	float wide = 0.4 * sqrt(max(1.0 - up, 0.0)) * smoothstep(-0.08, 0.16, up);
	float heat = clamp((1.0 - abs(x) / max(wide, 1e-3)) * (1.25 - 0.4 * up) - torn * (0.2 + 1.35 * up), 0.0, 1.0);
	vec3 fire = mix(vec3(0.75, 0.2, 0.06), vec3(1.2, 0.56, 0.18), smoothstep(0.02, 0.3, heat));
	fire = mix(fire, vec3(1.45, 1.08, 0.6), smoothstep(0.25, 0.7, heat));
	float thick = smoothstep(0.0, 0.26, heat);
	gl_FragColor = vec4(fire * thick * exp(-vFar / 420.0), 0.7 * thick);
}
`;
