/**
 * The land as it is seen from an aeroplane, with one runway in it, for whoever draws a sky with a ray for each dot of the
 * picture: no shape of it is built. Metres; the runway begins at z = 0 and goes on to +z, its middle at x = 0.
 */

/** How long and how broad the runway is, and where wheels are to touch it. */
export const RUNWAY = { long: 3000, wide: 60, touch: 300 } as const;
const f = (n: number) => n.toFixed(1);

/**
 * `landBelow(from, d, ran, field)`: what a ray down from a place so high meets, lit and seen through the air: `ran` is how
 * far one has flown over it, which moves all but the runway, and `field` how much of that there is, 0 or 1. `fieldLights`:
 * what its lamps add to that. `dusk()`: how much of an evening's low sun there is. It reads `landLight` (../climate/glsl.ts), `uHorizon` and `uNight`.
 */
export const landBelowGlsl = /* glsl */ `
uniform float uNight;
/** What a low sun makes of the air near the ground, and how low it is. */
const vec3 LOW_SUN = vec3(1.24, 0.93, 0.66);
float dusk() { return (1.0 - smoothstep(0.12, 0.34, uSunDir.y)) * (1.0 - uNight); }
float landHash(vec2 p) {
	vec3 q = fract(vec3(p.xyx) * 0.1031);
	q += dot(q, q.yzx + 33.33);
	return fract((q.x + q.y) * q.z);
}
float landNoise(vec2 p) {
	vec2 i = floor(p), k = fract(p);
	k = k * k * (3.0 - 2.0 * k);
	return mix(mix(landHash(i), landHash(i + vec2(1.0, 0.0)), k.x), mix(landHash(i + vec2(0.0, 1.0)), landHash(i + 1.0), k.x), k.y);
}
/** 1 within so much of a line's middle, its edge as soft as a dot of the picture is broad there. */
float band(float x, float half_, float soft) { return 1.0 - smoothstep(half_ - soft, half_ + soft, abs(x)); }
/** The fields, their hedges and roads, and woods between them. */
vec3 fieldsAt(vec2 p, float wide) {
	float bend = landNoise(p / 900.0) - 0.5;
	mat2 turn = mat2(0.94, 0.34, -0.34, 0.94);
	vec2 q = turn * p + bend * 160.0;
	vec2 cell = q / vec2(330.0, 210.0);
	cell.x += 0.5 * floor(mod(floor(cell.y), 2.0));
	vec2 own = floor(cell), in_ = fract(cell);
	float pick = landHash(own);
	vec3 crop = pick < 0.34 ? vec3(0.30, 0.34, 0.20) : pick < 0.58 ? vec3(0.38, 0.38, 0.24) : pick < 0.8 ? vec3(0.44, 0.39, 0.27) : vec3(0.26, 0.29, 0.20);
	float rows = 0.5 + 0.5 * sin((pick > 0.5 ? q.x : q.y) * 0.9);
	crop *= 0.95 + 0.1 * mix(rows, 0.5, smoothstep(1.5, 6.0, wide)) + 0.12 * (landNoise(p / 46.0) - 0.5);
	vec2 edge = min(in_, 1.0 - in_) * vec2(330.0, 210.0);
	float hedge = 1.0 - smoothstep(3.0, 3.0 + 3.0 + wide, min(edge.x, edge.y));
	crop = mix(crop, vec3(0.17, 0.21, 0.15), 0.8 * hedge);
	float wood = smoothstep(0.62, 0.66, landNoise(p / 520.0 + 7.0) + 0.05 * landNoise(p / 40.0));
	vec3 trees = vec3(0.17, 0.22, 0.15) * (0.7 + 0.6 * landNoise(p / 11.0));
	crop = mix(crop, trees, wood);
	float road = abs(q.x + 90.0 * sin(q.y / 700.0) - 640.0 * floor(q.x / 1280.0) * 2.0 - 640.0);
	return mix(crop, vec3(0.42, 0.41, 0.39), band(road, 5.0, 1.0 + wide) * min(1.0, 6.0 / wide + 0.35));
}
/** The runway, the grass round it and the way beside it. */
vec4 runwayAt(vec2 p, float wide, float deep) {
	float x = abs(p.x), z = p.y, end_ = ${f(RUNWAY.long)};
	float grass = smoothstep(0.0, 60.0, 330.0 - x) * smoothstep(-420.0, -300.0, z) * smoothstep(0.0, 120.0, end_ + 420.0 - z);
	vec3 colour = vec3(0.32, 0.36, 0.23) * (0.92 + 0.16 * landNoise(p / 23.0));
	float along = smoothstep(-deep, deep, z) * (1.0 - smoothstep(end_ - deep, end_ + deep, z));
	float taxi = band(p.x - 190.0, 13.0, wide) * smoothstep(-20.0, 20.0, z) * (1.0 - smoothstep(end_, end_ + 40.0, z));
	colour = mix(colour, vec3(0.36, 0.36, 0.37), taxi);
	colour = mix(colour, vec3(0.46, 0.46, 0.45), band(p.x, ${f(RUNWAY.wide / 2 + 7)}, wide) * smoothstep(-60.0 - deep, -60.0 + deep, z) * (1.0 - smoothstep(end_ + 50.0, end_ + 60.0, z)));
	float on = band(p.x, ${f(RUNWAY.wide / 2)}, wide) * along;
	// (Dark where so many wheels have touched it.)
	float worn = band(x - 5.0, 4.0, 3.0) * smoothstep(120.0, 330.0, z) * (1.0 - smoothstep(500.0, 1100.0, z));
	vec3 stone = vec3(0.235, 0.24, 0.26) * (0.93 + 0.14 * landNoise(p * vec2(0.6, 0.05))) * (1.0 - 0.32 * worn);
	float white = band(x - ${f(RUNWAY.wide / 2 - 2)}, 0.5, wide);
	white = max(white, band(p.x, 0.5, wide) * smoothstep(-deep, deep, 15.0 - abs(mod(z, 50.0) - 25.0)) * step(80.0, z));
	float bars = smoothstep(-wide, wide, 0.95 - abs(mod(x, 3.6) - 1.8)) * step(1.2, x) * step(x, 26.0);
	white = max(white, mix(bars, 0.52, smoothstep(0.6, 2.0, wide)) * step(x, 26.0) * smoothstep(-deep, deep, 19.0 - abs(z - 27.0)));
	white = max(white, band(x - 13.0, 4.5, wide) * smoothstep(-deep, deep, 25.0 - abs(z - ${f(RUNWAY.touch + 25)})));
	white = max(white, band(x - 13.0, 2.6, wide) * smoothstep(-deep, deep, 12.0 - abs(mod(z - 150.0, 150.0) - 12.0)) * step(140.0, z) * step(z, 920.0) * step(60.0, abs(z - 310.0)));
	stone = mix(stone, vec3(0.80, 0.80, 0.77), white * 0.86);
	return vec4(mix(colour, stone, on), max(grass, on));
}
vec3 throughAir(vec3 colour, float far) {
	return mix(colour, uHorizon * mix(vec3(0.96), LOW_SUN * 0.92, dusk()), 1.0 - exp(-pow(far / 14000.0, 1.1)));
}
/** How high hills stand where the land ends, as the slope of a ray. */
float hillsAt(vec3 d) {
	// (Round a ring: they meet where they began.)
	vec2 way = normalize(d.xz + vec2(1e-5, 0.0)) * 9.0;
	return 0.004 + 0.022 * landNoise(way + 30.0) + 0.008 * landNoise(way * 3.7 + 80.0);
}
vec3 landBelow(vec3 from, vec3 d, float ran, float field) {
	vec3 up = vec3(0.0, 1.0, 0.0);
	vec3 light = litWith(up, 0.0);
	if (d.y > -0.0012) return throughAir(vec3(0.24, 0.27, 0.24) * light, 13000.0);
	float far = from.y / -d.y;
	vec2 p = from.xz + d.xz * far;
	// (How broad a dot of the picture is down there, across and along.)
	float across = far * uDot, deep = across / max(-d.y, 0.02);
	vec3 colour = fieldsAt(p + vec2(0.0, ran), across + 0.35 * deep);
	vec4 there = runwayAt(p, across + 0.02, min(deep, 400.0) + 0.02);
	colour = mix(colour, there.rgb, there.a * field);
	// A shade of clouds goes over it.
	colour *= 0.86 + 0.2 * landNoise((p + vec2(0.0, ran)) / 1700.0 + 31.0);
	return throughAir(colour * light, far);
}
/** One lamp: brighter than a dot of the picture is broad. */
float lampAt(vec3 from, vec3 d, vec3 at, float round_) {
	vec3 to = at - from;
	float far = length(to);
	float off = length(cross(d, to / far));
	if (dot(d, to) < 0.0) return 0.0;
	float size = max(round_ / far, uDot * 1.15);
	return exp(-off * off / (size * size)) * min(1.0, 0.35 + 260.0 / far);
}
/** The lamp of a row along z that is nearest to a ray, one each so many metres from one place to another. */
float rowAt(vec3 from, vec3 d, float x, float each, float a, float b, float round_) {
	float far = (from.y - 0.6) / max(-d.y, 1e-4);
	float k = floor((from.z + d.z * far) / each + 0.5);
	float sum = 0.0;
	for (float i = -1.0; i <= 1.0; i++) {
		float z = clamp((k + i) * each, a, b);
		sum = max(sum, lampAt(from, d, vec3(x, 0.6, z), round_));
	}
	return sum;
}
vec3 fieldLights(vec3 from, vec3 d) {
	if (d.y > 0.0) return vec3(0.0);
	float end_ = ${f(RUNWAY.long)}, side = ${f(RUNWAY.wide / 2 + 2)};
	float edge = rowAt(from, d, side, 60.0, 0.0, end_, 0.5) + rowAt(from, d, -side, 60.0, 0.0, end_, 0.5);
	vec3 sum = vec3(1.0, 0.86, 0.6) * edge;
	float before = 0.0;
	for (float i = -2.0; i <= 2.0; i++) before = max(before, rowAt(from, d, i * 2.4, 30.0, -900.0, -30.0, 0.5));
	for (float i = -7.0; i <= 7.0; i++) before = max(before, lampAt(from, d, vec3(i * 3.4, 0.6, -300.0), 0.5));
	sum += vec3(1.0, 0.93, 0.78) * before;
	for (float i = -9.0; i <= 9.0; i++) sum += vec3(0.32, 0.85, 0.5) * lampAt(from, d, vec3(i * 3.2, 0.6, -2.0), 0.4);
	// Four beside it say how one comes down to it: the two nearer to it red and the two farther white, if as one should.
	for (float i = 0.0; i < 4.0; i++) {
		vec3 colour = from.y / max(300.0 - from.z, 1.0) > 0.061 - 0.006 * i ? vec3(1.0, 0.95, 0.85) : vec3(0.95, 0.24, 0.18);
		sum += colour * lampAt(from, d, vec3(side + 14.0 + 9.0 * i, 0.8, ${f(RUNWAY.touch)}), 0.8);
	}
	return sum * mix(0.55, 1.0, uNight);
}
`;
