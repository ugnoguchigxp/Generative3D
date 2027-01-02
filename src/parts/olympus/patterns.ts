/** The strips of pattern on the city's walls and floors (../../algorithms/olympus/paint.ts, in its order), the bands round its jars, and its woven cloths. */
export const patternGlsl = /* glsl */ `
float drawn_(float d, float r, float w) { return smoothstep(r + w, r - w, d); }
/** How far p is from an upright or level stroke, with square ends. */
float stroke_(vec2 p, vec2 a, vec2 b) {
	vec2 o = abs(p - clamp(p, min(a, b), max(a, b)));
	return max(o.x, o.y);
}
vec2 along_(vec2 p, float wide) { return vec2(mod(p.x, wide) - 0.5 * wide, p.y); }
/** How much ink of a pattern is at p: x along it in its own heights, y from its foot, 0, to its top, 1; w: half a pixel there. */
float strip_(int kind, vec2 p, float w) {
	float much = 0.0;
	if (kind == 0) {
		vec2 q = vec2(mod(p.x, 1.15), p.y);
		float d = stroke_(q, vec2(-1.0, 0.2), vec2(2.0, 0.2));
		d = min(d, stroke_(q, vec2(0.14, 0.2), vec2(0.14, 0.8)));
		d = min(d, stroke_(q, vec2(0.14, 0.8), vec2(0.94, 0.8)));
		d = min(d, stroke_(q, vec2(0.94, 0.8), vec2(0.94, 0.41)));
		d = min(d, stroke_(q, vec2(0.94, 0.41), vec2(0.5, 0.41)));
		d = min(d, stroke_(q, vec2(0.5, 0.41), vec2(0.5, 0.58)));
		much = drawn_(d, 0.062, w);
	} else if (kind == 1) {
		vec2 q = along_(p, 0.62);
		float e = length((q - vec2(0.0, 0.8)) / vec2(0.24, 0.66));
		much = drawn_(abs(e - 1.0) * 0.24, 0.034, w) + drawn_((e - 0.62) * 0.24, 0.0, w);
		much = max(much, drawn_(0.31 - abs(q.x), 0.012 + 0.05 * q.y, w));
	} else if (kind == 2) {
		vec2 q = along_(p, 1.1) - vec2(0.0, 0.53);
		float r = length(q);
		float turn = atan(q.y, q.x) / 6.2832;
		float arm = abs(fract(r / 0.2 - turn + 0.1) - 0.5) * 0.2;
		much = r < 0.36 ? drawn_(arm, 0.047, w) : 0.0;
		much = max(much, drawn_(p.y, 0.17 + 0.07 * cos(p.x * 5.712), w));
	} else if (kind == 3) {
		vec2 q = along_(p, 1.04) - vec2(0.0, 0.12);
		float r = length(q);
		float a = atan(q.x, max(q.y, 1e-4));
		float k = clamp(floor(a / 0.34 + 0.5), -4.0, 4.0);
		float long_ = 0.74 * (1.0 - 0.036 * k * k);
		float t = clamp(r / long_, 0.0, 1.0);
		if (q.y > -0.02) much = drawn_(abs(a - k * 0.34) * r, 0.074 * sin(3.1 * pow(t, 1.5)) + 0.006, w) * step(r, long_);
		much = max(much, drawn_(abs(length(vec2(abs(q.x) - 0.36, q.y - 0.06)) - 0.075), 0.024, w));
		much = max(much, drawn_(r, 0.07, w));
		// Between two of them a bud.
		vec2 b = vec2(abs(abs(q.x) - 0.52), q.y - 0.24);
		much = max(much, drawn_(b.x, 0.05 * sin(clamp((b.y + 0.02) / 0.5, 0.0, 1.0) * 3.14), w) * step(0.0, b.y));
	} else if (kind == 4) {
		vec2 q = along_(p, 1.1) - vec2(0.0, 0.5);
		float r = length(q);
		float a = atan(q.y, q.x);
		much = drawn_(r, 0.36 * (0.66 + 0.34 * abs(cos(a * 4.0))), w) - drawn_(abs(r - 0.12), 0.022, w);
		much = max(much, drawn_(length(vec2(abs(q.x) - 0.55, q.y)), 0.05, w));
	} else if (kind == 5) {
		float stem = drawn_(abs(p.y - 0.5 - 0.03 * sin(p.x * 4.19)), 0.02, w);
		much = stem;
		for (int i = 0; i < 2; i++) {
			float s = i == 0 ? 1.0 : -1.0;
			vec2 q = vec2(mod(p.x + (i == 0 ? 0.0 : 0.187), 0.375) - 0.09, (p.y - 0.5) * s);
			vec2 l = vec2(0.77 * q.x + 0.64 * q.y, -0.64 * q.x + 0.77 * q.y) - vec2(0.21, 0.0);
			much = max(much, drawn_((length(l / vec2(0.2, 0.066)) - 1.0) * 0.066, 0.0, w));
		}
	} else if (kind == 6) {
		vec2 q = along_(p, 1.0) - vec2(0.0, 0.5);
		float a = abs(mod(atan(q.y, q.x) + 0.3927, 0.7854) - 0.3927);
		much = drawn_(length(q) * cos(a - 0.39) - 0.13, 0.0, w) + drawn_(length(q) * (0.42 + 1.9 * a) - 0.15, 0.0, w);
	} else {
		vec2 g = vec2(p.x / 0.8, p.y / 0.5);
		float row = floor(g.y);
		vec2 q = vec2((fract(g.x + 0.5 * mod(row, 2.0)) - 0.5) * 0.8, fract(g.y) * 0.5);
		much = drawn_(abs(length(q) - 0.36), 0.03, w) + drawn_(length(q - vec2(0.0, 0.1)), 0.05, w);
	}
	much = clamp(much, 0.0, 1.0) * step(abs(p.y - 0.5), 0.41 + w);
	much = max(much, drawn_(abs(abs(p.y - 0.5) - 0.455), 0.017, w));
	// (Too far off to be made out it is as dark as all of it together.)
	return mix(much, 0.34, smoothstep(0.1, 0.34, w));
}
/** What a strip is drawn in. */
vec3 inkOf(int ink) {
	return ink == 0 ? vec3(0.79, 0.745, 0.65) : ink == 1 ? vec3(0.67, 0.535, 0.31) : ink == 2 ? vec3(0.27, 0.35, 0.43) : ink == 3 ? vec3(0.51, 0.29, 0.235) : ink == 4 ? vec3(0.2, 0.175, 0.16) : vec3(0.45, 0.46, 0.45);
}
/** The bands that a painter draws round a jar while it turns: x round it, 0 to 1, y from its foot, 0, to its mouth, 1. */
vec3 potted(int kind, vec2 p, vec3 colour, float w) {
	const vec3 slip = vec3(0.21, 0.16, 0.14);
	float many = kind == 1 ? 12.0 : 16.0;
	vec2 q = vec2((fract(p.x * many) - 0.5) * 2.0, (p.y - 0.502) * 7.9);
	float key = kind == 1 ? abs(q.x) + abs(q.y) : length(q);
	float leaf = drawn_(abs(key - 0.79), 0.076, w * 9.0) + drawn_(key, 0.24, w * 9.0);
	float edge = max(drawn_(abs(abs(p.y - 0.502) - 0.158), 0.012, w), drawn_(abs(abs(p.y - 0.502) - 0.205), 0.006, w));
	if (kind == 2) colour = mix(colour, slip, 1.0 - drawn_(abs(p.y - 0.502), 0.202, w));
	if (kind == 3) colour = mix(colour, slip, drawn_(abs(p.y - 0.502), 0.189, w));
	colour = mix(colour, kind == 3 ? vec3(0.72, 0.45, 0.28) : slip, clamp(max(leaf, edge), 0.0, 1.0) * distinct(0.095, w));
	return mix(colour, slip, max(drawn_(abs(p.y - 0.915), 0.027, w), drawn_(abs(p.y - 0.112), 0.036, w)));
}
/** A cloth with a border of its own: x and y over all of it, 0 to 1. */
vec3 woven(int kind, vec2 p, vec3 colour, float w) {
	vec3 trim = colour.g > 0.56 ? vec3(0.45, 0.24, 0.19) : vec3(0.78, 0.68, 0.48);
	float hem = min(p.y, 1.0 - p.y);
	float side = min(p.x, 1.0 - p.x);
	float much = max(drawn_(abs(hem - 0.032), 0.007, w), drawn_(abs(hem - 0.153), 0.009, w));
	if (hem > 0.04 && hem < 0.145) much = max(much, strip_(kind == 2 ? 2 : 0, vec2(p.x * 9.2, (hem - 0.04) * 9.52), w * 9.5));
	if (kind == 1) {
		vec2 a = fract(p * vec2(4.0, 6.0)) - 0.5;
		float r = abs(a.x) + abs(a.y);
		much = max(much, step(0.18, hem) * 0.8 * max(drawn_(abs(r - 0.253), 0.031, w * 5.0), drawn_(length(a), 0.07, w * 5.0)));
	} else if (kind == 2) much = max(much, step(0.18, hem) * 0.6 * drawn_(abs(fract(p.x * 7.0) - 0.5), 0.055, w * 7.0));
	else {
		// A great wreath in the middle.
		vec2 q = (p - vec2(0.5, 0.56)) * vec2(0.62, 1.0);
		float r = length(q);
		much = max(much, strip_(5, vec2(atan(q.y, q.x) * 1.91, (r - 0.15) * 14.0), w * 14.0) * step(0.15, r) * step(r, 0.221));
	}
	much = max(much, drawn_(abs(side - 0.047), 0.012, w));
	return mix(colour, trim, much * distinct(0.09, w));
}
`;
