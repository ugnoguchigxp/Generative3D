import { floorFragmentOf } from "../town/floor-glsl";
import { pavingGlsl, surfaceGlsl } from "../paths/surfaces";
import { square, ROAD, KERB } from "../town/cobbles";
import { LAMP_HIGH } from "./kinds";

/**
 * Everywhere else hewn stones from house to house, the same as a stone path's (../paths/surfaces.ts),
 * and what a town does to them: a kerb and a gutter on either side, but in a lane (3), where the
 * gutter runs down the middle; by the canal (2) the kerb is the bank's. Moss keeps to the walls and
 * the gutters.
 */
const hewn = /* glsl */ `
/** 0 to 1: how far the rain stands there. */
float poolAt(vec2 p, float broad, float wet) {
	return smoothstep(0.46, 0.62, fbm2(p * vec2(0.32, 0.55) + 4.0) * 0.8 + 0.2 * broad) * smoothstep(0.15, 0.75, wet);
}
${square}
Ground pavingAt(vec2 p, vec2 fw, float near, float inward, float shut, float wall, float sort, bool road, float wet) {
	if (sort > 5.5 && sort < 6.5) return squareAt(p, fw, inward, wall, wet);
	lookFrom(p);
	vec4 dirt = texture2D(uGrime, p / 3.3);
	vec4 broad = texture2D(uGrime, p / 17.0 + 0.31);
	float side = abs(p.y);
	bool lane = sort > 2.5 && sort < 3.5;
	bool bank = sort > 1.5 && sort < 2.5 && inward > 1.75;
	bool walk = !lane && (side > ${KERB} || bank && inward > 1.95);
	bool kerb = !lane && !walk && (side > ${ROAD} || bank);
	float off = side - (bank ? 1.75 : ${ROAD});
	float gutter = lane ? 1.0 - smoothstep(0.12, 0.3, side) : kerb || walk ? 0.0 : smoothstep(-0.4, -0.2, off);

	// (The rows of the walk do not run on from the road's.)
	vec2 q = walk ? p + vec2(0.17, 0.3) : p;
	float untrodden = max(1.0 - smoothstep(0.1, 1.2, wall), 0.6 * gutter);
	Surface stone;
	if (kerb) {
		vec3 hewn = vec3(0.47, 0.46, 0.43) * (0.9 + 0.2 * noise2(p * 7.0)) * (1.0 - 0.5 * joints(p.x, 1.1, 0.006, ds));
		stone = Surface(hewn * (1.0 - 0.5 * (1.0 - smoothstep(0.0, 0.03 + du, off))), vec2(0.0), 0.0, 0.7, 0.0);
	} else stone = stonesPaving(q, q.y, untrodden);

	// The town's soot, and its warm light thrown from wall to wall.
	// (Darker than in the open country, and one stone more unlike the next.)
	vec3 colour = pow(stone.colour / 0.44, vec3(2.1));
	colour = mix(vec3(dot(colour, vec3(0.33))), colour, 0.6) * vec3(0.192, 0.184, 0.162) * (0.66 + 0.42 * dirt.r + 0.5 * (broad.r - 0.3));
	colour *= (walk ? 1.1 : 1.0) * (1.0 - 0.22 * gutter) * (1.0 - 0.3 * (1.0 - smoothstep(0.0, 0.7, wall)));
	// (By lamplight the stone gives back more than by day, or it would be a black hole between the houses.)
	colour *= 1.0 + 0.55 * uLamps;
	float pool = poolAt(p, broad.b, wet);
	// The joints drink the rain; the gutter is the last to dry, and the pools lie over it all.
	float film = min(mix(0.45 + 0.6 * stone.mirror * (0.7 + 0.5 * dirt.g), 1.0, pool) * smoothstep(0.0, 0.55, wet), 1.0);
	film = max(film, wet * gutter);
	float rough = mix(mix(0.5, 0.035 + 0.04 * dirt.b, smoothstep(0.0, 0.6, wet)), 0.02, pool);
	// In the sun every edge has its light and its shade.
	vec2 slope = -stone.tilt * mix(1.0, 0.7, smoothstep(0.0, 0.5, wet)) * (1.0 - 0.75 * pool) + (dirt.gr - 0.5) * 0.014;
	vec2 way = wayAt(p.x);
	float sunward = dot(slope.x * way + slope.y * vec2(-way.y, way.x), uSunDir.xz) / max(uSunDir.y, 0.3);
	colour *= 1.0 + clamp(1.6 * sunward, -0.45, 0.45) * min(uSunlight.r, 1.0);
	return Ground(colour, normalize(vec3(slope.x, 1.0, slope.y)), film, rough);
}
`;
export const pavingFragment = floorFragmentOf(
	`${surfaceGlsl}${pavingGlsl.stones}${hewn}`,
	LAMP_HIGH,
	true,
);
