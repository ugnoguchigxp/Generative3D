/** Batch buildings by distance and GLB props by kind. The shadow pass uses a single coarser copy of the nearby fittings. */
import {
	BufferAttribute,
	BufferGeometry,
	InstancedMesh,
	Matrix4,
	Mesh,
	ShaderMaterial,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Furniture } from "../../algorithms/american-city";
import type { cityBlocks } from "../../algorithms/american-city/blocks";
import {
	blockVertex,
	blockFragment,
	furnitureVertex,
	furnitureFragment,
} from "../../parts/american-city/glsl";
import { cityProps } from "../../parts/american-city/load";
import { lighting, type Shared } from "../open-light";

export function blocks(
	groups: ReturnType<typeof cityBlocks>,
	uniforms: Shared,
) {
	const material = new ShaderMaterial({
		uniforms,
		vertexShader: blockVertex,
		fragmentShader: blockFragment(lighting),
	});
	const at = (near: boolean) => {
		const geometries = groups
			.filter((it) => it.near === near)
			.map(({ mesh, x, z, quarter }) => {
				const { position, normal, index, uv, extra } = mesh;
				const geometry = new BufferGeometry();
				geometry.setIndex(new BufferAttribute(index, 1));
				geometry.setAttribute("position", new BufferAttribute(position, 3));
				geometry.setAttribute("normal", new BufferAttribute(normal, 3));
				geometry.setAttribute("uv", new BufferAttribute(uv!, 2));
				geometry.setAttribute(
					"aWall",
					new BufferAttribute(extra.look!.data, 4),
				);
				geometry.setAttribute(
					"aWindow",
					new BufferAttribute(extra.window!.data, 4),
				);
				return geometry.rotateY((quarter * Math.PI) / 2).translate(x, 0, z);
			});
		const merged = mergeGeometries(geometries);
		for (const g of geometries) g.dispose();
		return new Mesh(merged, material);
	};
	return [at(true), at(false)] as const;
}
export function streetProps(props: Furniture[], uniforms: Shared) {
	const shadow = new BufferGeometry();
	const meshes: InstancedMesh<BufferGeometry, ShaderMaterial>[] = [];
	const shapes = new Set<BufferGeometry>();
	let gone = false;
	async function ready() {
		if (gone || meshes.length) return;
		const models = await cityProps();
		const casts: BufferGeometry[] = [];
		for (const name of Object.keys(models) as Furniture["name"][]) {
			const model = models[name];
			for (const g of Object.values(model)) shapes.add(g);
			if (gone) continue;
			const here = props.filter((p) => p.name === name);
			const material = new ShaderMaterial({
				uniforms,
				vertexShader: furnitureVertex,
				fragmentShader: furnitureFragment(lighting),
				defines: name === "signal" ? { TRAFFIC: 1 } : {},
			});
			const mesh = new InstancedMesh(model.near, material, here.length);
			here.forEach(({ at, turn }, i) => {
				const move = new Matrix4().makeRotationY(turn).setPosition(...at);
				mesh.setMatrixAt(i, move);
				if (Math.hypot(at[0], at[2]) < 38)
					casts.push(model.mid.clone().applyMatrix4(move));
			});
			meshes.push(mesh);
		}
		if (gone) {
			for (const g of shapes) g.dispose();
			return;
		}
		const combined = mergeGeometries(casts);
		shadow.copy(combined);
		for (const geometry of [...casts, combined]) geometry.dispose();
	}
	function dispose() {
		gone = true;
		shadow.dispose();
		for (const mesh of meshes) {
			mesh.dispose();
			mesh.material.dispose();
		}
		for (const g of shapes) g.dispose();
	}
	return { ready, meshes, shadow, dispose };
}
