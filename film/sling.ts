/**
 * けがをした腕をつる布。首の両わきから下り、前腕の下を回る。体と袖の太さは、`fit` で一度だけ測る。後は、関節の場所
 * から毎コマ形が決まる。長さは m。
 */
import * as T from "three";
import { clamp, mix } from "./ease";

type Side = "left" | "right";
/** 体の側の座標。原点は首の関節、x は本人の左、y は上、z は前。 */
type Frame = { to: T.Matrix4; back: T.Matrix4 };

/** 布の目。横は、ひじから手首へ。 */
const WIDE = 14;
/** たて：首の後ろ、首から腕まで、腕の下を回る分。 */
const [NAPE, FALL, ROUND] = [3, 14, 12] as const;
const ROWS = 2 * (NAPE + FALL) + ROUND;
/** 体の表面を測る升目の大きさと、広さ。 */
const CELL = 0.012;
const HALF = 0.36;
/** 布と、体・袖との間。前の布は、後ろの布の上に来る。 */
const [OFF, OVER] = [0.01, 0.009] as const;
/** 肩の上として測る、首の関節から下への深さ。 */
const LOW = 0.12;
/** 首の横を通る所と、首の後ろへ回る所：外へ、前へ。 */
const BESIDE = { out: 0.088, ahead: 0.005 };
const BEHIND = { out: 0.035, ahead: -0.085 };
/** 首の横での布の幅。 */
const STRAP = 0.05;
/** 前腕のどこからどこまでを包むか。ひじは越える。 */
const [FROM, TO] = [-0.12, 0.97] as const;
/** 腕を回り始める角と、回り終える角。0が前、90が下。 */
const [STARTS, ENDS] = [-25, 215] as const;

/** 高さか前後の、升目ごとのいちばん外。 */
class Surface {
	private readonly many = Math.ceil((2 * HALF) / CELL);
	private readonly most = new Float32Array(this.many ** 2).fill(-Infinity);
	private cell = (at: number) => (at + HALF) / CELL;
	/** 三角形を1枚。a と b で升目を選び、c のいちばん大きい値を残す。 */
	add(corners: readonly (readonly [number, number, number])[]) {
		const [p, q, r] = corners.map(([a, b, c]) => [
			this.cell(a),
			this.cell(b),
			c,
		]) as [number[], number[], number[]];
		const area =
			(q[0]! - p[0]!) * (r[1]! - p[1]!) - (r[0]! - p[0]!) * (q[1]! - p[1]!);
		if (Math.abs(area) < 1e-9) return;
		const ends = (k: number) => [
			Math.max(0, Math.ceil(Math.min(p[k]!, q[k]!, r[k]!) - 0.5)),
			Math.min(this.many - 1, Math.floor(Math.max(p[k]!, q[k]!, r[k]!) + 0.5)),
		];
		const [[i0, i1], [j0, j1]] = [ends(0), ends(1)] as [number[], number[]];
		for (let j = j0!; j <= j1!; j++)
			for (let i = i0!; i <= i1!; i++) {
				const u =
					((i - p[0]!) * (r[1]! - p[1]!) - (r[0]! - p[0]!) * (j - p[1]!)) /
					area;
				const v =
					((q[0]! - p[0]!) * (j - p[1]!) - (i - p[0]!) * (q[1]! - p[1]!)) /
					area;
				if (u < -0.05 || v < -0.05 || u + v > 1.05) continue;
				const c = p[2]! + u * (q[2]! - p[2]!) + v * (r[2]! - p[2]!);
				const at = j * this.many + i;
				if (c > this.most[at]!) this.most[at] = c;
			}
	}
	/**
	 * 布が渡れる面にする。`least` より低い所（襟の中の裏地など）は無い物とし、何も無い升目を隣の平均で外へ外へと
	 * 埋め、ボタンや合わせの段は、周りの高い方に合わせる。
	 */
	bridged(least = -Infinity) {
		const { many, most } = this;
		for (const [k, own] of most.entries()) if (own < least) most[k] = -Infinity;
		for (let left = true; left;) {
			left = false;
			const found: [number, number][] = [];
			for (const [k, own] of most.entries()) {
				if (own !== -Infinity) continue;
				const near = [
					k % many > 0 ? most[k - 1]! : -Infinity,
					k % many < many - 1 ? most[k + 1]! : -Infinity,
					most[k - many] ?? -Infinity,
					most[k + many] ?? -Infinity,
				].filter((it) => it !== -Infinity);
				if (near.length)
					found.push([k, near.reduce((a, b) => a + b) / near.length]);
			}
			for (const [k, value] of found) most[k] = value;
			left = found.length > 0;
		}
		const was = most.slice();
		for (const k of most.keys())
			for (const near of [
				-1,
				1,
				-many,
				many,
				-many - 1,
				1 - many,
				many - 1,
				many + 1,
			])
				most[k] = Math.max(most[k]!, was[k + near] ?? -Infinity);
		return this;
	}
	at(a: number, b: number): number {
		const [x, y] = [a, b].map((it) =>
			clamp(this.cell(it), 0, this.many - 1.001),
		) as [number, number];
		const [i, j] = [Math.floor(x), Math.floor(y)];
		const own = (di: number, dj: number) =>
			this.most[(j + dj) * this.many + i + di]!;
		return mix(
			mix(own(0, 0), own(1, 0), x - i),
			mix(own(0, 1), own(1, 1), x - i),
			y - j,
		);
	}
}

const joint = (person: T.Object3D, name: string) => {
	const it = person.getObjectByName(name);
	if (!it) throw new Error(`関節がありません ${name}`);
	return it.getWorldPosition(new T.Vector3());
};
function frameOf(person: T.Object3D): Frame {
	const up = new T.Vector3(0, 1, 0);
	const left = joint(person, "left_arm").sub(joint(person, "right_arm"));
	left.setY(0).normalize();
	const back = new T.Matrix4()
		.makeBasis(left, up, left.clone().cross(up))
		.setPosition(joint(person, "neck"));
	return { back, to: back.clone().invert() };
}

/** 測った物：胸と腹の前、肩の上、前腕の太さ（ひじから手首まで）。 */
type Measured = { front: Surface; top: Surface; thick: number[] };
const BINS = 10;

function measured(person: T.Object3D, side: Side): Measured {
	const { to } = frameOf(person);
	const [front, top] = [new Surface(), new Surface()];
	const thick = Array.from({ length: BINS }, () => 0);
	const [elbow, hand] = ["elbow", "hand"].map((it) =>
		joint(person, `${side}_${it}`).applyMatrix4(to),
	) as [T.Vector3, T.Vector3];
	const along = hand.clone().sub(elbow);
	const long = along.length();
	along.divideScalar(long);
	person.traverseVisible((mesh) => {
		if (!(mesh instanceof T.SkinnedMesh)) return;
		const { skinIndex, skinWeight, position } = mesh.geometry.attributes;
		if (!skinIndex || !skinWeight || !position) return;
		const names = mesh.skeleton.bones.map((it: T.Bone) => it.name);
		const kinds = names.map((name: string) =>
			/^(hips|spine_\d|left_shoulder|right_shoulder)$/.test(name)
				? "trunk"
				: name.startsWith(`${side}_forearm`) || name === `${side}_elbow`
					? "arm"
					: "",
		);
		const place = to.clone().multiply(mesh.matrixWorld);
		const spots: T.Vector3[] = [];
		const kind: string[] = [];
		for (let v = 0; v < position.count; v++) {
			let most = 0;
			for (let k = 1; k < 4; k++)
				if (skinWeight.getComponent(v, k) > skinWeight.getComponent(v, most))
					most = k;
			kind.push(kinds[skinIndex.getComponent(v, most)] ?? "");
			const spot = new T.Vector3();
			if (kind[v]) mesh.getVertexPosition(v, spot).applyMatrix4(place);
			spots.push(spot);
			if (kind[v] !== "arm") continue;
			const off = spot.clone().sub(elbow);
			const far = off.dot(along);
			const bin = Math.floor((far / long) * BINS);
			if (bin >= 0 && bin < BINS)
				thick[bin] = Math.max(
					thick[bin]!,
					off.addScaledVector(along, -far).length(),
				);
		}
		const index = mesh.geometry.index;
		const many = index?.count ?? position.count;
		for (let i = 0; i + 2 < many; i += 3) {
			const own = [0, 1, 2].map((k) => index?.getX(i + k) ?? i + k);
			if (own.some((v) => kind[v] !== "trunk")) continue;
			const three = own.map((v) => spots[v]!);
			front.add(three.map(({ x, y, z }) => [x, y + HALF * 0.6, z] as const));
			top.add(three.map(({ x, y, z }) => [x, z, y] as const));
		}
	});
	return { front: front.bridged(), top: top.bridged(-LOW), thick };
}

/** `side` の腕をつる布。人の座標ではなく、舞台の座標にいる。 */
export function sling(material: T.Material, side: Side = "right") {
	const count = (ROWS + 1) * (WIDE + 1);
	const shape = new T.BufferGeometry();
	const position = new T.BufferAttribute(new Float32Array(count * 3), 3);
	shape.setAttribute("position", position);
	const index: number[] = [];
	for (let j = 0; j < ROWS; j++)
		for (let i = 0; i < WIDE; i++) {
			const a = j * (WIDE + 1) + i;
			const b = a + WIDE + 1;
			index.push(a, b, a + 1, a + 1, b, b + 1);
		}
	shape.setIndex(index);
	const object = new T.Mesh(shape, material);
	object.frustumCulled = false;
	object.castShadow = object.receiveShadow = true;
	/** けがの側が本人の左なら1。 */
	const g = side === "left" ? 1 : -1;
	let body: Measured | undefined;
	return {
		object,
		/** 今の姿勢で、体と袖を測る。始めに一度だけ呼ぶ。 */
		fit(person: T.Object3D) {
			person.updateMatrixWorld(true);
			body = measured(person, side);
		},
		/** 今の姿勢に、布を掛ける。 */
		wrap(person: T.Object3D) {
			if (!body) throw new Error("先に fit で体を測ってください。");
			const { front, top, thick } = body;
			const { to, back } = frameOf(person);
			const [elbow, hand] = ["elbow", "hand"].map((it) =>
				joint(person, `${side}_${it}`).applyMatrix4(to),
			) as [T.Vector3, T.Vector3];
			const along = hand.clone().sub(elbow).normalize();
			const ahead = new T.Vector3(0, 0, 1);
			ahead.addScaledVector(along, -ahead.dot(along)).normalize();
			const down = along.clone().cross(ahead);
			if (down.y > 0) down.negate();
			/** 体より前。 */
			const before = (x: number, y: number) => front.at(x, y + HALF * 0.6);
			const round = (u: number, degrees: number) => {
				const part = mix(FROM, TO, u);
				const bin = clamp(part * BINS - 0.5, 0, BINS - 1.001);
				const k = Math.floor(bin);
				const wide = mix(thick[k]!, thick[k + 1]!, bin - k) + OFF;
				const a = (degrees * Math.PI) / 180;
				const it = elbow
					.clone()
					.lerp(hand, part)
					.addScaledVector(ahead, wide * Math.cos(a))
					.addScaledVector(down, wide * Math.sin(a));
				it.z = Math.max(it.z, before(it.x, it.y) + OFF / 2);
				return it;
			};
			/** 首のわきから腕まで。`s` は布が通る首の側、`more` は体からの間。 */
			const fall = (u: number, s: number, end: T.Vector3, more: number) => {
				const over = (out: number, z: number) => {
					// (ひじの側の端が、首から遠い。)
					const x = s * out + g * STRAP * (0.5 - u);
					return new T.Vector3(x, top.at(x, z) + more, z);
				};
				const [nape, neck] = [
					over(BEHIND.out, BEHIND.ahead),
					over(BESIDE.out, BESIDE.ahead),
				];
				const line: T.Vector3[] = [];
				for (let j = 0; j < NAPE; j++) {
					const it = nape.clone().lerp(neck, j / NAPE);
					it.y = Math.max(it.y, top.at(it.x, it.z) + more);
					line.push(it);
				}
				const least: number[] = [];
				for (let j = 0; j <= FALL; j++) {
					const it = neck.clone().lerp(end, j / FALL);
					least.push(before(it.x, it.y) + more);
					if (j > 0 && j < FALL) it.z = Math.max(it.z, least[j]!);
					line.push(it);
				}
				// (張った布：体に当たる所のほかは、まっすぐに近い。)
				for (let k = 0; k < 24; k++)
					for (let j = 1; j < FALL; j++) {
						const [a, b, c] = [-1, 0, 1].map((n) => line[NAPE + j + n]!) as [
							T.Vector3,
							T.Vector3,
							T.Vector3,
						];
						b.z = Math.max(least[j]!, (a.z + c.z) / 2);
					}
				return line;
			};
			for (let i = 0; i <= WIDE; i++) {
				const u = i / WIDE;
				const [starts, ends] = [round(u, STARTS), round(u, ENDS)];
				const rows = [
					...fall(u, g, starts, OFF + OVER),
					...Array.from({ length: ROUND - 1 }, (_, k) =>
						round(u, mix(STARTS, ENDS, (k + 1) / ROUND)),
					),
					...fall(u, -g, ends, OFF).reverse(),
				];
				for (const [j, it] of rows.entries()) {
					// (布のしわ。首と腕の下では、張って消える。)
					const part = j / ROWS;
					const loose = Math.sin(Math.PI * clamp(part / 0.42)) ** 2;
					it.z += 0.004 * loose * (1 + Math.sin(u * 15 + part * 9));
					it.applyMatrix4(back);
					position.setXYZ(j * (WIDE + 1) + i, it.x, it.y, it.z);
				}
			}
			position.needsUpdate = true;
			shape.computeVertexNormals();
		},
		dispose() {
			shape.dispose();
			material.dispose();
		},
	};
}
