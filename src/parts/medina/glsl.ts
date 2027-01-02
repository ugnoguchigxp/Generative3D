/** How the made things of the towns look near by: their grain and their pattern are drawn, so that the files stay small. */
import { groundNoise } from "../climate/glsl";
import { Stuff } from "../models/read";

/** Uneven light and dark over a surface. (The land's own noise asks for `hash`.) */
export const uneven = /* glsl */ `
float hash(vec3 p) {
	p = fract(p * vec3(0.1031, 0.1030, 0.0973));
	p += dot(p, p.yzx + 33.33);
	return fract((p.x + p.y) * p.z);
}
${groundNoise}
`;

/** Stuffs that other props do not have: a lattice of turned wood, the slats of a shutter, a rug with its pattern, and glazed clay. */
export const fretted = 12;
export const louvred = 13;
export const woven = 14;
export const glazed = 15;

export const fittingVertex = /* glsl */ `
attribute vec4 aPaint;
attribute vec4 aLook;
varying vec3 vPaint;
varying vec3 vLocal;
varying vec3 vSide;
varying float vOwn;
varying float vGlow;
flat varying int vMade;
`;
export const fittingPlaced = /* glsl */ `
#include <begin_vertex>
vPaint = mix(aPaint.rgb, aPaint.rgb * instanceColor, aPaint.a);
vLocal = position;
vSide = normal;
vOwn = fract(dot(instanceMatrix[3].xyz, vec3(0.317, 0.713, 0.519)));
vMade = int(floor(aLook.x));
vGlow = fract(aLook.x) * 16.0 / 15.0;
`;
export const fittingFragment = /* glsl */ `
varying vec3 vPaint;
varying vec3 vLocal;
varying vec3 vSide;
varying float vOwn;
varying float vGlow;
flat varying int vMade;
uniform float uNight;
${uneven}
vec3 fromSeen(vec3 c) { return sRGBTransferEOTF(vec4(clamp(c, 0.0, 1.0), 1.0)).rgb; }
`;
export const fittingColour = /* glsl */ `
// Along and up on whichever side of it one sees.
vec2 on_ = abs(vSide.x) > 0.7 ? vLocal.zy : abs(vSide.y) > 0.7 ? vLocal.xz : vLocal.xy;
float px_ = max(fwidth(on_.x) + fwidth(on_.y), 1e-4);
float raised_ = 0.0;
float shine_ = 0.0;
vec3 tone_ = vPaint * (0.93 + 0.14 * vOwn);
float fine_ = smoothstep(0.02, 0.002, px_);
if (vMade == ${Stuff.wood} || vMade == ${Stuff.woodUp} || vMade == ${louvred}) {
	vec2 g = vMade == ${Stuff.woodUp} ? on_ : on_.yx;
	float grain = noise2(vec2(g.x * 95.0, g.y * 5.0) + vOwn * 40.0) - 0.5;
	tone_ *= 1.0 + 0.24 * grain * fine_ + 0.16 * (noise2(g * vec2(9.0, 1.6) + vOwn * 17.0) - 0.5);
	raised_ += grain * 0.0007 * fine_;
}
if (vMade == ${louvred}) {
	float each = 0.052;
	float at = fract(on_.y / each);
	float seen_ = smoothstep(each * 0.5, each * 0.16, px_);
	float gap = smoothstep(0.3, 0.12, at);
	tone_ *= mix(0.78, mix(1.08, 0.24, gap) * (0.84 + 0.26 * at), seen_);
	raised_ += at * 0.009 * seen_;
} else if (vMade == ${fretted}) {
	float each = 0.066;
	vec2 p = (vec2(on_.x + on_.y, on_.x - on_.y) * 0.7071) / each;
	vec2 q = abs(fract(p) - 0.5);
	float bars = max(q.x, q.y);
	float knot = 1.0 - length(q - 0.5) * 3.0;
	float solid_ = max(smoothstep(0.31, 0.36, bars), smoothstep(0.0, 0.2, knot));
	float seen_ = smoothstep(each * 0.55, each * 0.18, px_);
	tone_ *= mix(0.66, mix(0.17, 1.06, solid_), seen_);
	raised_ += solid_ * 0.007 * seen_;
} else if (vMade == ${Stuff.stone}) {
	float speck = noise2(on_ * 130.0) - 0.5;
	tone_ *= 1.0 + 0.1 * speck * fine_ + 0.12 * (noise2(on_ * 7.0 + vOwn * 9.0) - 0.5);
	raised_ += speck * 0.0008 * fine_;
} else if (vMade == ${Stuff.cloth}) {
	vec2 w = sin(on_ * 900.0);
	float band = noise2(vec2(on_.y * 34.0, vOwn * 9.0));
	tone_ *= 1.0 + 0.05 * w.x * w.y * fine_ + 0.22 * (band - 0.5);
	raised_ += (noise2(on_ * 24.0) - 0.5) * 0.004;
} else if (vMade == ${glazed}) {
	// The glaze runs thin over the edges, and thick and dark into what is hollow.
	tone_ *= 0.88 + 0.26 * noise2(on_ * 21.0 + vOwn * 9.0) + 0.1 * (noise2(on_ * 90.0) - 0.5) * fine_;
	shine_ = 0.85;
} else if (vMade == ${woven}) {
	// A field with a figure in the middle and four in the corners, and three borders round it, all in steps as knots are.
	vec2 knot = floor(vec2(vLocal.x, vLocal.y + 0.95) / 0.0125 + 0.5) * 0.0125;
	vec2 p = abs(knot);
	float edge = min(0.575 - p.x, 0.95 - p.y);
	float seen_ = smoothstep(0.05, 0.012, px_);
	vec3 cream = vec3(0.78, 0.7, 0.55), dark = vec3(0.2, 0.21, 0.27);
	vec3 second = mix(vec3(0.32, 0.36, 0.41), vec3(0.6, 0.48, 0.33), step(0.55, vOwn));
	vec3 field = tone_;
	float diamond = p.x / 0.3 + p.y / 0.52;
	float steps = fract(diamond * 3.0);
	field = mix(field, second, step(diamond, 1.0));
	field = mix(field, cream, step(diamond, 1.0) * step(0.82, steps));
	field = mix(field, tone_ * 1.15, step(diamond, 0.42));
	field = mix(field, dark, step(diamond, 0.16));
	float corner_ = (0.46 - p.x) / 0.26 + (0.83 - p.y) / 0.36;
	field = mix(field, second, step(corner_, 1.0));
	field = mix(field, cream, step(abs(corner_ - 0.93), 0.06));
	vec2 small = abs(fract(knot / 0.115 + 0.5 * vec2(step(0.5, fract(knot.y / 0.23)), 0.0)) - 0.5);
	field = mix(field, cream, step(small.x + small.y, 0.17) * step(1.05, diamond) * step(1.05, corner_) * seen_);
	float along = p.x > 0.575 - edge - 0.001 && 0.575 - p.x < 0.95 - p.y ? knot.y : knot.x;
	float tooth = abs(fract(along / 0.1) - 0.5) * 2.0;
	vec3 band = mix(second * 0.92, cream, step(tooth * 0.045, 0.045 - abs(edge - 0.06)) * seen_ * 0.9);
	band = mix(band, tone_, step(tooth * 0.045, 0.022 - abs(edge - 0.06)) * seen_);
	field = mix(field, band, step(edge, 0.105));
	field = mix(field, cream, step(abs(edge - 0.112), 0.007));
	field = mix(field, dark, step(edge, 0.014));
	tone_ = mix(tone_ * 0.82, field, max(seen_, 0.35)) * (0.9 + 0.2 * noise2(vec2(on_.y * 26.0, vOwn * 40.0)));
	tone_ *= 1.0 + 0.16 * (noise2(on_ * vec2(210.0, 160.0)) - 0.5) * fine_;
	raised_ += noise2(on_ * 180.0) * 0.0012 * fine_;
} else if (vMade == ${Stuff.metal}) {
	float beaten = noise2(on_ * 46.0 + vOwn * 11.0) - 0.5;
	tone_ *= 1.0 + 0.3 * (noise2(on_ * 8.0) - 0.5);
	raised_ += beaten * 0.0022 * fine_;
	shine_ = 0.75;
} else if (vMade == ${Stuff.glass}) {
	shine_ = 0.55;
	tone_ *= 0.55 + 0.5 * noise2(on_ * 12.0 + vOwn * 31.0);
} else if (vMade == ${Stuff.leaf}) {
	tone_ *= 0.86 + 0.28 * noise2(vLocal.xz * 2.4 + vOwn * 13.0);
}
diffuseColor.rgb = fromSeen(tone_);
`;
export const fittingRelief = /* glsl */ `
#include <normal_fragment_maps>
{
	vec3 dx_ = dFdx(-vViewPosition), dy_ = dFdy(-vViewPosition);
	vec3 r1_ = cross(dy_, normal), r2_ = cross(normal, dx_);
	float det_ = dot(dx_, r1_);
	vec3 off_ = sign(det_) * (r1_ * dFdx(raised_) + r2_ * dFdy(raised_));
	if (abs(det_) > 1e-7) normal = normalize(abs(det_) * normal - off_);
}
`;
/** By night a lamp is lit behind some of the panes: not all are at home. */
export const fittingGlow = /* glsl */ `
float home_ = vGlow > 0.95 ? 1.0 : step(0.42, vOwn);
totalEmissiveRadiance += fromSeen(vPaint) * vec3(1.0, 0.72, 0.42) * vGlow * home_ * uNight * (vMade == ${Stuff.paint} ? 5.0 : 2.4);
`;
