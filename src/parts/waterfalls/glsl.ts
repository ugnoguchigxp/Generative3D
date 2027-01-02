/**
 * Water that falls (../../algorithms/waterfall), its pool, and the lumps thrown off it. The pattern on what falls is read at
 * the seconds since the water left the lip, less the clock: so it goes as the water does, and hangs on the second alone.
 */

/** Seconds after which the whole pattern comes round again: a clock that ran on would leave no digits for the fine of it. */
export const ROUND = 144;
/** How many billows of the spray go by at the foot, on what falls and on the pool, until the clock comes round. */
const [VEIL, SPRAY] = [13, 72] as const;
const f = (n: number) => n.toFixed(4);

/** Light that has gone about in foam or spray: the sun's, not quite as yellow or red as that is when it is low. Needs `common`. */
export const whiteGlsl = /* glsl */ `
vec3 sunInWhite() { return mix(uSunColour, vec3(dot(uSunColour, vec3(0.333))), 0.6); }
`;

/** Needs `common`. */
const wetNoiseGlsl = /* glsl */ `
/** Smooth noise that comes round after \`many\` rows. */
float wetNoise(vec2 p, float many, float k) {
	vec2 i = floor(p);
	vec2 g = p - i;
	g = g * g * (3.0 - 2.0 * g);
	float r0 = mod(i.y, many);
	float r1 = mod(i.y + 1.0, many);
	return mix(
		mix(hash(vec3(i.x, r0, k)), hash(vec3(i.x + 1.0, r0, k)), g.x),
		mix(hash(vec3(i.x, r1, k)), hash(vec3(i.x + 1.0, r1, k)), g.x), g.y);
}
`;
/**
 * `vec3 skyShut(vec3 d)`: the sky, or what stands before it between the sides of a valley: woods and rock in the shade. Needs `common`, `groundNoise` and `uShut`.
 */
const shutGlsl = /* glsl */ `
vec3 skyShut(vec3 d) {
	if (uShut <= 0.0) return skyAt(d);
	vec3 leaves = mix(vec3(0.075, 0.095, 0.06), vec3(0.17, 0.2, 0.12), noise2(vec2(atan(d.x, d.z) * 9.0, d.y * 14.0)));
	float open = smoothstep(uShut - 0.12, uShut + 0.12, d.y + 0.16 * (noise2(vec2(atan(d.x, d.z) * 6.0, 3.0)) - 0.5));
	return mix(leaves * (uSkyAmbient + 0.35 * uSunColour * uSunStrength), skyAt(d), open);
}
`;
/** `vec3 inValley()`: how much of the light there is comes down into it; a low sun, or the moon, is not seen from its floor. Needs `common`. */
export const valleyGlsl = /* glsl */ `
uniform float uShut;
/** In a scene whose light is told as eyes see it that have got used to the shade: how much of it white water throws back at most, or it was all one; and how far that takes on no colour from the sky. 0 and 0 where it is not. */
uniform vec2 uUsed;
vec3 inValley() {
	if (uUsed.x <= 0.0) return vec3(1.0 - 0.4 * min(1.0, uShut * 1.4) * smoothstep(0.42, 0.12, uSunDir.y));
	float light = dot(uSkyAmbient, vec3(0.333));
	return min(1.0, uUsed.x / light) * mix(vec3(1.0), light / max(uSkyAmbient, vec3(0.02)), uUsed.y);
}
`;
/** Needs `common`. */
const patternGlsl = /* glsl */ `
${wetNoiseGlsl}
/** What torn water and what hangs in the air look like (../../algorithms/waterfall/torn.ts). */
uniform sampler2D uTorn;
uniform sampler2D uVeil;
/** How often each layer of the pattern comes down until the clock is round: a whole number, or it would jump there. */
uniform vec3 uBeats;
/** How far it holds together in threads to its foot, 0 to 1. */
uniform float uStrings;
struct Torn {
	/** How the foam lies, about 0.5 in the middle; how it stands out; how much its lumps cover; and how much of all this can be seen from here. */
	float foam;
	float high;
	float lumps;
	float told;
	/** Threads of it that reach from far up to far down, and fine ones in those. */
	float ropes;
	float hairs;
};
/** \`u\`: metres along the lip; \`heavy\` and \`light\`: seconds since it left that, less the clock. \`size\`: how large its lumps are, 1 for a great fall; \`apart\`: how far it has come apart into them, 0 to 1; \`falls\`: 0 on the river. */
Torn tornAt(float u, float heavy, float light, float size, float apart, float falls) {
	float w = u / size;
	Torn t;
	// (Noise of its own beside the picture, or from far off one would see that come again and again.)
	t.ropes = 0.5 * texture2D(uVeil, vec2(w / 17.0 + 0.3, heavy / ${f(ROUND / 16)})).r + 0.5 * wetNoise(vec2(w / 5.3, heavy / 1.5), 96.0, 3.0);
	t.hairs = texture2D(uVeil, vec2(w / 4.1 + 0.7, heavy / ${f(ROUND / 24)} + 0.4)).b;
	if (falls < 1.0) {
		// (On the river no wave lies in one row with the next.)
		float skewed = heavy + 2.6 * noise2(vec2(w / 5.7, 7.0)) + 1.1 * noise2(vec2(w / 1.9, 17.0));
		t.ropes = mix(wetNoise(vec2(w / 5.3, skewed / 1.5), 96.0, 3.0), t.ropes, falls);
		t.hairs = mix(0.6 * wetNoise(vec2(w / 2.1, skewed / 0.75), 192.0, 5.0) + 0.4 * wetNoise(vec2(w / 0.7, skewed / 0.36), 400.0, 6.0), t.hairs, falls);
	}
	float bend = 0.9 * (texture2D(uVeil, vec2(w / 41.0, heavy / ${f(ROUND / 32)})).b - 0.5);
	// (Nor does one part of it come down in step with the next, or one would see its lumps come again.)
	float late = 1.6 * texture2D(uVeil, vec2(w / 61.0, 0.37)).r;
	heavy += late;
	light += 1.3 * late;
	// (Heavy lumps overtake the light ones.)
	vec4 heavies = texture2D(uTorn, vec2((w + bend) / 12.5, -heavy * uBeats.x / ${f(ROUND)}));
	vec4 lights = texture2D(uTorn, vec2(w / 7.9 + 0.37, 0.2 - light * uBeats.y / ${f(ROUND)}));
	float cover = 0.58 * heavies.g + 0.3 * lights.g + 0.42 * (t.ropes - 0.5) + 0.14 * (t.hairs - 0.5);
	float bright = 0.6 * heavies.r + 0.4 * lights.r;
	// A low fall is down before it is all in lumps: threads of it hold together.
	float strings = texture2D(uVeil, vec2(w / 2.3 + 0.1, heavy / ${f(ROUND / 64)})).b;
	cover = mix(cover, 0.44 + 0.34 * (heavies.g - 0.5) + 0.4 * (t.ropes - 0.5) + 0.5 * (strings - 0.5), uStrings);
	t.told = 1.0 - smoothstep(0.15, 0.9, fwidth(w));
	t.lumps = cover;
	t.foam = 0.52 + 0.55 * (t.ropes - 0.5) + 0.35 * (t.hairs - 0.5) + 0.55 * apart * (cover - 0.5);
	t.high = mix(0.52 + 0.4 * (t.ropes - 0.5) + 0.7 * (t.hairs - 0.5), 1.35 * bright - 0.12 + 0.3 * (t.ropes - 0.5), apart);
	return t;
}
`;

export const fallVertex = /* glsl */ `
/** Metres along the lip, seconds since it left that, the same for spray, and metres thick. */
attribute vec4 aWater;
/** How far it has broken up, how many times as wide as at the lip it lies, how much of its way down lies behind it, and whether it runs over rock. */
attribute vec4 aState;
/** How far in from the nearest edge it lies: 1 as far as that is frayed at the foot, or a third of the way across. */
attribute float aSide;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec4 vWater;
varying vec4 vState;
varying float vSide;
void main() {
	vec4 world = modelMatrix * vec4(position, 1.0);
	vWorld = world.xyz;
	vNormal = normal;
	vWater = aWater;
	vState = aState;
	vSide = aSide;
	gl_Position = projectionMatrix * viewMatrix * world;
}
`;

/** `light`: `common`, `groundNoise`, `shadowGlsl` and `landLight`. */
export const fallFragment = (light: string) => /* glsl */ `
${light}
${whiteGlsl}
${patternGlsl}
uniform float uFall;
uniform float uLumps;
uniform float uSpray;
uniform vec3 uDeep;
/** The colour of water that light comes through. */
uniform vec3 uThin;
/** How large the threads are that it runs over rock in. */
uniform float uRills;
/** How high the sides of the valley stand all round, as the sine of that angle: 0 where there are none. */
${valleyGlsl}
${shutGlsl}
/** Seconds that the pattern lies off from that of the skin before it. */
uniform float uAside;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec4 vWater;
varying vec4 vState;
varying float vSide;
/** Water on rock: threads of it a hand wide side by side, straight down that; and grains of foam that go down each. */
struct Rills {
	/** How much water there is, about 0.5 in the middle; how it stands out; and how bright the foam on it is. */
	float much;
	float high;
	float foam;
};
/** \`dx\` and \`dy\`: how \`u\`, \`y\` and \`t\` change from one pixel to the next. (Where one thread becomes two the place in a picture leaps: asked by itself, that would be read as if from far away.) */
Rills rillsAt(float u, float y, float t, float size, float stretch, vec3 dx, vec3 dy) {
	// (Where it spreads one thread becomes two, and those two again.)
	float more = log2(max(stretch, 1.0));
	float twice = exp2(floor(more));
	float next = smoothstep(0.25, 0.75, fract(more));
	float w = u + size * (0.5 * noise2(vec2(u / (2.6 * size), y / (6.0 * size)) + 3.0) + 0.22 * noise2(vec2(u / (0.8 * size), y / (1.7 * size)) + 7.0) - 0.36);
	float broad = noise2(vec2(w / (1.9 * size), y / (34.0 * size)) + 5.0);
	// (It keeps to its ways: between those the rock is all but bare.)
	float ways = texture2D(uVeil, vec2(u / (47.0 * size) + 0.15, y / (260.0 * size))).r;
	// (The rock has little steps all the way down: each spreads the water, and stirs it up.)
	float step_ = texture2D(uVeil, vec2(u / (37.0 * size), y / (23.0 * size)) + 0.2).b;
	vec2 one = vec2(w * twice / (7.4 * size), y / (290.0 * size));
	vec2 gone = vec2(w * twice / (5.2 * size), -(t + 2.3 * step_ + 3.1 * noise2(vec2(w / (2.4 * size), 5.0))) * uBeats.z / ${f(ROUND)});
	vec2 perOne = vec2(twice / (7.4 * size), 1.0 / (290.0 * size));
	vec2 perGone = vec2(twice / (5.2 * size), uBeats.z / ${f(ROUND)});
	vec4 strands = textureGrad(uVeil, one, dx.xy * perOne, dy.xy * perOne);
	vec4 lumps = textureGrad(uTorn, gone, dx.xz * perGone, dy.xz * perGone);
	if (next > 0.0) {
		vec2 split = vec2(2.0, 1.0);
		strands = mix(strands, textureGrad(uVeil, one * split, dx.xy * perOne * split, dy.xy * perOne * split), next);
		lumps = mix(lumps, textureGrad(uTorn, gone * split, dx.xz * perGone * split, dy.xz * perGone * split), next);
	}
	vec2 perHair = vec2(twice / (1.7 * size), 1.0 / (150.0 * size));
	float hairs = textureGrad(uVeil, vec2(w, y) * perHair + 0.6, dx.xy * perHair, dy.xy * perHair).b;
	Rills r;
	r.much = 0.58 + 0.5 * (ways - 0.5) + 0.26 * (broad - 0.5) + 0.3 * (strands.b - 0.5) + 0.34 * (hairs - 0.5) + 0.07 * (step_ - 0.5) + 0.1 * (lumps.g - 0.5);
	r.high = 0.5 + 0.34 * (strands.b - 0.5) + 0.36 * (hairs - 0.5) + 0.75 * (lumps.r - 0.42) + 0.2 * (step_ - 0.5);
	r.foam = 0.5 + 0.3 * (strands.b - 0.5) + 0.4 * (hairs - 0.5) + 0.5 * (lumps.g - 0.5) + 0.3 * (step_ - 0.5);
	return r;
}
void main() {
	float falls = step(0.0, vWater.y);
	Torn t = tornAt(vWater.x + uAside * 3.0, vWater.y - uFall + uAside, vWater.z - uFall + uAside, uLumps, smoothstep(0.25, 1.2, vState.x), falls);
	// Over rock it keeps to the same threads.
	float touch = vState.w;
	Rills on = Rills(0.5, 0.5, 0.5);
	vec3 along = vec3(vWater.x, vWorld.y, vWater.y);
	vec3 dx = dFdx(along);
	vec3 dy = dFdy(along);
	if (touch > 0.0) {
		on = rillsAt(vWater.x + uAside * 3.0, vWorld.y, vWater.y - uFall, uRills, vState.y, dx, dy);
		t.foam = mix(t.foam, on.foam, touch);
		t.high = mix(t.high, on.high, touch);
	}
	float broken = vState.x;
	float over = max(smoothstep(0.08, 1.05, broken), 0.8 * touch);
	// What of it is white: along the ropes first, and in the end all of it.
	float edge = mix(0.8, 0.12, over);
	float soft = mix(0.32, 0.13, t.told);
	float foam = smoothstep(edge - soft, edge + soft, t.foam);
	vec3 toEye = cameraPosition - vWorld;
	float dist = length(toEye);
	vec3 view = toEye / dist;
	vec3 own = normalize(vNormal);
	if (!gl_FrontFacing) own = -own;
	// (Seen along its face there is nothing to be made out of how it stands.)
	float stands = t.high * uLumps * mix(0.25, 0.8, over) * (0.35 + 0.65 * falls);
	float faces = smoothstep(0.06, 0.45, dot(own, view));
	vec3 n = reliefNormal(own, dFdx(vWorld), dFdy(vWorld), dFdx(stands), dFdy(stands), 0.28 * faces);
	float shade = shadowAt(vWorld, own);
	float sunny = uSunStrength * (1.0 - 0.9 * shade * uShadowStrength);
	// Whole water: the green of a deep glass, brighter where it is thin and where the sun is behind it, and the sky on it.
	float thick = max(vWater.w, 0.0);
	float through = exp(-thick * 0.9);
	vec3 body = mix(uDeep, uThin, 0.75 * through + 0.12 * t.foam);
	float behind = pow(max(dot(-view, uSunDir), 0.0), 2.0);
	vec3 lit = uSkyAmbient * 0.85 + uSunColour * sunny * (0.3 + 0.32 * max(dot(n, uSunDir), 0.0) + 0.6 * behind * through);
	vec3 glassN = normalize(mix(own, n, 0.55));
	float fres = 0.02 + 0.98 * pow(1.0 - max(dot(glassN, view), 0.0), 5.0);
	vec3 back = reflect(-view, glassN);
	back.y = abs(back.y);
	vec3 glass = mix(body * lit, skyShut(back), min(fres, 0.75) * (0.55 + 0.45 * uSkyAmbient.b));
	glass += uSunColour * uGlint * (1.0 - shade) * 2.5 * pow(max(dot(back, uSunDir), 0.0), 160.0);
	// White water: light goes about in it, so that its shaded side is bright too, and the hollows between its lumps are blue and grey.
	// (Of much water, that is white all through, one sees less of how it stands.)
	float hollow = smoothstep(0.12, 0.9, mix(t.high, 0.6, 0.45 * (1.0 - exp(-9.0 * thick)) * (1.0 - touch)));
	float ndl = dot(n, uSunDir);
	vec3 foamLight = uSkyAmbient * mix(0.86, 1.12, n.y * 0.5 + 0.5) + sunInWhite() * sunny * (0.2 + 0.5 * max(ndl, 0.0) + 0.12 * (ndl * 0.5 + 0.5));
	// (What is thin has the sun in it from behind too.)
	foamLight += sunInWhite() * sunny * 0.45 * max(-ndl, 0.0) * exp(-22.0 * thick);
	vec3 white = mix(vec3(0.5, 0.56, 0.59), vec3(1.24, 1.245, 1.235), hollow) * foamLight;
	vec3 colour = mix(glass, white, foam);
	// Down in its own spray.
	vec2 drifts = vec2(vWater.x / (uLumps * 34.0), vWorld.y / (uLumps * 27.0) - uFall * ${f(VEIL)} / ${f(ROUND)});
	float veil = uSpray * smoothstep(0.42, 1.02, vState.z) * (0.4 + 0.6 * texture2D(uVeil, drifts).r);
	vec3 air = vec3(0.86, 0.885, 0.89) * (uSkyAmbient + sunInWhite() * sunny * 0.5);
	// (And where it strikes the pool there is nothing else to be seen. What runs over rock throws up little on the way.)
	colour = mix(colour, air, max(clamp(veil, 0.0, 0.62) * (1.0 - 0.75 * touch), 0.85 * uSpray * smoothstep(mix(0.88, 0.96, touch), 1.0, vState.z)));
	// Where there is much of it one sees nothing through it. Of a little, once it is torn up, there is a thin veil, and its lumps in that.
	float dense = 1.0 - exp(-26.0 * thick);
	float apart = smoothstep(0.35, 1.2, broken) * falls;
	float further = smoothstep(0.8, 2.6, broken);
	float least = mix(0.26, 0.5, further) - 0.14 * dense;
	float lump = smoothstep(least, least + 0.36, t.lumps);
	float haze = mix(0.3, 1.0, dense) * (1.0 - 0.45 * further * (1.0 - dense)) * mix(smoothstep(-0.05, 0.5, t.lumps + 0.4 * (t.hairs - 0.5)), 1.0, dense);
	float there = mix(1.0, lump + haze * (1.0 - lump), apart);
	// (Where there is hardly any it is nothing but threads from the first.)
	there *= smoothstep(0.0, 0.06, thick / (0.02 + thick) * 0.5 - 0.05 + (0.18 + 0.5 * exp(-12.0 * thick)) * (t.foam - 0.5));
	// (On rock its threads alone say where there is some: the less of it, the fewer.)
	float dry = mix(0.26, 0.56, exp(-34.0 * thick)) + 0.5 * (1.0 - smoothstep(0.0, 0.001, thick));
	float a = mix(there, smoothstep(dry - 0.13, dry + 0.17, on.much) * mix(0.62, 1.0, smoothstep(0.3, 0.6, on.foam)), touch);
#ifdef SEEPS
	// Threads out of the rock, each from a height of its own, that come apart into drops in the air.
	float begins = 0.6 * noise2(vec2(vWater.x / 1.9, 3.0)) + 0.35 * noise2(vec2(vWater.x / 0.5, 9.0));
	float since = max(0.0, vWater.y - begins);
	float lines = 0.52 * noise2(vec2(vWater.x / 1.2, 3.0)) + 0.48 * noise2(vec2(vWater.x / 0.34, 11.0)) + 0.16 * (t.hairs - 0.5) + 0.3 * (noise2(vec2(vWater.x / 6.5, 21.0)) - 0.55);
	float few = 0.52 + 0.05 * smoothstep(0.3, 1.0, vState.z);
	float drops = smoothstep(0.1, 0.62, t.lumps + 0.5 * (t.hairs - 0.5));
	a = min(1.0, since * 5.0) * smoothstep(few - 0.07, few + 0.14, lines) * mix(0.9, 0.3 + 0.7 * drops, smoothstep(0.05, 0.9, since));
	colour *= 0.9;
	a *= smoothstep(0.0, 0.004, thick);
#endif
#ifdef BEHIND
	// (In the shade of what falls before it; at its foot it is lost in the spray.)
	colour = mix(colour * 0.78, air, min(1.0, 1.4 * uSpray) * smoothstep(0.55, 0.95, vState.z));
	// (What runs over rock has nothing behind it.)
	a *= 1.0 - touch;
#endif
	// Whole water is clear: as far as it is thin one sees what is behind it.
	a *= mix(min(1.0, 1.0 - 0.9 * exp(-thick * 3.2) + fres + dot(glass, vec3(0.08))), 1.0, max(foam, 1.0 - falls));
	// All its edges are frayed, the further down the more: its lumps go out over them, and the veil ends before.
	float down = smoothstep(0.0, 0.35, vWater.y);
	float frays = mix(0.25, 1.0, clamp(vState.z, 0.0, 1.0));
#ifdef BEHIND
	frays *= 1.6;
#endif
	float side = vSide / frays;
	a *= mix(1.0, smoothstep(0.0, 0.5, side - 0.75 * (1.0 - mix(clamp(1.5 * t.lumps - 0.2, 0.0, 1.0), on.much, touch)) + 0.1), down);
	if (a < 0.02) discard;
	gl_FragColor = vec4(fogged(colour * inValley(), dist, view), a);
}
`;

export const poolVertex = /* glsl */ `
/** Metres a second along x and z, how thick foam lies, and metres to where the water comes down. */
attribute vec4 aWater;
varying vec3 vWorld;
varying vec4 vWater;
void main() {
	vec4 world = modelMatrix * vec4(position, 1.0);
	vWorld = world.xyz;
	vWater = aWater;
	gl_Position = projectionMatrix * viewMatrix * world;
}
`;

/** `light`: as above. The foam goes with the water; that is not as fast everywhere, so there are two sets of it, each made anew while only the other shows. */
export const poolFragment = (light: string) => /* glsl */ `
${light}
${whiteGlsl}
${wetNoiseGlsl}
uniform float uFall;
/** How large its waves are: 1 under a great fall. */
uniform float uLumps;
uniform vec3 uDeep;
uniform float uSpray;
/** Metres from the foot to where it ends in the stream that leaves it: there one sees more and more of its bed; 0 where it has no end. */
uniform float uEnds;
uniform vec2 uAt;
${valleyGlsl}
${shutGlsl}
varying vec3 vWorld;
varying vec4 vWater;
/** How high waves and foam stand at p, and how white it is there. */
vec2 facesOf(vec2 p, float px) {
	float far = 1.0 - smoothstep(0.4, 1.6, px / uLumps);
	float swell = noise2(p / (7.0 * uLumps)) + 0.5 * noise2(p / (2.9 * uLumps) + 4.0) + mix(0.12, 0.25 * noise2(p / (1.1 * uLumps) + 9.0), far);
	// (Foam lies in threads between the places where the water wells up, and those in finer ones.)
	vec2 q = p / uLumps + 3.0 * vec2(noise2(p / (9.0 * uLumps) + 2.0), noise2(p / (9.0 * uLumps) + 31.0));
	float wide = 1.0 - abs(2.0 * noise2(q / 13.0 + 1.7) - 1.0);
	float mid = 1.0 - abs(2.0 * noise2(q / 4.6 + 7.1) - 1.0);
	float bits = mix(0.6, 1.0 - abs(2.0 * noise2(q / 1.5 + 5.0) - 1.0), far);
	// (And in patches, with a grain of its own where one stands near.)
	float patches = noise2(q / 6.0 + 13.0);
	float near = 1.0 - smoothstep(0.08, 0.3, px / uLumps);
	float grain = near > 0.0 ? near * (fbm2(q * 2.6) - 0.5) : 0.0;
	return vec2(swell, 0.2 * wide * wide + 0.27 * mid * mid + 0.17 * bits * bits + 0.36 * patches + 0.45 * grain);
}
void main() {
	vec3 toEye = cameraPosition - vWorld;
	float dist = length(toEye);
	vec3 view = toEye / dist;
	// (From where the fall stands: the same picture wherever the scene has its middle.)
	vec2 p = vWorld.xz - uAt;
	float px = max(length(dFdx(p)), length(dFdy(p)));
	float LASTS = 3.0 + 3.0 * uLumps;
	float turns = floor(${f(ROUND)} / LASTS);
	float at = uFall / ${f(ROUND)} * turns + noise2(p / (40.0 * uLumps));
	vec2 seen = vec2(0.0);
	vec2 lean = vec2(0.0);
	float e = max(0.35 * uLumps, px);
	for (int k = 0; k < 2; k++) {
		float t = at + 0.5 * float(k);
		float age = fract(t);
		vec2 from = p - vWater.xy * (age - 0.5) * (${f(ROUND)} / turns) + 17.3 * mod(floor(t), turns) + 5.3 * float(k);
		float much = 1.0 - abs(2.0 * age - 1.0);
		vec2 here = facesOf(from, px);
		seen += much * here;
		lean += much * vec2(facesOf(from + vec2(e, 0.0), px).x - here.x, facesOf(from + vec2(0.0, e), px).x - here.x) / e * uLumps;
	}
	float foamy = vWater.z;
	float rough = mix(0.1, 0.75, foamy) * (1.0 - smoothstep(0.5, 6.0, px / uLumps));
	vec3 n = normalize(vec3(-lean.x * rough, 1.0, -lean.y * rough));
	float shade = shadowAt(vWorld, vec3(0.0, 1.0, 0.0));
	float sunny = uSunStrength * (1.0 - 0.9 * shade * uShadowStrength);
	float edge = mix(0.86, 0.02, pow(foamy, 0.6));
#ifdef FOAM
	// (On still water it breaks up into patches a step from where the fall strikes.)
	edge = max(edge, mix(0.38, 0.7, smoothstep(0.0, 0.4, vWater.w / uEnds)));
#endif
	float foam = smoothstep(edge - 0.12, edge + 0.2, seen.y);
	vec3 back = reflect(-view, n);
	back.y = abs(back.y);
	float fres = 0.02 + 0.98 * pow(1.0 - max(dot(n, view), 0.0), 5.0);
	vec3 light = uSkyAmbient + uSunColour * sunny * (0.25 + 0.45 * max(dot(n, uSunDir), 0.0));
	// (Air stirred into it makes it paler, the more the nearer the fall.)
	vec3 colour = mix(mix(uDeep, vec3(0.42, 0.57, 0.52), 0.15 + 0.6 * foamy) * light, skyShut(back), min(fres, 0.8));
	colour += uSunColour * uGlint * (1.0 - shade) * 1.6 * pow(max(dot(back, uSunDir), 0.0), 220.0);
	vec3 white = mix(vec3(0.62, 0.69, 0.7), vec3(0.86, 0.88, 0.875), smoothstep(0.35, 0.8, seen.y)) * (uSkyAmbient + sunInWhite() * sunny * (0.25 + 0.42 * max(dot(n, uSunDir), 0.0)));
	colour = mix(colour, white, foam);
	// In the spray at the foot.
	vec3 air = vec3(0.86, 0.885, 0.89) * (uSkyAmbient + sunInWhite() * sunny * 0.5);
	float off = max(vWater.w, 0.0) / (uLumps * 9.0) + 0.7 * (wetNoise(p / (uLumps * 6.0) + vec2(0.0, uFall * ${f(SPRAY)} / ${f(ROUND)}), ${f(SPRAY)}, 27.0) - 0.5);
	colour = mix(colour, air, 0.85 * uSpray * foamy * exp(-max(off, 0.0)));
	float there = uEnds > 0.0 ? 1.0 - smoothstep(0.9, 1.0, vWater.w / uEnds) : 1.0;
#ifdef FOAM
	there *= foam * smoothstep(1.0, 0.35, vWater.w / uEnds);
#endif
	gl_FragColor = vec4(fogged(colour * inValley(), dist, view), there);
}
`;

/** A bow in the spray, where one has the sun behind: about 42 degrees round the point across from it. */
export const bowVertex = /* glsl */ `
uniform vec3 uSunDir;
uniform vec4 uBow;
varying vec3 vWorld;
void main() {
	vec3 to = -uSunDir;
	vec3 right = normalize(cross(to, vec3(0.0, 1.0, 0.0)));
	vec3 up = cross(right, to);
	// (Nearer than the pool that one sees through it.)
	vWorld = cameraPosition + (to + (right * position.x + up * position.y) * 1.12) * uBow.w * 0.5;
	gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
}
`;
export const bowFragment = (light: string) => /* glsl */ `
${light}
/** The middle of the spray, and metres from the eye to it. */
uniform vec4 uBow;
uniform float uBowSize;
uniform float uSpray;
varying vec3 vWorld;
void main() {
	vec3 ray = normalize(vWorld - cameraPosition);
	float angle = degrees(acos(clamp(dot(ray, -uSunDir), -1.0, 1.0)));
	float t = (angle - 40.2) / 2.2;
	if (t < -0.4 || t > 1.4) discard;
	vec3 band = clamp(1.0 - abs(vec3(t - 0.92, t - 0.5, t - 0.1)) * 2.1, 0.0, 1.0);
	// (Only where spray hangs in the air.)
	vec3 at = cameraPosition + ray * uBow.w;
	vec3 off = (at - uBow.xyz) / vec3(uBowSize, uBowSize * 0.62, uBowSize);
	float there = 1.0 - smoothstep(0.55, 1.0, length(off));
	float a = there * uSpray * uSunStrength * smoothstep(0.03, 0.2, uSunDir.y) * (1.0 - uCloud * 0.8) * 0.11;
	gl_FragColor = vec4(mix(vec3(dot(band, vec3(0.33))), band, 0.72) * uSunColour * a, 0.0);
}
`;
