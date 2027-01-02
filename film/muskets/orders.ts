/** The score chooses who fires, who is hit and who steps through a gap. */
import type { Hour } from "../../src/play";
import { randomOf } from "../../src/algorithms/random";
import { smooth } from "../../src/algorithms/vector";
import type { Cut } from "../battle/drill";

import {
	engage,
	position,
	shift,
	type Melee,
	type Fight,
	type Offset,
} from "./melee";
type Move = [from: number, to: number, metres: number];
type Fall = "knees" | "twist";
type Unit = {
	id: string;
	at: [number, number];
	facing: 1 | -1;
	files: number;
	ranks: number;
	spacing: number;
	gap: number;
	coat: string;
	facings: string;
	plume: string;
	approach: Move;
	advance?: Move;
	reload?: {
		salvo: number;
		span: [number, number];
		delay: number;
		late: number[];
	};
	rush?: {
		impact: number;
		spread: number;
		encounters: [file: number, rank: number, style: Fall, offset: number][];
	};
	withdraw?: [from: number, spread: number, speed: number];
	cast: Record<string, string>;
	officers?: [
		rank: number,
		file: number,
		aside: number,
		...signals: number[],
	][];
	salvos: {
		offsets?: number[];
		officer?: number;

		at: number;
		until: number;
		files: [number, number];
		skip?: number[];
	}[];
};
type Hit = {
	shot: [unit: number, salvo: number, file: number];
	target: [rank: number, file: number];
	fall: Fall;
	fill?: [number, number, number];
};
export type Score = {
	duration: number;
	hour: Hour;
	wind: [number, number];
	units: [Unit, Unit];
	casualties: Hit[];
	looks: [
		unit: number,
		rank: number,
		file: number,
		from: number,
		to: number,
		turn: number,
		nod: number,
	][];
	cuts: Cut[];
	melee?: Melee;
};
export type Soldier = {
	unit: number;
	rank: number;
	file: number;
	role?: string;
	lag: number;
	phase: number;
	fire?: number;
	load?: [from: number, to: number];
	again?: number;
	sprint?: {
		begin: number;
		impact: number;
		metres: number;
		limit?: number;
		victim?: number;
		offset: number;
	};
	resist?: { impact: number; offset: number };
	detours?: { distance: number; side: number }[];
	flee?: number;
	fall?: number;
	style?: Fall;
	fill?: Hit["fill"];
	flinch?: number;
	look: Score["looks"];
	commands?: number[];
	flank?: number;
	fight?: Fight;
	offset?: Offset;
};
export type Shot = { i: number; time: number; victim?: number };
function travelled(t: number, [a, b, d]: Move) {
	const span = b - a,
		edge = Math.min(0.34, span * 0.23),
		u = Math.max(0, Math.min(span, t - a));
	const ramp = (v: number) => (v * v) / (2 * edge);
	return (
		((u < edge
			? ramp(u)
			: u > span - edge
				? span - edge - ramp(span - u)
				: u - edge / 2) *
			d) /
		(span - edge)
	);
}
export function compile(score: Score, seed: number) {
	const { units, duration } = score,
		random = randomOf(seed, 45),
		after = randomOf(seed, 102);
	const soldiers: Soldier[] = [],
		shots: Shot[] = [];
	if (
		!(duration > 0) ||
		units.length !== 2 ||
		units[0].facing !== -units[1].facing ||
		score.cuts[0]?.at !== 0
	)
		throw Error("戦列の配置");
	for (const [i, c] of score.cuts.entries())
		if (
			!(c.at >= 0 && c.at < duration && c.fov > 0 && c.fov < 135) ||
			(i && c.at <= score.cuts[i - 1]!.at) ||
			![...c.eye, ...c.to, ...(c.end ?? []), ...(c.aim ?? [])].every(
				Number.isFinite,
			)
		)
			throw Error("戦列のカメラ");
	const index = (u: number, r: number, k: number) => {
		const unit = units[u];
		if (
			!unit ||
			!Number.isInteger(r) ||
			!Number.isInteger(k) ||
			r < 0 ||
			r >= unit.ranks ||
			k < 0 ||
			k >= unit.files
		)
			throw Error("戦列の範囲");
		return (u ? units[0].files * units[0].ranks : 0) + r * unit.files + k;
	};
	const timetable: {
		unit: number;
		salvo: number;
		file: number;
		time: number;
	}[] = [];
	for (const [u, g] of units.entries()) {
		if (
			![g.ranks, g.files].every((n) => Number.isInteger(n) && n > 0) ||
			!(g.gap >= 1.25 && g.spacing >= 0.83 && Math.abs(g.facing) === 1)
		)
			throw Error("戦列の間隔");
		for (const m of [g.approach, g.advance])
			if (m && !(m[0] < m[1] && m[2] > 0)) throw Error("行進の時刻");
		for (let rank = 0; rank < g.ranks; rank++)
			for (let file = 0; file < g.files; file++) {
				soldiers.push({
					unit: u,
					rank,
					file,
					role: g.cast[rank + "." + file],
					lag: 0.125 * random() + rank * 0.018,
					phase: random(),
					look: [],
				});
			}
		for (const [
			salvo,
			{
				at,
				until,
				files: [first, last],
				skip,
				offsets,
			},
		] of g.salvos.entries()) {
			index(u, 0, first);
			index(u, 0, last);
			if (!(at > g.approach[1] && until >= at && until < duration))
				throw Error("斉射の時刻");
			const width = Math.abs(last - first);
			if (
				offsets &&
				(offsets.length !== width + 1 ||
					offsets.some((v) => !(v >= 0 && v <= until - at + 1e-6)) ||
					offsets[0] !== 0)
			)
				throw Error("斉射の間隔");
			for (let j = 0; j <= width; j++) {
				const file = first + j * Math.sign(last - first);
				if (skip?.includes(file)) continue;
				const scatter =
					g.reload &&
					salvo > g.reload.salvo &&
					g.salvos[g.reload.salvo]!.at + g.reload.span[0] < at
						? after
						: random;
				const loose =
					at +
					(until - at) *
						(j === width
							? 1
							: j === 0
								? 0
								: Math.max(
										0,
										Math.min(1, (j + 0.92 * (scatter() - 0.5)) / width),
									));
				const time = offsets ? at + offsets[j]! : loose;
				timetable.push({ unit: u, salvo, file, time });
			}
		}
	}
	for (const cue of score.looks) {
		if (!(
			cue[3] >= 0 &&
			cue[3] < cue[4] &&
			cue[4] <= duration &&
			cue.every(Number.isFinite)
		))
			throw Error("視線の時刻");
		soldiers[index(cue[0], cue[1], cue[2])]!.look.push(cue);
	}
	const hits = new Map<string, Hit>();
	for (const h of score.casualties) {
		const key = h.shot.join(".");
		if (hits.has(key) || !["knees", "twist"].includes(h.fall))
			throw Error("同じ一発に複数の被撃");
		hits.set(key, h);
	}
	for (const { unit: u, salvo, file, time } of timetable.sort(
		(a, b) => a.time - b.time,
	)) {
		const front = index(u, 0, file),
			second = units[u]!.ranks > 1 ? index(u, 1, file) : undefined;
		let i = front;
		if ((soldiers[front]!.fall ?? Infinity) <= time) {
			if (
				second === undefined ||
				(soldiers[second]!.fill?.[1] ?? Infinity) > time
			)
				continue;
			i = second;
		}
		const firer = soldiers[i]!;
		if ((firer.fall ?? Infinity) <= time) throw Error("発砲できない兵");
		const g = units[u]!;
		if (firer.fire === undefined) {
			firer.fire = time;
			const load = g.reload;
			if (load?.salvo === salvo) {
				const [fast, slow] = load.span;
				if (!(fast >= 15 && slow >= fast && load.delay >= 0))
					throw Error("再装填の秒数");
				firer.load = [
					time + 1.53,
					time +
						fast +
						firer.phase * (slow - fast) +
						(load.late.includes(file) ? load.delay : 0),
				];
			}
		} else {
			if (
				!firer.load ||
				firer.again !== undefined ||
				firer.load[1] + 1.55 > time
			)
				throw Error("再装填前または重複で発砲できない兵");
			firer.again = time;
		}
		const event: Shot = { i, time };
		shots.push(event);
		const key = [u, salvo, file].join("."),
			hit = hits.get(key);
		if (!hit) continue;
		hits.delete(key);
		const [rank, k] = hit.target,
			v = 1 - u;
		const target = index(v, rank, k),
			other = soldiers[target]!;
		const beat = time + 0.15 + 0.055 * random();
		if (other.fall !== undefined || beat >= duration)
			throw Error("被撃時刻の重複");
		other.fall = beat;
		other.style = hit.fall;
		event.victim = target;
		if (hit.fill) {
			const replacement = soldiers[index(v, 1, k)]!;
			if (
				rank ||
				replacement.fall !== undefined ||
				hit.fill[0] < beat + 0.72 ||
				!(
					hit.fill[1] > hit.fill[0] &&
					hit.fill[1] <= duration &&
					hit.fill.every(Number.isFinite)
				)
			)
				throw Error("欠員の補充時刻");
			replacement.fill = hit.fill;
		}
		for (const f of [k - 1, k + 1])
			if (f >= 0 && f < units[v]!.files) {
				const neighbor = soldiers[index(v, rank, f)]!;
				if (!neighbor.flinch) neighbor.flinch = beat + 0.09 + 0.12 * random();
			}
	}
	if (hits.size) throw Error("存在しない発砲 " + [...hits.keys()]);
	for (const [u, g] of units.entries()) {
		if (g.withdraw)
			for (const p of soldiers)
				if (p.unit === u && !p.resist) {
					const leader = soldiers[index(u, 0, p.file)]!;
					p.flee =
						g.withdraw[0] +
						(0.84 * leader.phase + 0.16 * p.phase) * g.withdraw[1] -
						0.3 * p.rank;
				}
		const rush = g.rush;
		if (!rush) continue;
		const v = 1 - u,
			enemy = units[v]!,
			walk = g.advance;
		if (
			!walk ||
			!(
				rush.impact > walk[1] + 1 &&
				rush.impact + rush.spread < duration &&
				rush.spread >= 0
			)
		)
			throw Error("突撃の時刻");
		for (const p of soldiers) {
			if (p.unit !== u || (p.fall ?? Infinity) < walk[0]) continue;
			const rear = p.fill ? 0 : p.rank;
			const front = soldiers[index(u, 0, p.file)]!;
			const delay = front.phase * rush.spread + 0.19 * p.phase + rear * 0.36;
			const start = g.at[0] + g.facing * (walk[2] + (p.fill ? 0.25 : 0));
			p.sprint = {
				begin: walk[1] + p.lag,
				impact: rush.impact + delay,
				metres: (enemy.at[0] - start) * g.facing - 2.135,
				offset: 0,
			};
			// Leave the file just before reaching a fallen comrade, then return to it.
			if (rear) {
				for (let r = 0; r < p.rank; r++) {
					const fallen = soldiers[index(u, r, p.file)]!;
					if (fallen.fall === undefined) continue;
					const foot = at(g, fallen, fallen.fall + 0.62);
					const distance = (foot.x - g.at[0]) * g.facing + g.gap * p.rank;
					(p.detours ??= []).push({
						distance,
						side: p.file === 0 ? 0.81 : 0.52,
					});
				}
			}
		}
		for (const [file, rank, style, offset] of rush.encounters) {
			const first = soldiers[index(u, 0, file)]!;
			const source =
				first.fall === undefined ? first : soldiers[index(u, 1, file)]!;
			const run = source.sprint;
			const target = index(v, rank, file),
				opponent = soldiers[target]!;
			if (
				!run ||
				run.victim !== undefined ||
				source.fall !== undefined ||
				(source.rank && !source.fill) ||
				opponent.fall !== undefined ||
				opponent.fill ||
				(opponent.again ?? opponent.fire ?? 0) >= run.impact - 0.45
			)
				throw Error("銃剣の相手");
			run.metres += rank * enemy.gap;
			run.victim = target;
			run.offset = offset;
			opponent.resist = {
				impact: run.impact,
				offset: offset + (rank === 1 ? 0.075 : 0),
			};
			opponent.fall = run.impact + 0.024;
			opponent.style = style;
			for (let j = source.rank + 1; j < g.ranks; j++) {
				const rear = soldiers[index(u, j, file)]!.sprint;
				if (rear) rear.limit = run.metres + (source.fill ? 0.25 : 0);
			}
		}
	}
	for (const [u, g] of units.entries()) {
		for (const [rank, file, aside, ...signals] of g.officers ?? []) {
			const officer = soldiers[index(u, rank, file)]!;
			if (
				officer.fire !== undefined ||
				officer.fall !== undefined ||
				officer.commands ||
				!Number.isFinite(aside) ||
				!signals.length ||
				signals.some((t) => !(t > 0 && t < score.duration))
			)
				throw Error("指揮官の配置");
			officer.commands = signals;
			officer.flank = aside;
		}
		for (const w of g.salvos) {
			if (w.offsets && Math.abs(w.offsets.at(-1)! - (w.until - w.at)) > 1e-6)
				throw Error("斉射の終了");
			if (
				w.officer !== undefined &&
				!g.officers?.[w.officer]
					?.slice(3)
					.some((t) => t < w.at && t >= w.at - 1.6)
			)
				throw Error("射撃の合図");
		}
	}
	engage(score, soldiers, (p, t) => at(units[p.unit]!, p, t));
	return { soldiers, shots };
}

export function at(g: Unit, p: Soldier, second: number) {
	const time = Math.min(second, p.fall ?? Infinity),
		t = time - p.lag;
	const [from, to, aside] = p.fill ?? [0, 0, 0];
	const supply = p.fill ? travelled(time, [from, to, 1]) : 0;
	const march = travelled(t, g.approach);
	let ahead = g.advance ? travelled(t, g.advance) : 0;
	const run = p.sprint,
		rushTime = time - (run?.begin ?? Infinity),
		thrust = run?.victim === undefined ? -Infinity : time - run.impact;
	const withdrawal = p.resist ? -Infinity : time - (p.flee ?? Infinity);
	let halt = false;
	let lateral = p.flank ?? 0,
		turn = 0;
	if (run && g.advance) {
		const [a, b, m] = g.advance;
		// The officer moves in from the flank behind the first two ranks.
		if (p.commands)
			lateral *= 1 - smooth(run.impact - 2.35, run.impact + 0.12, time);
		// Keep the marching speed into the first bound, then accelerate over two steps.
		const pace = m / (b - a - 0.17);
		if (t > a)
			ahead =
				t <= a + 0.34
					? (pace * (t - a) ** 2) / 0.68
					: Math.min(m, pace * (t - a - 0.17));
		const t0 = Math.max(0, rushTime),
			gain = Math.min(0.52, t0);
		const fast = (run.metres - 0.26 * pace) / (run.impact - run.begin - 0.26);
		let path = pace * t0 + (fast - pace) * ((gain * gain) / 1.04 + (t0 - gain));
		if (Number.isFinite(thrust) && thrust > 0)
			path =
				run.metres +
				0.16 * (1 - Math.exp((-fast * thrust) / 0.16)) -
				0.19 * smooth(0.17, 0.77, thrust);
		if (run.limit !== undefined && path >= run.limit) {
			halt = true;
			path = run.limit;
		}
		let avoid = 0;
		for (const gap of p.detours ?? []) {
			const d = ahead + path - gap.distance;
			const width = gap.distance > 5 ? 2.45 : 1.53;
			avoid = Math.max(
				avoid,
				gap.side * smooth(-width, -0.43, d) * (1 - smooth(0.38, width, d)),
			);
		}
		lateral += avoid;
		lateral +=
			run.offset * smooth(21, 36, path) +
			(p.rank && !p.fill ? 0.095 : 0.19) *
				Math.sin(path * 0.51 + p.phase * 6) *
				smooth(0, 5, path) *
				(1 - smooth(33, 38, path));
		ahead += path;
	}
	if (p.resist)
		lateral =
			p.resist.offset *
			smooth(p.resist.impact - 2.18, p.resist.impact - 1.04, time);
	const escape = g.withdraw
		? g.withdraw[2] * Math.max(0, withdrawal - 0.37)
		: 0;
	if (withdrawal > 0) {
		turn = (p.file % 2 ? 1 : -1) * Math.PI * smooth(0, 0.59, withdrawal);
		lateral +=
			0.255 *
			Math.sin(1.87 * withdrawal + p.phase * 6) *
			smooth(0, 1, withdrawal);
	}
	const fight = p.fight && position(p.fight, time),
		asideStep = shift(p.offset, time);
	const down = Math.max(0, second - time);
	// A runner keeps some forward momentum until the first shoulder lands.
	const skid =
		!fight && rushTime > 0 && down > 0
			? 1.16 * (1 - Math.max(0, 1 - down / 0.61) ** 2)
			: 0;
	const distance = march + ahead + supply * (g.gap + 0.25) + skid;
	const sway = Math.sin(Math.PI * supply) * aside;
	const [x, z] = g.at;
	const gap = p.rank * g.gap;
	let look = 0,
		nod = 0;
	for (const [, , , a, b, turn, pitch] of p.look) {
		const k = smooth(a, a + 0.28, time) * (1 - smooth(b - 0.31, b, time));
		look += turn * k;
		nod += pitch * k;
	}
	const charge = g.advance && t > g.advance[0];
	const walking =
		(t >= g.approach[0] && t < g.approach[1]) ||
		(supply > 0 && supply < 1) ||
		!!charge;
	return {
		fight,
		x:
			(fight?.x ?? x + g.facing * (distance - g.approach[2] - gap - escape)) +
			(asideStep?.x ?? 0),
		z:
			(fight?.z ??
				z -
					g.spacing * p.file +
					sway +
					lateral -
					(p.rank === 1 ? 0.075 : 0) * (1 - supply)) + (asideStep?.z ?? 0),
		yaw:
			fight?.yaw ??
			turn +
				(g.facing * Math.PI) / 2 -
				g.facing * 0.48 * aside * Math.sin(2 * Math.PI * supply),
		distance: distance + escape + Math.abs(aside) * 0.67 * supply,
		walking,
		charge,
		look,
		nod,
		down,
		d:
			time -
			(p.again !== undefined && time >= p.again - 1.6
				? p.again
				: (p.fire ?? Infinity)),
		load:
			p.load && time >= p.load[0] && time < p.load[1] && withdrawal < 0
				? (time - p.load[0]) / (p.load[1] - p.load[0])
				: undefined,
		rushTime,
		halt,
		thrust,
		withdrawal,
		flinch: time - (p.flinch ?? Infinity),
	};
}
