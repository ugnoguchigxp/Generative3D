/** The gold strand, the row and the wall read the same window of a fictional genome. */
import {
	Color,
	DataTexture,
	Mesh,
	PlaneGeometry,
	RedFormat,
	RepeatWrapping,
	ShaderMaterial,
	Vector2,
} from "three";
import { genome } from "../../algorithms/dna";
import { mix, smooth } from "../../algorithms/vector";
import { baseColors, dnaModel } from "../../parts/dna/three";
import { HIGH, type Of, WIDE } from "./plan";
import { cutting, NIGHT, type Own, placing, type Shown } from "./window";

/** So many letters there are across the wall and up it. */
const [ACROSS, UP] = [160, 90] as const;
/** The letter that turns over, and the strong light that is looked at: how many from the left and from below. */
const [TURNS, FOUND] = [
	[80, 44],
	[101, 52],
] as const;
const SEED = 19;
const MIDDLE = (UP - 1 - TURNS[1]) * ACROSS + TURNS[0];
const SIDE = 10;
const SPAN = 2.9;
const alphabet = ["A", "C", "G", "T"] as const;

/** Keep the shading of the round parts as their depth is compressed into the screen. */
function helix(own: Own) {
	const uniforms = {
		uDeep: own.uDeep,
		uDrop: { value: 0 },
		uFade: { value: 0 },
	};
	const material = new ShaderMaterial({
		uniforms,
		vertexShader: /* glsl */ `
${placing}
uniform float uDrop;
varying vec3 vInk;
void main() {
	vec3 p = (instanceMatrix * vec4(position, 1.0)).xyz;
	vec3 n = normalize(mat3(instanceMatrix) * normal);
	vec3 light = normalize(vec3(-0.4, 0.7, 0.6));
	float gloss = pow(max(0.0, dot(n, normalize(light + vec3(0.,0.,1.)))), 18.0);
	vInk = pow(instanceColor, vec3(1.0/2.2)) * (0.58 + 0.48 * max(0.0,dot(n,light))) + 0.24 * gloss;
	gl_Position = placed(vec3(p.x, p.y - uDrop, 0.24 + p.z * 0.48));
}`,
		fragmentShader: /* glsl */ `
${cutting}
uniform float uFade;
varying vec3 vInk;
void main() {
	cut();
	gl_FragColor = vec4(mix(vInk, vec3(${NIGHT.join(", ")}) * 0.8, uFade), 1.0);
}`,
	});
	const model = dnaModel(
		{ start: MIDDLE - SIDE, count: 2 * SIDE + 1, span: SPAN, radius: 0.37 },
		SEED,
		material,
	);
	return {
		...model,
		set(t: number) {
			const twist = 1 - smooth(6, 9, t);
			model.pose({ twist, angle: (0.46 * t + 0.7 - 2 * Math.PI) * twist });
			uniforms.uDrop.value = 0.16 * (1 - twist);
			uniforms.uFade.value = smooth(11, 12, t);
			model.object.visible = t < 12;
		},
	};
}

const shaders = {
	vertexShader: /* glsl */ `
${placing}
void main() {
	gl_Position = placed(vec3(position.xy, 0.0));
}`,
	fragmentShader: /* glsl */ `
uniform vec2 uMiddle;
uniform float uZoom;
uniform float uRows;
uniform float uTurn;
uniform float uFront;
uniform float uRest;
uniform float uFound;
uniform sampler2D uGenome;
uniform vec3 uInk[4];
uniform float uEdges;
uniform float uAccent;
${cutting}
const vec2 CELL = vec2(${(WIDE / ACROSS).toFixed(6)}, ${(HIGH / UP).toFixed(6)});
float chance(vec2 at, float more) {
	vec3 p = fract(vec3(at.xyx) * vec3(0.1031, 0.1030, 0.0973) + more);
	p += dot(p, p.yzx + 33.33);
	return fract((p.x + p.y) * p.z);
}
float segment(vec2 p, vec2 a, vec2 b) {
	vec2 q = p - a, r = b - a;
	return length(q - r * clamp(dot(q, r) / dot(r, r), 0.0, 1.0));
}
float ring(vec2 p) {
	float far = abs(length(p * vec2(1.22, 1.0)) - 0.32);
	vec2 q = vec2(p.x, abs(p.y));
	return q.x > 0.05 && q.y < 0.2 ? length(q - vec2(0.205, 0.2)) : far;
}
/** How far a place is from the lines of a letter: A, C, G and T. */
float letter(vec2 p, float which) {
	if (which < 0.5)
		return min(min(segment(p, vec2(-0.24, -0.33), vec2(0.0, 0.33)),
			segment(p, vec2(0.24, -0.33), vec2(0.0, 0.33))),
			segment(p, vec2(-0.15, -0.1), vec2(0.15, -0.1)));
	if (which < 1.5) return ring(p);
	if (which < 2.5)
		return min(ring(p), min(segment(p, vec2(0.03, -0.03), vec2(0.215, -0.03)),
			segment(p, vec2(0.215, -0.03), vec2(0.215, -0.22))));
	return min(segment(p, vec2(-0.24, 0.32), vec2(0.24, 0.32)),
		segment(p, vec2(0.0, 0.32), vec2(0.0, -0.33)));
}
const vec2 TURNS = vec2(${TURNS.join(".0, ")}.0);
const vec2 FOUND = vec2(${FOUND.join(".0, ")}.0);
/** How strong the light of a letter is, once it has one: of a hundred less than one is strong. */
float strength(vec2 cell) {
	if (all(lessThan(abs(cell - FOUND), vec2(0.5)))) return 1.0;
	if (all(lessThan(abs(cell - FOUND), vec2(5.5, 3.5)))) return 0.3 * chance(cell, 0.37);
	float much = chance(cell, 0.37);
	return much > 0.9935 ? 1.0 : 0.46 * pow(much, 3.0);
}
/** Whether the lights have come so far. */
float reached(vec2 cell) {
	float at = (cell.x + 7.0 * chance(cell, 0.71)) / ${(ACROSS + 7).toFixed(1)};
	return smoothstep(0.0, 0.03, uFront - at);
}
void main() {
	cut();
	vec2 wall = vAt / uZoom + uMiddle + vec2(${(WIDE / 2).toFixed(3)}, ${(HIGH / 2).toFixed(3)});
	vec2 cell = floor(wall / CELL);
	vec2 p = fract(wall / CELL) - 0.5;
	float soft = 0.7 * fwidth(wall.y) / CELL.y;
	bool turns = uTurn >= 0.0 && all(lessThan(abs(cell - TURNS), vec2(0.5)));
	vec2 uv = (vec2(cell.x, ${UP - 1}.0-cell.y)+0.5) / vec2(${ACROSS}.0, ${UP}.0);
	float which = floor(texture2D(uGenome, uv).r * 255.0 + 0.5);
	vec3 colour = vec3(0.0);
	float row = cell.y == TURNS.y ? 1.0 : uRows * smoothstep(0.0, 1.0, uRows * 3.0 - abs(cell.y - TURNS.y) / 24.0);
	if (abs(cell.x-TURNS.x) > ${SIDE}.0) row *= uEdges;
	float bold = mix(0.075, 0.058, smoothstep(1.0, 8.0, uZoom));
	if (turns) {
		// (A card with a letter on either side: a C, and a T.)
		float side = cos(3.14159 * uTurn);
		p.x /= max(0.02, abs(side));
		if (side < 0.0) which = 3.0;
	}
	float ink = smoothstep(bold + soft, bold - soft, letter(p * 0.96, which));
	float got = reached(cell);
	float much = strength(cell);
	bool found = all(lessThan(abs(cell - FOUND), vec2(0.5)));
	float rest = found ? 1.0 : mix(1.0, 0.16, uFound);
	vec3 own = uInk[int(which)] * mix(0.94, 0.36, got);
	vec3 light = mix(vec3(0.46, 0.6, 0.84), vec3(1.0, 0.8, 0.44), smoothstep(0.35, 0.9, much));
	own = mix(own, light, got * smoothstep(0.02, 0.62, much));
	if (turns && uTurn > 0.5) own = mix(own, vec3(1.0, 0.72, 0.42), uAccent);
	colour += own * ink * row * rest * uRest;
	// What shines about a strong one goes over those beside it.
	for (int i = -2; i <= 2; i++)
		for (int j = -2; j <= 2; j++) {
			vec2 near = cell + vec2(i, j);
			if (strength(near) < 0.9) continue;
			vec2 off = (wall / CELL - near - 0.5);
			bool one = all(lessThan(abs(near - FOUND), vec2(0.5)));
			colour += vec3(0.95, 0.66, 0.3) * reached(near) * (one ? 1.0 : mix(1.0, 0.0, uFound))
				* 0.55 * exp(-dot(off, off) * 0.9);
		}
	vec2 focus = wall / CELL - TURNS - 0.5;
	colour += vec3(0.37, 0.2, 0.09) * exp(-dot(focus, focus) * 2.6) * uAccent;
	float far = length(vAt / vec2(${(WIDE / 2).toFixed(3)}, ${(HIGH / 2).toFixed(3)}));
	gl_FragColor = vec4((colour + vec3(${NIGHT.join(", ")}) * 0.8) * mix(1.0, 0.62, smoothstep(0.3, 1.4, far)), 1.0);
}`,
};

const placeOf = ([x, y]: readonly [number, number]) =>
	[((x + 0.5) / ACROSS - 0.5) * WIDE, ((y + 0.5) / UP - 0.5) * HIGH] as const;
/** So large they are where one reads them. */
const NEAR = 13;
export function letterwall(own: Own, does: Of<"letterwall">): Shown {
	const model = does === "unwinds" ? helix(own) : undefined;
	const data = Uint8Array.from(genome({ count: ACROSS * UP }, SEED), (base) =>
		alphabet.indexOf(base),
	);
	const texture = new DataTexture(data, ACROSS, UP, RedFormat);
	texture.wrapS = RepeatWrapping;
	texture.needsUpdate = true;
	const uniforms = {
		uDeep: own.uDeep,
		uGenome: { value: texture },
		uInk: {
			value: alphabet.map((base) =>
				new Color(baseColors[base]).convertLinearToSRGB(),
			),
		},
		uEdges: { value: 1 },
		uAccent: { value: 0 },
		uMiddle: { value: new Vector2() },
		uZoom: { value: 1 },
		uRows: { value: 1 },
		uTurn: { value: does === "lights" || does === "finds" ? 1 : -1 },
		uFront: { value: -1 },
		uRest: { value: 1 },
		uFound: { value: 0 },
	};
	const material = new ShaderMaterial({ ...shaders, uniforms });
	const sheet = new Mesh(new PlaneGeometry(WIDE, HIGH), material);
	const [x, y] = placeOf(TURNS);
	const near = (zoom: number, [a, b]: readonly [number, number]) => {
		const [wide, high] = [WIDE, HIGH].map(
			(it) => (it / 2) * (1 - 1 / zoom),
		) as [number, number];
		uniforms.uZoom.value = zoom;
		uniforms.uMiddle.value.set(
			Math.min(wide, Math.max(-wide, a)),
			Math.min(high, Math.max(-high, b)),
		);
	};
	const set: Record<typeof does, (t: number) => void> = {
		unwinds(t) {
			model!.set(t);
			const focus = smooth(12, 13.5, t);
			const zoom = mix(SPAN / (2 * SIDE) / (WIDE / ACROSS), NEAR, focus);
			near(zoom, [x, y - (0.39 * (1 - focus)) / zoom]);
			uniforms.uRows.value = 0;
			uniforms.uRest.value = smooth(8.8, 9.6, t);
			uniforms.uEdges.value = smooth(12, 12.5, t);
		},
		passes(t) {
			uniforms.uZoom.value = NEAR;
			uniforms.uMiddle.value.set(x + 0.016 * t, y);
			uniforms.uRows.value = 0;
		},
		changes(t) {
			near(NEAR, [x, y]);
			uniforms.uRows.value = 0;
			uniforms.uTurn.value = smooth(4, 5.2, t);
			uniforms.uAccent.value = smooth(2.8, 4, t);
		},
		gathers(t) {
			uniforms.uTurn.value = 1;
			uniforms.uAccent.value = 1 - smooth(0.5, 4, t);
			near(NEAR ** (1 - smooth(0.5, 6, t)), [x, y]);
			uniforms.uRows.value = smooth(0.4, 3, t);
		},
		lights(t) {
			uniforms.uFront.value = mix(-0.04, 1.06, Math.min(1, t / 4.5));
		},
		finds(t) {
			near(10 ** smooth(0, 4, t), placeOf(FOUND));
			uniforms.uFront.value = 2;
			uniforms.uFound.value = smooth(0.6, 3.4, t);
		},
	};
	return {
		objects: model ? [sheet, model.object] : [sheet],
		set: (t) => set[does](t),
		dispose() {
			model?.dispose();
			texture.dispose();
			sheet.geometry.dispose();
			material.dispose();
		},
	};
}
