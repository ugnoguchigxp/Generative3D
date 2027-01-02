import { Group, Mesh, MeshStandardMaterial } from "three";
import { rockGlsl } from "./glsl";
import type { RockName, RockPaint } from "./kinds";
import type { Rock } from "./surface";
import { geometryOf, SOFT } from "./three";

/** A kind of rock for three.js's own lamps, shadows and fog, in its own colours or painted (`rockPaints` in ./kinds). */
export function rockMaterial(kind: RockName, paint?: RockPaint) {
	const material = new MeshStandardMaterial({ roughness: 1 });
	const glsl = rockGlsl(kind, paint);
	material.onBeforeCompile = (shader) => {
		shader.vertexShader = shader.vertexShader
			.replace(
				"#include <common>",
				`#include <common>
attribute vec4 aRock;
attribute float aRound;
varying vec3 vStone;
varying vec3 vStoneWay;
varying vec4 vRock;
varying float vRound;`,
			)
			.replace(
				"#include <begin_vertex>",
				`#include <begin_vertex>
vStone = position; vStoneWay = normal; vRock = aRock; vRound = aRound;`,
			);
		shader.fragmentShader = shader.fragmentShader
			.replace(
				"#include <common>",
				`#include <common>
varying vec3 vStone;
varying vec3 vStoneWay;
varying vec4 vRock;
varying float vRound;
uniform mat3 normalMatrix;
${glsl}`,
			)
			.replace(
				"#include <normal_fragment_maps>",
				`#include <normal_fragment_maps>
{
	vec3 across = dFdx(vStone), along = dFdy(vStone);
	vec3 way = normalize(vStoneWay);
	vec3 flat_ = normalize(cross(across, along));
	flat_ *= sign(dot(flat_, way) + 1e-6);
	Rock stone = rockAt(vStone, normalize(mix(flat_, way, mix(${SOFT.toFixed(2)}, 1.0, vRound))), vRock.x, floor(vRock.z + 0.5), vRock.w, max(length(across), length(along)));
	normal = normalize(normalMatrix * stone.normal);
	// (The kinds' colours are as they look on a screen.)
	diffuseColor.rgb = pow(max(stone.colour * vRock.y, vec3(0.0)), vec3(2.2)) * mix(0.55, 1.0, stone.open);
	roughnessFactor = stone.rough;
}`,
			);
	};
	material.customProgramCacheKey = () => glsl;
	return material;
}

/** Rocks that cast and take shadows, a mesh for each kind. The group may be moved and turned about its upright. */
export function standardRocks(rocks: readonly Rock[], paint?: RockPaint) {
	const object = new Group();
	for (const kind of new Set(rocks.map((rock) => rock.kind))) {
		const mesh = new Mesh(
			geometryOf(rocks.filter((rock) => rock.kind === kind)),
			rockMaterial(kind, paint),
		);
		mesh.castShadow = mesh.receiveShadow = true;
		object.add(mesh);
	}
	return {
		object,
		dispose() {
			for (const mesh of object.children as Mesh[]) {
				mesh.geometry.dispose();
				(mesh.material as MeshStandardMaterial).dispose();
			}
			object.removeFromParent();
		},
	};
}
