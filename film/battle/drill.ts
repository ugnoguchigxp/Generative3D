/** Actions on a common clock. Metres, seconds and world-space targets. Positive yaw faces right. */
import { validateFlank, type Flank } from "./flank";
import { Vector3 } from "three";
import { smooth } from "../../src/algorithms/vector";
export type Point = [number, number, number];
export type Order = {
	role: string;
	at: [number, number];
	facing: 1 | -1;
	weapon: "bow" | "spear" | "sword" | "lance";
	shield?: "long" | "round";
	/** Start and distance of a run ending in this fighter’s first exchange. */
	charge?: [number, number];
	/** Start, signed distance in the facing direction, optional speed. */
	steps?: [number, number, number?][];
	/** Windows during which the board is held up. */
	cover?: [number, number][];
	/** Seconds of maximum extension. */
	signal?: number;
	fall?: number;
	collapse?: "knees" | "twist" | "forward";
	ride?: { seconds: number; metres: number; era?: Formation["era"] };
	/** Running speed in m/s until hit. */
	flee?: number;
};
export type Attack = {
	by: string;
	to: string;
	at: number;
	how: "loose" | "thrust" | "slash" | "jab" | "rush" | "bash" | "pursue";
	/** For an arrow 'at' is release. Otherwise it is contact. */
	flight?: number;
	reaction?: "turn" | "fold" | "reel";
	/** Horizontal and vertical distances from the middle of the shield. */
	mark?: [number, number];
};
export type Formation = {
	era: "roman" | "greek";
	count: number;
	columns: number;
	at: [number, number];
	facing: 1 | -1;
	mount?: boolean;
	spacing?: number;
	gap?: number;
	/** Time, distance along the formation's forward direction. */
	move?: [number, number][];
	brace?: [number, number];
	breakAt?: number;
	/** Opposing files trade blows during this interval. */
	press?: [number, number, number?];
	/** Amount of disorder in the ranks (0..1). */
	disorder?: number;
	/** Extra advance for each file, in metres. */
	front?: number[];
};
/** World-space midpoint, angle in degrees and each separately timed exchange.
 * A rout opens a way past the last victim for a following soldier. */
export type Duel = {
	at: [number, number];
	angle: number;
	blows: [number, Formation["era"], "slash" | "jab"][];
	defeat?: "knees" | "twist";
	pass?: number;
	/** After crossing, strike this formation and column at this time. */
	into?: [number, number, number];
};
export type Cut = {
	at: number;
	eye: Point;
	to: Point;
	fov: number;
	end?: Point;
	aim?: Point;
	travel?: [number, number];
	follow?: string;
	/** Track the arrow loosed by this actor, in metres relative to its tip. */
	arrow?: string;
	note: string;
};
export type Field = {
	name: string;
	start: number;
	orders: Order[];
	attacks: Attack[];
	formations: Formation[];
	duels?: Duel[];
	flank?: Flank;
	cuts: Cut[];
	/** Other arrows enter the shot from the adjacent files. */
	rain?: {
		columns: number;
		from: Point;
		/** Index of the formation receiving the volley. */
		into: number;
		spread: number;
		count: number;
		at: number;
		flight: number;
	};
};
export type Score = { duration: number; fields: Field[] };
export const impact = (a: Attack) => a.at + (a.flight ?? 0);

export function validateBattle(score: Score, roles: Record<string, unknown>) {
	if (
		!score.fields.length ||
		score.fields[0]!.start !== 0 ||
		!(score.duration > 0)
	)
		throw Error("会戦の開始時刻と尺を確認してください");
	for (const [i, field] of score.fields.entries()) {
		const duration =
			(score.fields[i + 1]?.start ?? score.duration) - field.start;
		const ids = new Map(field.orders.map((o) => [o.role, o]));
		if (
			ids.size !== field.orders.length ||
			(!ids.size && !field.formations.length) ||
			!(duration > 0)
		)
			throw Error(field.name + " 配役か開始時刻が不正です");
		for (const o of field.orders) {
			if (
				!Object.hasOwn(roles, o.role) ||
				!["lance", "spear", "sword", "bow"].includes(o.weapon) ||
				(o.shield !== undefined && !["round", "long"].includes(o.shield)) ||
				!o.at.every(Number.isFinite) ||
				![1, -1].includes(o.facing) ||
				(o.weapon === "lance") !== !!o.ride ||
				(o.ride && !(o.ride.seconds > 0 && o.ride.metres > 0))
			)
				throw Error("配役または騎乗の指定 " + o.role);
			if ((o.weapon === "bow" || o.ride) && o.shield)
				throw Error("持ち手が足りません " + o.role);
			if (
				o.flee !== undefined &&
				(!(o.flee > 0 && Number.isFinite(o.flee)) ||
					o.charge ||
					o.ride ||
					o.steps ||
					o.weapon === "bow" ||
					(o.fall !== undefined && o.collapse !== "forward"))
			)
				throw Error("敗走の指定 " + o.role);
			if (o.charge) {
				const [from, length] = o.charge;
				const meet = firstClash(field, o);
				if (
					!meet ||
					o.ride ||
					o.weapon === "bow" ||
					!(from >= 0 && from + 0.85 < meet.at) ||
					!(length > 0.8 && Number.isFinite(length)) ||
					o.steps?.some(([start]) => start <= meet.at)
				)
					throw Error("突進の距離と初撃の時刻 " + o.role);
			}
			if (
				(o.collapse !== undefined &&
					(o.fall === undefined ||
						!["knees", "twist", "forward"].includes(o.collapse))) ||
				(o.fall !== undefined &&
					(o.ride ||
						o.weapon === "bow" ||
						!(o.fall >= 0 && o.fall < duration) ||
						field.attacks.some((a) => a.by === o.role && a.at > o.fall!) ||
						o.steps?.some(([from]) => from >= o.fall!)))
			)
				throw Error("転倒の指定 " + o.role);
			for (const [at, metres, speed] of o.steps ?? [])
				if (
					o.ride ||
					o.weapon === "bow" ||
					metres === 0 ||
					!(at >= 0 && at < duration) ||
					!Number.isFinite(metres) ||
					(speed !== undefined && !(speed > 0))
				)
					throw Error("足運び " + o.role);
			for (const [a, b] of o.cover ?? [])
				if (!o.shield || !(b > a)) throw Error("防御区間 " + o.role);
		}
		if (field.rain) {
			const { count, columns, flight, into, at, from, spread } = field.rain;
			const wall = field.formations[into];
			if (
				!wall ||
				wall.mount ||
				!(
					at >= 0 &&
					at + flight * 1.06 + 0.33 + Math.floor((count - 1) / columns) * 0.07 <
						duration
				) ||
				!from.every(Number.isFinite) ||
				!(spread >= 0)
			)
				throw Error("斉射の的・時刻");
			if (
				!Number.isInteger(count) ||
				count < 1 ||
				count > 96 ||
				!Number.isInteger(columns) ||
				columns < 1 ||
				columns > count ||
				!(flight > 0)
			)
				throw Error("斉射の人数・列・飛行時間");
		}
		if (field.flank) validateFlank(field.flank, duration, roles);
		for (const duel of field.duels ?? []) {
			const { at, angle, blows, defeat, pass } = duel;
			if (
				!at.every(Number.isFinite) ||
				!Number.isFinite(angle) ||
				!blows.length ||
				(defeat !== undefined && !["knees", "twist"].includes(defeat))
			)
				throw Error("乱戦の配置・倒れ方");
			for (const [j, [time, side, how]] of blows.entries()) {
				if (
					!(time >= 1 && time < duration) ||
					(j > 0 && time - blows[j - 1]![0] < 0.89) ||
					!["roman", "greek"].includes(side) ||
					!["slash", "jab"].includes(how)
				)
					throw Error("斬り合う側・武器・時刻");
			}
			const end = blows.at(-1)![0];
			if (
				(defeat && end + 1.06 > duration) ||
				(pass !== undefined &&
					(!defeat || !(pass >= end + 0.6 && pass < duration)))
			)
				throw Error("突破の時刻");
			if (duel.into) {
				const [group, column, when] = duel.into,
					g = field.formations[group];
				if (
					!g ||
					g.mount ||
					g.era === blows.at(-1)![1] ||
					!Number.isInteger(column) ||
					column < 0 ||
					column >= Math.min(g.count, g.columns) ||
					pass === undefined ||
					!(when > pass + 0.4 && when < duration)
				)
					throw Error("突破の相手・時刻");
			}
		}
		for (const f of field.formations) {
			if (
				!Number.isInteger(f.count) ||
				!Number.isInteger(f.columns) ||
				f.count <= 0 ||
				f.columns <= 0 ||
				f.count > 300
			)
				throw Error("隊列の人数");
			if (
				f.front &&
				(f.front.length !== f.columns || !f.front.every(Number.isFinite))
			)
				throw Error("列ごとの前進距離");
			if (f.disorder !== undefined && !(f.disorder >= 0 && f.disorder <= 1))
				throw Error("隊列の乱れ");
			if (
				f.press &&
				(f.mount ||
					!((f.press[2] ?? 1) > 0 && (f.press[2] ?? 1) <= 1) ||
					!(
						f.press[0] >= 0 &&
						f.press[1] > f.press[0] &&
						f.press[1] <= duration
					))
			)
				throw Error("押し合いの時刻");
			if (f.brace && (f.mount || !(f.brace[1] > f.brace[0])))
				throw Error("戦列の盾");
			if (f.breakAt !== undefined && !(f.breakAt >= 0 && f.breakAt < duration))
				throw Error("反転の時刻");
			if (
				![1, -1].includes(f.facing) ||
				!["greek", "roman"].includes(f.era) ||
				!f.at.every(Number.isFinite)
			)
				throw Error("隊列の向き・配置");
			f.move?.forEach(([at, dist], j) => {
				if (!Number.isFinite(at) || !Number.isFinite(dist))
					throw Error("行軍の距離");
				if (j && !(at > f.move![j - 1]![0])) throw Error("行軍の時刻");
			});
		}
		if (field.cuts[0]?.at !== 0) throw Error("冒頭のカメラが必要です");
		for (const [j, c] of field.cuts.entries())
			if (
				!(c.at >= 0 && c.at < duration) ||
				!c.eye.every(Number.isFinite) ||
				(c.travel &&
					!(
						c.at <= c.travel[0] &&
						c.travel[0] < c.travel[1] &&
						c.travel[1] <= (field.cuts[j + 1]?.at ?? duration)
					)) ||
				!c.to.every(Number.isFinite) ||
				(j && c.at <= field.cuts[j - 1]!.at) ||
				!(c.fov > 0 && c.fov < 150) ||
				(c.follow && !ids.has(c.follow)) ||
				(c.arrow !== undefined &&
					(c.follow !== undefined ||
						!field.attacks.some(
							(a) =>
								a.by === c.arrow &&
								a.how === "loose" &&
								a.at <= c.at &&
								impact(a) > c.at,
						)))
			)
				throw Error("カメラ " + c.note);
		const hands = new Map<string, number>();
		for (const a of [...field.attacks].sort((a, b) => a.at - b.at)) {
			const o = ids.get(a.by),
				target = ids.get(a.to);
			const weapon = {
				loose: "bow",
				thrust: "spear",
				jab: "sword",
				slash: "sword",
				rush: "lance",
				pursue: "lance",
				bash: "shield",
			}[a.how];
			if (
				!o ||
				o === target ||
				(a.reaction !== undefined &&
					!["turn", "fold", "reel"].includes(a.reaction)) ||
				!target ||
				(a.how === "pursue"
					? !target.flee ||
						target.facing !== o.facing ||
						target.fall !== a.at ||
						!o.ride ||
						o.ride.metres / o.ride.seconds <= target.flee ||
						!!a.mark
					: !target.shield) ||
				(weapon === "shield" ? !o.shield : o.weapon !== weapon) ||
				!(a.at >= 0 && impact(a) < duration) ||
				(a.how === "loose"
					? !(a.flight && a.flight > 0)
					: a.flight !== undefined)
			)
				throw Error("攻防の装備・相手・時刻 " + a.by);
			if (a.at < (hands.get(a.by) ?? 0))
				throw Error("動作が重なります " + a.by);
			hands.set(a.by, a.at + (a.how === "loose" ? 4 : 0.85));
			const [x, y] = a.mark ?? [0, 0];
			if (
				!Number.isFinite(x) ||
				!Number.isFinite(y) ||
				(target.shield === "long"
					? Math.abs(x) > 0.34 || Math.abs(y) > 0.48
					: Math.hypot(x, y) > 0.38)
			)
				throw Error("盾の外 " + a.to);
		}
	}
}

/** Ballistic arc with fixed end points. The shaft follows the tangent, including on the way down. */
export function arrowAt(
	from: Vector3,
	to: Vector3,
	seconds: number,
	flight: number,
) {
	if (!(flight > 0)) throw RangeError("飛行時間は正の秒数");
	const t = Math.min(1, Math.max(0, seconds / flight)),
		h = 4.905 * flight * flight;
	const point = from.clone().lerp(to, t);
	point.y += h * t * (1 - t);
	const tangent = to.clone().sub(from);
	tangent.y += h * (1 - 2 * t);
	return { point, axis: tangent.normalize() };
}

export const pulse = (t: number, up: number, down: number) =>
	smooth(-up, 0, t) * (1 - smooth(0, down, t));
/** The boot comes down before the weapon. The pelvis continues over it, then yields after impact. */
export const plantLead = 0.12;
export const fallTime = (o: Order) =>
	o.collapse === "forward" ? 1.06 : o.collapse === "twist" ? 0.75 : 0.88;
function firstClash(field: Field, o: Order) {
	return field.attacks
		.filter(
			(a) =>
				a.how !== "loose" &&
				a.how !== "rush" &&
				a.how !== "pursue" &&
				(a.by === o.role || a.to === o.role),
		)
		.sort((a, b) => a.at - b.at)[0];
}
function groundFight(field: Field, o: Order, t: number) {
	let front = 0,
		back = 0,
		drive = 0,
		load = 0,
		yielding = 0,
		brace = 0,
		stamp = 0,
		ready = 0;
	for (const a of field.attacks) {
		if (a.by !== o.role && a.to !== o.role) continue;
		const d = t - impact(a);
		if (a.how === "pursue") continue;
		const bow = a.how === "loose";
		if (a.by === o.role && (bow || a.how === "rush")) continue;
		ready = Math.max(
			ready,
			smooth(-1.45, -0.72, d) * (1 - smooth(0.8, 1.52, d)),
		);
		if (a.by === o.role) {
			const forward =
				smooth(-0.39, -plantLead, d) * (1 - smooth(0.21, 0.54, d));
			front = Math.max(front, forward);
			drive = Math.max(
				drive,
				smooth(-0.28, 0.035, d) * (1 - smooth(0.09, 0.53, d)),
			);
			load = Math.max(load, pulse(d + 0.305, 0.31, 0.215));
			stamp = Math.max(stamp, pulse(d + plantLead - 0.055, 0.067, 0.165));
		} else {
			brace = Math.max(
				brace,
				smooth(-0.54, -0.06, d) * (1 - smooth(0.08, 0.51, d)),
			);
			const strength = bow ? 0.32 : a.how === "rush" ? 1.18 : 1;
			back = Math.max(
				back,
				Math.min(1, strength) *
					smooth(0.035, 0.242, d) *
					(1 - smooth(0.46, 0.79, d)),
			);
			yielding = Math.max(
				yielding,
				strength * smooth(0.012, 0.178, d) * (1 - smooth(0.24, 0.72, d)),
			);
		}
	}
	return { front, back, drive, load, yielding, brace, stamp, ready };
}
export function drill(field: Field, o: Order, t: number) {
	const given = field.attacks.filter((a) => a.by === o.role);
	const shot = given.find(
		(a) => a.how === "loose" && t >= a.at - 3.7 && t < a.at + 2.7,
	);
	const attack = given.find(
		(a) => a.how !== "loose" && a.how !== "bash" && Math.abs(t - a.at) < 0.65,
	);
	const d = attack ? t - attack.at : 2;
	const force =
		attack?.how === "rush" || attack?.how === "pursue"
			? pulse(d, 0.44, 0.33)
			: attack?.how === "slash"
				? smooth(-0.175, 0.008, d) ** 1.38 * (1 - smooth(0, 0.168, d))
				: smooth(-0.265, 0.005, d) ** 1.55 * (1 - smooth(0.012, 0.36, d));
	const chamber =
		smooth(-0.65, -0.32, d) *
		(1 -
			(attack?.how === "slash"
				? smooth(-0.21, -0.011, d)
				: smooth(-0.32, -0.08, d)));
	const hit = Math.max(
		0,
		...field.attacks
			.filter((a) => a.to === o.role)
			.map((a) => {
				const since = t - impact(a);
				return (
					smooth(0, 0.085, since) *
					(1 - smooth(0.085, 0.57, since)) *
					(a.how === "loose" ? 0.55 : 1)
				);
			}),
	);
	const high = Math.max(
		0,
		...(o.cover ?? []).map(
			([a, b]) => smooth(a - 0.54, a, t) * (1 - smooth(b, b + 0.65, t)),
		),
	);
	const bash = Math.max(
		0,
		...given
			.filter((a) => a.how === "bash")
			.map((a) => pulse(t - a.at, 0.34, 0.41)),
	);
	const signal = o.signal === undefined ? 0 : pulse(t - o.signal, 0.6, 0.55);
	const down = o.fall === undefined ? 0 : Math.max(0, t - o.fall);
	const fallen = smooth(0, fallTime(o), down);
	const first = o.charge && firstClash(field, o);
	const charge = first && {
		d: t - first.at,
		attacking: first.by === o.role,
		until: first.at,
	};
	const response = field.attacks.find(
		(a) =>
			a.reaction && a.to === o.role && t > impact(a) && t < impact(a) + 0.61,
	);
	const react = response ? pulse(t - impact(response) - 0.16, 0.16, 0.45) : 0;
	return {
		ground: groundFight(field, o, t),
		charge,
		down,
		turn: response?.reaction === "turn" ? react : 0,
		fold: response?.reaction === "fold" ? react : 0,
		reel: response?.reaction === "reel" ? react : 0,
		carve:
			attack?.how === "slash"
				? smooth(0, 0.19, d) * (1 - smooth(0.215, 0.6, d))
				: 0,
		hit,
		high,
		force,
		chamber,
		attack,
		shot,
		signal,
		bash,
		fallen,
		d,
	};
}
export type Action = ReturnType<typeof drill>;

/** Advance or fall back. Settle at each waypoint. */
export function moved(keys: Formation["move"], t: number) {
	if (!keys?.length) return 0;
	const n = keys.findIndex(([at]) => at > t);
	if (n === 0) return keys[0]![1];
	if (n < 0) return keys.at(-1)![1];
	const [a, x] = keys[n - 1]!,
		[b, y] = keys[n]!;
	return x + (y - x) * smooth(a, b, t);
}

/** Forward momentum carries the runner through the first stumbling step. */
export function escapeDistance(o: Order, t: number) {
	const after = Math.max(0, t - (o.fall ?? t));
	const step = Math.min(0.44, after);
	return (o.flee ?? 0) * (t - after + step * (1 - step / 0.88));
}
