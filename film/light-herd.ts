/**
 * 光でできた馬の群れ。動力を「馬 何頭ぶん」と見せる時に使う。形と歩みは、人ごみの馬（src/crowd/steed.ts）と同じ。
 * 一歩ぶんの姿勢を先に作っておき、何十頭でも、姿勢の数だけの描画で出す。秒だけで決まり、前のコマを覚えない。
 */
import * as T from "three";
import {
	horseBones,
	horseIndex,
	horseRest,
	horseSkin,
	steed,
} from "../src/crowd/steed";
import type { Tools } from "../src/crowd/equipment";
import {
	type GaitName,
	horseAt,
	strideAt,
} from "../src/algorithms/horse/motion";

type V3 = readonly [number, number, number];
const TOTAL = 400;
const FRAMES = 20;
/** 馬具の色。光の馬には着けない。 */
const TACK = ["553726", "c3a065", "ffffff"];

function shape() {
	const at: T.Vector3[] = [];
	const held: [number, number, number][] = [];
	const index: number[] = [];
	const put = (
		v: T.Vector3,
		hold: string | readonly [string, string, number],
	) => {
		at.push(v);
		const [a, b, w] = typeof hold === "string" ? [hold, hold, 0] : hold;
		held.push([horseIndex(a), horseIndex(b), w]);
	};
	const loft: Tools["loft"] = (
		colour,
		n,
		rows,
		axis,
		_shape,
		caps = "both",
	) => {
		if (TACK.includes(colour.getHexString())) return;
		const q =
			axis &&
			new T.Quaternion().setFromUnitVectors(
				new T.Vector3(0, 1, 0),
				axis.clone().normalize(),
			);
		const base = at.length;
		for (const [k, [p, w, d, hold]] of rows.entries())
			for (let j = 0; j < n; j++) {
				const a = (2 * Math.PI * j) / n;
				const v = new T.Vector3(Math.sin(a) * w, 0, Math.cos(a) * d);
				if (q) v.applyQuaternion(q);
				put(v.add(p), hold as string | readonly [string, string, number]);
				if (!k) continue;
				const [c, e] = [
					base + (k - 1) * n + j,
					base + (k - 1) * n + ((j + 1) % n),
				];
				index.push(c, e, e + n, c, e + n, c + n);
			}
		const end = base + (rows.length - 1) * n;
		for (let j = 1; j < n - 1; j++) {
			if (caps === "both" || caps === "base")
				index.push(base, base + j + 1, base + j);
			if (caps === "both" || caps === "top")
				index.push(end, end + j, end + j + 1);
		}
	};
	horseSkin(1, new T.Color("#ffffff"), loft);
	return { at, held, index };
}
/** その歩みの、`gone` m 進んだ所の姿勢で、点を動かす。 */
function posed(
	{ at, held, index }: ReturnType<typeof shape>,
	gait: GaitName,
	gone: number,
) {
	const pose = horseAt(steed, {
		second: 0.4,
		seed: 3,
		acts: [],
		going: { gait, gone, total: TOTAL },
		rests: 0,
	});
	const world: T.Matrix4[] = [];
	const own: T.Matrix4[] = [];
	const one = new T.Vector3(1, 1, 1);
	for (const [i, { name, of }] of horseBones.entries()) {
		const rest = horseRest(name);
		const turn = pose.turns[name];
		const m = new T.Matrix4().compose(
			of
				? rest.clone().sub(horseRest(of))
				: rest.clone().add(new T.Vector3(...pose.root)),
			turn ? new T.Quaternion(...turn) : new T.Quaternion(),
			one,
		);
		if (of) m.premultiply(world[horseIndex(of)]!);
		world[i] = m;
		own[i] = m
			.clone()
			.multiply(new T.Matrix4().makeTranslation(-rest.x, -rest.y, -rest.z));
	}
	const points = new Float32Array(at.length * 3);
	const [a, b] = [new T.Vector3(), new T.Vector3()];
	for (const [i, p] of at.entries()) {
		const [j, k, w] = held[i]!;
		a.copy(p).applyMatrix4(own[j]!);
		b.copy(p).applyMatrix4(own[k]!);
		a.lerp(b, w).toArray(points, i * 3);
	}
	const made = new T.BufferGeometry();
	made.setAttribute("position", new T.BufferAttribute(points, 3));
	made.setIndex(index);
	made.computeVertexNormals();
	return made;
}
export function lightHerd(
	most: number,
	{
		gait = "trot" as GaitName,
		colour = "#f3c262",
		glow = "#d08a26",
		solid = 0.9,
	} = {},
) {
	const stride = strideAt(
		{ gait, gone: TOTAL / 2, total: TOTAL },
		steed.measures.high,
	).long;
	const body = shape();
	const stuff = new T.MeshStandardMaterial({
		color: colour,
		emissive: glow,
		emissiveIntensity: 0.75,
		roughness: 0.45,
		transparent: true,
		opacity: solid,
	});
	const frames = Array.from({ length: FRAMES }, (_, i) => {
		const it = new T.InstancedMesh(
			posed(body, gait, TOTAL / 2 + (stride * i) / FRAMES),
			stuff,
			most,
		);
		it.frustumCulled = false;
		it.count = 0;
		return it;
	});
	const object = new T.Group();
	object.add(...frames);
	const m = new T.Matrix4();
	const q = new T.Quaternion();
	const up = new T.Vector3(0, 1, 0);
	return {
		object,
		/** 一歩の長さ（m）。 */
		stride,
		/** 群れを置く。`gone` は、その馬が進んだ長さで、足の運びが決まる。+z を向くのが `yaw` 0。 */
		put(
			horses: readonly { at: V3; yaw: number; gone: number; size?: number }[],
			much = 1,
		) {
			for (const it of frames) it.count = 0;
			for (const { at, yaw, gone, size = 1 } of horses) {
				const u = (((gone / stride) % 1) + 1) % 1;
				const it = frames[Math.floor(u * FRAMES) % FRAMES]!;
				if (it.count >= most) throw new RangeError("馬が多すぎます");
				m.compose(
					new T.Vector3(...at),
					q.setFromAxisAngle(up, yaw),
					new T.Vector3(size, size, size),
				);
				it.setMatrixAt(it.count++, m);
			}
			for (const it of frames) {
				it.instanceMatrix.needsUpdate = true;
				// すける物は、奥から描く。初めて置いた所を覚えていると、描く順が前のコマで変わる。
				it.boundingSphere = null;
			}
			stuff.opacity = solid * much;
			object.visible = much > 0.01 && horses.length > 0;
		},
		dispose() {
			for (const it of frames) {
				it.geometry.dispose();
				it.dispose();
			}
			stuff.dispose();
		},
	};
}
