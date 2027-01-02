/** 崖から見下ろす平野と、海までの空撮に使う、開封の遠景用の中庭住宅。 */
import * as T from "three";
import {
	courtWidth,
	farCourt,
} from "../../src/algorithms/grounds/han-market/court";
import { Kit, stone } from "../../src/algorithms/grounds/han-market/kit";
import { skinned } from "./kit";

export function courts(
	centres: readonly (readonly [x: number, z: number])[],
	floor: (x: number, z: number) => number,
	columns: number,
	rows: number,
) {
	const group = new T.Group();
	const material = skinned({
		vertexColors: true,
		side: T.DoubleSide,
		paint: "c*=.83+.34*f3(p*1.7);",
	});
	// 玄関の間に道を通し、塀の下は石で斜面までつなぐ。
	const sets = Array.from({ length: 5 }, () => new Array<T.Matrix4>());
	for (const [town, [cx, cz]] of centres.entries()) {
		for (let row = 0; row < rows; row++)
			for (let col = 0; col < columns; col++) {
				const x = cx + (col - (columns - 1) / 2) * 18.6 + 0.8 * (row % 2);
				const z = cz + (row - (rows - 1) / 2) * 19.5;
				const style = (town + row * 3 + col * 2) % sets.length;
				sets[style]!.push(
					new T.Matrix4()
						.makeRotationY((row % 2) * Math.PI)
						.setPosition(x, floor(x, z), z),
				);
			}
	}
	for (const [style, spots] of sets.entries()) {
		if (!spots.length) continue;
		const part = farCourt(style);
		const depth = style === 4 ? 6.31 : 7;
		new Kit(part).block(
			stone,
			0,
			-0.5,
			0,
			courtWidth(style) * 2 + 0.32,
			1.06,
			depth * 2 + 0.32,
		);
		const g = new T.BufferGeometry();
		const { position, normal, tint, index } = part.shape;
		g.setIndex(index);
		g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
		g.setAttribute("normal", new T.Float32BufferAttribute(normal, 3));
		const rgb = new T.Color();
		for (let i = 0; i < tint.length; i += 3)
			rgb.fromArray(tint, i).convertSRGBToLinear().toArray(tint, i);
		g.setAttribute("color", new T.Float32BufferAttribute(tint, 3));
		const homes = new T.InstancedMesh(g, material, spots.length);
		spots.forEach((m, i) => homes.setMatrixAt(i, m));
		homes.castShadow = homes.receiveShadow = true;
		group.add(homes);
	}
	return group;
}
