/**
 * What light does on hair and cloth besides falling on them in two steps, spec/.archived/people-next-finish-2026-12-28.md.
 * All of it stays drawn: a gleam has an edge, and nothing of it is seen in the shade.
 */
import type { Piece } from "./piece";

/** What a kind of stuff adds to ./toon.ts: `turned` changes `normal`, `gleams` changes `outgoingLight`. */
export interface Finish {
	name: string;
	vertex?: [head: string, body: string];
	head: string;
	turned?: string;
	gleams: string;
}

const noise = /* glsl */ `
float finDie(float x) { return fract(sin(x * 91.17) * 4375.85); }
/** Smooth from one whole number to the next. */
float finRow(float x) { float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(finDie(i), finDie(i + 1.), f); }
`;

/**
 * Hair is lit as the ball that it goes round: each lock by itself would be a plate with an edge. Light runs over it in a
 * ring across the strands, as it does on whatever is drawn out into threads (Kajiya and Kay), broken where they part.
 */
const hairFinish = (curls: boolean): Finish => ({
	name: `hair ${curls}`,
	vertex: [
		"attribute vec3 ball; varying vec3 vBall, vFall;",
		"vBall = normalMatrix * (skinMatrix * vec4(ball, 0.)).xyz; vFall = normalMatrix * (skinMatrix * vec4(0., -1., 0., 0.)).xyz;",
	],
	head: `varying vec3 vBall, vFall;${noise}`,
	// (What looks inward, as the far side of long hair does, stays in the shade that it has.)
	turned: /* glsl */ `float outside = smoothstep(-.25, .15, dot(normal, normalize(vBall)));
	normal = normalize(mix(normal, normalize(vBall), outside * ${curls ? "0.38" : "0.7"}));`,
	gleams: /* glsl */ `
	#if NUM_DIR_LIGHTS > 0
	{
		vec3 out_ = normalize(vBall), half_ = normalize(directionalLights[0].direction + normalize(vViewPosition));
		vec3 down = vFall - out_ * dot(vFall, out_);
		float flat_ = length(down), strand = vMapUv.x * 420.;
		float dots = fwidth(strand), fades = smoothstep(1.4, .5, dots);
		float one = mix(.5, finRow(strand), fades), many = mix(.5, finRow(strand * .23 + 7.), smoothstep(6., 2., dots));
		float off = asin(clamp(dot(down / max(flat_, .01), half_), -1., 1.)) - .34 + .20 * (many - .5) + .10 * (one - .5);
		float round_ = smoothstep(.15, .5, flat_) * smoothstep(.30, .86, dot(out_, half_) + .12) * (1. - shade) * outside;
		float wide = .035 + .075 * many * one;
		outgoingLight += (base * .42) * lampLight * round_ * smoothstep(.36, .02, abs(off));
		outgoingLight += (base * .95 + .035) * lampLight * round_ * smoothstep(wide, wide * .45, abs(off));
	}
	#endif`,
});

/**
 * Skin lets light through: where it turns to shade red goes on for longest, and an ear with the lamp behind it glows
 * (what a table of light within skin would say, as two curves). It shines a little where it faces halfway to the lamp.
 */
export const skinFinish = (): Finish => ({
	name: "skin",
	head: "",
	gleams: /* glsl */ `
	#if NUM_DIR_LIGHTS > 0
	{
		vec3 way_ = directionalLights[0].direction, eye_ = normalize(vViewPosition);
		float to = dot(normal, way_);
		// Within the light it rounds as well, warmly.
		outgoingLight *= mix(vec3(1.), vec3(.95, .89, .86), (1. - shade) * smoothstep(.92, shadeAt, l));
		vec3 through = exp(-to * to / vec3(.20, .045, .022));
		outgoingLight += base * lampLight * through * vec3(.19, .12, .10) * shade * shadeMuch;
		float ear = smoothstep(.35, .8, vZone.y);
		outgoingLight += base * lampLight * vec3(.24, .05, .03) * ear * shade;
		float gleam = pow(max(dot(normal, normalize(way_ + eye_)), 0.), 44.);
		outgoingLight += base * lampLight * (.11 * smoothstep(.2, .95, gleam)) * (1. - shade);
	}
	#endif`,
});

/**
 * An eye from near: threads in the iris, dark under the lid; the light that the ball gathers lies across from the lamp,
 * and what is before them is mirrored in it on the lamp's side.
 */
export const eyeClear = /* glsl */ `
float eyeDie(float x) { return fract(sin(x * 91.17) * 4375.85); }
float eyeRow(float x) { float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(eyeDie(i), eyeDie(i + 1.), f); }
vec3 eyeClear(vec2 at, vec2 r, vec2 g, float q, float w, float far) {
	float near = 1. - far;
	vec3 white = mix(pale, pale * vec3(.66, .58, .62), smoothstep(.30, .78, at.y));
	white *= mix(1., .90, smoothstep(1.0, 2.0, abs(r.x)));
	float turn = atan(g.y, g.x) * 3.1831 + 10.;
	float threads = mix(.5, .62 * eyeRow(turn * 2.3) + .38 * eyeRow(turn * 5.9 + 3.), near);
	vec3 c = iris * mix(.20, 1.25, smoothstep(.55, -.80, g.y)) * (.72 + .56 * threads);
	float pool = smoothstep(1.0, .15, length((g - vec2(.30 * lampSide, -.52)) * vec2(1.05, 1.35)));
	c += (iris * .9 + .02) * pool * (.65 + .7 * threads) * near;
	c = mix(c, iris * .10 + .003, smoothstep(.70, .96, q) * .92);
	float hole = length((r - vec2(0., .03)) * vec2(1., .90));
	c = mix(vec3(.008, .006, .007), c, smoothstep(.36 - w, .42 + w, hole));
	// The shadow of the lid and its lashes on the ball.
	c *= mix(1., .42, smoothstep(.20, .52, g.y + .14 * g.x * g.x));
	c = mix(c, iris * .16, far * .85);
	c = mix(c, white, smoothstep(1. - w * .8, 1. + w * .8, q));
	// The sky, faintly, on the upper half.
	c += vec3(.045, .06, .08) * near * smoothstep(-.05, .65, g.y) * smoothstep(1., .8, q);
	float size = mix(1., .78, like);
	vec2 pane = (r - vec2(-.30 * lampSide, .34)) / size; pane.x += .18 * pane.y * lampSide;
	float window = smoothstep(w, -w, max(abs(pane.x) - .17, abs(pane.y) - .24) + .05 * dot(pane, pane) * 4.);
	c = mix(c, vec3(1.), window * mix(1., .55, far));
	float drop = smoothstep(w, -w, length((r - vec2(.34 * lampSide, -.50)) * vec2(1., 1.25)) - .085 * size);
	return mix(c, vec3(1.), .55 * drop * near);
}
`;

/**
 * Cloth: it falls in soft folds, along which the edge of its shade wanders, and what is woven or sewn into the picture
 * on it stands out: as light falls in two steps, a normal alone would show at that edge only, so its relief is laid
 * over the colour. What is raised of it is bright where it is seen edge on.
 */
const clothFinish = (falls: boolean): Finish => ({
	name: `cloth ${falls}`,
	vertex: ["varying vec3 vCloth;", "vCloth = position;"],
	head: /* glsl */ `varying vec3 vCloth; float relief_ = 0.;
float cloDie(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
/** Smooth hills, and which way they fall there. */
vec4 cloHill(vec3 x) {
	vec3 i = floor(x) + 57., f = fract(x), u = f * f * f * (f * (f * 6. - 15.) + 10.), d = 30. * f * f * (f * (f - 2.) + 1.);
	float a = cloDie(i), b = cloDie(i + vec3(1,0,0)), c = cloDie(i + vec3(0,1,0)), e = cloDie(i + vec3(1,1,0)), g = cloDie(i + vec3(0,0,1)), h = cloDie(i + vec3(1,0,1)), k = cloDie(i + vec3(0,1,1)), l = cloDie(i + vec3(1,1,1));
	float k1 = b - a, k2 = c - a, k3 = g - a, k4 = a - b - c + e, k5 = a - c - g + k, k6 = a - b - g + h, k7 = -a + b + c - e + g - h - k + l;
	return vec4(a + k1 * u.x + k2 * u.y + k3 * u.z + k4 * u.x * u.y + k5 * u.y * u.z + k6 * u.z * u.x + k7 * u.x * u.y * u.z,
		d * vec3(k1 + k4 * u.y + k6 * u.z + k7 * u.y * u.z, k2 + k5 * u.z + k4 * u.x + k7 * u.z * u.x, k3 + k6 * u.x + k5 * u.y + k7 * u.x * u.y));
}`,
	turned: /* glsl */ `{
		vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
		vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1), way_ = sign(det) / max(abs(det), 1e-12);
		// Folds hang: they are long from top to bottom.
		vec3 long_ = vec3(23., 6.5, 23.);
		vec4 hills = cloHill(vCloth * long_ + .9 * sin(vCloth.yzx * 11.));
		vec3 falls = hills.yzw * long_ * ${falls ? ".0062" : "0."};
		vec3 px = dFdx(vCloth), py = dFdy(vCloth);
		vec3 slope = way_ * (dot(falls, px) * r1 + dot(falls, py) * r2);
		normal = normalize(normal - slope);
		#if NUM_DIR_LIGHTS > 0
		const vec3 bright = vec3(.3, .6, .1);
		float here = dot(sampledDiffuseColor.rgb, bright), near_ = smoothstep(.0022, .0006, length(sx));
		vec2 rise = vec2(dot(texture2D(map, vMapUv + dFdx(vMapUv)).rgb, bright) - here, dot(texture2D(map, vMapUv + dFdy(vMapUv)).rgb, bright) - here);
		vec3 bank = way_ * (rise.x * r1 + rise.y * r2) * .0016 / sqrt(max(here, .03));
		relief_ = clamp(-dot(bank, directionalLights[0].direction), -.5, .5) * near_;
		#endif
	}`,
	gleams: /* glsl */ `{
		float away = 1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.);
		outgoingLight *= 1. - .30 * (1. - shade) * (1. - smoothstep(shadeAt, .95, l));
		outgoingLight *= 1. + relief_ * mix(1., .4, shade);
		outgoingLight += (base * .55 + .02) * lampLight * pow(away, 3.) * (1. - .65 * shade);
	}`,
});
/** What is woven of silk: a broad light with an edge, along its folds. */
const silkFinish = (): Finish => ({
	name: "silk",
	head: "",
	gleams: /* glsl */ `
	#if NUM_DIR_LIGHTS > 0
	{
		float gleam = pow(max(dot(normal, normalize(directionalLights[0].direction + normalize(vViewPosition))), 0.), 14.);
		outgoingLight += (base * .75 + .05) * lampLight * (.35 * gleam + .65 * smoothstep(.62, .78, gleam)) * (1. - shade);
	}
	#endif`,
});
/** What is polished mirrors what is round it: a bright sky, a dark edge of the land, and the ground. */
const metalFinish = (): Finish => ({
	name: "metal",
	head: "",
	gleams: /* glsl */ `{
		vec3 back = reflect(-normalize(vViewPosition), normal);
		float up = back.y + .25 * back.x;
		vec3 round_ = mix(vec3(.42, .36, .32), vec3(.16, .15, .17), smoothstep(-.55, -.02, up));
		round_ = mix(round_, vec3(1.15, 1.2, 1.28), smoothstep(.02, .16, up));
		outgoingLight = mix(outgoingLight, base * round_ * mix(vec3(1.), lampLight, .5) * 1.25, .8);
		#if NUM_DIR_LIGHTS > 0
		outgoingLight += lampLight * smoothstep(.90, .96, dot(back, directionalLights[0].direction));
		#endif
	}`,
});

/** What a piece is made of, by its name. */
export function finishOf({ name, art, ball }: Piece): Finish {
	// A full beard follows the rounded jaw. A hard cel boundary or a band
	// of glossy head hair cuts the cheek away from the chin in close-up.
	if (ball && name === "beard") {
		const hair = hairFinish(false);
		return {
			...hair,
			name: "beard",
			turned: `${hair.turned} shadeSoft = 1.; shadeRelief = .45;`,
			gleams: "",
		};
	}
	if (ball) return hairFinish(/ (curled|twisted)$/.test(art.key));
	if (/^(necktie|tie|bowTie|cravat)$/.test(name)) return silkFinish();
	if (/^(earrings|necklace|bangles|watch|glasses)$/.test(name))
		return metalFinish();
	// (What is put together stiffly, or wound tight, does not hang.)
	return clothFinish(!/^(hat|shoes|gloves|slung)$/.test(name));
}
