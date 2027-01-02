/** What the land far off is, over its turf and its woods (../open-hills.ts): GLSL that changes `colour` and `n` at `p`. */
import type { Scenery } from "../algorithms/grounds";

/** Under the water, and pale where that laps. */
const shore = /* glsl */ `
	colour = mix(colour, mix(vec3(0.33, 0.33, 0.28), vec3(0.62, 0.56, 0.46), smoothstep(-2.5, 1.0, vInfo.y)), smoothstep(5.0, 2.0, vInfo.y + 2.0 * (fbm2(p / 9.0) - 0.5)));
`;
/** Rock above the woods, and snow over that. */
const mountains = /* glsl */ `
	float bare = smoothstep(260.0, 520.0, vWorld.y + 190.0 * (fbm2(p / 160.0) - 0.5) + 90.0 * (0.8 - n.y));
	if (bare > 0.0) {
		vec3 rock = mix(vec3(0.4, 0.395, 0.385), vec3(0.52, 0.505, 0.48), fbm2(p / 70.0 + vWorld.y / 60.0)) * (0.82 + 0.3 * fbm2(vec2(p.x + p.y, vWorld.y * 1.4) / 26.0));
		float white = smoothstep(620.0, 980.0, vWorld.y + 330.0 * (fbm2(p / 210.0) - 0.5)) * smoothstep(0.5, 0.78, n.y);
		// Gullies down its sides, finer than its shape has them.
		vec2 gully = vec2(fbm2(p / 95.0 + 0.6), fbm2(p / 95.0 + 7.3)) - 0.5;
		vec3 own = normalize(normalize(vNormal) + vec3(gully.x, 0.0, gully.y) * 0.9);
		colour = mix(colour, mix(rock, vec3(0.84, 0.85, 0.88), white), bare);
		n = normalize(mix(n, own, bare));
	}
`;
/** Fields, each ploughed or sown its own way, with a bank of grass between them. */
const fields = /* glsl */ `
	{
		vec2 q = mat2(0.96, 0.28, -0.28, 0.96) * p;
		vec2 size = vec2(46.0, 27.0);
		q.x += 17.0 * hash(vec3(floor(q.y / size.y), 3.0, 1.0));
		vec2 cell = floor(q / size);
		vec2 in_ = (0.5 - abs(fract(q / size) - 0.5)) * size;
		float own = hash(vec3(cell, 5.0));
		vec3 crop = own < 0.3 ? vec3(0.6, 0.54, 0.35) : own < 0.55 ? vec3(0.44, 0.5, 0.29) : own < 0.8 ? vec3(0.35, 0.43, 0.26) : vec3(0.44, 0.36, 0.28);
		float rows = 0.5 + 0.5 * sin((own < 0.5 ? q.x : q.y) * 4.2);
		crop *= mix(0.94, 0.82 + 0.24 * rows, 1.0 - smoothstep(0.4, 1.5, fwidth(q.x) + fwidth(q.y)));
		float sown = smoothstep(0.8, 1.6, min(in_.x, in_.y)) * (1.0 - wooded) * smoothstep(30.0, 42.0, length(p));
		colour = mix(colour, crop * (0.9 + 0.2 * fbm2(p / 11.0)), sown);
	}
`;
/** Among the houses of a large town it is all paved. */
const paved = /* glsl */ `
	colour = mix(colour, vec3(0.42, 0.42, 0.41) * (0.85 + 0.3 * fbm2(p / 14.0)), smoothstep(40.0, 90.0, length(p)) * (1.0 - wooded) * 0.8);
`;

/** Where houses are of earth it rains little: the grass is dry, and here and there it is bare ground. */
const parched = /* glsl */ `
	colour = mix(colour, mix(vec3(0.58, 0.51, 0.35), vec3(0.56, 0.45, 0.33), smoothstep(0.4, 0.62, fbm2(p / 26.0))) * (0.84 + 0.32 * fbm2(p / 6.0)), 0.82 * (1.0 - wooded));
`;

/** A plain where next to nothing grows: pale earth, redder further off, with dry beds of brooks in it and specks of low bushes. */
const plain = /* glsl */ `
	{
		float far_ = smoothstep(120.0, 1500.0, length(p));
		vec3 earth = mix(vec3(0.6, 0.485, 0.36), vec3(0.6, 0.41, 0.3), max(far_ * 0.8, smoothstep(0.45, 0.7, fbm2(p / 90.0))));
		earth *= 0.86 + 0.28 * fbm2(p / 8.0);
		float bed = abs(fbm2(p / 140.0 + 3.0) - 0.5);
		earth = mix(earth, vec3(0.7, 0.6, 0.47), smoothstep(0.03, 0.008, bed) * 0.6);
		// (Single bushes near by, further off the grey green that they are together.)
		float px_ = max(fwidth(p.x), fwidth(p.y));
		vec2 cell = floor(p / 4.2);
		vec2 at_ = fract(p / 4.2) - 0.5 - 0.6 * (vec2(hash(vec3(cell, 1.0)), hash(vec3(cell, 2.0))) - 0.5);
		float thick = smoothstep(0.35, 0.65, fbm2(p / 60.0 + 9.0));
		float there = step(hash(vec3(cell, 3.0)), 0.25 + 0.5 * thick);
		float speck = there * smoothstep(0.17 + px_ / 4.2, 0.12, length(at_ * vec2(1.0, 1.0))) * smoothstep(60.0, 110.0, length(p));
		float seen = 1.0 - smoothstep(0.8, 2.6, px_);
		earth = mix(earth, vec3(0.38, 0.38, 0.28), mix(0.1 + 0.16 * thick, 0.8 * speck, seen));
		colour = earth;
	}
`;

const own: Partial<Record<Scenery["beyond"], string>> = {
	mountains,
	fields,
	polder: fields,
	city: paved,
	mesa: plain,
};
export const beyondGlsl = ({ beyond, town }: Scenery) =>
	`${town === "adobe" ? parched : ""}${own[beyond] ?? ""}${shore}`;
