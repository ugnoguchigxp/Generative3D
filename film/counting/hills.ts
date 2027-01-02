/** 庭からあふれて丘をこえ、地平線まで続く、空のかご。手前のかごから順に増える。 */
import * as T from "three";
import { basket } from "../../src/things/basket";
import { stone } from "../ancient-greece/look";
import { plain, straw, usual } from "./baskets";
import { baked, chances, clamp, released, smooth } from "./kit";

/** 地面の高さ。手前は平らな庭で、その先に低い丘が二つ重なる。 */
export function groundAt(x: number, z: number) {
	const far = -z;
	const first = 4.4 * smooth(14, 52, far) * (1 - smooth(60, 104, far));
	const second = 9.5 * smooth(92, 190, far);
	const wave =
		smooth(8, 40, far) *
		(0.9 * Math.sin(x * 0.045 + 0.7) + 0.5 * Math.sin(x * 0.021 - far * 0.03));
	return first * (1 + 0.16 * Math.sin(x * 0.03 + 1.1)) + second + wave;
}
/** かごの場所。近い順。庭では一列ずつ、遠くでは奥ゆきに合わせて並ぶ。 */
export function spots(seed = 1150, reach = 230): [number, number, number][] {
	const out: [number, number, number][] = [];
	const roll = chances(seed, 6000);
	let k = 0;
	for (let row = 0, z = -1.1; -z < reach; row++) {
		const step = 0.56 + 0.0032 * -z;
		// 見える広さより、少し外まで。
		const half = 4.8 + -z * 0.84;
		const many = Math.floor(half / step);
		for (let i = -many; i <= many; i++) {
			const [a, b] = [roll[k++ % 6000]!, roll[k++ % 6000]!];
			const x = (i + (row % 2) * 0.5) * step + (a - 0.5) * 0.09;
			out.push([x, z + (b - 0.5) * 0.09, a * Math.PI * 2]);
		}
		z -= step * 0.9;
	}
	return out;
}

export function basketHills(seed = 1150) {
	const root = new T.Group();
	const all = spots(seed);
	/** 近くは編み目まで、中ほどは輪郭だけ、遠くは粗く。 */
	const kinds = [
		{ shape: baked(basket(usual)), to: 7.5 },
		{ shape: plain(18), to: 42 },
		{ shape: plain(8), to: Infinity },
	];
	const paint = straw();
	let from = 0;
	const parts = kinds.map(({ shape, to }) => {
		const until = all.findIndex(([, z]) => -z > to);
		const own = all.slice(from, until < 0 ? undefined : until);
		const mesh = new T.InstancedMesh(shape, paint, own.length);
		const m = new T.Matrix4();
		const tint = new T.Color();
		for (const [i, [x, z, turn]] of own.entries()) {
			m.makeRotationY(turn).setPosition(x, groundAt(x, z), z);
			mesh.setMatrixAt(i, m);
			mesh.setColorAt(i, tint.setScalar(0.88 + 0.2 * (turn / 6.3)));
		}
		mesh.castShadow = to < 50;
		mesh.receiveShadow = to < 50;
		mesh.frustumCulled = false;
		root.add(mesh);
		const part = { mesh, first: from, many: own.length };
		from += own.length;
		return part;
	});
	const land = new T.PlaneGeometry(620, 420, 180, 160).rotateX(-Math.PI / 2);
	land.translate(0, 0, -170);
	const at = land.getAttribute("position");
	for (let i = 0; i < at.count; i++)
		at.setY(i, groundAt(at.getX(i), at.getZ(i)) - 0.012);
	land.computeVertexNormals();
	land.setAttribute(
		"aSeed",
		new T.BufferAttribute(new Float32Array(at.count).fill(0.3), 1),
	);
	const uv = land.getAttribute("uv");
	for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i), at.getZ(i));
	const ground = new T.Mesh(land, stone("#a58c66", 0));
	ground.receiveShadow = true;
	root.add(ground);
	return {
		root,
		many: all.length,
		/** 手前から数えて、いくつ見えるか。 */
		set(shown: number) {
			for (const { mesh, first, many } of parts)
				mesh.count = Math.round(clamp(shown - first, 0, many));
		},
		/** 手前から、その遠さまでにある、かごの数。 */
		until: (far: number) => {
			const nth = all.findIndex(([, z]) => -z > far);
			return nth < 0 ? all.length : nth;
		},
		dispose: () => released(root),
	};
}
