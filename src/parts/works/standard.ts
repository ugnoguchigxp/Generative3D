/** What people have built (./shape.ts) for three.js's own lamps, shadows and fog. */
import {
	BufferAttribute,
	BufferGeometry,
	DoubleSide,
	Mesh,
	MeshLambertMaterial,
} from "three";
import { meshOf, type Works } from "../../algorithms/works";
import { groundNoise } from "../climate/glsl";
import { mossGlsl } from "../woodland/floor";
import { workSkin } from "./glsl";

/** One material for every stuff; what is made with it is to be stood upright. */
export function workMaterial() {
	const material = new MeshLambertMaterial({ side: DoubleSide });
	const handed = /* glsl */ `#include <common>
varying vec3 vPlace;
varying vec3 vPlaceWay;
varying vec4 vLook;
varying vec2 vGrain;`;
	material.onBeforeCompile = (shader) => {
		shader.vertexShader = shader.vertexShader
			.replace(
				"#include <common>",
				`${handed}\nattribute vec4 aLook;\nattribute vec2 aGrain;`,
			)
			.replace(
				"#include <begin_vertex>",
				"#include <begin_vertex>\nvPlace = position; vPlaceWay = normal; vLook = aLook; vGrain = aGrain;",
			);
		shader.fragmentShader = shader.fragmentShader
			.replace(
				"#include <common>",
				`${handed}
uniform mat3 normalMatrix;
float hash(vec3 p) {
	p = fract(p * 0.3183099 + vec3(0.71, 0.113, 0.419));
	p *= 17.0;
	return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
${groundNoise}
${mossGlsl}`,
			)
			.replace(
				"#include <normal_fragment_maps>",
				`#include <normal_fragment_maps>
{
	int stuff = int(vLook.x + 0.5);
	float seed = floor(vLook.z + 0.5) * 7.3;
	vec3 n = normalize(vPlaceWay);
	float px = max(length(dFdx(vPlace)), length(dFdy(vPlace)));
	float close = 1.0 - smoothstep(0.004, 0.03, px);
${workSkin}
	normal = normalize(normalMatrix * n);
	// (The stuffs' colours are as they look on a screen.)
	diffuseColor.rgb = pow(max(colour, vec3(0.0)), vec3(2.2)) * mix(0.3, 1.0, vLook.w);
}`,
			);
	};
	material.customProgramCacheKey = () => "works-standard";
	return material;
}

/** All that is in a box, as one mesh that throws and takes shadows. */
export function standardWorks(box: Works, material = workMaterial()) {
	const { position, normal, index, extra } = meshOf(box);
	const shape = new BufferGeometry();
	shape.setAttribute("position", new BufferAttribute(position, 3));
	shape.setAttribute("normal", new BufferAttribute(normal, 3));
	shape.setAttribute("aLook", new BufferAttribute(extra.look!.data, 4));
	shape.setAttribute("aGrain", new BufferAttribute(extra.grain!.data, 2));
	shape.setIndex(new BufferAttribute(index, 1));
	const it = new Mesh(shape, material);
	it.castShadow = it.receiveShadow = true;
	return it;
}
