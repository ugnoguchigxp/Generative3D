import {
	type RockKind,
	type RockName,
	type RockPaint,
	rockKinds,
} from "./kinds";

const f = (n: number) => n.toFixed(4);
const colour = (c: readonly number[]) => `vec3(${c.map(f).join(", ")})`;

/** Noise in the solid, `vec4 rockNoise(vec3)`, and `rockTurn`, a turn of its grid. */
export const rockNoiseGlsl = /* glsl */ `float rockHash(vec3 p) {
	p = fract(p * vec3(0.1031, 0.1030, 0.0973));
	p += dot(p, p.yxz + 33.33);
	return fract((p.x + p.y) * p.z);
}
/** Another way for the noise's grid to lie. */
const mat3 rockTurn = mat3(0.8, -0.36, 0.48, 0.6, 0.48, -0.64, 0.0, 0.8, 0.6);
/** Noise from -1 to 1, then its slope. */
vec4 rockNoise(vec3 x) {
	vec3 i = floor(x);
	vec3 w = x - i;
	vec3 u = w * w * w * (w * (w * 6.0 - 15.0) + 10.0);
	vec3 du = 30.0 * w * w * (w * (w - 2.0) + 1.0);
	float a = rockHash(i);
	float b = rockHash(i + vec3(1.0, 0.0, 0.0));
	float c = rockHash(i + vec3(0.0, 1.0, 0.0));
	float d = rockHash(i + vec3(1.0, 1.0, 0.0));
	float e = rockHash(i + vec3(0.0, 0.0, 1.0));
	float g = rockHash(i + vec3(1.0, 0.0, 1.0));
	float h = rockHash(i + vec3(0.0, 1.0, 1.0));
	float k = rockHash(i + vec3(1.0, 1.0, 1.0));
	vec3 one = vec3(b - a, c - a, e - a);
	float xy = a - b - c + d;
	float yz = a - c - e + h;
	float zx = a - b - e + g;
	float all = -a + b + c - d + e - g - h + k;
	return 2.0 * vec4(
		a - 0.5 + dot(one, u) + xy * u.x * u.y + yz * u.y * u.z + zx * u.z * u.x + all * u.x * u.y * u.z,
		du * (one + vec3(xy * u.y + zx * u.z + all * u.y * u.z, yz * u.z + xy * u.x + all * u.z * u.x, zx * u.x + yz * u.y + all * u.x * u.y))
	);
}
`;

/**
 * What a rock of a kind looks like close to, for a theme to light:
 *
 *     Rock rockAt(vec3 p, vec3 n, float layer, float seed, float open, float pixel)
 *
 * p: metres, in axes that stay with the rock; n: the way its face looks, in the same; layer: metres
 * up from its foot, square to its beds; pixel: metres a pixel covers there, past which marks fade.
 * `paint` gives it other colours. Its dust lies on what faces up in those axes: they have to stand upright.
 */
export const rockGlsl = (
	name: RockName,
	{ dust, ...paint }: RockPaint = {},
) => {
	const kind: RockKind = { ...rockKinds[name], ...paint };
	return /* glsl */ `
struct Rock {
	vec3 colour;
	vec3 normal;
	/** 0 polished, 1 dull. */
	float rough;
	/** How much of the light from all round finds its way there. */
	float open;
};
${rockNoiseGlsl}Rock rockAt(vec3 p, vec3 n, float layer, float seed, float open, float pixel) {
	vec3 q = p + fract(seed * vec3(0.137, 0.271, 0.413)) * 61.0;
	vec4 broad = rockNoise(q * 1.1);
	vec4 lumps = rockNoise(q * 4.3 + 17.0);
	float mid = 1.0 - smoothstep(0.08, 0.3, pixel);
	float close = 1.0 - smoothstep(0.015, 0.06, pixel);
	// (What cannot be seen from here is not worked out.)
	vec4 fine = close > 0.0 ? rockNoise(q * 19.0 + 31.0) : vec4(0.0);
	vec3 slope = lumps.yzw * 0.032 * mid + fine.yzw * 0.01 * close;
	vec3 colour = mix(${colour(kind.colour)}, ${colour(kind.patches)}, smoothstep(-0.5, 0.6, broad.x + 0.35 * lumps.x));
	colour *= 1.0 + 0.1 * lumps.x * mid + 0.08 * fine.x * close;
${
	kind.bands
		? `	// Beds, thick and thin, each its own shade and running into the next; here and there one weathers back.
	float bed = layer * 5.0 + 1.4 * rockNoise(vec3(layer * 1.7, seed, 0.5)).x + broad.x * 0.12;
	vec2 tones = vec2(rockHash(vec3(floor(bed), seed, 3.0)), rockHash(vec3(floor(bed) + 1.0, seed, 3.0)));
	float tone = mix(tones.x, tones.y, smoothstep(0.75, 1.0, fract(bed)));
	float upright = 1.0 - smoothstep(0.6, 0.95, abs(n.y));
	float leaf = close > 0.0 ? rockNoise(vec3(q.x * 0.8, layer * 34.0, q.z * 0.8)).x * close : 0.0;
	colour *= 1.0 + ${f(kind.bands)} * upright * (0.26 * (tone - 0.5) * mid + 0.09 * leaf);
`
		: ""
}${
		kind.cracks
			? `	// Cracks, where a slow noise passes through 0; they open and close along their way.
	vec4 way = rockNoise(q * 0.9 + 0.12 * lumps.yzw * 0.23 + 47.0);
	float line = 0.02 + pixel * 1.2;
	float crack = (1.0 - smoothstep(0.0, line, abs(way.x) / max(length(way.yzw), 0.35) / 0.9)) * smoothstep(-0.1, 0.5, broad.x) * mid;
	colour = mix(colour, ${colour(kind.dark)}, crack * ${f(kind.cracks)} * 0.02 / line);
`
			: ""
	}${
		kind.grain
			? `	// Grains: dark flecks and pale ones, a centimetre or so across. Two noises turned from each
	// other, so that neither one's grid shows.
	float crystals = 1.0 - smoothstep(0.004, 0.02, pixel);
	float fleck = crystals > 0.0 ? rockNoise(q * 61.0).x + rockNoise(rockTurn * q * 97.0).x : 0.0;
	colour = mix(colour, ${colour(kind.dark)}, smoothstep(0.3, 0.75, fleck) * ${f(kind.grain * 0.55)} * crystals);
	colour *= 1.0 + ${f(kind.grain * 0.22)} * smoothstep(0.25, 0.8, -fleck) * crystals;
`
			: ""
	}${
		kind.pits
			? `	// Pits, large and small, eaten out where water stood.
	vec4 wide = rockNoise(rockTurn * q * 5.0 + 5.0);
	vec4 small = close > 0.0 ? rockNoise(rockTurn * q * 15.0 + 11.0) : vec4(0.0);
	wide.yzw = wide.yzw * rockTurn;
	small.yzw = small.yzw * rockTurn;
	float eaten = smoothstep(-0.3, 0.5, broad.x) * ${f(kind.pits)};
	vec2 pit = smoothstep(vec2(0.0, 0.05), vec2(0.8, 0.75), vec2(wide.x + 0.3 * lumps.x, small.x + 0.3 * fine.x)) * vec2(mid, close) * eaten;
	slope += wide.yzw * 0.13 * pit.x * (1.0 - pit.x) + small.yzw * 0.06 * pit.y * (1.0 - pit.y);
	open *= 1.0 - 0.35 * pit.x - 0.3 * pit.y;
	colour *= 1.0 - 0.1 * pit.x - 0.14 * pit.y;
`
			: ""
	}${
		dust
			? `	// Dust, thick on what is level, thinner over the edges, and blown off in places.
	float laid = smoothstep(0.35, 0.92, n.y + 0.16 * lumps.x + 0.1 * fine.x) * (0.78 + 0.22 * broad.x);
	colour = mix(colour, ${colour(dust.colour)} * (1.0 + 0.05 * lumps.x), clamp(laid * ${f(dust.much)}, 0.0, 1.0));
	slope *= 1.0 - 0.6 * clamp(laid, 0.0, 1.0) * ${f(dust.much)};
`
			: ""
	}	return Rock(colour, normalize(n - (slope - n * dot(slope, n)) * 2.0), ${f(kind.rough)}, open);
}
`;
};

/**
 * Rock that has broken along its joints into blocks, up to `large` metres across, those into smaller ones and so on, each of
 * which faces a way of its own: `vec2 blocksAt(vec3 p, inout vec3 n, float px)`, how light each is, and how much light finds its
 * way between them. Those too small to be made out from here are left out. Needs `rockNoiseGlsl`.
 */
export const blocksGlsl = (large: number) => /* glsl */ `
vec2 blocksAt(vec3 p, inout vec3 n, float px) {
	// (How far one goes along the face from one joint across it to the next.)
	vec3 along = sqrt(max(1.0 - n * n, 0.05));
	vec2 seen = vec2(1.0);
	float size = ${f(large)};
	for (int k = 0; k < 4; k++) {
		float told = 1.0 - smoothstep(0.1, 0.32, px / size);
		// (Nor is rock parted into crumbs.)
		if (told <= 0.0 || size < 0.16) break;
		vec3 flat_ = size * vec3(1.0, 0.7, 1.0);
		vec3 q = p / flat_ + float(k) * 7.3;
		// (No joint runs quite straight, nor do they all lie one way: else it would be a wall that somebody has built.)
		vec4 bent = rockNoise(q * 0.45);
		q += 0.3 * bent.yzw + vec3(0.4, 0.25, 0.4) * bent.x;
		q.y += 0.35 * q.x * sin(float(k) * 2.0 + 0.6);
		q.xz += 0.6 * rockHash(vec3(floor(q.y), float(k), 3.0));
		vec3 cell = floor(q);
		vec3 in_ = q - cell;
		vec3 chance = vec3(rockHash(cell + 1.7), rockHash(cell + 5.3), rockHash(cell + 9.1));
		n += told * (chance - 0.5) * vec3(0.75, 0.62, 0.75) * (0.95 - 0.2 * float(k));
		vec3 off = min(in_, 1.0 - in_) * flat_ / along;
		float joint = 1.0 - smoothstep(0.0, 0.07 * size + 0.8 * px, min(off.x, min(off.y, off.z)));
		seen *= vec2(1.0 + told * 0.3 * (chance.x - 0.5), 1.0 - told * mix(0.16, 0.5, smoothstep(0.2, 1.8, size)) * joint * smoothstep(0.3, 0.75, chance.y));
		p = rockTurn * p;
		size *= 0.42;
	}
	n = normalize(n);
	return seen;
}
`;
