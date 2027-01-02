import { GRIME } from "./grime";
import { LAID } from "./grain";

/** Half the width of the carriageway; beyond it a kerb, and a walk to the houses. */
export const ROAD = 3.75;
export const KERB = 4.05;

/**
 * The square's (6): small cobbles laid in arcs, row behind row, a path of slabs along its lamps, and a
 * kerb and a walk of slabs before the houses.
 */
export const square = /* glsl */ `
/** How the grain of stone leans, along and across, its grit and its pits (./grain.ts). */
uniform sampler2D uGrain;
Ground squareAt(vec2 p, vec2 fw, float inward, float wall, float wet) {
	vec4 dirt = texture2D(uGrime, p / 3.3);
	vec4 broad = texture2D(uGrime, p / 17.0 + 0.31);
	float side = abs(p.y);
	float e = max(fw.x, fw.y);
	bool arcs = side < ${ROAD} || inward > 5.2;
	bool walk = !arcs && side > ${KERB};
	bool kerb = !arcs && !walk;

	vec2 cell = walk ? vec2(0.95, 0.62) : kerb ? vec2(1.1, 0.3) : vec2(0.155, 0.235);
	vec2 q = p;
	if (kerb) q.y -= ${ROAD} * sign(p.y);
	// No two cobbles are alike, and no row of them runs true.
	if (arcs) q += vec2(0.62 * pow(1.3 * (fract(p.y / 1.3) - 0.5), 2.0), 0.0) + (vec2(noise2(p * 2.1), noise2(p * 2.3 + 9.0)) - 0.5) * 0.07;
	q /= cell;
	if (walk) q.x += 0.5 * mod(floor(q.y), 2.0);
	if (arcs) q.y += 0.5 * mod(floor(q.x), 2.0);
	vec2 id = floor(q);
	vec2 at = fract(q) - 0.5;
	float tone = hash(vec3(id, 3.0));
	// Each stone's own tone goes into the whole before the stones do, or from afar they would glitter.
	float small = e / min(cell.x, cell.y);
	float keep = 1.0 - smoothstep(0.2, 0.62, small);
	float own = (tone - 0.5) * (1.0 - smoothstep(0.1, 0.45, small));
	float near = 1.0 - smoothstep(0.003, 0.014, e);
	vec4 grit = near > 0.0 ? textureLod(uGrain, p / ${LAID.toFixed(2)}, log2(max(e * ${(GRIME / LAID).toFixed(1)}, 1.0))) : vec4(0.5, 0.5, 0.5, 0.0);
	vec2 to = (0.5 - abs(at)) * cell;
	// Worn round at the corners, and sand in the joints.
	float edge_ = arcs ? min(min(to.x, to.y), 0.6 * (to.x + to.y) - 0.012) : min(to.x, to.y);
	float seam = (1.0 - smoothstep(0.004, 0.012 + e, edge_)) * keep;

	vec3 colour = walk ? vec3(0.33, 0.315, 0.26) : kerb ? vec3(0.36, 0.34, 0.28) : mix(vec3(0.255, 0.25, 0.225), vec3(0.3, 0.268, 0.22), 0.5 + own);
	colour *= (0.96 + (arcs ? 0.5 : 0.36) * own) * (1.0 + ((grit.b - 0.5) * 0.5 - 0.35 * grit.a) * near) * (0.62 + 0.5 * dirt.r + 0.55 * (broad.r - 0.3));
	colour *= 1.0 + 0.55 * uLamps;
	float pool = poolAt(p, broad.b, wet);
	float film = min(mix(0.55 + 0.3 * tone, 1.0, pool) * smoothstep(0.0, 0.55, wet), 1.0);
	float rough = mix(mix(0.5, 0.07 + 0.05 * tone, smoothstep(0.0, 0.6, wet)), 0.02, pool);
	// A cobble is round on top; the pools lie over it.
	vec2 dome = arcs ? at * vec2(0.55, 0.5) * (1.0 - 0.75 * pool) : vec2(0.0);
	vec2 lean = (vec2(tone, hash(vec3(id, 8.0))) - 0.5) * 0.035;
	vec2 slope = (dome + lean) * keep + (dirt.gr - 0.5) * 0.05;
	colour = mix(colour, vec3(0.105, 0.098, 0.08) * (0.7 + 0.6 * dirt.r) * (1.0 + 0.55 * uLamps), 0.72 * seam);
	slope += (grit.rg - 0.5) * 0.3 * near * (1.0 - pool);
	if (arcs) {
		// Rounded by the wheels: each has its light and its shade in the sun, and is darker towards its joints.
		vec2 way = wayAt(p.x);
		float sunward = dot(slope.x * way + slope.y * vec2(-way.y, way.x), uSunDir.xz) / max(uSunDir.y, 0.3);
		colour *= 1.0 + clamp(1.5 * sunward, -0.4, 0.35) * min(uSunlight.r, 1.0);
		colour *= mix(0.97, 1.1 - 0.75 * dot(at, at), keep);
	}
	film *= 1.0 - 0.5 * seam;
	if (kerb) colour *= 1.0 - 0.5 * (1.0 - smoothstep(0.0, 0.03 + e, side - ${ROAD}));
	colour *= 1.0 - 0.3 * (1.0 - smoothstep(0.0, 0.7, wall));
	return Ground(colour, normalize(vec3(slope.x, 1.0, slope.y)), film, rough);
}
`;
