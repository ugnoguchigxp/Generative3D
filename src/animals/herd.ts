/**
 * 遠くや群れで出す動物を軽く動かす。./actor の動物は、毛まで毎コマ CPU で曲げるので、何頭もならべると
 * 毎秒24コマに届かない。ここでは同じ形と毛を、骨だけ送って GPU で曲げる。
 * 腹や首のしわの調整（settleSkin）、まばたき、目の動きは無い。顔に寄る画には ./actor をそのまま使う。
 */
import * as T from "three";
import type { MotionFrame } from "./motion";
import { applyAffineLBS, rotateBoneChain } from "./rig";
import type { FilmAnimal } from "./actor";

/** 骨の行列は、外から書きこむ。 */
class Rig extends T.Skeleton {
	override update() {
		if (this.boneTexture) this.boneTexture.needsUpdate = true;
	}
}
export function onGpu({ animal, object }: FilmAnimal) {
	const many = animal.rest.head.length / 3;
	const rig = new Rig(
		Array.from({ length: many }, () => new T.Bone()),
		Array.from({ length: many }, () => new T.Matrix4()),
	);
	rig.computeBoneTexture();
	// ./actor がならべた順。体、その輪郭、あとは部品ごとに、本体と、あれば輪郭。
	const parts = [
		animal,
		animal,
		...animal.pieces.flatMap((it) =>
			!it.thin && (it.outlineScale ?? 0.78) > 0 ? [it, it] : [it],
		),
	];
	const root = new T.Group();
	root.name = object.name;
	for (const [i, own] of [...object.children].entries()) {
		const { at, normal, of, hold } = parts[i]!;
		if (!(own instanceof T.Mesh)) throw new Error("動物の形の順が違います");
		const shape = own.geometry as T.BufferGeometry;
		const count = shape.getAttribute("position").count;
		if (count * 3 !== at.length) throw new Error("動物の点の数が違います");
		const weight = Float32Array.from(hold, (v) => v / 255);
		for (let v = 0; v < count; v++) {
			const all = [0, 1, 2, 3].reduce((sum, k) => sum + weight[v * 4 + k]!, 0);
			for (let k = 0; k < 4; k++) weight[v * 4 + k]! /= all || 1;
		}
		shape.setAttribute("skinIndex", new T.BufferAttribute(of, 4));
		shape.setAttribute("skinWeight", new T.BufferAttribute(weight, 4));
		// 輪郭の点は、もう外へふくらませてあるので、そのまま骨に付ける。
		if (parts[i - 1] !== parts[i]) {
			shape.setAttribute("position", new T.BufferAttribute(at, 3));
			shape.setAttribute("normal", new T.BufferAttribute(normal, 3));
		}
		const it = new T.SkinnedMesh(shape, own.material);
		it.bindMode = T.DetachedBindMode;
		it.bind(rig, new T.Matrix4());
		it.castShadow = own.castShadow;
		it.receiveShadow = own.receiveShadow;
		it.frustumCulled = false;
		root.add(it);
	}
	const posed = new Float32Array(animal.at.length);
	return {
		object: root,
		/** 足が `ground` の高さに着くように立たせる。 */
		poseAt(
			{ rotations, rootOffsetY }: MotionFrame,
			[x, ground, z]: readonly [number, number, number],
			yaw: number,
		) {
			const { matrices } = rotateBoneChain(animal.rest, rotations);
			for (let j = 0; j < many; j++)
				for (let row = 0; row < 3; row++)
					for (let k = 0; k < 4; k++)
						rig.boneMatrices![j * 16 + k * 4 + row] =
							matrices[j * 12 + row * 4 + k]!;
			for (let j = 0; j < many; j++) rig.boneMatrices![j * 16 + 15] = 1;
			applyAffineLBS(animal.at, animal.of, animal.hold, matrices, posed);
			let low = Infinity;
			for (let v = 1; v < posed.length; v += 3) low = Math.min(low, posed[v]!);
			root.position.set(x, ground + Math.max(rootOffsetY, -low), z);
			root.rotation.y = yaw;
		},
	};
}
