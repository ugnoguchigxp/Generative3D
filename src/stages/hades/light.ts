/** The light down there: the shadows about the eye, and past them those of the hall and the town. */
import { shadowGlsl, type ShadowMap } from "../../parts/sun-shadows";
import { lighting } from "../open-light";

/** From the hall to the shore, a texel to 11 cm. */
export const wide: ShadowMap = {
	size: 2048,
	half: 112,
	away: 260,
	far: 520,
	soft: 0.5,
	lift: 0.18,
	bias: 0.16,
};
const farther = shadowGlsl(wide, 6).replace(
	/\b(uShadowStrength|uShadowMap|uShadowMatrix|sunDisc|onShadowMap|shadowThere|shadowAt)\b/g,
	"$1Town",
);
export const townLight = /* glsl */ `
${lighting}
${farther}
float shadowAll(vec3 at, vec3 n) {
	// (Before the branch: what the pixel covers comes from its neighbours.)
	vec3 near_ = onShadowMap(at);
	vec2 dx = dFdx(near_.xy);
	vec2 dy = dFdy(near_.xy);
	float off = length(cameraPosition.xz - at.xz);
	float broad = shadowAtTown(at, n);
	if (off > 26.0) return broad;
	return mix(max(shadowThere(near_, n, dx, dy), broad), broad, smoothstep(17.0, 26.0, off));
}
`;
