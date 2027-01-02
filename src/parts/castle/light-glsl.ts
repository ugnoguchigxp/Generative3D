/** The light that all of a castle and its land stands in: the land's own (../climate), two maps of the sun's shadows, and flames. */
import { common, groundNoise, landLight } from "../climate/glsl";
import { lampsGlsl } from "../grounds/lamps";
import { shadowGlsl, type ShadowMap } from "../sun-shadows";

/** Round the eye on foot, a texel to 3 cm. */
export const nearMap: ShadowMap = {
	size: 2048,
	half: 34,
	away: 170,
	far: 430,
	soft: 0.07,
	lift: 0.03,
	bias: 0.04,
};
/** All of the castle, a texel to 9 cm. */
export const wideMap: ShadowMap = {
	size: 4096,
	half: 190,
	away: 460,
	far: 980,
	soft: 0.17,
	lift: 0.1,
	bias: 0.22,
};
/** The wide map's shadows have names of their own, so that both can be looked up in one shader. */
const wide = shadowGlsl(wideMap, 9)
	.replace(/\buShadow(Map|Matrix|Strength)\b/g, "uWide$1")
	.replace(/\b(sunDisc|onShadowMap|shadowThere|shadowAt)\b/g, "$1Wide");

const shadows = /* glsl */ `
${shadowGlsl(nearMap, 12).replace(/\bshadowAt\b/g, "shadowAtNear")}
${wide}
/** Whether the map round the eye is drawn at all: from the air it is not. */
uniform float uNearBy;
float shadowAt(vec3 world, vec3 n) {
	vec3 near_ = onShadowMap(world);
	vec3 wide_ = onShadowMapWide(world);
	vec4 dn = vec4(dFdx(near_.xy), dFdy(near_.xy));
	vec4 dw = vec4(dFdx(wide_.xy), dFdy(wide_.xy));
	vec2 off = abs(near_.xy - 0.5) * 2.0;
	// (The near map fades out by itself in the last quarter: by then the wide one has taken over.)
	float far_ = max(1.0 - uNearBy, smoothstep(0.58, 0.75, max(off.x, off.y)));
	float shade = 0.0;
	if (far_ < 1.0) shade += (1.0 - far_) * shadowThere(near_, n, dn.xy, dn.zw);
	if (far_ > 0.0) shade += far_ * shadowThereWide(wide_, n, dw.xy, dw.zw);
	return shade;
}
`;

/** For whatever is drawn there; ../rocks and ../undergrowth take it as their light. */
export const castleLight = /* glsl */ `
uniform vec2 uBase;
${common}
${groundNoise}
${shadows}
${landLight}
${lampsGlsl}
/** What the sun throws on the ground comes up again, on faces in the shade too. */
vec3 thrownUp(vec3 n) {
	return uSunColour * uSunStrength * max(uSunDir.y, 0.0) * vec3(0.24, 0.215, 0.17) * (0.5 - 0.5 * n.y);
}
/** The ground's height round the castle (./land.ts), so that what stands there knows where its foot is. */
uniform sampler2D uHeights;
/** Metres from the middle to the edge of that, to a square of it, and how high the water stands. */
uniform vec3 uLand;
float groundAt(vec2 p) {
	return texture2D(uHeights, ((p + uLand.x) / uLand.y + 0.5) / vec2(textureSize(uHeights, 0))).r;
}
`;
