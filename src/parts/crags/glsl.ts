import { blocksGlsl, rockGlsl } from "../rocks/glsl";
import type { RockName } from "../rocks/kinds";
import { mossGlsl } from "../woodland/floor";

/** How bare rock has weathered, 0 to 1 each: moss on what faces up, turf on its ledges, and the sea's dark up to `tide` metres. */
export type Weathering = {
	moss: number;
	turf: number;
	tide: number;
	/** How pale its moss is, 0 to 1: in the shade of a gorge it is dark. */
	pale?: number;
	/** How much lichen is on it: 1 if not given. */
	lichen?: number;
	/** How dark and of what tint the rock is, as a factor. */
	tint?: readonly [number, number, number];
	/** Metres across the broad streaks that water has left down it, if it did. */
	runs?: number;
	/** GLSL, by `world`: how wet it is there, 0 to 1, which makes it dark and lets it shine; and how much of the light finds its way there. */
	wet?: string;
	sky?: string;
};

/** How a face of rock is parted, as far as its mesh does not have it. */
export type Parted = {
	/** Its marks are so many times finer than those of a rock that is held near. */
	finer?: number;
	/** Metres across the upright columns that it stands in, if it does. */
	columns?: number;
	/** Metres across the blocks that it breaks into, and those into smaller ones, if it does. */
	blocks?: number;
};

const f = (n: number) => n.toFixed(2);

/**
 * `vec3 bounced(vec3 n)`: the sunlight that the land round about throws back at a face, from the side more than from
 * elsewhere, so that a face in the shade still shows its shape. Needs `common`.
 */
export const bounceGlsl = /* glsl */ `
vec3 bounced(vec3 n) {
	float aside = dot(n, normalize(vec3(uSunDir.z, 0.45, -uSunDir.x)));
	return uSunColour * vec3(1.0, 0.93, 0.8) * (uSunStrength * 0.34 * smoothstep(-0.05, 0.6, uSunDir.y) * max(0.0, 0.8 - 0.45 * n.y + 0.6 * aside));
}
`;

/**
 * Rock out in the land's weather, near by: `vec3 lit(Rock rock, vec3 world)` for ../rocks/three.ts, and for
 * ./three.ts with the rock's shape without its edges, `grown`, which moss goes by: it grows across an edge; after `rockGlsl`. Needs `common`, `groundNoise`, `shadowGlsl` and `landLight`, and `uBase`, where the scene's
 * origin is on the land, so that the marks stay where they are.
 */
export const weatheringGlsl = ({
	moss,
	turf,
	tide,
	pale = 0.45,
	lichen = 1,
	tint,
	runs = 0,
	wet,
	sky,
}: Weathering) => /* glsl */ `
${mossGlsl}
${bounceGlsl}
vec3 lit(Rock rock, vec3 world, vec3 grown) {
	vec3 toEye = cameraPosition - world;
	float dist = length(toEye);
	vec3 view = toEye / dist;
	vec3 n = rock.normal;
	vec3 colour = rock.colour${tint ? ` * vec3(${tint.map(f).join(", ")})` : ""};
	float px = max(length(dFdx(world)), length(dFdy(world)));
	vec3 at = world + vec3(uBase.x, 0.0, uBase.y);
	// (Noise in the round: laid on from above, it would run out into streaks on an upright face.)
	// (What is too fine to be made out from here would be nothing but specks.)
	float told = 1.0 - smoothstep(0.03, 0.12, px);
	float patchy = 0.5 + 0.34 * rockNoise(at * 0.9).x + 0.2 * rockNoise(rockTurn * at * 2.3 + 5.0).x;
	float tufts = told > 0.0 ? 0.5 + 0.5 * told * rockNoise(rockTurn * at * 7.0 + 11.0).x : 0.5;
	float fluff = px < 0.03 ? 0.5 + 0.5 * (1.0 - smoothstep(0.008, 0.03, px)) * rockNoise(at * 37.0).x : 0.5;
	float mossy = clamp(${f(moss)} * smoothstep(0.1, 0.85, 0.8 * grown.y + 2.3 * (patchy - 0.5) + 0.5 * (fluff - 0.5) + 1.0 * (tufts - 0.5)), 0.0, 1.0);
	vec3 green = mix(mossDark, mossPale, ${f(pale)} + 0.4 * (tufts - 0.5) + 0.35 * (fluff - 0.5) * (1.0 - smoothstep(0.004, 0.03, px)));
	colour = mix(colour, green${tint ? ` * ${f(0.4 + (0.6 * (tint[0] + tint[1] + tint[2])) / 3)}` : ""}, mossy);
${
	runs
		? `	// Broad streaks, where water has run for ages.
	float ran = noise2(vec2((at.x + 0.7 * at.z) / ${f(runs)}, at.y / ${f(runs * 14)}) + 7.0) + 0.2 * (patchy - 0.5);
	colour *= mix(0.62, 1.12, smoothstep(0.3, 0.62, ran));
`
		: ""
}${
	turf > 0
		? `	float grassy = ${f(turf)} * smoothstep(0.42, 0.75, grown.y + 0.7 * (patchy - 0.5) + 0.3 * (tufts - 0.5)) * smoothstep(${f(tide * 0.6 + 0.01)}, ${f(tide + 0.02)}, world.y);
	colour = mix(colour, mix(vec3(0.19, 0.28, 0.1), vec3(0.32, 0.37, 0.17), patchy) * (0.6 + 0.5 * fluff + 0.3 * noise2(at.xz * 11.0)), grassy);
`
		: ""
}${
	tide > 0
		? `	colour *= 1.0 - 0.52 * (1.0 - smoothstep(${f(tide * 0.45)}, ${f(tide)}, world.y + 3.0 * (patchy - 0.5)));
`
		: ""
}	// Cracks along its beds and across them, each soon at its end.
	if (px < 0.04) {
		vec3 bent = at + 0.55 * vec3(rockNoise(at * 0.8 + 41.0).x, rockNoise(at * 0.7 + 43.0).x, rockNoise(at * 0.8 + 47.0).x) + 0.09 * rockNoise(at * 4.7).x;
		vec2 split = abs(fract(vec2(bent.y / 1.15, (bent.x + bent.z) / 1.9 + 0.37 * floor(bent.y / 1.15))) - 0.5) * vec2(1.15, 1.35);
		vec2 cracked = (1.0 - smoothstep(vec2(0.0), vec2(0.007 + 1.1 * px), split)) * smoothstep(0.12, 0.42, vec2(rockNoise(at * 0.9 + 53.0).x, rockNoise(at * 1.1 + 59.0).x));
		colour *= 1.0 - 0.42 * max(cracked.x, cracked.y) * (1.0 - smoothstep(0.012, 0.04, px)) * (1.0 - 0.7 * mossy);
	}
	// Dark streaks where water runs down, rust here and there, and lichen where it is dry.
	float streak = smoothstep(0.55, 0.8, 0.5 + 0.5 * rockNoise(at * vec3(0.9, 0.06, 0.9) + 3.0).x) * (1.0 - smoothstep(0.2, 0.5, abs(n.y)));
	colour *= 1.0 - 0.26 * streak;
	colour = mix(colour, colour * vec3(1.12, 0.98, 0.8), 0.5 * smoothstep(0.4, 0.65, 0.5 + 0.5 * rockNoise(at * 0.5 + 7.0).x));
	// (It is ragged at its edge, not round.)
	float lichen = told <= 0.0 ? 0.0 : smoothstep(0.62, 0.8, 0.5 + 0.4 * rockNoise(at * 4.5 + 23.0).x + 0.26 * rockNoise(at * 15.0 + 29.0).x) * smoothstep(0.4, 0.6, patchy);
	colour = mix(colour, vec3(0.55, 0.56, 0.47), ${f(0.4 * lichen)} * mix(0.2, lichen, told) * (1.0 - mossy));
	vec3 light = (litWith(n, shadowAt(world, n)) + bounced(n)) * mix(0.62, 1.05, rock.open)${sky ? ` * (${sky})` : ""};
${
	wet
		? `	float wet = ${wet};
	colour *= mix(vec3(1.0), vec3(0.52, 0.54, 0.56), wet);
	// (A block's own face may be turned away from the eye by more than what is drawn: that would shine as nothing round it does.)
	vec3 shines = skyAt(reflect(-view, n)) * (wet * rock.open * (0.03 + 0.4 * pow(1.0 - clamp(dot(view, n), 0.25, 1.0), 4.0)))${sky ? ` * (${sky})` : ""};
`
		: ""
}	return fogged(weathered(colour * light${wet ? " + shines" : ""}, n, view, light, 0.8), dist, view);
}
vec3 lit(Rock rock, vec3 world) {
	return lit(rock, world, rock.normal);
}
`;

export const cragVertex = /* glsl */ `
uniform vec2 uBase;
attribute vec4 aRock;
varying vec3 vWorld;
varying vec3 vPlace;
varying vec3 vNormal;
varying vec4 vRock;
void main() {
	vec4 world = modelMatrix * vec4(position, 1.0);
	vWorld = world.xyz;
	vPlace = world.xyz + vec3(uBase.x, 0.0, uBase.y);
	vNormal = normal;
	vRock = aRock;
	gl_Position = projectionMatrix * viewMatrix * world;
}
`;
/** Its rock is drawn so much finer than a single one's, whose marks are for something held near. */
const FINER = 1.9;
/**
 * Lava that parted into upright columns, so many metres across, as it cooled: `vec2 columnsAt(inout vec3 n, float px)`, how
 * light each is, and how much light finds its way into the joints. They stand in the solid, so whatever way a face runs it cuts
 * through them.
 */
const columnsGlsl = (across: number) => /* glsl */ `
vec2 columnsAt(inout vec3 n, float px) {
	vec2 q = vPlace.xz / ${f(across)};
	q += 0.9 * (vec2(noise2(q / 3.0), noise2(q / 3.0 + 19.0)) - 0.5) + 0.05 * vec2(noise2(vec2(vPlace.y * 0.7, q.x)), noise2(vec2(vPlace.y * 0.7 + 9.0, q.y)));
	vec2 from = floor(q);
	vec3 best = vec3(9.0);
	vec2 key = vec2(0.0);
	float next = 9.0;
	for (int a = -1; a < 2; a++)
		for (int b = -1; b < 2; b++) {
			vec2 cell = from + vec2(float(a), float(b));
			vec2 d = q - cell - 0.5 - 0.8 * (vec2(hash(vec3(cell, 3.0)), hash(vec3(cell, 5.0))) - 0.5);
			float off = length(d);
			if (off < best.x) {
				next = best.x;
				best = vec3(off, d);
				key = cell;
			} else next = min(next, off);
		}
	float seen = 1.0 - smoothstep(0.3, 1.1, px / ${f(across)});
	float upright = seen * (1.0 - smoothstep(0.45, 0.8, abs(n.y)));
	// Each is broken across at heights of its own.
	float y = vPlace.y / ${f(across * 3.4)} + hash(vec3(key, 7.0));
	float piece = hash(vec3(key, floor(y)));
	float cut = min(fract(y), 1.0 - fract(y)) * 3.4;
	float line = ${f(0.09 / across)} + 1.3 * px / ${f(across)};
	float joint = max(1.0 - smoothstep(0.0, 1.6 * line, next - best.x), 0.6 * (1.0 - smoothstep(0.0, line, cut)) * step(0.3, piece));
	// (It has not parted everywhere.)
	joint *= smoothstep(0.3, 0.62, noise2(vec2(q.x + q.y, vPlace.y / ${f(across * 2.2)}) * 0.9 + 41.0));
	n = normalize(n + upright * vec3(best.y, 0.0, best.z) / max(best.x, 0.2) * ${f(Math.min(0.75, 2 / across))});
	return mix(vec2(1.0), vec2((0.76 + 0.44 * piece) * (1.0 - ${f(Math.min(0.42, 0.9 / across))} * joint), 1.0 - 0.7 * joint), upright);
}
`;
/** `soft`: how far a face's edges are rounded off, 0 to 1. */
export const cragFragment = (
	kind: RockName,
	soft: number,
	light: string,
	{ finer = FINER, columns = 0, blocks = 0 }: Parted = {},
) => /* glsl */ `
varying vec3 vWorld;
varying vec3 vPlace;
varying vec3 vNormal;
varying vec4 vRock;
${rockGlsl(kind)}
${light}
${columns ? columnsGlsl(columns) : ""}${blocks ? blocksGlsl(blocks) : ""}
void main() {
	vec3 across = dFdx(vWorld);
	vec3 along = dFdy(vWorld);
	vec3 face = normalize(cross(across, along));
	vec3 own = normalize(vNormal);
	if (dot(face, own) < 0.0) face = -face;
	vec3 n = normalize(mix(face, own, ${f(soft)}));
	float px = max(length(across), length(along));
	vec2 seen = vec2(1.0);
${columns ? "	seen *= columnsAt(n, px);\n" : ""}${blocks ? "	seen *= blocksAt(vPlace, n, px);\n" : ""}	Rock rock = rockAt(vPlace * ${f(finer)}, n, vRock.x * ${f((0.35 * finer) / FINER)}, floor(vRock.z + 0.5), vRock.w * seen.y, px * ${f(finer)});
	rock.colour *= vRock.y * seen.x * mix(0.45, 1.0, seen.y);
	gl_FragColor = vec4(lit(rock, vWorld, normalize(mix(own, n, 0.2))), 1.0);
}
`;
