/** The light over the whole city: the shadows about the eye, and past them those of all its houses and walls. */
import { shadowGlsl, type ShadowMap } from "../../parts/sun-shadows";
import { lighting } from "../open-light";

/** All of a city that ends so far out, a texel to 24 cm as a rule: at the map's rim, an eighth of its breadth, shadows fade. */
export const wideFor = (shore: number): ShadowMap => ({
	size: 4096,
	half: (shore + 6) / 0.76,
	away: 760,
	far: 1600,
	soft: 0.3,
	lift: 0.2,
	bias: 0.17,
});
const farther = (wide: ShadowMap) =>
	shadowGlsl(wide, 6).replace(
		/\b(uShadowStrength|uShadowMap|uShadowMatrix|sunDisc|onShadowMap|shadowThere|shadowAt)\b/g,
		"$1City",
	);
export const cityLight = (wide: ShadowMap) => /* glsl */ `
${lighting}
${farther(wide)}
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
