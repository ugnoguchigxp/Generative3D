/** Castles, churches and temples for three.js, in whatever lights the scene has. */
import { Color, Mesh, MeshStandardMaterial } from "three";
import {
	landmark,
	type LandmarkChanges,
	type LandmarkName,
} from "../../algorithms/landmark";
import { stuffs } from "../../algorithms/house/stuffs";
import { groundNoise } from "../climate/glsl";
import { skin } from "../grounds/built";
import { builtGeometry } from "../grounds/shape";
import { masonryGlsl } from "../masonry/glsl";

const vertex = /* glsl */ `
attribute vec2 aGrain;
attribute vec3 aTint;
attribute vec3 aLook;
varying vec2 vGrain;
varying vec3 vTint;
varying float vOpen;
varying vec3 vOut;
varying vec3 vPlace;
varying float vRise;
flat varying vec2 vStuff;
`;
const placed = /* glsl */ `
#include <begin_vertex>
vGrain = aGrain;
vTint = aTint;
vStuff = floor(aLook.xy * 255.0 + 0.5);
vOpen = aLook.z;
vOut = normalize(mat3(modelMatrix) * normal);
vPlace = (modelMatrix * vec4(position, 1.0)).xyz;
vRise = position.y;
`;
const fragment = /* glsl */ `
varying vec2 vGrain;
varying vec3 vTint;
varying float vOpen;
varying vec3 vOut;
varying vec3 vPlace;
varying float vRise;
flat varying vec2 vStuff;
uniform float uNight;
uniform float uClock;
uniform vec3 uLampColour;
uniform vec3 uSkyLow;
uniform vec3 uSkyHigh;
float hash(vec3 p) {
	p = fract(p * vec3(0.1031, 0.1030, 0.0973));
	p += dot(p, p.yzx + 33.33);
	return fract((p.x + p.y) * p.z);
}
vec3 skyAt(vec3 way) { return mix(uSkyLow, uSkyHigh, smoothstep(0.0, 0.7, way.y)); }
${groundNoise}
${masonryGlsl}
${skin}
vec3 lit_(vec3 c) { return sRGBTransferEOTF(vec4(max(c, 0.0), 1.0)).rgb; }
`;
const coloured = /* glsl */ `
vec2 spread_ = fwidth(vGrain);
float px_ = max(max(spread_.x, spread_.y), 1e-4);
Skin skin_ = skinOf(int(vStuff.x), vGrain, vTint, vStuff.y, px_, normalize(cameraPosition - vPlace), normalize(vOut));
// (Its stones all come from one quarry: they differ in how light they are more than in their colour.)
if (vStuff.x < 1.5) skin_.colour = mix(skin_.colour, vTint * dot(skin_.colour, vec3(0.333)) / max(dot(vTint, vec3(0.333)), 0.05), 0.72);
float foot_ = (1.0 - smoothstep(0.0, 0.9, vRise)) * (1.0 - abs(vOut.y));
diffuseColor.rgb = lit_(skin_.colour * (1.0 - 0.14 * foot_)) * mix(0.35, 1.0, vOpen);
`;
// Keep the grain in metres. Tile rolls and end caps share their pitch.
const weathering = /* glsl */ `
float grit_=fbm2(vGrain*2.34+vStuff.y);
float wear_=noise2(vGrain*vec2(6.1,0.67)+vStuff.y);
if (int(vStuff.x)==${stuffs.indexOf("concrete")}) {
	// Shadowed and damp towards the waterline. No cast-concrete panel joints on the stones.
	float flecks_=noise2(vGrain*27.3+vStuff.y);
	float rough_=mix(.5,flecks_,distinct(.095,px_));
	vec3 colour_=vTint*(.665+.48*grit_+.23*rough_);
	float moss_=smoothstep(.56,.82,grit_+.14*wear_)*(1.-smoothstep(-1.,5.,vRise));
	colour_=mix(colour_,colour_*vec3(.53,.71,.36),.8*moss_);
	skin_.colour=colour_*mix(.42,1.,smoothstep(-5.65,-3.42,vRise+.7*wear_));
	skin_.relief=.038*grit_+.009*rough_;
} else if (int(vStuff.x)==${stuffs.indexOf("smoked-tile")}) {
	float across_=fract(vGrain.x/.26+.5)-.5;
	float roll_=exp(-19.*across_*across_);
	float seen_=distinct(.3,px_);
	float joint_=smoothstep(.83,1.,fract(vGrain.y/.24));
	skin_.colour*=mix(1.,.7+.437*roll_-.166*joint_,seen_)*(.885+.217*wear_);
	skin_.relief+=seen_*(.022*roll_-.004*joint_);
	skin_.gloss=.32;
} else if(int(vStuff.x)==${stuffs.indexOf("iron")}) {
	vec2 cell_=fract(vGrain/vec2(.57,.41));
	vec2 edge_=abs(cell_-.5);
	float join_=smoothstep(.446,.499,max(edge_.x,edge_.y))*distinct(.4,px_);
	skin_.colour*=.76+.23*grit_+.24*wear_-.26*join_;
	skin_.colour+=vec3(.002,.028,.03)*smoothstep(.5,.77,wear_);
	skin_.relief=.003*wear_-.005*join_;
} else if (int(vStuff.x)==${stuffs.indexOf("plaster")}) {
	skin_.colour*=.945+.105*grit_;
} else if (int(vStuff.x)==${stuffs.indexOf("paint")} && vTint.r>.74) {
	skin_.gloss=.49;
	skin_.colour*=.85+.3*grit_;
} else if(int(vStuff.x)==${stuffs.indexOf("leaves")}) {
	skin_.colour*=.64+.71*grit_;
}
`;
const raised = /* glsl */ `
#include <normal_fragment_maps>
{
	vec3 dx_ = dFdx(-vViewPosition), dy_ = dFdy(-vViewPosition);
	vec3 r1_ = cross(dy_, normal), r2_ = cross(normal, dx_);
	float det_ = dot(dx_, r1_);
	vec3 off_ = sign(det_) * (r1_ * dFdx(skin_.relief) + r2_ * dFdy(skin_.relief));
	if (abs(det_) > 1e-7) normal = normalize(abs(det_) * normal - off_);
}
`;

export type LandmarkMaterial = MeshStandardMaterial & {
	/** How dark it is, 0 to 1: by night lamps are lit in some of the windows. */
	night(share: number): void;
};
/** One is enough for all of them, whatever they are built of. */
export function landmarkMaterial(
	finish: "plain" | "castle" = "plain",
): LandmarkMaterial {
	const uniforms = {
		uNight: { value: 0 },
		uClock: { value: 0 },
		uLampColour: { value: new Color(0, 0, 0) },
		uSkyLow: { value: new Color(0.62, 0.68, 0.72) },
		uSkyHigh: { value: new Color(0.34, 0.45, 0.57) },
	};
	const material = new MeshStandardMaterial({ roughness: 0.9 });
	material.customProgramCacheKey = () => "landmark-" + finish;
	const colour =
		finish === "castle"
			? coloured.replace("float foot_", weathering + "\nfloat foot_")
			: coloured;
	material.onBeforeCompile = (shader) => {
		Object.assign(shader.uniforms, uniforms);
		shader.vertexShader =
			vertex + shader.vertexShader.replace("#include <begin_vertex>", placed);
		shader.fragmentShader =
			// (Its own helpers are there only after the common ones.)
			shader.fragmentShader
				.replace("#include <common>", `#include <common>\n${fragment}`)
				.replace("#include <color_fragment>", colour)
				.replace("#include <normal_fragment_maps>", raised)
				.replace(
					"#include <roughnessmap_fragment>",
					"float roughnessFactor = mix(roughness, 0.3, clamp(skin_.gloss * 1.6, 0.0, 1.0));",
				)
				.replace(
					"#include <emissivemap_fragment>",
					"totalEmissiveRadiance += lit_(skin_.own);",
				);
	};
	return Object.assign(material, {
		night(share: number) {
			uniforms.uNight.value = share;
			uniforms.uLampColour.value.setRGB(share, share * 0.8, share * 0.55);
			uniforms.uSkyLow.value.setRGB(
				0.62 - 0.52 * share,
				0.68 - 0.56 * share,
				0.72 - 0.54 * share,
			);
			uniforms.uSkyHigh.value.setRGB(
				0.34 - 0.29 * share,
				0.45 - 0.38 * share,
				0.57 - 0.44 * share,
			);
		},
	});
}
/** `made` tells how large it is and what could not be had. The material stays with whoever made it. */
export function sceneLandmark<N extends LandmarkName>(
	name: N,
	material: LandmarkMaterial,
	changes: LandmarkChanges<N> = {},
	seed = 0,
	detail: 0 | 1 | 2 = 2,
) {
	const { shape, size, told } = landmark(name, changes, seed, detail);
	const mesh = new Mesh(
		builtGeometry([{ shape, x: 0, y: 0, z: 0, turn: 0 }]),
		material,
	);
	mesh.name = name;
	mesh.castShadow = mesh.receiveShadow = true;
	return {
		mesh,
		made: { size, told, faces: shape.index.length / 3 },
		dispose: () => mesh.geometry.dispose(),
	};
}
