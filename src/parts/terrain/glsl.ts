/** What covers the ground (../../algorithms/terrain) looks like close to. The marks are laid in the solid, so that none is drawn out on a steep face. */
import { rockNoiseGlsl } from "../rocks/glsl";

/**
 * `Ground groundOf(vec3 p, vec3 n, vec4 a, vec4 b, float over, float pixel)`. p: metres; a: the shares of turf, heath, rock
 * and shingle, b: of sand, weed, trodden earth and moss; over: metres above the water; pixel: metres a pixel covers there.
 * The colours are as they look on a screen.
 */
export const coverGlsl = /* glsl */ `
${rockNoiseGlsl}
struct Ground { vec3 colour; vec3 normal; };
/** Stones side by side: how far one is from the edge of its own, and a number of it. */
vec2 pebbles(vec2 p) {
	vec2 cell = floor(p);
	float first = 9.0, second = 9.0, own = 0.0;
	for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
		vec2 c = cell + vec2(i, j);
		vec2 at = c + 0.5 + 0.7 * (vec2(rockHash(vec3(c, 1.0)), rockHash(vec3(c, 2.0))) - 0.5) - p;
		float d = dot(at, at);
		if (d < first) { second = first; first = d; own = rockHash(vec3(c, 3.0)); }
		else if (d < second) second = d;
	}
	return vec2(sqrt(second) - sqrt(first), own);
}
Ground groundOf(vec3 p, vec3 n, vec4 a, vec4 b, float over, float pixel) {
	float near = 1.0 - smoothstep(0.012, 0.07, pixel);
	float mid = 1.0 - smoothstep(0.08, 0.5, pixel);
	vec4 broad = rockNoise(rockTurn * p * 0.31);
	vec4 patches = rockNoise(p * 1.13 + 7.0);
	vec4 lumps = rockNoise(rockTurn * p * 4.3) * mid;
	vec4 fine = rockNoise(p * vec3(23.0, 11.0, 23.0)) * near;
	vec4 grit = rockNoise(p * 71.0 + 3.0) * near;

	vec3 turf = mix(vec3(0.27, 0.315, 0.15), vec3(0.45, 0.465, 0.235), clamp(0.5 + 0.55 * broad.x + 0.4 * patches.x, 0.0, 1.0));
	turf = mix(turf, vec3(0.545, 0.5, 0.3), 0.6 * smoothstep(0.12, 0.62, patches.x + 0.45 * lumps.x));
	turf *= 0.93 + 0.2 * fine.x + 0.12 * grit.x + 0.12 * lumps.x;
	vec3 heath = mix(vec3(0.225, 0.22, 0.135), vec3(0.4, 0.315, 0.215), clamp(0.45 + 0.7 * patches.x - 0.4 * broad.x, 0.0, 1.0));
	heath = mix(heath, vec3(0.44, 0.415, 0.25), 0.55 * smoothstep(0.1, 0.55, lumps.x + 0.4 * broad.x));
	heath *= 0.92 + 0.28 * fine.x + 0.2 * lumps.x;

	// Granite the ice has rubbed smooth: grey and tan by turns, veins and joints in it, lichen in rounds.
	vec4 beds = rockNoise(rockTurn * p * vec3(0.7, 2.2, 0.7) + 19.0);
	vec3 rock = mix(vec3(0.37, 0.36, 0.34), vec3(0.6, 0.57, 0.515), clamp(0.5 + 0.5 * beds.x + 0.35 * broad.x, 0.0, 1.0));
	rock = mix(rock, vec3(0.555, 0.475, 0.385), 0.5 * smoothstep(0.05, 0.6, patches.x));
	// Two sets of joints that cross, each here open and there closed, and thin beds between.
	vec2 set = vec2(dot(p, vec3(0.41, 0.17, 0.36)), dot(p, vec3(-0.27, 0.62, 0.33))) + 0.11 * vec2(patches.x, lumps.x) + 0.05 * lumps.xx;
	vec2 off = abs(fract(set) - 0.5);
	vec2 open = smoothstep(vec2(-0.15), vec2(0.35), vec2(broad.x + 0.5 * patches.x, beds.x));
	vec2 crack = (1.0 - smoothstep(vec2(0.0), vec2(0.012 + 0.8 * pixel), off)) * open;
	float joint = max(crack.x, crack.y);
	vec4 spots = rockNoise(p * 8.7 + 51.0);
	float lichen = smoothstep(0.2, 0.5, spots.x + 0.5 * patches.x + 0.3 * fine.x);
	rock = mix(rock, vec3(0.3, 0.295, 0.275), 0.45 * lichen * mid);
	rock = mix(rock, vec3(0.62, 0.615, 0.54), 0.45 * smoothstep(0.3, 0.55, rockNoise(p * 13.0 + 71.0).x + 0.3 * broad.x) * mid);
	rock *= (1.0 - 0.5 * joint * mid) * (0.95 + 0.13 * lumps.x + 0.12 * grit.x);

	vec2 big = pebbles(p.xz * 4.6 + 0.4 * lumps.x), small = pebbles(p.xz * 15.0);
	float laid = smoothstep(0.0, 0.16 + 4.6 * pixel, big.x);
	vec3 shingle = mix(vec3(0.33, 0.325, 0.315), vec3(0.585, 0.56, 0.52), big.y);
	shingle = mix(shingle, vec3(0.5, 0.4, 0.34), step(0.82, big.y) * 0.7);
	shingle = mix(shingle, mix(vec3(0.34, 0.325, 0.3), vec3(0.55, 0.52, 0.48), small.y), 0.6 * step(big.y, 0.42) * near);
	shingle *= mix(1.0, mix(0.42, 1.0, laid), 1.0 - smoothstep(0.03, 0.14, pixel)) * (0.96 + 0.1 * grit.x);

	vec3 sand = mix(vec3(0.555, 0.5, 0.405), vec3(0.69, 0.635, 0.53), clamp(0.5 + 0.5 * patches.x + 0.25 * lumps.x, 0.0, 1.0));
	sand *= 0.97 + 0.07 * grit.x + 0.05 * sin(34.0 * p.z + 5.0 * patches.x + 3.0 * p.x) * mid;
	vec3 weed = mix(vec3(0.13, 0.115, 0.07), vec3(0.29, 0.24, 0.125), clamp(0.5 + 0.7 * lumps.x + 0.4 * fine.x, 0.0, 1.0));
	vec3 earth = mix(vec3(0.285, 0.23, 0.165), vec3(0.44, 0.37, 0.275), clamp(0.5 + 0.5 * patches.x + 0.4 * lumps.x, 0.0, 1.0));
	earth *= 0.95 + 0.16 * fine.x + 0.12 * grit.x;
	vec3 moss = mix(vec3(0.22, 0.26, 0.115), vec3(0.4, 0.415, 0.185), clamp(0.5 + 0.6 * lumps.x + 0.4 * fine.x, 0.0, 1.0));

	// Where two meet, the one that stands higher just there hides the other.
	vec4 wa = a * exp(3.2 * vec4(0.8 * lumps.x + 0.3 * fine.x, -0.7 * lumps.x + 0.6 * patches.x, 0.9 * beds.x, 0.6 * lumps.x));
	vec4 wb = b * exp(3.2 * vec4(-0.5 * lumps.x, 0.7 * patches.x, -0.6 * lumps.x, 0.8 * lumps.x));
	wa *= wa; wb *= wb;
	float all = dot(wa, vec4(1.0)) + dot(wb, vec4(1.0)) + 1e-5;
	wa /= all; wb /= all;
	vec3 colour = turf * wa.x + heath * wa.y + rock * wa.z + shingle * wa.w + sand * wb.x + weed * wb.y + earth * wb.z + moss * wb.w;

	// Wet as far as the last wave came, and darker still under the water.
	float wet = 1.0 - smoothstep(0.03, 0.34, over + 0.1 * patches.x);
	colour *= mix(1.0, 0.56, wet);
	colour = mix(colour, vec3(0.12, 0.19, 0.18), 0.75 * smoothstep(0.1, 1.6, -over));

	float soft = wa.x + wa.y + wb.w;
	vec3 slope = (rockTurn * vec3(0.0) + 4.3 * lumps.yzw * rockTurn) * (0.012 + 0.02 * soft + 0.012 * wa.z)
		+ vec3(23.0, 11.0, 23.0) * fine.yzw * (0.0016 + 0.0035 * soft)
		+ 71.0 * grit.yzw * 0.0006 * (wa.z + wb.z + wb.x);
	slope -= n * dot(slope, n);
	return Ground(max(colour, 0.0), normalize(n - slope));
}
`;
