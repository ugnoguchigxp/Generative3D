/** 値を変えながら、同じ物の形を動かす。物の関数（src/things/）が、その値で角の数を変えない時に使う。 */
import * as T from "three";
import type { Thing } from "../src/things/kit/thing";
import { paintOf, shapeOf } from "./counting/kit";

/** `foot` は、原点に来る点の、物の足もとからの高さ。 */
export function shifting<V>(make: (values: V) => Thing, first: V, foot = 0) {
	const object = new T.Group();
	const parts = make(first).parts.map(({ name, stuff, shape }) => {
		const mesh = new T.Mesh(shapeOf(shape), paintOf(stuff));
		mesh.name = name;
		mesh.position.y = -foot;
		mesh.castShadow = mesh.receiveShadow = true;
		mesh.frustumCulled = false;
		object.add(mesh);
		return mesh;
	});
	return {
		object,
		parts,
		shift(values: V) {
			for (const [k, { shape }] of make(values).parts.entries()) {
				const { geometry } = parts[k]!;
				for (const name of ["position", "normal"] as const) {
					const own = geometry.getAttribute(name) as T.BufferAttribute;
					if (own.array.length !== shape[name].length)
						throw new Error(`角の数が変わる物は動かせません ${parts[k]!.name}`);
					own.set(shape[name]);
					own.needsUpdate = true;
				}
				geometry.setIndex(new T.BufferAttribute(shape.index, 1));
			}
		},
		dispose() {
			for (const { geometry, material } of parts) {
				geometry.dispose();
				material.dispose();
			}
		},
	};
}
