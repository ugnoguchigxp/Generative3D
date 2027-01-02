/** What the valley before a waterfall is covered with: wet stones by the water, leaves and moss on its floor, bushes on its sides. */
import { mapped, noiseMapGlsl } from "../../parts/climate/noise-map";
import { grassColours, meadow } from "../../parts/grass/glsl";
import { canopyGlsl } from "../../parts/woodland/canopy";
import { cobblesGlsl, litterGlsl, mossGlsl } from "../../parts/woodland/floor";
import { lies, patches, placed } from "../open-hills";

/** `aInfo`: metres from the water, metres up the side of the valley (less than 0 on its floor), and how thick bushes stand. */
export const valleyFragment = /* glsl */ `
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vInfo;
${placed}
/** Metres up for each metre out, on the left and on the right. */
uniform vec2 uSteep;
/** How far grass has taken the floor; how high the sides stand over it, for the light that finds its way down; and metres from the water that all is stones. */
uniform vec3 uFloor;
/** So many times finer than a wood's crowns what grows on the sides is. */
uniform float uFiner;
${grassColours}
${meadow(0.7)}
${patches}
${noiseMapGlsl}
${mapped(`
${lies}
${canopyGlsl}
${mossGlsl}
${litterGlsl}
${cobblesGlsl}
void main() {
	vec3 n = normalize(vNormal);
	vec3 toEye = cameraPosition - vWorld;
	float dist = length(toEye);
	vec3 view = toEye / dist;
	vec2 p = vWorld.xz;
	float mu = max(dot(view, n), 0.0);
	float px = 0.0008 * dist / max(mu, 0.05);
	float rough = fbm2(p / 2.6);
	float off = vInfo.x;
	float brush = smoothstep(0.34, 0.6, vInfo.z + 0.42 * (rough - 0.5));
	vec3 colour = vec3(0.0);
	vec2 tilt = vec2(0.0);
	if (brush < 1.0) {
		float stony = 1.0 - smoothstep(0.35 * uFloor.z, 1.2 * uFloor.z, off + uFloor.z * (rough - 0.5) + 2.5 * (fbm2(p / 9.0 + 7.0) - 0.5));
		if (stony < 1.0) {
			Litter fallen = forestFloor(p, px);
			colour = fallen.colour;
			tilt = fallen.tilt;
			float moss = smoothstep(0.46, 0.66, 0.7 * fbm2(p / 2.4 + 4.0) + 0.3 * fbm2(p * 2.6) + 0.2 * (1.0 - n.y));
			colour = mix(colour, mossColour(p, px), 0.9 * moss);
			// Grass, in tufts that are lighter at their tips.
			float tufts = 0.5 * noise2(p * 3.1) + 0.32 * noise2(p * 9.0) + 0.18 * noise2(p * 34.0);
			vec3 green = mix(vec3(0.13, 0.19, 0.07), mix(vec3(0.31, 0.37, 0.16), uLeaf, 0.35), smoothstep(0.25, 0.75, tufts));
			colour = mix(colour, green, smoothstep(0.5, 0.62, uFloor.x + 0.5 * (fbm2(p / 5.0 + 3.0) - 0.5) + 0.25 * (tufts - 0.5)));
		}
		if (stony > 0.0) {
			vec2 there;
			vec4 c = strewnStones(p, 0.62, px, 61.0, there);
			vec3 stone = mix(vec3(0.27, 0.27, 0.265), vec3(0.43, 0.415, 0.385), c.y) * c.x;
			stone = mix(vec3(0.2, 0.185, 0.165) * (0.75 + 0.5 * noise2(p * 9.0)), stone, max(there.x, there.y));
			stone = mix(stone, mossColour(p, px) * 0.9, 0.6 * smoothstep(0.5, 0.72, fbm2(p * 0.8 + 9.0)) * smoothstep(0.2, 1.6, off));
			// (Under water, and as far as that splashes, it is dark.)
			stone *= mix(0.46, 1.0, smoothstep(0.0, 1.1, off + 0.5 * (rough - 0.5)));
			colour = mix(colour, stone, stony);
			tilt = mix(tilt, c.zw * 0.8, stony);
		}
	}
	n = normalize(n + vec3(tilt.x, 0.0, tilt.y) * (1.0 - brush));
	float open = 1.0;
	if (brush > 0.0) {
		// Bushes, on the plane that this side of the valley lies in, or they would run down it in streaks; and on its floor.
		float side = p.x < 0.0 ? -1.0 : 1.0;
		float steep = vInfo.y + 2.0 * (rough - 0.5) < 0.0 ? 0.0 : side < 0.0 ? uSteep.x : uSteep.y;
		vec3 up = normalize(vec3(side, steep, 0.0));
		vec3 out_ = normalize(vec3(-side * steep, 1.0, 0.0));
		vec2 q = vec2(vWorld.z, dot(vWorld, up));
		Canopy crown = canopyAt(q * uFiner, vec2(view.z, dot(view, up)), max(dot(view, out_), 0.0), 0.0008 * dist * uFiner, 0.0);
		// (Many kinds of them: no two that touch are of one green.)
		vec3 leaves = broadleaf(floor(crown.own * 97.0)) * mix(vec3(0.6, 0.72, 0.5), vec3(0.98, 0.94, 0.72), fract(crown.own * 7.3));
		float dark = smoothstep(0.35, 0.65, fbm2((q + crown.middle / uFiner) / (65.0 / uFiner) + 5.0) + 0.5 * (fract(crown.own * 3.7) - 0.5));
		// (And in the lee of a spur they stand thick and dark, or thin.)
		float stand = noise2((q + crown.middle / uFiner) / (110.0 / uFiner) + 17.0);
		vec3 roof = mix(leaves, uEvergreen * vec3(0.72, 0.86, 0.6), 0.7 * dark);
		roof *= mix(0.66, 1.16, smoothstep(0.2, 0.8, stand));
		roof = mix(roof, vec3(dot(roof, vec3(0.3, 0.6, 0.1))), 0.14);
		// Leaves on each, in sprays, and the dark between them.
		float sprays = noise2(q * 1.6 * uFiner + 9.0 * crown.own) * 0.45 + noise2(q * 4.2 * uFiner) * 0.55;
		float leaf = noise2(q * vec2(31.0, 23.0) + 5.0 * crown.own);
		float near = 0.0008 * dist;
		roof *= mix(0.6, mix(0.22, 0.98, smoothstep(0.0, 1.0, crown.open + 0.45 * (1.0 - smoothstep(0.03, 0.11, near)) * (sprays - 0.5))), crown.told);
		roof *= 1.0 + 0.6 * (1.0 - smoothstep(0.01, 0.045, near)) * (leaf - 0.5);
		// Here and there bare earth and rock stand out.
		vec3 bare = mix(vec3(0.2, 0.185, 0.165), vec3(0.33, 0.31, 0.28), noise2(q * vec2(1.7, 0.6)));
		float slid = smoothstep(0.68, 0.76, fbm2(q * uFiner / vec2(28.0, 80.0) + 31.0) + 0.12 * (sprays - 0.5));
		roof = mix(roof, bare, slid * 0.85);
		colour = mix(colour, roof, brush);
		vec3 leafy = vec3(0.0, 0.0, 1.0) * crown.n.x + up * crown.n.y + out_ * crown.n.z;
		n = normalize(mix(n, normalize(leafy + 0.4 * n), 0.72 * brush * crown.told * (1.0 - slid)));
	}
	float snowy = snowyAt(p, vWorld.y, normalize(vNormal).y, off);
	colour = mix(colour * (1.0 - 0.26 * uWet), snowColour, snowy);
	// (Down between the sides there is less of the sky.)
	float deep = mix(0.66, 1.0, smoothstep(0.0, uFloor.y, vInfo.y + 0.25 * uFloor.y));
	vec3 light = litWith(n, shadowAt(vWorld, normalize(vNormal))) * mix(1.0, deep, uFloor.y > 0.0 ? 1.0 : 0.0);
	gl_FragColor = vec4(fogged(wetted(colour * light, p, n, view, snowy, 0.0), dist, view), 1.0);
}
`)}`;
