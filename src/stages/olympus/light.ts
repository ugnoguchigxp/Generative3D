/** The light over the whole city: the shadows about the eye, and past them those of all its halls and rocks. */
import { weatheringGlsl } from "../../parts/crags/glsl";
import { shadowGlsl, type ShadowMap } from "../../parts/sun-shadows";
import type { PostGrade } from "../../parts/stage-light";
import { lighting } from "../open-light";

/** As the picture is developed: the pale city keeps its depth, and the eye its middle; by night nothing more is taken away. `indoors`, 0 to 1: the eye has got used to a hall. */
export const developed = (night: number, indoors = 0): PostGrade => ({
	active: 1,
	exposure: 1 + (0.05 + 0.4 * indoors) * (1 - night),
	saturation: 1.05,
	contrast: 1.02 + 0.13 * (1 - night),
	tint: [1 + 0.03 * indoors, 1, 1 - 0.05 * indoors],
	vignette: [0.5, 0.52, 0.2 + 0.14 * (1 - night)],
});

/** From the clouds' gate to behind the palace, a texel to 13 cm. */
export const wide: ShadowMap = {
	size: 3072,
	half: 200,
	away: 420,
	far: 860,
	soft: 0.3,
	lift: 0.16,
	bias: 0.13,
};
const farther = shadowGlsl(wide, 6).replace(
	/\b(uShadowStrength|uShadowMap|uShadowMatrix|sunDisc|onShadowMap|shadowThere|shadowAt)\b/g,
	"$1City",
);
export const cityLight = /* glsl */ `
${lighting}
${farther}
float shadowAll(vec3 at, vec3 n) {
	// (Before the branch: what the pixel covers comes from its neighbours.)
	vec3 near_ = onShadowMap(at);
	vec2 dx = dFdx(near_.xy);
	vec2 dy = dFdy(near_.xy);
	float off = length(cameraPosition.xz - at.xz);
	float broad = shadowAtCity(at, n);
	if (off > 26.0) return broad;
	return mix(shadowThere(near_, n, dx, dy), broad, smoothstep(17.0, 26.0, off));
}
`;
/** The rock that carries it, for ../../parts/crags: pale, dry, with turf on its ledges and dark where water runs down. */
export const weatheredRock = `${cityLight}\nuniform vec2 uBase;\n${weatheringGlsl(
	{
		moss: 0.08,
		turf: 0.55,
		tide: 0,
		lichen: 0.5,
		runs: 2.6,
		tint: [0.82, 0.875, 0.98],
	},
).replaceAll("shadowAt(", "shadowAll(")}`;
