import { DoubleSide, Group, Mesh } from "three";
import { atlantisHouse, type Atlantis } from "../../algorithms/atlantis";
import type { Detail } from "../../algorithms/atlantis/house";
import { stuffs } from "../../algorithms/house/stuffs";
import { atFront, builtGeometry } from "../grounds/shape";
import { landmarkMaterial } from "../landmarks/three";
import { stone } from "./glsl";

/** Use the city's masonry, paving and shop signs in the lights of the host scene. */
export function createAtlantisHouse(
	plan: Atlantis,
	index: number,
	detail: Detail = 2,
) {
	const { shape, front } = atlantisHouse(plan, index, detail);
	const material = landmarkMaterial();
	const compile = material.onBeforeCompile;
	material.side = DoubleSide;
	material.customProgramCacheKey = () => "atlantis-house";
	material.onBeforeCompile = (shader, renderer) => {
		compile.call(material, shader, renderer);
		shader.fragmentShader = shader.fragmentShader
			.replace("void main() {", stone + "\nvoid main() {")
			.replace(
				"#include <alphamap_fragment>",
				`
 #include <alphamap_fragment>
 int surface_ = int(vStuff.x);
 if(surface_ == ${stuffs.indexOf("ashlar")})
   skin_ = cutStone(vGrain,vTint,vStuff.y,px_,normalize(vOut));
 else if(surface_ == ${stuffs.indexOf("paving")})
   skin_ = laidSlabs(vGrain,vTint,vStuff.y,px_);
 else if(surface_ == ${stuffs.indexOf("cloth")})
   skin_ = woven(vGrain,vTint,vStuff.y,px_);
 diffuseColor.rgb = lit_(skin_.colour) * mix(0.35,1.0,vOpen);
 `,
			);
	};
	const mesh = new Mesh(
		builtGeometry([{ shape, x: 0, y: 0, z: 0, turn: 0 }]),
		material,
	);
	mesh.castShadow = mesh.receiveShadow = true;
	const group = atFront(new Group().add(mesh), front);
	return {
		group,
		night: material.night,
		dispose() {
			group.removeFromParent();
			mesh.geometry.dispose();
			material.dispose();
		},
	};
}
