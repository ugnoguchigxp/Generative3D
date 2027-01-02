/** 出る人たちを動かす。秒と指示だけから、姿勢、目線、顔、手の届く所が決まる。役と声の行は、作品が渡す。 */
import * as T from "three";
import type { Gesture, Mood, PersonNow, Spot } from "../src/play";
import { speechAt } from "../src/play/speech";
import { stepAt, walked } from "../src/play/ways";
import { cast } from "./cast";
import { clamp, ease } from "./ease";
import { type Reach, reach } from "./reach";
import type { Page, writer } from "./writing";

type V3 = readonly [number, number, number];
type Asked = Parameters<Awaited<ReturnType<typeof cast>>>[0];
/** 声の行。だれが、何秒から何秒まで話すか。 */
type Beat = {
	who?: string;
	from: number;
	to: number;
	levels?: string;
	shapes?: string;
};
/** 秒は、どれも、そのカットの始まりから。 */
export type Act = {
	at: Spot;
	yaw: number;
	look: V3;
	/** その前に見ていた所と、目を移し始める秒。 */
	from?: V3;
	turn?: number;
	/** 目を移すのにかける秒。 */
	slow?: number;
	feel?: Mood;
	before?: Mood;
	react?: number;
	/** この人の声の行のあいだ、口が動く。 */
	speaks?: boolean;
	gesture?: { how: Gesture; at: number; long?: number; to?: V3 };
	nod?: number;
	/** すわる所の、足もとからの高さ。0なら床にすわる。 */
	sits?: number;
	/** 馬にまたがる時の、足のひらき。 */
	astride?: number;
	walk?: { line: readonly Spot[]; at: number; pace?: number; end?: number };
	ground?: number | ((at: Spot) => number);
	/** 体を足もとから前へ倒す角。 */
	tilt?: number;
	/** 手のひらを運ぶ所。姿勢が決まった後の関節の場所を読める。 */
	reaches?: (bone: (name: string) => T.Vector3) => readonly Reach[];
	/** 字を書く手。共有の「書く」動きで、筆を持つ。 */
	writes?: { with: ReturnType<typeof writer>; page: Page };
	still?: boolean;
};

/** 役と、その声の行の名前と、かぶりもの。 */
type Casting<R extends string> = {
	roles: Record<R, unknown>;
	names: Partial<Record<R, string>>;
	beats: readonly Beat[];
	cap(role: R): T.Object3D | undefined;
	/** 場所ごとに一組つくる作品で、仕立てを一度で済ませる時の、共通の配役。 */
	hire?: Awaited<ReturnType<typeof cast>>;
};
export async function companyOf<Role extends string>({
	roles,
	names,
	beats,
	cap: capOf,
	hire: known,
}: Casting<Role>) {
	const hire = known ?? (await cast());
	const people = new Map<Role, ReturnType<typeof hire>>();
	const seen = new Set<Role>();
	const holder = new T.Group();
	const ways = new Map<string, ReturnType<typeof walked>>();
	const person = (role: Role) => {
		let it = people.get(role);
		if (it) return it;
		it = hire(roles[role] as unknown as Asked);
		const cap = capOf(role);
		if (cap) it.actor.object.getObjectByName("head")!.add(cap);
		it.actor.object.traverse((o) => {
			if (!(o instanceof T.Mesh)) return;
			o.castShadow = o.receiveShadow = true;
			o.frustumCulled = false;
		});
		people.set(role, it);
		holder.add(it.actor.object);
		return it;
	};
	const get = (role: Role, name: string) => {
		const it = person(role).actor.object.getObjectByName(name);
		if (!it) throw new Error(`関節がありません ${name}`);
		return it;
	};
	const bone = (role: Role, name: string) =>
		get(role, name).getWorldPosition(new T.Vector3());
	function straddle(role: Role, much: number) {
		const about = (name: string, axis: T.Vector3, by: number) => {
			const it = get(role, name);
			const now = it.getWorldQuaternion(new T.Quaternion());
			const next = new T.Quaternion().setFromAxisAngle(axis, by).multiply(now);
			it.quaternion.copy(
				it
					.parent!.getWorldQuaternion(new T.Quaternion())
					.invert()
					.multiply(next),
			);
			it.updateMatrixWorld(true);
		};
		const root = person(role).actor.object;
		const hips = get(role, "hips").getWorldQuaternion(new T.Quaternion());
		const ahead = new T.Vector3(0, 0, 1)
			.applyQuaternion(hips)
			.setY(0)
			.normalize();
		const side = new T.Vector3(0, 1, 0).cross(ahead);
		for (const s of [1, -1]) {
			const name = s > 0 ? "left" : "right";
			about(`${name}_leg`, ahead, s * much);
			about(`${name}_leg`, side, 0.55);
			about(`${name}_knee`, ahead, -s * much * 0.8);
			about(`${name}_knee`, side, -0.25);
		}
		root.updateMatrixWorld(true);
	}
	return {
		holder,
		person,
		bone,
		clear() {
			for (const role of seen) people.get(role)!.actor.object.visible = false;
			seen.clear();
		},
		/** `s` はそのカットの始まりからの秒、`time` は通しの秒。頭の場所を返す。 */
		pose(role: Role, act: Act, s: number, time: number): V3 {
			const it = person(role);
			const { object } = it.actor;
			const { look, from = look, turn = 0.4, slow = 0.55 } = act;
			const { feel = "calm", before = feel, react = 0.4, walk, gesture } = act;
			let way: ReturnType<typeof walked> | undefined;
			if (walk) {
				const { line, at, pace = 1 } = walk;
				const key = JSON.stringify([role, line, at, pace, act.yaw]);
				way = ways.get(key);
				if (!way) {
					const [a, b] = [line[0]!, line[1]!];
					way = walked(
						[...line],
						at,
						Math.atan2(b[0] - a[0], b[1] - a[1]),
						walk.end ?? act.yaw,
						{ speed: 1.2 * pace, quickening: 1.5 * pace, turning: 2.4 },
					);
					ways.set(key, way);
				}
			}
			const step = way && stepAt(way, s);
			const said =
				act.speaks &&
				beats.find(
					(b) => b.who === names[role] && b.from <= time && time < b.to,
				);
			const since = gesture ? s - gesture.at : -1;
			const long = gesture?.long ?? 2.6;
			const at = step?.at ?? act.at;
			const floor = (spot: Spot) =>
				typeof act.ground === "function" ? act.ground(spot) : (act.ground ?? 0);
			const ground = floor(at);
			const now: PersonNow = {
				at,
				yaw: step?.yaw ?? act.yaw,
				looks: { at: "look", before: "from", how: ease(s, turn, turn + slow) },
				feels: {
					mood: feel,
					before,
					how: ease(s, react, react + 0.55),
					since: Math.max(0, s - react),
					was: 5,
				},
				...(way &&
					step &&
					s > way[0]!.when &&
					s < way.at(-1)!.when && {
						walk: { way, gone: step.gone, pace: step.pace, mood: feel },
					}),
				...(said && {
					says: speechAt(
						time - said.from,
						said.to - said.from,
						said.levels,
						said.shapes,
					),
				}),
				...(gesture &&
					since >= 0 &&
					since < long && {
						gesture: {
							how: gesture.how,
							since,
							long,
							...(gesture.to && { to: "goal" }),
						},
					}),
				...(act.nod !== undefined &&
					s >= act.nod &&
					s < act.nod + 0.9 && { nods: (s - act.nod) / 0.9 }),
				...(act.sits !== undefined && {
					sits: {
						on: "seat",
						kind: act.sits ? ("chair" as const) : ("floor" as const),
						high: act.sits,
						back: 0.1,
						how: 1,
						draws: 0,
						drawn: 0,
					},
				}),
				...act.writes?.with.now(act.writes.page),
			};
			object.position.set(0, 0, 0);
			object.rotation.set(0, 0, 0);
			it.pose(
				now,
				act.still ? 0 : way ? s : time,
				{
					look: new T.Vector3(...look),
					from: new T.Vector3(...from),
					goal: new T.Vector3(...(gesture?.to ?? look)),
					seat: new T.Vector3(at[0], ground + (act.sits ?? 0), at[1]),
					...act.writes?.with.seen(act.writes.page),
				},
				{
					groundAt: (x, z) =>
						typeof act.ground === "function" ? act.ground([x, z]) : ground,
					...(act.still && { still: true as const }),
					...act.writes?.with.around,
				},
			);
			object.visible = true;
			seen.add(role);
			object.updateMatrixWorld(true);
			act.writes?.with.held(it.actor);
			if (act.astride) straddle(role, act.astride);
			if (act.tilt) {
				const axis = new T.Vector3(Math.cos(now.yaw), 0, -Math.sin(now.yaw));
				object.applyMatrix4(
					new T.Matrix4()
						.makeTranslation(at[0], ground, at[1])
						.multiply(new T.Matrix4().makeRotationAxis(axis, act.tilt))
						.multiply(new T.Matrix4().makeTranslation(-at[0], -ground, -at[1])),
				);
				object.updateMatrixWorld(true);
			}
			if (act.reaches)
				for (const how of act.reaches((name) => bone(role, name)))
					reach(object, { ...how, power: clamp(how.power ?? 1) });
			return [...it.actor.head().at];
		},
		dispose() {
			for (const it of people.values()) it.actor.dispose();
		},
	};
}
