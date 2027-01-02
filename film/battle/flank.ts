/** A single clock for the initial fights, changes of opponent and relief runs. */
import { smooth } from "../../src/algorithms/vector";
import type { Formation } from "./drill";
import type { Place } from "./exchange";

type Beat = [number, string, string, "slash" | "jab", "interrupt"?];
type Track = { ally: boolean; route: [number, number, number][] };
export type Flank = {
	links?: Links;
	tracks: Record<string, Track>;
	hits: Beat[];
	groups: {
		center: [number, number];
		at: number;
		turn: number;
		side: Formation["era"];
		speed: number;
		mirror: boolean;
		fall: "knees" | "twist";
		crest: boolean;
		cast?: Record<string, string>;
		bare?: string[];
	}[];
	/** The last blow on this fighter sends them to the ground. */
	fallen: string;
	captain: string;
};

export function validateFlank(
	f: Flank,
	duration: number,
	roles: Record<string, unknown>,
) {
	const times = new Map<string, number>();
	for (const [id, r] of Object.entries(f.tracks)) {
		if (
			r.route.length < 2 ||
			r.route.some(
				(p, i) =>
					!p.every(Number.isFinite) || (i > 0 && p[0] <= r.route[i - 1]![0]),
			)
		)
			throw Error("乱戦の経路 " + id);
	}
	for (const [t, a, b, move, how] of f.hits) {
		if (
			!f.tracks[a] ||
			!f.tracks[b] ||
			f.tracks[a]!.ally === f.tracks[b]!.ally ||
			!Number.isFinite(t) ||
			(how !== undefined && how !== "interrupt") ||
			!["slash", "jab"].includes(move)
		)
			throw Error("横合いからの攻撃相手");
		for (const id of [a, b]) {
			if (t - (times.get(id) ?? -Infinity) < 0.68)
				throw Error("乱戦の攻防が重なります " + id);
			times.set(id, t);
		}
	}
	if (
		!f.tracks[f.captain] ||
		Object.keys(f.tracks).some((id) => !times.has(id)) ||
		!f.hits.some(([t, , b]) => b === f.fallen && times.get(b) === t)
	)
		throw Error("乱戦の配役と転倒");
	for (const g of f.groups)
		if (
			(g.cast &&
				Object.entries(g.cast).some(
					([part, actor]) => !f.tracks[part] || !Object.hasOwn(roles, actor),
				)) ||
			!(g.at >= 0 && g.at < duration && g.speed > 0 && g.speed <= 1.3) ||
			![...g.center, g.turn].every(Number.isFinite) ||
			!["roman", "greek"].includes(g.side) ||
			!["knees", "twist"].includes(g.fall)
		)
			throw Error("乱戦の時刻と向き");
	if (f.links) score(f, duration);
}

type Station = [time: number, x: number, z: number];
type Detour = { from: number; until?: number; via?: Station[] };
type Collapse = "knees" | "twist";
type Links = {
	paths: Record<string, Detour>;
	hits: [
		time: number,
		by: string,
		to: string,
		move: "slash" | "jab",
		x: number,
		z: number,
		degrees: number,
		result?: Collapse | "interrupt",
	][];
};
type Strike = {
	time: number;
	other: number;
	move: "slash" | "jab" | "checked" | "block";
};
type Position = { x: number; z: number; distance: number; speed: number };
type Spot = (t: number) => Position;
type Soldier = {
	key: string;
	spot: Spot;
	beats: Strike[];
	fall?: number;
	collapse?: Collapse;
	side: Formation["era"];
	speed: number;
	id?: string;
	bare: boolean;
	crest: boolean;
};
function path(route: Station[]): Spot {
	let total = 0;
	const points = route.map(([time, x, z], i) => {
		const prev = route[i - 1];
		if (prev) total += Math.hypot(x - prev[1], z - prev[2]);
		return { time, x, z, distance: total };
	});
	return (t) => {
		const j = points.findIndex((k) => k.time > t);
		if (j < 1) return { ...(j === 0 ? points[0]! : points.at(-1)!), speed: 0 };
		const a = points[j - 1]!,
			b = points[j]!;
		const u = (t - a.time) / (b.time - a.time);
		const p = u * 0.52 + 0.48 * u * u * (3 - 2 * u);
		return {
			x: a.x + (b.x - a.x) * p,
			z: a.z + (b.z - a.z) * p,
			distance: a.distance + (b.distance - a.distance) * p,
			speed: (b.distance - a.distance) / (b.time - a.time),
		};
	};
}

// Splice into the approach and (optionally) back into it without resetting either foot.
function reroute(
	original: Spot,
	route: Detour,
	points: Station[],
	key: string,
): Spot {
	const { from, until } = route;
	const start = original(from);
	points.push([from, start.x, start.z]);
	if (until !== undefined) {
		const end = original(until);
		points.push([until, end.x, end.z]);
	}
	points.sort((a, b) => a[0] - b[0]);
	if (
		points.length < 2 ||
		points[0]![0] !== from ||
		points.some(
			(p, i) =>
				!p.every(Number.isFinite) ||
				p[0] > (until ?? Infinity) ||
				(i > 0 && p[0] <= points[i - 1]![0]),
		)
	)
		throw Error("加勢の経路 " + key);
	const walk = path(points);
	const shift =
		until === undefined
			? 0
			: start.distance + walk(until).distance - original(until).distance;
	return (time) => {
		if (time < from) return original(time);
		if (until !== undefined && time >= until) {
			const p = original(time);
			p.distance += shift;
			return p;
		}
		const p = walk(time);
		p.distance += start.distance;
		return p;
	};
}

function score(f: Flank, duration: number) {
	const names = Object.keys(f.tracks);
	const end = f.hits.findLast(([, , to]) => to === f.fallen)![0];
	const routes = names.map((n) => path(f.tracks[n]!.route));
	const soldiers: Soldier[] = f.groups.flatMap((g, n) => {
		const phi = (g.turn * Math.PI) / 180,
			c = Math.cos(phi),
			s = Math.sin(phi),
			flip = g.mirror ? -1 : 1;
		return names.map((name, i): Soldier => {
			const side = f.tracks[name]!.ally
				? g.side
				: g.side === "roman"
					? "greek"
					: "roman";
			return {
				key: n + "." + name,
				side,
				beats: [],
				speed: g.speed,
				id: g.cast?.[name],
				bare: g.bare?.includes(name) ?? false,
				crest: g.crest && name === f.captain,
				spot(time) {
					const point = routes[i]!((time - g.at) * g.speed);
					const entrance = (1 - smooth(0.1, 2.58, time)) * 6.5;
					return {
						x:
							g.center[0] +
							point.x * c -
							flip * point.z * s +
							entrance * (side === "roman" ? 1 : -1),
						z: g.center[1] + point.x * s + flip * point.z * c,
						distance: point.distance - entrance,
						speed: point.speed * g.speed,
					};
				},
			};
		});
	});
	const ids = new Map(soldiers.map((p, i) => [p.key, i]));
	const detours = new Map<number, { route: Detour; points: Station[] }>();
	for (const [key, route] of Object.entries(f.links?.paths ?? {})) {
		const i = ids.get(key);
		if (
			i === undefined ||
			!(route.from >= 2.61 && route.from < duration) ||
			(route.until !== undefined &&
				!(route.until > route.from && route.until <= duration)) ||
			route.via?.some(([t]) => !(t > route.from && t < duration))
		)
			throw Error("加勢の経路 " + key);
		detours.set(i, { route, points: [...(route.via ?? [])] });
	}
	function away(i: number, t: number) {
		const r = detours.get(i)?.route;
		return r && t >= r.from && t < (r.until ?? Infinity);
	}
	function hit(
		time: number,
		by: number,
		to: number,
		move: "slash" | "jab",
		result?: Collapse | "interrupt",
	) {
		const a = soldiers[by]!,
			b = soldiers[to]!;
		a.beats.push({ time, other: to, move });
		b.beats.push({
			time,
			other: by,
			move: result === "interrupt" ? "checked" : "block",
		});
		if (result === "knees" || result === "twist") {
			if (b.fall !== undefined) throw Error("転倒の重複 " + b.key);
			b.fall = time;
			b.collapse = result;
		}
	}
	for (const [n, g] of f.groups.entries()) {
		for (const [t, a, b, move, how] of f.hits) {
			const time = g.at + t / g.speed;
			const by = ids.get(n + "." + a)!,
				to = ids.get(n + "." + b)!;
			// A soldier leaving a fight cancels both halves of the old contact.
			if (time > 2.61 && !away(by, time) && !away(to, time))
				hit(time, by, to, move, b === f.fallen && t === end ? g.fall : how);
		}
	}
	for (const [time, a, b, move, x, z, angle, result] of f.links?.hits ?? []) {
		const by = ids.get(a),
			to = ids.get(b);
		if (
			by === undefined ||
			to === undefined ||
			soldiers[by]!.side === soldiers[to]!.side ||
			!away(by, time) ||
			!away(to, time) ||
			!(time < duration) ||
			![time, x, z, angle].every(Number.isFinite) ||
			!["slash", "jab"].includes(move) ||
			(result !== undefined &&
				!["interrupt", "knees", "twist"].includes(result))
		)
			throw Error("加勢の攻撃相手と時刻 " + a + " " + b);
		const half = (move === "slash" ? 1.932 : 1.99) / 2;
		const dx = half * Math.cos((angle * Math.PI) / 180),
			dz = half * Math.sin((angle * Math.PI) / 180);
		detours.get(by)!.points.push([time, x - dx, z - dz]);
		detours.get(to)!.points.push([time, x + dx, z + dz]);
		hit(time, by, to, move, result);
	}
	for (const [i, { route, points }] of detours) {
		const p = soldiers[i]!;
		p.spot = reroute(p.spot, route, points, p.key);
	}
	for (const p of soldiers) {
		p.beats.sort((a, b) => a.time - b.time);
		if (!p.beats.length) throw Error("入場後の攻撃がありません " + p.key);
		if (p.fall !== undefined && p.beats.at(-1)!.time !== p.fall)
			throw Error("転倒後の攻防 " + p.key);
		if (p.beats.some((b, i) => i && b.time - p.beats[i - 1]!.time < 0.68 / 1.3))
			throw Error("乱戦の攻防が重なります " + p.key);
	}
	return soldiers;
}

const wrap = (r: number) => Math.atan2(Math.sin(r), Math.cos(r));
export function flanking(f: Flank) {
	const soldiers = score(f, Infinity);
	return soldiers.map(
		(
			{
				key,
				side,
				speed,
				spot,
				beats: actions,
				fall,
				collapse,
				id,
				bare,
				crest,
			},
			i,
		) => {
			const beats = actions.map((b) => {
				const a = spot(b.time),
					target = soldiers[b.other]!.spot(b.time);
				return { ...b, yaw: Math.atan2(target.x - a.x, target.z - a.z) };
			});
			function place(second: number): Place {
				const down = Math.max(0, second - (fall ?? second));
				const t = Math.min(second, fall ?? second);
				const a = spot(t);
				let next = beats.findIndex((k) => k.time > t);
				if (next < 0) next = beats.length;
				const left = beats[Math.max(0, next - 1)]!,
					right = beats[Math.min(beats.length - 1, next)]!;
				const beat = t - left.time < right.time - t ? left : right;
				const dt = (t - beat.time) * speed;
				const turn =
					left === right
						? 0
						: smooth(
								Math.max(
									left.time + 0.09 / speed,
									right.time -
										(right.move === "checked" ? 0.355 : 0.57) / speed,
								),
								right.time - 0.052 / speed,
								t,
							);
				let yaw = left.yaw + wrap(right.yaw - left.yaw) * turn;
				const running = second < 2.35 || a.speed > 1.09;
				const approach = smooth(0.15, 0.53, Math.abs(dt));
				if (
					running &&
					approach > 0 &&
					(left === right || (right.time - left.time) * speed > 1.06)
				) {
					// Turn through the direction of travel, even when the two enemies
					// lie on opposite sides of the fighter.
					const b = spot(t + 0.16),
						p = spot(t - 0.08);
					const direction = Math.atan2(b.x - p.x, b.z - p.z);
					yaw = beat.yaw + wrap(direction - beat.yaw) * approach;
				}
				const engaged = dt >= -0.55 && dt < 0.565;
				return {
					x: a.x,
					z: a.z,
					yaw,
					move: down
						? collapse!
						: engaged
							? beat.move
							: running
								? "run"
								: "guard",
					second: down || dt,
					down,
					distance: a.distance,
					enemy: beat.other - i,
					entry: dt < 0 && a.speed > 1.38,
				};
			}
			const strikes = beats
				.filter((b) => b.move === "slash" || b.move === "jab")
				.map((b) => b.time);
			return { key, place, side, fall, collapse, strikes, id, bare, crest };
		},
	);
}
