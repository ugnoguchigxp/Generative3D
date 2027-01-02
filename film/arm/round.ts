/**
 * 寄りで見る手の面を割って丸める。辺を半分にし、新しい点を皮のふくらむ側へ出す。
 * 顔でする事（src/people/finer.ts）と同じ考え方で、こちらは仕立てた後の画だけに効く。
 * 割る辺を選ぶと細かい折り目が残り、輪郭線がそれを拾う。その手の辺は、残らず割る。
 */
import {
	BufferAttribute,
	type Object3D,
	SkinnedMesh,
	type TypedArray,
	Vector3,
} from "three";

const ROUNDS = 2;
type Half = [a: number, b: number];

/** 四つまでの骨に、両端の付き方の半分ずつ。 */
function held(of: BufferAttribute, hold: BufferAttribute, halves: Half[]) {
	return halves.map((ends) => {
		const much = new Map<number, number>();
		for (const v of ends)
			for (let k = 0; k < 4; k++) {
				const [bone, w] = [of.getComponent(v, k), hold.getComponent(v, k)];
				if (w) much.set(bone, (much.get(bone) ?? 0) + w);
			}
		const most = [...much].sort((p, q) => q[1] - p[1]).slice(0, 4);
		const all = most.reduce((sum, [, w]) => sum + w, 0);
		// 255段に丸めた重みの合計が1からずれると、皮は体の原点の方へ縮んで裂ける。
		const steps = most.map(([, w]) => Math.round((w / all) * 255));
		steps[0]! += 255 - steps.reduce((sum, w) => sum + w, 0);
		return most.map(([bone], k) => [bone, steps[k]! / 255] as const);
	});
}

/** 元の列の後ろに、`many` 点ぶんを足した列。 */
function longer(from: BufferAttribute, many: number) {
	const { array, itemSize, normalized } = from;
	const out = new (array.constructor as new (n: number) => TypedArray)(
		array.length + many * itemSize,
	);
	out.set(array);
	return new BufferAttribute(out, itemSize, normalized);
}

function once(mesh: SkinnedMesh, within: (v: number) => boolean) {
	const { geometry } = mesh;
	const at = geometry.getAttribute("position") as BufferAttribute;
	const index = geometry.getIndex()!;
	const spot = (v: number) => new Vector3().fromBufferAttribute(at, v);
	/** 同じ場所にある点は、絵の継ぎ目で分かれていても一つの皮。 */
	const known = new Map<string, number>();
	const skin = new Map<number, number>();
	const whole = (v: number) => {
		let own = skin.get(v);
		if (own !== undefined) return own;
		const key = [at.getX(v), at.getY(v), at.getZ(v)]
			.map((q) => Math.round(q * 1e6))
			.join();
		own = known.get(key) ?? v;
		known.set(key, own);
		skin.set(v, own);
		return own;
	};
	const faces: number[][] = [];
	const normals = new Map<number, Vector3>();
	for (let i = 0; i < index.count; i += 3) {
		const face = [0, 1, 2].map((k) => index.getX(i + k));
		faces.push(face);
		const [a, b, c] = face.map(spot) as [Vector3, Vector3, Vector3];
		const out = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
		// 細長い面に引かれないよう、その角の開きだけ効かせる。
		for (const [v, own, one, two] of [
			[face[0]!, a, b, c],
			[face[1]!, b, c, a],
			[face[2]!, c, a, b],
		] as const) {
			const wide = one.clone().sub(own).angleTo(two.clone().sub(own));
			const sum = normals.get(whole(v)) ?? new Vector3();
			normals.set(whole(v), sum.addScaledVector(out, wide));
		}
	}
	for (const it of normals.values()) it.normalize();

	const old = at.count;
	const halves: Half[] = [];
	const found = new Map<string, number>();
	/** 辺の真ん中の新しい点。割らない辺は -1。 */
	const half = (a: number, b: number) => {
		const [p, q] = a < b ? [a, b] : [b, a];
		const key = `${p},${q}`;
		const seen = found.get(key);
		if (seen !== undefined) return seen;
		const parted = within(p) && within(q);
		found.set(key, parted ? old + halves.length : -1);
		if (parted) halves.push([p, q]);
		return found.get(key)!;
	};
	const out: number[] = [];
	for (const face of faces) {
		const cuts = face.map((v, k) => half(v, face[(k + 1) % 3]!));
		const many = cuts.filter((v) => v >= 0).length;
		const corner = (k: number) => face[k % 3]!;
		const mid = (k: number) => cuts[k % 3]!;
		if (!many) out.push(...face);
		else if (many === 3) {
			out.push(corner(0), mid(0), mid(2), mid(0), corner(1), mid(1));
			out.push(mid(2), mid(1), corner(2), mid(0), mid(1), mid(2));
		} else if (many === 1) {
			const k = cuts.findIndex((v) => v >= 0);
			out.push(corner(k), mid(k), corner(k + 2));
			out.push(mid(k), corner(k + 1), corner(k + 2));
		} else {
			// 割らない辺は k から k + 1。
			const k = cuts.findIndex((v) => v < 0);
			out.push(mid(k + 1), corner(k + 2), mid(k + 2));
			out.push(corner(k), corner(k + 1), mid(k + 1));
			out.push(corner(k), mid(k + 1), mid(k + 2));
		}
	}
	if (!halves.length) return false;

	const mean = (from: BufferAttribute) => {
		const to = longer(from, halves.length);
		for (const [n, [a, b]] of halves.entries())
			for (let k = 0; k < from.itemSize; k++)
				to.setComponent(
					old + n,
					k,
					(from.getComponent(a, k) + from.getComponent(b, k)) / 2,
				);
		return to;
	};
	const { skinIndex, skinWeight, ...rest } = geometry.attributes as Record<
		string,
		BufferAttribute
	>;
	const [of, hold] = [skinIndex!, skinWeight!].map((it) =>
		longer(it, halves.length),
	) as [BufferAttribute, BufferAttribute];
	for (const [n, own] of held(skinIndex!, skinWeight!, halves).entries())
		for (let k = 0; k < 4; k++) {
			of.setComponent(old + n, k, own[k]?.[0] ?? 0);
			hold.setComponent(old + n, k, own[k]?.[1] ?? 0);
		}
	const made = Object.fromEntries(
		Object.entries(rest).map(([name, it]) => [name, mean(it)]),
	);
	for (const [n, [a, b]] of halves.entries()) {
		// どちらの端も、そのまま自分の面を伸ばせば行き過ぎる。その間で、皮はふくらむ。
		const way = spot(b).sub(spot(a));
		const [m, q] = [normals.get(whole(a))!, normals.get(whole(b))!];
		const to = spot(a)
			.add(spot(b))
			.divideScalar(2)
			.addScaledVector(q, way.dot(q) / 8)
			.addScaledVector(m, -way.dot(m) / 8);
		made.position!.setXYZ(old + n, to.x, to.y, to.z);
		const { normal } = made;
		if (normal) {
			const own = new Vector3().fromBufferAttribute(normal, old + n);
			own.normalize();
			normal.setXYZ(old + n, own.x, own.y, own.z);
		}
	}
	// ほかの部品と分け合う列には触らず、この絵だけの物に替える。
	const next = geometry.clone();
	for (const [name, it] of Object.entries({
		...made,
		skinIndex: of,
		skinWeight: hold,
	}))
		next.setAttribute(name, it);
	for (const [name, list] of Object.entries(geometry.morphAttributes))
		next.morphAttributes[name as "position"] = (list as BufferAttribute[]).map(
			mean,
		);
	next.setIndex(new BufferAttribute(new Uint32Array(out), 1));
	mesh.geometry = next;
	geometry.dispose();
	return true;
}

/** その骨に半分より多く付いている皮と布を、寄りで角が見えないところまで丸める。 */
export function rounded(root: Object3D, bones: RegExp) {
	root.traverse((it) => {
		if (!(it instanceof SkinnedMesh)) return;
		const own = new Set(
			it.skeleton.bones.flatMap(({ name }, j) => (bones.test(name) ? [j] : [])),
		);
		const within = (v: number) => {
			const { skinIndex, skinWeight } = it.geometry.attributes;
			let sum = 0;
			for (let k = 0; k < 4; k++)
				if (own.has(skinIndex!.getComponent(v, k)))
					sum += skinWeight!.getComponent(v, k);
			return sum > 0.5;
		};
		for (let n = 0; n < ROUNDS; n++) if (!once(it, within)) break;
	});
}
