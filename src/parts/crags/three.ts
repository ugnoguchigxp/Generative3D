import {
	BufferAttribute,
	BufferGeometry,
	DoubleSide,
	Mesh,
	ShaderMaterial,
	type IUniform,
} from "three";
import type { RockName } from "../rocks/kinds";
import { cragFragment, cragVertex, type Parted } from "./glsl";
import type { Crag } from "../../algorithms/crag";

/** What is drawn of it. */
type Shape = Record<keyof Omit<Crag, "wrong">, ArrayLike<number>>;

/**
 * Big bare rock (./shape.ts) for a three.js scene. `light` is GLSL that has `vec3 lit(Rock rock, vec3 world)`,
 * as `weatheringGlsl` in ./glsl.ts, with all it needs. The caller gives a mesh's geometry back.
 */
export function createSceneCrags(options: {
	uniforms: Record<string, IUniform>;
	kind: RockName;
	soft: number;
	light: string;
	parted?: Parted;
}) {
	const { uniforms, kind, soft, light, parted } = options;
	const material = new ShaderMaterial({
		uniforms,
		vertexShader: cragVertex,
		fragmentShader: cragFragment(kind, soft, light, parted),
		side: DoubleSide,
	});
	return {
		build(crag: Shape) {
			const geometry = new BufferGeometry();
			const set = (name: string, values: ArrayLike<number>, size: number) =>
				geometry.setAttribute(
					name,
					new BufferAttribute(Float32Array.from(values), size),
				);
			set("position", crag.position, 3);
			set("normal", crag.normal, 3);
			set("aRock", crag.rock, 4);
			geometry.setIndex(new BufferAttribute(Uint32Array.from(crag.index), 1));
			geometry.computeBoundingSphere();
			return new Mesh(geometry, material);
		},
		dispose: () => material.dispose(),
	};
}
