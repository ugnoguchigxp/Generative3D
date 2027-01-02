/**
 * 戸からあふれ出す、空のかごのなだれ。作るときに一度だけ終わりまで計算して覚え、あとはどの秒でも直接描ける。
 * かごは、同じ大きさの玉を輪に七つつないだ、形の変わらない物として動かす。
 */
import * as T from "three";
import { basket } from "../../src/things/basket";
import { straw, usual } from "./baskets";
import { leaf } from "./doors";
import { baked, chances, released } from "./kit";

/** 玉の半径と、輪の半径。合わせて、かごの差し渡しと高さになる。 */
const BALL = usual.side / 2;
const RING = usual.wide / 2 - BALL;
/** 一つのかごを作る玉。まんなかに一つ、まわりに六つ。輪の面での場所を x、z の順に。 */
const LOCAL = Float64Array.from([
	0,
	0,
	...Array.from({ length: 6 }, (_, k) => [
		RING * Math.cos((k * Math.PI) / 3),
		RING * Math.sin((k * Math.PI) / 3),
	]).flat(),
]);
const EACH = LOCAL.length / 2;
const [STEP, KEEP] = [1 / 90, 3];
/** これより遅ければ、止まりかけている。1秒に何メートルか。 */
const SLOW = 0.09;
/** 開いた戸の板の、厚みの半分。 */
const HALF = 0.03;
const G = 9.8;

export type SpillLook = {
	many?: number;
	seed?: number;
	/** 計算する秒数。 */
	long?: number;
	/** 戸口の広さ。まんなかが x = 0、壁の手前の面が z = 0。 */
	mouth?: { wide: number; high: number };
};
export type Spilt = {
	many: number;
	long: number;
	/** 1秒に30こ、かごごとに、場所と向き（x y z、qx qy qz qw）。 */
	frames: Float32Array;
	/** 最後の一つが止まる秒と、その番号。 */
	stops: { at: number; nth: number };
	/** `long` 秒のうちに、全部が止まったか。止まらなければ、`stops` は計算の終わりを指す。 */
	rests: boolean;
};
/** なだれを終わりまで計算する。`t = 0` で戸が開く。 */
export function spilt({
	many = 360,
	seed = 1000,
	long = 9,
	mouth = { wide: 0.9, high: 1.98 },
}: SpillLook = {}): Spilt {
	const roll = chances(seed, many * 6);
	const n = many * EACH;
	const [at, was] = [new Float64Array(n * 3), new Float64Array(n * 3)];
	const middle = new Float64Array(many * 3);
	/** かごごとの、輪の面の x の向きと z の向き。 */
	const axes = new Float64Array(many * 6);
	/** 0 は奥で待つ列、1 は動く、2 は止まった。 */
	const state = new Uint8Array(many);
	const calm = new Float32Array(many);
	const [X, Y, Z] = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
	const [m, q] = [new T.Matrix4(), new T.Quaternion()];
	const [alongX, alongZ] = [
		leaf.to[0] - leaf.from[0],
		leaf.to[1] - leaf.from[1],
	];
	const across = Math.max(1, Math.floor(mouth.wide / (usual.wide + 0.004)));
	const up = Math.max(1, Math.floor(mouth.high / (usual.side + 0.003)));
	const place = (i: number) => {
		const [o, w] = [i * 3, i * 6];
		for (let k = 0; k < EACH; k++) {
			const j = (i * EACH + k) * 3;
			const x = LOCAL[k * 2]!;
			const z = LOCAL[k * 2 + 1]!;
			for (let c = 0; c < 3; c++)
				at[j + c] = middle[o + c]! + axes[w + c]! * x + axes[w + 3 + c]! * z;
		}
	};
	for (let i = 0; i < many; i++) {
		// 奥まで、すきまなく積んである。
		const layer = Math.floor(i / (across * up));
		const rest = i % (across * up);
		const [col, row] = [rest % across, Math.floor(rest / across)];
		middle[i * 3] =
			(col - (across - 1) / 2) * (mouth.wide / across) +
			(roll[i * 6]! - 0.5) * 0.03;
		middle[i * 3 + 1] = BALL + 0.004 + row * (usual.side + 0.003);
		middle[i * 3 + 2] =
			-0.22 - layer * (usual.wide + 0.005) - 0.05 * roll[i * 6 + 1]!;
		m.makeRotationFromEuler(
			new T.Euler(
				(roll[i * 6 + 2]! - 0.5) * 0.1,
				roll[i * 6 + 3]! * Math.PI * 2,
				(roll[i * 6 + 4]! - 0.5) * 0.1,
			),
		);
		m.extractBasis(X, Y, Z);
		X.toArray(axes, i * 6);
		Z.toArray(axes, i * 6 + 3);
		place(i);
	}
	was.set(at);
	/** 少し前の場所。動いているかどうかは、これと比べる。 */
	const before = Float64Array.from(at);

	const shots = Math.round(long / STEP / KEEP) + 1;
	const frames = new Float32Array(shots * many * 7);
	const store = (shot: number) => {
		for (let i = 0; i < many; i++) {
			const j = (shot * many + i) * 7;
			for (let k = 0; k < 3; k++) frames[j + k] = middle[i * 3 + k]!;
			X.fromArray(axes, i * 6);
			Z.fromArray(axes, i * 6 + 3);
			m.makeBasis(X, Y.crossVectors(Z, X), Z);
			q.setFromRotationMatrix(m).toArray(frames, j + 3);
		}
	};
	store(0);
	const cell = BALL * 2;
	/** 近い玉を探す表。同じ欄に別の所の玉が混ざっても、遠さを測るので害は無い。 */
	const SLOTS = 1 << 14;
	const heads = new Int32Array(SLOTS);
	const next = new Int32Array(n);
	const slotOf = (x: number, y: number, z: number) =>
		(Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) &
		(SLOTS - 1);
	const cells = new Int32Array(n * 3);
	const CLOSE = cell * 1.15;
	const pairs = new Int32Array(n * 40);
	const stops = { at: 0, nth: 0 };
	const steps = (shots - 1) * KEEP;
	for (let s = 1; s <= steps; s++) {
		const t = s * STEP;
		// 終わりに近づくほど、よくすれて、ふるえ続ける物が残らない。
		const rub = 0.09 + 0.16 * Math.max(0, Math.min(1, (t - 3.6) / 2));
		// 列は、始めに勢いよく、だんだんゆっくり、前へ押し出される。
		const push =
			Math.min(1, t / 0.18) * (0.75 + 1.7 * Math.exp(-t * 0.9)) * STEP;
		for (let i = 0; i < many; i++) {
			if (state[i] === 2) continue;
			if (state[i] === 0) {
				middle[i * 3 + 2]! += push;
				place(i);
				if (middle[i * 3 + 2]! > -0.02) {
					state[i] = 1;
					// 出る所で、上の物ほど前へ、ばらばらに飛び出す。
					const j = i * 6;
					const high = middle[i * 3 + 1]! / mouth.high;
					const fast = push / STEP + 0.5 + 1.1 * high * roll[j + 5]!;
					for (let k = 0; k < EACH; k++) {
						const a = (i * EACH + k) * 3;
						const spin = (at[a + 1]! - middle[i * 3 + 1]!) * 2;
						was[a] = at[a]! - (roll[j]! - 0.5) * 1.5 * STEP;
						was[a + 1] =
							at[a + 1]! -
							((roll[j + 1]! - 0.6) * 0.7 +
								(at[a + 2]! - middle[i * 3 + 2]!) * (roll[j + 2]! - 0.7) * 7) *
								STEP;
						was[a + 2] = at[a + 2]! - (fast + spin) * STEP;
					}
				} else
					for (let a = i * EACH * 3; a < (i + 1) * EACH * 3; a++)
						was[a] = at[a]!;
				continue;
			}
			for (let a = i * EACH * 3; a < (i + 1) * EACH * 3; a += 3) {
				for (let k = 0; k < 3; k++) {
					const old = at[a + k]!;
					at[a + k] = old + (old - was[a + k]!) * 0.9985;
					was[a + k] = old;
				}
				at[a + 1]! -= G * STEP * STEP;
			}
		}
		// 近い玉を探す。
		heads.fill(-1);
		for (let a = 0; a < n; a++) {
			const j = a * 3;
			for (let k = 0; k < 3; k++) cells[j + k] = Math.floor(at[j + k]! / cell);
			const slot = slotOf(cells[j]!, cells[j + 1]!, cells[j + 2]!);
			next[a] = heads[slot]!;
			heads[slot] = a;
		}
		// 触れているかもしれない組は、ここで一度だけ集める。
		let found = 0;
		for (let a = 0; a < n; a++) {
			const i = (a / EACH) | 0;
			if (state[i] !== 1) continue;
			const j = a * 3;
			for (let near = 0; near < 27; near++) {
				const x = cells[j]! + (near % 3) - 1;
				const y = cells[j + 1]! + (((near / 3) | 0) % 3) - 1;
				const z = cells[j + 2]! + ((near / 9) | 0) - 1;
				for (let b = heads[slotOf(x, y, z)]!; b >= 0; b = next[b]!) {
					const o = (b / EACH) | 0;
					if (o === i || (state[o] === 1 && b < a)) continue;
					const l = b * 3;
					if (cells[l] !== x || cells[l + 1] !== y || cells[l + 2] !== z)
						continue;
					const dx = at[j]! - at[l]!;
					const dy = at[j + 1]! - at[l + 1]!;
					const dz = at[j + 2]! - at[l + 2]!;
					if (dx * dx + dy * dy + dz * dz > CLOSE * CLOSE) continue;
					if (found < pairs.length / 2) {
						pairs[found * 2] = a;
						pairs[found * 2 + 1] = b;
						found++;
					}
				}
			}
		}
		for (let pass = 0; pass < 2; pass++) {
			for (let p = 0; p < found; p++) {
				const j = pairs[p * 2]! * 3;
				const l = pairs[p * 2 + 1]! * 3;
				const o = (pairs[p * 2 + 1]! / EACH) | 0;
				const dx = at[j]! - at[l]!;
				const dy = at[j + 1]! - at[l + 1]!;
				const dz = at[j + 2]! - at[l + 2]!;
				const square = dx * dx + dy * dy + dz * dz;
				if (square >= cell * cell || square < 1e-12) continue;
				const far = Math.sqrt(square);
				const deep = cell - far;
				const both = state[o] === 1;
				const by = (deep * (both ? 0.45 : 0.9)) / far;
				at[j]! += dx * by;
				at[j + 1]! += dy * by;
				at[j + 2]! += dz * by;
				if (both) {
					at[l]! -= dx * by;
					at[l + 1]! -= dy * by;
					at[l + 2]! -= dz * by;
				} else if (state[o] === 2 && deep > 0.012) {
					// 強く当たられたら、また動く。
					state[o] = 1;
					calm[o] = 0;
				}
				// すれ合って、止まろうとする。
				for (let k = 0; k < 3; k++) {
					const other = both ? at[l + k]! - was[l + k]! : 0;
					const drag = (at[j + k]! - was[j + k]! - other) * rub;
					was[j + k]! += drag;
					if (both) was[l + k]! -= drag;
				}
			}
			for (let a = 0; a < n; a++) {
				if (state[(a / EACH) | 0] !== 1) continue;
				const j = a * 3;
				// 床と、戸の両側の壁。
				if (at[j + 1]! < BALL) {
					at[j + 1] = BALL;
					const fall = at[j + 1]! - was[j + 1]!;
					if (fall < 0) was[j + 1] = at[j + 1]! + fall * 0.22;
					for (const k of [0, 2])
						was[j + k]! += (at[j + k]! - was[j + k]!) * 0.055;
				}
				// 手前へ開いた戸の板。
				if (at[j + 1]! < leaf.high) {
					const t = Math.max(
						0,
						Math.min(
							1,
							((at[j]! - leaf.from[0]) * alongX +
								(at[j + 2]! - leaf.from[1]) * alongZ) /
								(alongX * alongX + alongZ * alongZ),
						),
					);
					const dx = at[j]! - leaf.from[0] - alongX * t;
					const dz = at[j + 2]! - leaf.from[1] - alongZ * t;
					const far = Math.hypot(dx, dz);
					if (far < BALL + HALF && far > 1e-6) {
						at[j]! += dx * ((BALL + HALF) / far - 1);
						at[j + 2]! += dz * ((BALL + HALF) / far - 1);
					}
				}
				const inDoor =
					Math.abs(at[j]!) < mouth.wide / 2 && at[j + 1]! < mouth.high;
				if (!inDoor && at[j + 2]! < BALL && at[j + 2]! > -0.4) at[j + 2] = BALL;
				else if (at[j + 2]! < 0) {
					const side = mouth.wide / 2 - BALL * 0.6;
					at[j] = Math.max(-side, Math.min(side, at[j]!));
				}
			}
			// 玉の輪を、元の形にもどす。
			for (let i = 0; i < many; i++) {
				if (state[i] !== 1) continue;
				held(i);
			}
		}
		if (s % KEEP) continue;
		store(s / KEEP);
		for (let i = 0; i < many; i++) {
			const [a, b] = [i * EACH * 3, (i + 1) * EACH * 3];
			let far = 0;
			for (let j = a; j < b; j++) {
				far = Math.max(far, Math.abs(at[j]! - before[j]!));
				before[j] = at[j]!;
			}
			if (state[i] !== 1) continue;
			const moves = far > SLOW * KEEP * STEP;
			calm[i] = moves ? 0 : calm[i]! + KEEP * STEP;
			if (moves) Object.assign(stops, { at: t, nth: i });
			if (calm[i]! > 0.2) {
				state[i] = 2;
				for (let j = a; j < b; j++) was[j] = at[j]!;
			}
		}
	}
	return { many, long, frames, stops, rests: state.every((it) => it === 2) };

	/** 今の玉の並びに、いちばんよく合う場所と向き。輪の面の二つの向きを、玉から直接とる。 */
	function held(i: number) {
		const o = i * EACH * 3;
		for (let c = 0; c < 3; c++) {
			let [sum, alongX, alongZ] = [0, 0, 0];
			for (let k = 0; k < EACH; k++) {
				const v = at[o + k * 3 + c]!;
				sum += v;
				alongX += LOCAL[k * 2]! * v;
				alongZ += LOCAL[k * 2 + 1]! * v;
			}
			middle[i * 3 + c] = sum / EACH;
			// （玉はまんなかの両側に同じだけあるので、まんなかを引かなくてよい。）
			X.setComponent(c, alongX);
			Z.setComponent(c, alongZ);
		}
		X.normalize();
		Z.normalize();
		// 二つの向きを、同じだけずつ直して、直角にする。
		Y.addVectors(X, Z).normalize();
		X.sub(Z).normalize();
		Z.subVectors(Y, X).multiplyScalar(Math.SQRT1_2);
		X.add(Y).multiplyScalar(Math.SQRT1_2);
		X.toArray(axes, i * 6);
		Z.toArray(axes, i * 6 + 3);
		place(i);
	}
}

/** なだれの絵。`root` の原点は、戸口の床のまんなか。 */
export function spill(look: SpillLook = {}, motion = spilt(look)) {
	const { many, long, frames, stops, rests } = motion;
	const root = new T.Group();
	const shape = baked(basket(usual)).translate(0, -usual.side / 2, 0);
	const mesh = new T.InstancedMesh(shape, straw(), many);
	mesh.castShadow = mesh.receiveShadow = true;
	mesh.frustumCulled = false;
	root.add(mesh);
	const [m, one] = [new T.Matrix4(), new T.Vector3(1, 1, 1)];
	const [p, r] = [new T.Vector3(), new T.Vector3()];
	const [a, b] = [new T.Quaternion(), new T.Quaternion()];
	const tint = chances((look.seed ?? 1000) + 5, many);
	const colour = new T.Color();
	for (const [i, by] of tint.entries())
		mesh.setColorAt(i, colour.setScalar(0.88 + 0.2 * by));
	const last = frames.length / (many * 7) - 1;
	const set = (t: number) => {
		const far = Math.max(0, Math.min(last, t / (STEP * KEEP)));
		const from = Math.max(0, Math.min(last - 1, Math.floor(far)));
		const part = far - from;
		for (let i = 0; i < many; i++) {
			const [j, k] = [(from * many + i) * 7, ((from + 1) * many + i) * 7];
			p.fromArray(frames, j).lerp(r.fromArray(frames, k), part);
			a.fromArray(frames, j + 3).slerp(b.fromArray(frames, k + 3), part);
			mesh.setMatrixAt(i, m.compose(p, a, one));
		}
		mesh.instanceMatrix.needsUpdate = true;
	};
	set(0);
	return {
		root,
		set,
		many,
		long,
		stops,
		rests,
		dispose: () => released(root),
	};
}
