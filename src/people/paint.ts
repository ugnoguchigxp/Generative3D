/**
 * The colours of skin and eyes, worked out for every dot from where it lies on the standing body
 * (`rest`, in millimetres; x grows to either side), flat as on a drawn cel. No picture is loaded.
 */
import * as THREE from "three";
import type { Person } from "./asked";
import {
	beards,
	brows,
	hairs,
	irises,
	skins,
	tattoos,
	tights,
	undyed,
} from "./choices";
import { childish, faceYears } from "./growth";
import { grownFrom } from "./hair";
import { tonesOf } from "./hair-art";
import { fullBeards } from "./hair-beard";
import { asVector, withinGlsl } from "./hairline";
import type { Opening } from "./lips";
import type { Model } from "./model";
import { beaming, curves } from "./eye-drawn";
import {
	browed,
	type Drawing,
	inked,
	lineCount,
	mouthOf,
	noseLight,
} from "./face-lines";
import { gloveEnds } from "./extras-wrist";
import { jawGlsl } from "./jaw";
import { beardGlsl } from "./paint-beard";
import { faceLight, facialDepths } from "./paint-face";
import { eyeClear, skinFinish } from "./finish";
import { celled, lamp } from "./toon";

const skinHead = /* glsl */ `
varying vec3 vRest; varying vec3 vZone; varying vec3 vMade; varying float vAside, vAhead; varying vec2 vSeen, vLid;
uniform vec4 rim[16]; uniform vec4 shutting[16]; uniform float blinked; uniform vec4 lines[${lineCount * 3}]; uniform vec4 nose; uniform vec4 mouth; uniform vec4 lipped; uniform vec2 middle; uniform vec3 throatTone, skinTone, deepTone, hairTone, beardTone, browTone, lipTone, shadowTone;
uniform vec4 brow[9]; uniform float browFull; uniform vec4 beardA; uniform vec4 beardB;
uniform vec4 lowerLid;
/**
 * Weight of the lip seam; half the resting width; 1 with the lamp at
 * their right, -1 at their left; how dark hair is before the ears, 1 being as it is cropped.
 */
uniform float lipSeam, resting, lampSide, rooted, broad;
uniform vec3 balance;
/** Of this neck: how high it is where a neck as it is modelled is 1455 mm high, and how much broader and longer than that one it is. */
uniform vec3 throatAt;
/** A place on the neck, ahead and up, in the millimetres of the one that is modelled: what is drawn there by it runs straight, however unevenly its skin was drawn out. */
vec2 necked() { return vec2(vMade.x / throatAt.y, 1455. + (vMade.y - throatAt.x) / throatAt.z); }
uniform vec2 shortBeard;
uniform vec4 face; uniform vec4 makeup; uniform vec4 eyeAt; uniform vec4 more; uniform vec4 line; uniform float shut; uniform float strong; uniform vec4 inked; uniform vec4 cheek; uniform vec4 tights; uniform vec2 legs; uniform vec4 glove; uniform float medical;
float die(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float mist(vec3 p) {
	vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
	return mix(
		mix(mix(die(i), die(i + vec3(1, 0, 0)), f.x), mix(die(i + vec3(0, 1, 0)), die(i + vec3(1, 1, 0)), f.x), f.y),
		mix(mix(die(i + vec3(0, 0, 1)), die(i + vec3(1, 0, 1)), f.x), mix(die(i + vec3(0, 1, 1)), die(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float blot(vec2 p, vec2 at, vec2 size) { p = (p - at) / size; return exp(-dot(p, p)); }
/** Within a line's half width: 1, with an edge as soft as a dot of the screen, which is fine wide. */
float fine = 1.;
float ink(float far, float half_) { float w = fine; return 1. - smoothstep(half_ - w * .6, half_ + w * .6, far); }
/** x: how far from a curve through three points; y: how far along it, 0 to 1. */
vec2 curve(vec2 p, vec2 a, vec2 b, vec2 c) {
	float best = 1e3, at = 0.; vec2 q = a;
	for (int i = 1; i <= 8; i++) {
		float t = float(i) / 8.; vec2 r = mix(mix(a, b, t), mix(b, c, t), t), u = r - q, v = p - q;
		float s = clamp(dot(v, u) / dot(u, u), 0., 1.), d = length(v - u * s);
		if (d < best) { best = d; at = (float(i) - 1. + s) / 8.; }
		q = r;
	}
	return vec2(best, at);
}
/** A drawn line that begins and ends in nothing. Finer than a dot of the screen it is fainter, not broader. */
float stroke(vec2 p, vec2 a, vec2 b, vec2 c, float half_) {
	vec2 d = curve(p, a, b, c); return ink(d.x, half_ * sqrt(max(0., 4. * d.y * (1. - d.y)))) * min(1., half_ / (.6 * fine));
}
/** One of the face's lines: its half goes from the first number over the second to the third. */
float drawn(vec2 p, vec4 a, vec4 b, vec4 w) {
	vec2 reach = vec2(w.y + 3. * fine + 1.);
	if (any(lessThan(p, min(min(a.xy, a.zw), b.xy) - reach)) || any(greaterThan(p, max(max(a.xy, a.zw), b.xy) + reach))) return 0.;
	vec2 d = curve(p, a.xy, a.zw, b.xy); float t = d.y, half_ = w.x * (1. - t) * (1. - 2. * t) + 4. * w.y * t * (1. - t) + w.z * t * (2. * t - 1.);
	// Finer than a dot of the screen it is fainter, not gone; what is ink stays.
	return ink(d.x, max(half_, b.z * .85 * fine)) * min(1., max(half_ / (.6 * fine), b.z));
}
// The opening closes in faster than the corners do. The beard, colour and
// shading stay with the outer lip.
float lipWidth() { return mouth.x + .6 * max(0., resting - mouth.x); }
${faceLight}
${withinGlsl}
/** How far a place is outside the lashes' line between two of its corners, that line being a curve through all of them. */
float lashed(vec2 at, int first, int i) {
	int before = first + max(i - 1, 0), after = first + min(i + 2, 7);
	vec4 f = rim[first + i] + shutting[first + i] * blinked, g = rim[first + i + 1] + shutting[first + i + 1] * blinked;
	vec4 e = rim[before] + shutting[before] * blinked, h = rim[after] + shutting[after] * blinked;
	// (Its last stretch, out into a point, is straight.)
	if (i == 5) h = g + (g - f) * .6;
	if (i == 6) e = f - (g - f) * .6;
	// (From near it is a fine line, that its lower edge stays; from afar it is heavy, or the eye would be gone.)
	float keep = mix(.5, 1., smoothstep(.22, .75, fine));
	e.y -= (1. - keep) * e.z; f.y -= (1. - keep) * f.z; g.y -= (1. - keep) * g.z; h.y -= (1. - keep) * h.z;
	f.z *= keep; g.z *= keep;
	vec4 p1 = g - e, p2 = 2. * e - 5. * f + 4. * g - h, p3 = 3. * f - e - 3. * g + h, a = f;
	float best = 30.;
	for (int k = 1; k < 4; k++) {
		float s = float(k) / 3.; vec4 b = .5 * (2. * f + p1 * s + p2 * s * s + p3 * s * s * s);
		vec2 u = b.xy - a.xy, v = at - a.xy;
		float t = clamp(dot(v, u) / max(dot(u, u), .001), 0., 1.);
		best = min(best, length(v - u * t) - max(mix(a.z, b.z, t), (.55 + .45 * step(float(i) + t, 6.)) * fine));
		a = b;
	}
	return best;
}
/** On an arm held out: millimetres from the shoulder, up from its middle, and before it. */
vec3 armed(vec3 p) {
	vec2 q = vec2(abs(p.x), p.y) - vec2(176., 1371.); float s = dot(q, vec2(.709, -.705));
	return vec3(s, dot(q, vec2(.705, .709)), p.z + 13. + .055 * min(s, 257.) - .25 * max(0., s - 257.));
}
/** Bands of waves, teeth and rings round an arm. */
float tattooed(vec3 a, vec2 range) {
	if (range.y <= range.x) return 0.;
	float s = a.x - range.x, long_ = range.y - range.x, t = atan(a.z, a.y) * 42.;
	float n = max(1., floor(long_ / 44. + .5)), tall = long_ / n, k = floor(s / tall), v = fract(s / tall), kind = mod(k, 3.);
	float wave = ink(abs(sin(t * .119 + 1.5 * sin(v * 6.283))) - .34, .02);
	float teeth = ink(abs(fract(t / 22.) - .5) * 2. - v * .85, .02);
	vec2 cell = vec2((fract(t / 44.) - .5) * 44., (v - .5) * tall); float r = length(cell);
	float rings = max(ink(abs(r - 15.) - 3.2, .2), max(ink(r - 6., .2), ink(23. - abs(cell.x) - .3 * abs(cell.y) - r * .05, .2)));
	float all_ = kind < .5 ? wave : kind < 1.5 ? teeth : rings;
	float edge = min(v, 1. - v) * tall;
	all_ = edge < 3.2 ? 1. : edge < 5. ? 0. : all_;
	return all_ * step(0., s) * step(s, long_);
}
${jawGlsl}${beardGlsl}
vec3 painted(vec3 p) {
	fine = clamp(.7 * length(vec2(length(dFdx(p)), length(dFdy(p)))), .02, 3.);
	float ax = abs(p.x), front = smoothstep(60., 95., p.z), old = face.x;
	vec2 q = vec2(ax, p.y);
	/** On the drawing of the face: from between its eyes, as this one has them. */
	vec2 m = vMade.xy - middle;
	// Whiskers and nearby creases follow the uneven corners of the mouth.
	float span_ = lipWidth();
	float acrossLip = clamp(m.x / span_, -1., 1.);
	float besideLip = (1. - smoothstep(1., 1.55, abs(m.x) / span_))
		* (1. - smoothstep(11., 23., abs(m.y - mouth.w)));
	m.y -= balance.y * acrossLip * besideLip;
	vec2 side = vec2(abs(m.x), m.y);
	vec3 c = skinTone, dark = deepTone;
	if (relief.x > 0. && front > 0. && p.y > 1440.)
		c = mix(c, modelFace(c,m), onFace(p)*front);
	// The cheeks: below the outer half of the eyes, wherever this face has them.
	float flush = front * 1.1 * blot(vec2(abs(vMade.x), vMade.y), cheek.xy, cheek.zw) + .4 * min(1., vZone.y);
	c = mix(c, dark, clamp(flush, 0., 1.) * face.w);
	// Under the brow and beside the nose the face lies back a little.
	c = mix(c, dark, .16 * front * blot(q, vec2(19., 1606.), vec2(7., 9.)));
	c = mix(c, dark, front * (.03 + .31 * old) * blot(q, vec2(30., 1592.), vec2(13., 4.)));
	vec2 cell = q * .40 + 2.3 * vec2(mist(p * .3), mist(p * .3 + 5.)), id = floor(cell); float luck = die(vec3(id, 2.));
	float speck = ink(length(fract(cell) - .3 - .4 * vec2(die(vec3(id, 3.)), die(vec3(id, 4.)))), .15 + .10 * luck) * step(.5, die(vec3(id, 6.)));
	c = mix(c, c * vec3(.74, .58, .48), speck * face.y * .8 * front * step(.30, blot(q, vec2(26., 1575.), vec2(33., 15.))));
	vec3 mark = c * vec3(.66, .50, .47);
	// A short highlight over the fold of the lower lid, scaled to the drawn eye.
	if (lowerLid.w > 0. && front > 0.) {
		vec2 below = (side - lowerLid.xy) / lowerLid.z;
		float arc = below.y - .34 * below.x * below.x;
		float fade = front * lowerLid.w * (1. - smoothstep(.46, 1.14, abs(below.x)));
		c = mix(c, mark, fade * exp(-29. * (arc + .56) * (arc + .56)));
		c = mix(c, c * 1.21, fade * exp(-23. * (arc + .24) * (arc + .24)));
	}
	float throat = step(p.y, 1480.) * step(1395., p.y) * smoothstep(20., 60., p.z);
	c = mix(c, mark, throat * smoothstep(.5, .8, old) * .7 * max(stroke(necked(), vec2(-34., 1449.), vec2(0., 1441.), vec2(34., 1449.), .8), stroke(necked(), vec2(-28., 1431.), vec2(2., 1423.), vec2(30., 1431.), .7)));
	// The nose: the shade on its flank away from the lamp and under its tip, as this kind of nose throws it.
	vec2 n = vec2(m.x, m.y - nose.w) / nose.z; float up_ = n.y / (.6 + 2.6 * nose.x), soft_ = .7 * fine / nose.z; n.x *= lampSide;
	float flank = step(.15, nose.x) * smoothstep(-soft_, soft_, n.x - .1) * smoothstep(soft_, -soft_, n.x - mix(.66, .2, clamp(up_, 0., 1.))) * smoothstep(-.02, .02, up_) * step(up_, 1.);
	float deep_ = clamp(1. + n.y / (.32 * nose.y + .01), 0., 1.);
	float tip_ = smoothstep(soft_, -soft_, abs(n.x) - .62 * deep_) * smoothstep(0., .06, deep_) * step(n.y, 0.);
	c = mix(c, c * mix(vec3(1.), throatTone, .4), front * max(flank, tip_));
	// From afar the holes are left out, and the shade under the tip stands for them.
	float close_ = 1. - smoothstep(.30, .55, fine);
	c = mix(c, mark, (1. - close_) * front * .7 * smoothstep(1., .7, length(n / vec2(.6, .2) + vec2(0., .4))));
	// The eye: the fold, what is put on the lid, and the lashes' line, heavier outward.
	vec3 o = vec3(ax, p.yz) - eyeAt.xyz;
	float lid = step(2., o.z) * step(length(o.xy), 30.), gap = mix(30., max(length(o) - eyeAt.w, 0.), lid);
	float up = smoothstep(-1., 1., o.y - .10 * o.x + .6), outer = smoothstep(-8., 14., o.x);
	c = mix(c, shadowTone * (.55 + .6 * skinTone), makeup.x * .6 * up * (1. - smoothstep(3.6, 6.4, gap)));
	// The lashes are one line along the lid's edge as this face has it, out into a point beyond its corner.
	float lash = 0.;
	if (lid > .5) {
		int first = p.x > 0. ? 0 : 8; float best_ = 30.;
		for (int i = 0; i < 7; i++) {
			// (Lids that shut are drawn out over the whole eye: the line stays at their edge, and is not drawn out with them.)
			best_ = min(best_, lashed(vLid, first, i));
		}
		lash = ink(best_, 0.);
		// The fold goes along with them, a little higher.
		c = mix(c, mark * .5, makeup.w * max(0., 1. - max(shut, blinked)) * ink(abs(best_ - 2.6), max(.42, .5 * fine)) * smoothstep(1., 3., o.y + .1 * o.x) * smoothstep(-10., -6., o.x) * smoothstep(13., 9., o.x));
	}
	float under = ink(gap, max(.26 + .2 * makeup.y, .4 * fine)) * (1. - up) * smoothstep(3., 6., o.x) * smoothstep(17., 14., o.x);
	// Only the stubble and the moustache still need the drawn outline.
	float outer_ = side.x / span_;
	float ends = max(0., 1. - outer_ * outer_);
	float peak_ = (outer_ - .3) / .3;
	float part = m.y - mouth.w - mouth.y * outer_ * outer_ - lipped.x * max(0., 1. - peak_ * peak_);
	float gape = mouth.z * ends;
	float upper_ = lipped.y * pow(ends, .8 - balance.z);
	float lower_ = lipped.z * pow(ends, .8 + balance.z);
	// Tint follows the lip surface. The seam falls into shadow where the
	// lips turn inwards. Its edge is occluded by the nearer lip in profile.
	float depth_ = vZone.z;
	float lowerLip_ = 1. - smoothstep(1532.,1535.,p.y+.003*ax*ax);
	float fullness = mix(lipped.y / 4., lipped.z / 6., lowerLip_);
	float vermilion = smoothstep(-.8, 3.4, vZone.x + clamp(fullness - 1., -.7, .7) * 2.);
	vec3 lips = mix(skinTone * vec3(.90,.61,.62), lipTone, .12+.68*makeup.z);
	lips = mix(lips, skinTone * vec3(1.52,1.11,1.16) + .01, .66*(1.-smoothstep(.06,.28,skinTone.r)));
	float pigment = clamp(.34 + .44 * lipped.w + .46 * makeup.z, .23, .93);
	c = mix(c, lips * mix(.86,1.04,lowerLip_), vermilion * pigment);
	// A short soft glint on the outward roll, never on the inside.
	float roll_ = blot(vec2(p.x*lampSide,p.y),vec2(-4.,1528.8),vec2(10.,2.1));
	c += vec3(.051,.031,.024)*roll_*vermilion*(1.-smoothstep(.04,.27,depth_));
	float crease_ = smoothstep(.14 - .09*lipSeam,.56,depth_);
	c = mix(c, skinTone*vec3(.22,.082,.085), crease_*.91);
	// The lines of the face: ./face-lines.ts.
	if (front > 0.) for (int i = 0; i < ${lineCount}; i++) {
		vec4 a = lines[i * 3], b = lines[i * 3 + 1], w = lines[i * 3 + 2];
		if (w.y < .01) continue;
		// What is drawn of one side only is for a face seen from before: from that side its outline says it.
		float seen = b.w > .5 ? smoothstep(.62, .3, vAside) : 1.;
		if (seen > 0.) {
			// Keep the fine curves on the face, softened where the form is already shaded.
			float weight = 1. - relief.x * (i < 5 ? .32 : i == 5 ? .39 : 0.);
			c = mix(c, mix(mark * .72, dark * vec3(.14, .08, .08), b.z), weight * seen * front * mix(.85, 1., b.z) * drawn(b.w > .5 ? vec2(m.x * lampSide, m.y) : side, a, b, w));
		}
	}
	// Hair cut to the skin, with an edge.
	float softEdge = 1.2 + 3.5 * more.z;
	// Over an ear it goes down to where the ear begins, and leaves no corner of bare skin behind it.
	float above_ = step(1596., p.y) * smoothstep(-12., 0., p.z) * smoothstep(50., 42., p.z);
	float scalp = smoothstep(-softEdge, softEdge, within(p, line) + 14. * above_ + 1.6 * (mist(p * .8) - .5)) * max(step(vZone.y, mix(.5, .995, above_)), step(.5, above_) * step(1599.5, p.y) * smoothstep(86., 84., ax) * smoothstep(33., 31., p.z));
	// Before a man's ears it comes down in a strip that narrows to its lower end.
	float burn = 0.;
	if (line.w > 0. && vZone.y < .5) {
		float down = (1616. - p.y) / 40.;
		float ahead = mix(66., 51.5, smoothstep(0., .8, down)) + 1.6 * (mist(vec3(p.y * .55, p.z * .2, 4.)) - .5);
		float low = 1575. + 3.4 * (mist(vec3(p.z * .9, 2., 9.)) - .5) + .25 * (p.z - 46.);
		burn = line.w * step(58., ax) * smoothstep(1.1, -1.1, p.z - ahead) * smoothstep(30., 33., p.z) * smoothstep(-1.4, 1.4, p.y - low) * step(p.y, 1622.);
		scalp = max(scalp, burn * .96);
	}
	// Light lies on it in a bow of short strokes, high on the side that it comes from.
	float lampX = p.x * lampSide;
	float bow = abs(length(vec2(lampX, p.y) - vec2(-6., 1560.)) - 124. - 5. * mist(vec3(p.x * .5, 3., 1.)));
	float shine = smoothstep(9., 7.5, bow) * smoothstep(-74., -58., lampX) * smoothstep(26., 4., lampX) * step(.42, die(vec3(floor(p.x * .42), 7., 2.))) * smoothstep(20., 50., p.z);
	float rootFade = 1. - .35 * more.z * smoothstep(14., 0., within(p, line));
	c = mix(c, mix(hairTone, hairTone * 1.55 + .02, .75 * shine * smoothstep(1.4, .5, fine)), scalp * more.x * mix(rootFade, 1., burn));
	// (Under hair that is not cropped it is as dark as the roots.)
	c = mix(c, hairTone * rooted, burn * more.x * .8 * step(rooted, .99));
	/** How high over the edge of the jaw. */
	float edge = p.y - jawEdge(ax);
	if (beardA.x + beardA.y + beardA.w > 0.)
		c = bearded(c, p, m, edge, part, upper_, lower_, gape);
	// The brow: one shape. Where the temple falls away its end would be drawn out: the way back counts as way aside.
	float best = 30., inner_ = 1.;
	vec2 flat_ = side + vec2(.8 * max(0., 128. - p.z) * step(40., ax), 0.);
	flat_.y -= sign(m.x) * balance.x;
	for (int i = 0; i < 8; i++) {
			vec4 a = brow[i], b = brow[i + 1]; vec2 u = b.xy - a.xy, v = flat_ - a.xy;
			float t = clamp(dot(v, u) / dot(u, u), 0., 1.), d = length(v - u * t) - mix(a.z, b.z, t);
			// It has no corners: where two pieces of it meet the way to it is rounded.
			float near_ = clamp(.5 + .5 * (best - d) / 1.1, 0., 1.);
			inner_ = mix(inner_, (float(i) + t) / 8., near_); best = mix(best, d, near_) - 1.1 * near_ * (1. - near_);
	}
	// Its hair stands up at the nose and lies down toward the temple: its edge is of hairs, and its beginning is thin.
	float bristles = smoothstep(1.1, .3, fine);
	best += bristles * (.95 * barbs(flat_.x * .8 - flat_.y * mix(.1, .9, inner_), 3.) - .5) - browFull;
	float browed_ = ink(best, .2 + .6 * fine) * more.w * (1. - .45 * bristles * clamp(browFull / .3, 0., 1.) * smoothstep(.16, 0., inner_) * (.4 + .6 * mist(vec3(flat_.x * 2.6 - flat_.y * .4, flat_.y * .3, 8.))));
	c = mix(c, browTone * (1. + .7 * bristles * hairs(vec2(flat_.x * .8 - flat_.y * mix(.1, .9, inner_), flat_.y * .16), 6., .16, min(.5, .3 * fine))), front * browed_);
	c = mix(c, c * vec3(.42, .30, .28), under * .5);
	c = mix(c, vec3(.040, .022, .020), lash);
	// The hollows of an ear: ./head.ts counts them on top of its being one.
	c *= mix(vec3(1.), vec3(.74, .55, .47), smoothstep(1.30, 1.42, vZone.y));
	// The shade of the jaw on the throat, up to its edge.
	/** How much a dot of the screen covers here, whichever way the skin lies: the same on both sides of a crease. */
	float dot_ = .7 * length(vec2(length(dFdx(vSeen)), length(dFdy(vSeen))));
	vec2 neck = necked();
	float throat_ = more.y * smoothstep(36., 37.5, p.z) * step(vZone.y, .5) * step(ax - .42 * edge, 68.) * step(edge, 0.) * smoothstep(-.7, .7, neck.y - 1455. - .0075 * neck.x * neck.x);
	shadeDrawn = mix(vec3(1.), throatTone * mix(vec3(1.), throatTone, .3), throat_);
	c *= shadeDrawn;
	shadeMuch *= 1. - throat_;
	// Under the chin no skin turns away from who looks at it, so no line comes of itself: it is painted there,
	// heaviest in the middle, and thins out along the jaw to the ear. From behind there is none: it would lie
	// there as a smudge, a dot of the screen being many millimetres of so steep a place.
	float jawed = mix(mix(2.1, .75, smoothstep(.4, 1.4, fine)), mix(1.1, .75, smoothstep(.4, 1.4, fine)), smoothstep(6., 50., ax)) * smoothstep(68., 50., ax) * smoothstep(40., 62., p.z) * smoothstep(.62, .3, vAside) * smoothstep(-.1, .2, vAhead) * max(min(fine, mix(2., .9, smoothstep(.4, 1.4, dot_)) * dot_), .5);
	// (Thinner, and gone well before the ear, where the edge has too few corners to be a smooth line.)
	jawed *= .9 * smoothstep(74., 44., ax);
	float from_ = (edge + .7 * jawed) / length(vec2(1., .029 * max(0., ax - 20.)));
	c = mix(c, mix(skinTone * .10, vec3(.024, .012, .009), .75), ink(abs(from_), jawed) * smoothstep(-.1, .2, vAhead) * step(vZone.y, .5) * step(ax, 74.));
	// What a head throws on its own cheeks and throat has ragged edges: they are shaded by their form alone.
	castOn = p.y > 1594. || p.y < 1400. || ax > 95.;
	// (Its sinews make a neck uneven: what is shade there begins gently.)
	shadeSoft = smoothstep(1385., 1405., p.y) * smoothstep(1500., 1470., p.y) * step(ax, 90.);
	// The body: collarbones and knees, and what the strong show of their muscles.
	vec3 limb = armed(p); vec3 seam = c * vec3(.50, .34, .30);
	float before = smoothstep(0., 24., p.z);
	float drawn_ = .8 * before * max(stroke(q, vec2(16., 1396.), vec2(62., 1404.), vec2(118., 1420.), 1.3), 0.);
	drawn_ = max(drawn_, .8 * step(p.y, 520.) * before * max(stroke(q, vec2(116., 452.), vec2(134., 438.), vec2(153., 452.), 1.4), stroke(q, vec2(117., 490.), vec2(113., 474.), vec2(116., 458.), 1.)));
	float arm_ = step(40., limb.x) * step(limb.x, 480.) * step(150., ax) * step(900., p.y) * smoothstep(-6., 10., limb.z);
	// Two lines that run down the throat to between the collarbones.
	drawn_ = max(drawn_, .7 * smoothstep(20., 40., p.z) * stroke(vec2(abs(neck.x), neck.y), vec2(43., 1462.), vec2(31., 1428.), vec2(9., 1398.), 1.2));
	// The strong: shade under the shoulder's cap, round the upper arm, down the forearm and beside the calf.
	float power = max(max(stroke(limb.xy, vec2(50., 62.), vec2(98., 44.), vec2(124., -2.), 7.), stroke(limb.xy, vec2(126., -2.), vec2(104., -30.), vec2(70., -56.), 6.)), max(stroke(limb.xy, vec2(134., 20.), vec2(190., 36.), vec2(244., 10.), 5.), stroke(limb.xy, vec2(150., -54.), vec2(222., -48.), vec2(250., 2.), 9.)));
	power = max(power, max(stroke(limb.xy, vec2(258., 40.), vec2(306., 30.), vec2(398., -2.), 6.), stroke(limb.xy, vec2(268., -34.), vec2(330., -30.), vec2(420., -26.), 7.))) * arm_;
	power = max(power, before * step(p.y, 760.) * max(stroke(q, vec2(104., 585.), vec2(98., 530.), vec2(116., 500.), 6.), stroke(q, vec2(166., 600.), vec2(174., 545.), vec2(155., 502.), 6.)));
	power = max(power, smoothstep(-20., 0., p.z) * step(p.y, 440.) * max(stroke(q, vec2(124., 420.), vec2(118., 330.), vec2(146., 215.), 7.), stroke(q, vec2(186., 398.), vec2(196., 320.), vec2(178., 225.), 6.)));
	power = max(power, before * step(1000., p.y) * step(ax, 150.) * max(stroke(q, vec2(6., 1240.), vec2(60., 1222.), vec2(118., 1262.), 4.0), stroke(p.xy, vec2(0., 1330.), vec2(1.5, 1280.), vec2(0., 1236.), 1.8)));
	vec2 inked_ = p.x > 0. ? inked.xy : inked.zw;
	// Not over a tattoo: neither could be read.
	power *= 1. - arm_ * step(inked_.x, limb.x) * step(limb.x, inked_.y);
	c = mix(c, c * vec3(.54, .38, .33), step(p.y, 1440.) * power * strong);
	c = mix(c, seam, step(p.y, 1470.) * drawn_ * .64 * (1. - .5 * smoothstep(1390., 1410., p.y)));
	float mark_ = step(limb.x, 480.) * step(150., ax) * step(900., p.y) * tattooed(limb, inked_);
	c = mix(c, c * .22 + vec3(.012, .018, .022), mark_ * .95);
	// Tights and long socks, with three rings at the top of some; and gloves.
	float ring_ = legs.y * step(legs.x - 66., p.y) * step(.5, fract((legs.x - p.y) / 22.));
	c = mix(c, mix(tights.rgb, vec3(.78, .75, .68), ring_), tights.a * step(p.y, legs.x) * step(ax, 330.));
	float covered = step(1., glove.a) * step(glove.a, limb.x) * step(150., ax) * step(abs(limb.y), 120.);
	c = mix(c, glove.rgb, covered);
	if (medical > .5) {
		// Folds across the wrist in the rest pose stay attached while the hand bends.
		float s = limb.x + 2.4 * sin(.13 * limb.y + .03 * limb.x) + .14 * limb.z;
		float fold = exp(-pow(abs((s - 500.) * .086), 2.)) * (1. - smoothstep(1., 3., fwidth(s)));
		c *= 1. + .075 * covered * fold * (sin(.85 * s) + .5 * sin(1.48 * s));
	}
	// What is worn next to the skin.
	vec3 o_ = p * .001;
	float worn = step(o_.y, 1.385 - .8 * max(0., .10 - abs(o_.x))) * step(.80, o_.y) * step(abs(o_.x), .13);
	// The lining continues behind the teeth, even on the far side of a turned head.
	float recess = smoothstep(.61,1.,depth_) * (.55 + .45*smoothstep(1519.,1537.,p.y));
	vec3 lining = mix(vec3(.135,.034,.028),vec3(.053,.011,.015),recess);
	return mix(mix(c, vec3(.20, .19, .19), worn),lining,smoothstep(.47,.83,depth_));
}
`;

/**
 * Both eyes look a little to the nose: the lashes cover the white at the outer corner, and in its middle an
 * iris would seem to look past whoever stands before it.
 */
const looking = (at: string) => `vGaze = gaze; vGaze.x += .17 * sign(${at}.x);`;
const eyeHead = /* glsl */ `
uniform vec3 iris, pale; uniform float wide, like, lampSide; varying vec3 vGaze;
${eyeClear}
/** The place is counted in the iris's own radii. */
vec3 eyed(vec2 at) {
	vec2 r = at / wide, g = r / vec2(.95, mix(1.28, 1.06, like)); float q = length(g), w = max(fwidth(q), .01);
	/** Seen from afar an eye is a dark spot with its light: what is smaller in it goes. */
	float far = smoothstep(.12, .45, w);
	return eyeClear(at, r, g, q, w, far);
}
`;

/** Nine points along a brow: where, and half its height. */
export function skinOf(tone: number, warmth: number, tint = 0, hue = 0) {
	const at = Math.min(0.9999, Math.max(0, tone)) * (skins.length - 1);
	const from = new THREE.Color(skins[Math.floor(at)]!);
	from.lerp(new THREE.Color(skins[Math.floor(at) + 1]!), at % 1);
	from.multiply(
		new THREE.Color(
			1 + warmth * 0.035,
			1 - Math.abs(warmth) * 0.01,
			1 - warmth * 0.075,
		),
	);
	return tint ? from.lerp(tinged(hue, light(from)), tint) : from;
}
const light = (c: THREE.Color) => 0.3 * c.r + 0.59 * c.g + 0.11 * c.b;
/** A quiet colour of that hue, as light as the skin that it is laid over. */
function tinged(hue: number, bright: number) {
	const c = new THREE.Color().setHSL((hue % 360) / 360, 0.3, 0.5);
	return c.multiplyScalar(bright / light(c));
}
/** What shade makes of skin, and what is deep in it: red goes out of both as another colour is laid over it. */
const paler = (tint = 0, r: number, g: number, b: number) =>
	[r, g, b].map((it) => it + ((r + g + b) / 3 - it) * tint) as [
		number,
		number,
		number,
	];

/** The edge of each upper lid from the nose outward, seven corners of it. */
function lidsOf({ lids, gaze, at, head }: Model) {
	return lids.map((row) => {
		const g = Math.sign(at[row[0]! * 3]!);
		const ball = Array.from({ length: head }, (_, v) => v).filter(
			(v) => gaze[v * 3 + 2] && at[v * 3]! * g > 0,
		);
		const middle = [0, 1, 2].map(
			(k) => ball.reduce((sum, v) => sum + at[v * 3 + k]!, 0) / ball.length,
		);
		const spots = [...row].map((v) => ({
			v,
			x: at[v * 3]! * g,
			far: Math.hypot(...middle.map((m, k) => at[v * 3 + k]! - m)),
		}));
		// What the model names a lid has corners of the next row as well: they stand further off the ball.
		const edge = spots
			.filter(
				(a) =>
					!spots.some(
						(b) => Math.abs(a.x - b.x) < 0.0013 && b.far < a.far - 0.00035,
					),
			)
			.sort((a, b) => a.x - b.x);
		return Array.from(
			{ length: 7 },
			(_, i) => edge[Math.round((i / 6) * (edge.length - 1))]!.v,
		);
	});
}
/** How heavy the lashes' line is along the lid, as half a width in millimetres: a man's, and a woman's more. */
const lashes = [
	[0.9, 1.65, 2.4, 3, 3.3, 3.2, 2],
	[0.4, 0.8, 1.2, 1.7, 2.2, 2.4, 1.8],
] as const;
/** How far the line reaches down to the iris, in millimetres. */
const lower = [0.2, 0.8, 1.2, 1.35, 1.2, 0.8, 0.25] as const;
/** The bow of an eye shut with laughing, in half widths of the eye: how high, and half its height. */
const laughs = [
	[-0.1, 0.12, 0.27, 0.34, 0.28, 0.13, -0.06],
	[0.07, 0.13, 0.18, 0.2, 0.18, 0.13, 0.065],
] as const;

/** Lays the lashes' line on the lids of a face. */
function lashLine(
	rims: number[][],
	rim: THREE.Vector4[],
	person: Person,
	at: Float32Array,
	shut: number,
) {
	const { look, age } = person;
	// Of the old they are thin again; adult men with likeness turned up also get finer lashes.
	const adult = 1 - 0.42 * person.likeness * Math.max(0, person.sex);
	const much =
		(look.lash + 0.5 * look.liner) *
		Math.min(1, Math.max(0.45, (84 - age) / 30));
	const closed = Math.min(1, shut);
	const glad = beaming(person);
	const tilt = curves[person.kinds.eyes]?.tilt ?? 0.07;
	for (const [side, row] of rims.entries()) {
		const spots = row.map((v) => [at[v * 3]! * 1000, at[v * 3 + 1]! * 1000]);
		const g = side ? -1 : 1;
		// Laughing shuts them into two bows that stand up in the middle.
		const span = Math.abs(spots[6]![0]! - spots[0]![0]!) / 2;
		const floor = (spots[0]![1]! + spots[6]![1]!) / 2;
		spots.forEach((spot, i) => {
			const x = spot[0]!;
			const y = spot[1]! + (floor + laughs[0][i]! * span - spot[1]!) * glad;
			const open = (lashes[0][i]! + lashes[1][i]! * much) * adult;
			const shut = 0.9 + (laughs[1][i]! * span - 0.9) * glad;
			const half = 1.2 * (open + (shut - open) * closed * (0.8 + 0.2 * glad));
			// It grows upward from the edge, not into the eye; `down` to it, where skin would be seen between the two.
			const down = lower[i]! * (1 - closed) * (1 - glad) * 0.5;
			rim[side * 8 + i]!.set(x, y + half * 0.5 - down, half + down, 0);
		});
		const [x, y] = spots[6]!;
		const long = (2 + 4 * much) * adult * (1 - 0.5 * closed) * (1 - glad);
		rim[side * 8 + 7]!.set(
			x! + g * long,
			// It goes on as the eye is set: up, or down of one that droops.
			y! + long * (0.16 + 2.2 * (tilt - 0.07)) * (1 - closed),
			0,
			0,
		);
	}
}

function createOwnUniforms(
	shadeTone: THREE.Color,
	middle: THREE.Vector3,
	round: number,
) {
	return {
		skinTone: { value: new THREE.Color() },
		deepTone: { value: new THREE.Color() },
		hairTone: { value: new THREE.Color() },
		/** Between the eyes: from there all that ./face-lines.ts draws is counted, in millimetres. */
		middle: { value: new THREE.Vector2() },
		lines: {
			value: Array.from({ length: lineCount * 3 }, () => new THREE.Vector4()),
		},
		/** Of a nose's shade: how far it goes up the flank and under the tip; half its width; its lower end. */
		nose: { value: new THREE.Vector4() },
		/** Half the mouth's width, how high its ends are, how far it is open, its height. */
		mouth: { value: new THREE.Vector4(30, 0, 0, -70) },
		/** The dip in its line, the upper and the lower lip, and what colour they have of themselves. */
		lipped: { value: new THREE.Vector4() },
		speaks: { value: 0 },
		lipSeam: { value: 0 },
		rounded: { value: 0 },
		resting: { value: 30 },
		lampSide: { value: 1 },
		/** How far round a place it is asked for shadows, in dots of the map that holds them. */
		broad: { value: 4 },
		rooted: { value: 1 },
		throatTone: { value: shadeTone },
		beardTone: { value: new THREE.Color() },
		shortBeard: { value: new THREE.Vector2() },
		browTone: { value: new THREE.Color() },
		lowerLid: { value: new THREE.Vector4() },
		/** Brow and mouth asymmetry in mm, then the taper of the lips. */
		balance: { value: new THREE.Vector3() },
		relief: { value: new THREE.Vector4() },
		folds: { value: new THREE.Vector4() },
		settled: { value: new THREE.Vector2() },
		lipTone: { value: new THREE.Color("#a3504d") },
		shadowTone: { value: new THREE.Color("#7a5a56") },
		brow: { value: Array.from({ length: 9 }, () => new THREE.Vector4()) },
		/** How much fuller it is, in millimetres; a woman's is finer, and does not thin out at the nose. */
		browFull: { value: 0 },
		rim: { value: Array.from({ length: 16 }, () => new THREE.Vector4()) },
		/** What becomes of it when both eyes shut, and how far they are shut while they blink. */
		shutting: { value: Array.from({ length: 16 }, () => new THREE.Vector4()) },
		blinked: { value: 0 },
		beardA: { value: new THREE.Vector4() },
		beardB: { value: new THREE.Vector4() },
		face: { value: new THREE.Vector4() },
		makeup: { value: new THREE.Vector4() },
		eyeAt: { value: new THREE.Vector4(middle.x, middle.y, middle.z, round) },
		more: { value: new THREE.Vector4() },
		line: { value: new THREE.Vector4() },
		/** 1 with both eyes shut, 2 with laughing: then their line is all there is of them. */
		shut: { value: 0 },
		strong: { value: 0 },
		inked: { value: new THREE.Vector4() },
		tights: { value: new THREE.Vector4() },
		legs: { value: new THREE.Vector2() },
		glove: { value: new THREE.Vector4() },
		medical: { value: 0 },
		cheek: { value: new THREE.Vector4(1, 0, 1, 1) },
		throatAt: { value: new THREE.Vector3(1455, 1, 1) },
	};
}

function createEyeMaterial(lampSide: { value: number }) {
	const iris = {
		iris: { value: new THREE.Color() },
		pale: { value: new THREE.Color() },
		wide: { value: 1 },
		like: { value: 0 },
		lampSide,
		/** How far the irises are from the middle, the left one first. */
		glance: { value: [new THREE.Vector2(), new THREE.Vector2()] },
	};
	const ball = new THREE.MeshBasicMaterial();
	ball.onBeforeCompile = (shader) => {
		Object.assign(shader.uniforms, iris);
		shader.vertexShader = shader.vertexShader
			.replace(
				"#include <common>",
				"#include <common>\nattribute vec3 gaze; varying vec3 vGaze; uniform vec2 glance[2];",
			)
			.replace(
				"#include <begin_vertex>",
				`#include <begin_vertex>\n${looking("position")}`,
			)
			.replace(
				"#include <project_vertex>",
				// Seen from the side an iris that looks ahead is out of sight: it is drawn as far round
				// as the side it is seen from.
				`#include <project_vertex>
				{
					vec3 aside = normalize((modelViewMatrix * skinMatrix * vec4(1., 0., 0., 0.)).xyz);
					float from = dot(aside, normalize(-mvPosition.xyz));
					// (An eye that is turned that way is as far round already.)
					vec2 to = glance[position.x > 0. ? 0 : 1];
					vGaze.x -= sign(from) * max(0., .85 * smoothstep(.55, 1., abs(from)) - max(0., sign(from) * to.x));
					vGaze.xy -= to;
				}`,
			);
		shader.fragmentShader = shader.fragmentShader
			.replace("#include <common>", `#include <common>\n${eyeHead}`)
			.replace("#include <map_fragment>", "diffuseColor.rgb = eyed(vGaze.xy);");
	};
	return { iris, ball };
}

/** The same colours laid out flat, for a file: `shift` moves them by a part of the picture. */
function flatMaterial(
	head: string,
	colour: string,
	uniforms: Record<string, THREE.IUniform>,
) {
	return new THREE.ShaderMaterial({
		uniforms: { ...uniforms, shift: { value: new THREE.Vector2() } },
		vertexShader: `attribute vec3 rest, zone, gaze; uniform vec2 shift; varying vec3 vRest, vZone, vGaze, vMade; varying float vAside, vAhead; varying vec2 vSeen, vLid;
void main() { vAside = 0.; vAhead = 1.; vSeen = uv * 1e5; vRest = rest * 1000.; vMade = position * 1000.; vLid = vMade.xy; vZone = zone; ${looking("rest")} gl_Position = vec4(uv.x * 2. - 1. + shift.x, 1. - uv.y * 2. + shift.y, 0., 1.); }`,
		fragmentShader: `float shadeMuch = 1.; float shadeSoft; vec3 shadeDrawn; bool castOn = true;\n${head}\nvoid main() { gl_FragColor = sRGBTransferOETF(vec4(${colour}, 1.)); }`,
		side: THREE.DoubleSide,
		depthTest: false,
		depthWrite: false,
	});
}

type PaintCtx = {
	model: Model;
	own: ReturnType<typeof createOwnUniforms>;
	iris: ReturnType<typeof createEyeMaterial>["iris"];
	shadeTone: THREE.Color;
	rims: number[][];
	ahead: number[];
	aside: number[];
	ballOf: (at: Float32Array) => number;
};

function applyWear(
	ctx: PaintCtx,
	person: Person,
	at: Float32Array,
	drawing: Drawing,
	lids: Float32Array,
): number {
	const { model, own, iris, shadeTone, rims, ahead, aside, ballOf } = ctx;
	const { look, age, hair: grown, drawn } = person;
	const tone = skinOf(look.skin, look.warmth, look.tint, look.hue);
	const brown = THREE.MathUtils.smoothstep(look.skin, 0.15, 0.55);
	own.skinTone.value.copy(tone);
	own.deepTone.value
		.setRGB(...paler(look.tint, 0.86, 0.52, 0.48))
		.multiply(tone);
	// Dark skin takes a cooler, lighter shade, or nose and cheeks go under in it.
	const deep = THREE.MathUtils.smoothstep(look.skin, 0.5, 0.8);
	shadeTone.setRGB(
		...paler(
			look.tint,
			0.67 - 0.09 * deep,
			0.45 + 0.02 * deep,
			0.41 + 0.12 * deep,
		),
	);
	own.line.value.set(
		...asVector(
			grownFrom(grown),
			person.sex > 0 ? THREE.MathUtils.smoothstep(age, 15, 19) : 0,
		),
	);
	const hair = new THREE.Color(hairs[look.hair][1]);
	// As ./hair-art.ts mixes grey into what has grown.
	own.hairTone.value
		.copy(hair)
		.lerp(new THREE.Color("#b9b6b2"), grown.grey * 0.55);
	// Under hair that is not cropped the roots lie in shade.
	const cropped =
		grown.bald !== "none" || ["buzz", "undercut"].includes(grown.kind);
	if (!cropped) own.hairTone.value.multiplyScalar(0.55);
	own.rooted.value = cropped
		? 1
		: 0.55 +
			0.4 * THREE.MathUtils.smoothstep(light(own.hairTone.value), 0.03, 0.2);
	const grownIn = new THREE.Color(undyed(look.hair));
	own.beardTone.value.copy(grownIn);
	own.shortBeard.value.set(
		look.beard === "trimmed" || look.beard === "circle" ? look.relief : 0,
		grown.grey,
	);
	// Cut short it is darker than the hair: no light goes through it.
	const built = fullBeards.some(({ name }) => name === look.beard);
	if (built)
		own.beardTone.value.set(tonesOf(undyed(look.hair), grown.grey).base);
	else if (light(grownIn) < light(tone) * 0.6)
		own.beardTone.value.multiplyScalar(0.62);
	// As light as the skin it would be a stain, and white and short a ribbon.
	else if (light(grownIn) < light(tone) * 1.3)
		own.beardTone.value.lerp(new THREE.Color("#4a3426"), 0.6);
	else if (look.beard === "stubble" || look.beard === "shadow")
		own.beardTone.value.lerp(tone.clone().multiplyScalar(0.45), 0.6);
	// The brow keeps its distance from the skin, whatever the hair.
	const brow_ = grownIn.clone().multiplyScalar(0.58);
	const most = light(tone) * 0.24;
	// White brows keep something of the skin, or they float on it.
	if (light(grownIn) > light(tone) * 1.3)
		brow_
			.copy(grownIn)
			.multiplyScalar(0.8)
			.lerp(tone, 0.1)
			// They turn white later than the rest.
			.lerp(
				new THREE.Color("#38302c"),
				0.9 * (1 - THREE.MathUtils.smoothstep(person.age, 62, 84)),
			);
	else if (light(brow_) > most) brow_.multiplyScalar(most / light(brow_));
	own.browTone.value
		.copy(brow_)
		.lerp(new THREE.Color("#c6b8a3"), look.browGrey);
	const brow = brows.find(({ name }) => name === look.brow);
	const beard = beards.find(({ name }) => name === look.beard);
	const marks = tattoos.find(({ name }) => name === look.tattoo);
	const legs = tights.find(({ name }) => name === person.wear.tights);
	if (!brow || !beard || !marks || !legs)
		throw new Error(
			`no ${look.brow}, ${look.beard}, ${look.tattoo} or ${person.wear.tights}`,
		);
	own.inked.value.set(...marks.arms);
	own.strong.value = Math.min(
		1,
		Math.max(0, ((person.body.muscle ?? 0) - 0.3) / 0.7),
	);
	const { r, g, b } = new THREE.Color(legs.colour ?? "#000000");
	own.tights.value.set(r, g, b, legs.colour ? 1 : 0);
	own.legs.value.set(legs.to ?? 900, legs.ringed ? 1 : 0);
	const { gloves, glovesColour } = person.wear;
	own.medical.value = gloves === "medicalGloves" ? 1 : 0;
	const leather = new THREE.Color(glovesColour);
	own.glove.value.set(leather.r, leather.g, leather.b, gloveEnds[gloves] ?? 0);
	browed(own.brow.value, person, drawing);
	own.browFull.value =
		0.3 - 0.4 * (1 - Math.min(1, Math.max(0, person.sex / 0.6)));
	inked(own.lines.value, person, drawing);
	own.beardA.value.set(
		...(beard.zones.slice(0, 4) as [number, number, number, number]),
	);
	own.beardB.value.set(
		beard.zones[4],
		Math.min(
			1,
			// Under a beard that is built no skin shows.
			built
				? 1
				: look.beard === "stubble"
					? 0.74 + 0.26 * look.beardDark
					: beard.dense < 0.8
						? beard.dense * look.beardDark * 2
						: 0.7 + 0.3 * look.beardDark,
		),
		beard.dense < 0.8 ? 1 : 0,
		look.beard === "stubble" ? 1 : 0,
	);
	own.face.value.set(
		Math.min(1.2, Math.max(0, (age - 28) / 45)),
		look.freckles,
		// Smiling draws a line from the nose to the mouth, the more so later in life.
		(person.mood.smile ?? 0) * Math.min(1, Math.max(0, (age - 36) / 20)),
		// On dark skin a blush is little darker than what is round it.
		(0.38 * (1 - person.likeness) +
			(0.42 + 0.38 * person.likeness) * look.blush) *
			(1 - 0.6 * THREE.MathUtils.smoothstep(look.skin, 0.4, 0.65)),
	);
	const { blinkLeft = 0, blinkRight = 0 } = person.mood;
	const unit = drawing.half * 1000;
	const mouth = mouthOf(person, drawing);
	const woman = person.portrait && person.sex < 0;
	own.balance.value.set(
		0.045 * unit * look.browBalance,
		0.045 * unit * look.cornerBalance,
		woman
			? 0.42 *
					(THREE.MathUtils.smoothstep(
						mouth.upper / Math.max(0.1, mouth.lower),
						0.53,
						1,
					) -
						0.5)
			: 0,
	);
	const depth = facialDepths(model, at, drawing.half);
	own.relief.value.set(
		look.relief * (1 - 0.7 * childish(age)),
		depth.socket,
		depth.bridge,
		depth.tip,
	);
	const years = faceYears(person);
	// Broad shadows describe a changing plane before fine lines show.
	const plane = (years: number) =>
		THREE.MathUtils.smoothstep(years, 28, 39.25) *
		(1 +
			(person.portrait
				? 0.65 * (1 - THREE.MathUtils.smoothstep(years, 42, 64))
				: 0));
	own.settled.value.set(plane(years.lids), plane(years.cheeks));
	own.folds.value.set(
		THREE.MathUtils.smoothstep(age, 30, 80),
		Math.max(person.mood.smile ?? 0, person.mood.laugh ?? 0),
		Math.max(look.lowerLid, look.eyeBags),
		look.nasolabial,
	);
	own.lowerLid.value.set(
		drawing.sizes.eyeAt * unit,
		-0.5 * drawing.sizes.eyeTall * unit,
		0.5 * drawing.sizes.eyeWide * unit,
		look.lowerLid,
	);
	own.middle.value
		.set(drawing.middle[0], drawing.middle[1])
		.multiplyScalar(1000);
	own.nose.value.set(
		...noseLight(person),
		drawing.sizes.noseHalf * unit,
		-drawing.sizes.noseAt * unit,
	);
	own.mouth.value.set(mouth.wide, mouth.rise, mouth.gape, mouth.at);
	own.speaks.value = mouth.speaks;
	own.lipSeam.value = mouth.gape ? 0 : 1 - 0.5 * mouth.thin;
	own.rounded.value = person.portrait
		? THREE.MathUtils.clamp(person.mood.oh ?? 0, 0, 1)
		: 0;
	own.resting.value = mouth.rest;
	own.lipped.value.set(
		mouth.bow,
		mouth.upper,
		mouth.lower,
		Math.min(
			0.9,
			Math.max(
				// A thin lip can still be seen even without lipstick.
				woman ? 0.12 + 0.17 * mouth.thin : -0.5,
				mouth.colour +
					0.36 * look.relief +
					0.32 *
						((person.face.lipUpperFull ?? 0) + (person.face.lipLowerFull ?? 0)),
			),
		),
	);
	own.shut.value = Math.max(
		Math.min(blinkLeft, blinkRight),
		beaming(person) * 2,
	);
	lashLine(rims, own.rim.value, person, lids, own.shut.value);
	{
		const [a, b] = [rims[0]![0]!, rims[0]![6]!];
		const wide = (at[b * 3]! - at[a * 3]!) * 1000;
		const lift = person.portrait
			? THREE.MathUtils.clamp(person.mood.smile ?? 0, 0, 1)
			: 0;
		own.cheek.value.set(
			at[b * 3]! * 1000 - wide * 0.24,
			at[b * 3 + 1]! * 1000 - wide * (0.72 - 0.19 * lift),
			wide * 0.42,
			wide * (0.23 + 0.055 * lift),
		);
	}
	{
		const mean = (of: number[], from: Float32Array, k: number) =>
			of.reduce((sum, v) => sum + from[v * 3 + k]!, 0) / of.length;
		const [was, is] = [mean(ahead, model.at, 1), mean(ahead, at, 1)];
		let [over, square] = [0, 0];
		for (const v of ahead) {
			const up = model.at[v * 3 + 1]! - was;
			over += up * (at[v * 3 + 1]! - is);
			square += up * up;
		}
		const long = over / square;
		own.throatAt.value.set(
			(is + long * (1.455 - was)) * 1000,
			mean(aside, at, 0) / mean(aside, model.at, 0),
			long,
		);
	}
	own.makeup.value.set(look.shadow, look.liner, look.lipColour, look.fold);
	// Whoever ties a turban has long hair under it, not stubble at its edge.
	const scalp = person.hair.hat === "turban" ? 0 : look.scalp;
	own.more.value.set(
		scalp,
		drawn,
		person.likeness * Math.max(0.2, grown.recess),
		0.84 + look.browDark * 0.16,
	);
	iris.iris.value.set(irises[look.iris][1]);
	iris.like.value = person.likeness;
	// The white of an eye takes something of the skin round it, or it shines out of a dark face.
	iris.pale.value.setRGB(0.95, 0.93, 0.91).lerp(own.skinTone.value, 0.2);
	// It is as high as the eye is open: its rim goes under both lids.
	iris.wide.value =
		((drawing.sizes.eyeTall * unit * (0.84 + 0.045 * look.irisSize)) /
			((1.28 - 0.22 * person.likeness) * 5.9 * ballOf(at))) *
		(1 - 0.12 * person.likeness) *
		(1.1 - 0.06 * Math.max(0, person.sex));
	return brown;
}

export function paints(model: Model) {
	/** How many times as large as the model's own the balls of the eyes are. */
	const span = (at: Float32Array) => {
		let [low, high] = [9, -9];
		for (const v of ball_) {
			low = Math.min(low, at[v * 3 + 1]!);
			high = Math.max(high, at[v * 3 + 1]!);
		}
		return high - low;
	};
	const ball_ = Array.from({ length: model.head }, (_, v) => v).filter(
		(v) => model.gaze[v * 3 + 2] && model.at[v * 3]! > 0,
	);
	const ownSpan = span(model.at);
	const ballOf = (at: Float32Array) => span(at) / ownSpan;
	const rims = lidsOf(model);
	const eye = new THREE.Box3();
	for (let v = 0; v < model.head; v++)
		if (model.gaze[v * 3 + 2] && model.at[v * 3]! > 0)
			eye.expandByPoint(new THREE.Vector3().fromArray(model.at, v * 3));
	const middle = eye.getCenter(new THREE.Vector3()).multiplyScalar(1000);
	const round = eye.getSize(new THREE.Vector3()).x * 500;
	const shade = { at: 0.02, tone: new THREE.Color(), lamp: lamp() };
	/** The skin down the middle of the front of the neck, and on its sides. */
	const [ahead, aside] = [[], []] as [number[], number[]];
	for (const v of new Set(model.parts.skin)) {
		const [x, y, z] = [0, 1, 2].map((k) => model.at[v * 3 + k]!) as [
			number,
			number,
			number,
		];
		if (Math.abs(x) < 0.008 && z > 0.03 && y > 1.39 && y < 1.475) ahead.push(v);
		if (x > 0.035 && x < 0.07 && y > 1.435 && y < 1.475) aside.push(v);
	}
	let drawn_: Drawing | undefined;
	let lipTrim = 0;
	/** How brown the skin is, 0 to 1. */
	let brown = 0;
	const own = createOwnUniforms(shade.tone, middle, round);
	const skin = celled(new THREE.MeshLambertMaterial(), shade, {
		uniforms: own,
		vertex: [
			"attribute vec3 rest; varying vec3 vRest; attribute vec3 zone; varying vec3 vZone; varying vec3 vMade; varying float vAside, vAhead; varying vec2 vSeen, vLid;",
			"vRest = rest * 1000.; vZone = zone; vMade = position * 1000.; vAside = normalize((modelViewMatrix * skinMatrix * vec4(1., 0., 0., 0.)).xyz).z; vAhead = normalize((modelViewMatrix * skinMatrix * vec4(0., 0., 1., 0.)).xyz).z; vSeen = (modelViewMatrix * skinMatrix * vec4(position, 1.)).xy * 1000.;",
			"vLid = transformed.xy * 1000.;",
		],
		fragment: [
			skinHead,
			"diffuseColor.rgb = painted(vRest); shadeRelief = onFace(vRest);",
		],
		finish: skinFinish(),
		broadly: true,
	});
	const { iris, ball } = createEyeMaterial(own.lampSide);
	const ctx: PaintCtx = {
		model,
		own,
		iris,
		shadeTone: shade.tone,
		rims,
		ahead,
		aside,
		ballOf,
	};

	return {
		skin,
		opening: (): Opening => ({
			wide: own.mouth.value.x,
			trim: lipTrim,
			upper: own.lipped.value.y,
			lower: own.lipped.value.z,
			rise: own.mouth.value.y,
			gape: own.mouth.value.z,
			rest: own.resting.value,
			rounded: own.rounded.value,
			speaks: own.speaks.value,
			balance: own.balance.value.y,
		}),
		flat: {
			// (With open eyes, whoever blinks meanwhile.)
			skin: flatMaterial(skinHead, "painted(vRest)", {
				...own,
				blinked: { value: 0 },
			}),
			eye: flatMaterial(eyeHead, "eyed(vGaze.xy)", iris),
		},
		/** What the line round the skin is the darker of. */
		skinTone: own.skinTone.value,
		/** What shade makes of the skin. */
		shade: shade.tone,
		lamp: { ...shade.lamp, side: own.lampSide },
		broad: own.broad,
		brown: () => brown,
		eye: ball,
		/** Has the line of the lashes go with lids that shut from how they are now, for `blink`. */
		shuts(person: Person, at: Float32Array) {
			const { value } = own.shutting;
			lashLine(rims, value, person, at, 1);
			for (const [i, it] of value.entries()) it.sub(own.rim.value[i]!);
		},
		/** Where the eyes look: what `glancing` says. */
		look(to: readonly [number, number][]) {
			for (const [i, it] of iris.glance.value.entries()) it.fromArray(to[i]!);
		},
		/** How far the eyes are shut, 0 to 1. */
		blink(much: number) {
			own.blinked.value = much;
		},
		/**
		 * Colours them for a person. Without a drawing the last one stays: a mood changes no features. What is painted
		 * sticks to the skin of `at`, but for the line of the lashes: that is at the edge of the lids as `lids` have them.
		 */
		wear(person: Person, at: Float32Array, now?: Drawing, lids = at) {
			if (now) drawn_ = now;
			if (!drawn_) throw new Error("a face is painted by its drawing");
			lipTrim = person.look.lipTrim;
			brown = applyWear(ctx, person, at, drawn_, lids);
		},
	};
}
