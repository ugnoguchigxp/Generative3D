/** Ground (../../algorithms/terrain) for three.js's own lamps, shadows and fog. */
import {
	BufferAttribute,
	Group,
	type InstancedMesh,
	type Material,
	Mesh,
	MeshLambertMaterial,
	PlaneGeometry,
} from "three";
import { randomOf } from "../../algorithms/random";
import type { Area, Cover, Seen, Terrain } from "../../algorithms/terrain";
import { scatter } from "../rocks/scatter";
import { standardRocks } from "../rocks/standard";
import { coverGlsl } from "./glsl";
import { growthOf } from "./growth";

/** `water`: how high it stands over y = 0 of the shape; `grain`: how many metres of marks go into one of the shape. */
function groundMaterial(water: number, grain: number) {
	const it = new MeshLambertMaterial();
	it.onBeforeCompile = (shader) => {
		shader.uniforms.groundWater = { value: water };
		shader.uniforms.groundGrain = { value: grain };
		const handed = /* glsl */ `#include <common>
varying vec3 vLand;
varying vec3 vLandWay;
varying vec4 vCoverA;
varying vec4 vCoverB;`;
		shader.vertexShader = shader.vertexShader
			.replace(
				"#include <common>",
				`${handed}\nattribute vec4 aCoverA;\nattribute vec4 aCoverB;`,
			)
			.replace(
				"#include <begin_vertex>",
				"#include <begin_vertex>\nvLand = position; vLandWay = normal; vCoverA = aCoverA; vCoverB = aCoverB;",
			);
		shader.fragmentShader = shader.fragmentShader
			.replace(
				"#include <common>",
				`${handed}\nuniform mat3 normalMatrix;\nuniform float groundWater;\nuniform float groundGrain;\n${coverGlsl}`,
			)
			.replace(
				"#include <normal_fragment_maps>",
				`#include <normal_fragment_maps>
{
	float pixel = max(length(dFdx(vLand)), length(dFdy(vLand))) * groundGrain;
	Ground own = groundOf(vLand * groundGrain, normalize(vLandWay), vCoverA, vCoverB, (vLand.y - groundWater) * groundGrain, pixel);
	normal = normalize(normalMatrix * own.normal);
	diffuseColor.rgb = pow(own.colour, vec3(2.2));
}`,
			);
	};
	it.customProgramCacheKey = () => "terrain-ground";
	return it;
}

/** Anything that tells how high and of what its ground is. */
export type Laid = Pick<Terrain, "height" | "cover">;
/**
 * A square-meshed sheet of it, `step` metres from corner to corner, its middle at the middle of its area. `zero`: the
 * height that is y = 0 there. `sunk`: an inner area over which it lies lower, since a finer sheet covers it.
 */
export function groundSheet(
	laid: Laid,
	{ wide, deep }: Pick<Area, "wide" | "deep">,
	{
		step,
		zero = 0,
		water,
		grain = 1,
		sunk,
	}: {
		step: number;
		zero?: number;
		water: number;
		grain?: number;
		sunk?: Pick<Area, "wide" | "deep">;
	},
) {
	const shape = new PlaneGeometry(
		wide,
		deep,
		Math.max(1, Math.round(wide / step)),
		Math.max(1, Math.round(deep / step)),
	);
	shape.rotateX(-Math.PI / 2);
	const p = shape.getAttribute("position");
	for (let i = 0; i < p.count; i++)
		p.setY(i, laid.height(p.getX(i), p.getZ(i)) - zero);
	shape.computeVertexNormals();
	const way = shape.getAttribute("normal");
	const [a, b] = [new Float32Array(4 * p.count), new Float32Array(4 * p.count)];
	const order: (keyof Cover)[][] = [
		["turf", "heath", "rock", "shingle"],
		["sand", "weed", "trodden", "moss"],
	];
	for (let i = 0; i < p.count; i++) {
		const own = laid.cover(p.getX(i), p.getZ(i), way.getY(i));
		a.set(
			order[0]!.map((k) => own[k]),
			4 * i,
		);
		b.set(
			order[1]!.map((k) => own[k]),
			4 * i,
		);
	}
	shape.setAttribute("aCoverA", new BufferAttribute(a, 4));
	shape.setAttribute("aCoverB", new BufferAttribute(b, 4));
	if (sunk) {
		const under = Float32Array.from({ length: p.count }, (_, i) =>
			Math.min(
				1,
				Math.max(
					0,
					Math.min(
						sunk.wide / 2 - Math.abs(p.getX(i)),
						sunk.deep / 2 - Math.abs(p.getZ(i)),
					) /
						step -
						1,
				),
			),
		);
		for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - 0.4 * under[i]!);
		// (Nobody sees what lies all the way down.)
		const faces = shape.getIndex()!.array;
		const seen: number[] = [];
		for (let i = 0; i < faces.length; i += 3) {
			const [a, b, c] = [faces[i]!, faces[i + 1]!, faces[i + 2]!];
			if (Math.min(under[a]!, under[b]!, under[c]!) < 1) seen.push(a, b, c);
		}
		shape.setIndex(seen);
	}
	const it = new Mesh(shape, groundMaterial(water - zero, grain));
	it.receiveShadow = true;
	return it;
}

/**
 * A piece of ground with its stones and what grows on it, round the terrain's own middle. `near`: where it is seen from
 * close by, and so made finer and grown over; `zero`: the height that is y = 0 of the group. `at(second)` lets the wind go over it.
 */
export function createTerrain(
	terrain: Terrain,
	{
		wide,
		deep,
		step = 0.3,
		near,
		fine = 0.1,
		tufts = 0.1,
		seen,
		zero = 0,
		seed = 1,
	}: {
		wide: number;
		deep: number;
		step?: number;
		near?: Pick<Area, "wide" | "deep">;
		fine?: number;
		/** Metres from tuft to tuft in the near part; 0 for none. */
		tufts?: number;
		seen?: Seen;
		zero?: number;
		seed?: number;
	},
) {
	const object = new Group();
	const second = { value: 0 };
	const { water } = terrain;
	const whole = { wide, deep };
	object.add(groundSheet(terrain, whole, { step, zero, water, sunk: near }));
	if (near) object.add(groundSheet(terrain, near, { step: fine, zero, water }));
	const random = randomOf(seed, 23);
	const rocks = terrain.boulders(whole).flatMap(({ form, ...own }) =>
		scatter({
			...own,
			kind: form,
			random,
			ground: (x, z) => terrain.height(x, z) - zero,
		}),
	);
	const stones = standardRocks(rocks);
	object.add(stones.object);
	// (Nothing grows on the wide kinds.)
	if (near && tufts)
		for (const tuft of growthOf(
			terrain.plants(near, tufts, seen),
			second,
			zero,
		))
			object.add(tuft);
	return {
		object,
		at(time: number) {
			second.value = time;
		},
		dispose() {
			stones.dispose();
			for (const it of object.children)
				if (it instanceof Mesh) {
					it.geometry.dispose();
					(it.material as Material).dispose();
					(it as InstancedMesh).dispose?.();
				}
		},
	};
}
