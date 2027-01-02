import { expect, test } from "bun:test";
import { Vector3 } from "three";
import { people } from "../film/people";
import { at, compile, type Score } from "../film/muskets/orders";
import { company, muzzle } from "../film/muskets/drill";
import { loading } from "../film/muskets/loading";
import { dropped } from "../film/muskets/kit";
import { readPart } from "../scripts/film/json/source";
import type { Sounding } from "../scripts/film/mix";

const score: Score = await Bun.file(
	new URL("../works/second-rank/field.json", import.meta.url),
).json();
const seed = 72519;
const { soldiers, shots } = compile(score, seed);
const role = (name: string) => soldiers.find((s) => s.role === name)!;

test("二列目の両軍は初めに一人一射、再装填した青だけが二発目を撃つ。弾着前に倒れず、倒れた後には撃たない", () => {
	expect(soldiers).toHaveLength(240);
	expect(score.cuts).toHaveLength(36);
	const first = shots.filter((s) => s.time < 22);
	expect(first).toHaveLength(78);
	expect(new Set(first.map((s) => s.i)).size).toBe(first.length);
	expect(first.filter((s) => s.victim !== undefined)).toHaveLength(28);
	expect(shots).toHaveLength(89);
	const repeats = shots.slice(first.length);
	expect(new Set(repeats.map((s) => s.i)).size).toBe(11);
	for (const shot of repeats) {
		const p = soldiers[shot.i]!;
		expect(p.unit).toBe(0);
		expect(p.again).toBe(shot.time);
		expect(shot.time - p.fire!).toBeGreaterThan(20);
		expect(shot.time - p.fire!).toBeLessThan(21);
		expect(p.load![1] + 1.55).toBeLessThanOrEqual(shot.time);
	}
	expect(
		soldiers.filter((p) => p.load && p.load[1] > 26.1 && p.again === undefined),
	).toHaveLength(9);
	const hits = shots.filter((q) => q.victim !== undefined);
	expect(hits).toHaveLength(33);
	expect(new Set(hits.map((q) => q.victim)).size).toBe(hits.length);
	expect(hits).toHaveLength(score.casualties.length);
	for (const { i, time, victim } of shots) {
		const gunner = soldiers[i]!;
		expect(time).toBeLessThan(gunner.fall ?? Infinity);
		if (gunner.rank) expect(gunner.fill![1]).toBeLessThan(time);
		if (victim === undefined) continue;
		const hit = soldiers[victim]!;
		expect(hit.unit).not.toBe(gunner.unit);
		expect(hit.fall! - time).toBeGreaterThanOrEqual(0.15);
		expect(hit.fall! - time).toBeLessThan(0.205);
	}
	expect(compile(score, seed)).toEqual({ soldiers, shots });
});

test("伍長が膝をつき、二列目が見下ろし、脇を通って撃ち返す。最初の射手は隣の兵より後に倒れる", () => {
	const front = role("corporal"),
		next = role("recruit"),
		mate = role("mate"),
		g = score.units[1];
	expect(front.fire).toBeUndefined();
	expect(front.style).toBe("knees");
	expect(mate.flinch).toBeGreaterThan(front.fall!);
	expect(soldiers.filter((s) => s.fill)).toHaveLength(7);
	expect(at(g, next, 8).nod).toBeGreaterThan(20);
	const p = at(g, front, front.fall!);
	expect(at(g, next, 8.31).x - p.x).toBeCloseTo(g.gap);
	const side = at(g, next, 9.215);
	expect(side.z - p.z).toBeGreaterThan(0.9);
	expect(side.walking).toBe(true);
	const step = at(g, next, 10.1);
	expect(step.x).toBeCloseTo(p.x - 0.25);
	expect(step.z).toBeCloseTo(p.z);
	expect(step.walking).toBe(false);
	expect(next.fire).toBe(12.56);
	expect(next.fire! - mate.fire!).toBeGreaterThan(0.8);
	expect(shots.find((q) => q.i === soldiers.indexOf(next))!.victim).toBe(
		soldiers.indexOf(role("marksman")),
	);
	expect(role("marksman").fall! - role("flanker").fall!).toBeGreaterThan(0.8);
	expect(at(g, next, 21.99).x).toBeLessThan(step.x - 6);
	expect(at(g, front, 21.99).x).toBe(p.x);
});

test("両軍の全射手は左右の手を銃に添え、ほぼ水平に撃ってから反動で跳ね上げる", async () => {
	const m = company(await people(), score, soldiers, seed);
	const rifle = (i: number, t: number) => m.rifle(i, m.pose(i, t).yaw);
	try {
		for (const { i, time } of shots) {
			const fired = rifle(i, time),
				end = muzzle(fired),
				aim = new Vector3(0, 0, 1).transformDirection(fired);
			expect(aim.x * score.units[soldiers[i]!.unit]!.facing).toBeGreaterThan(
				0.999,
			);
			expect(Math.abs(aim.y)).toBeLessThan(0.02);
			expect(end.y).toBeGreaterThan(1.36);
			expect(end.y).toBeLessThan(1.5);
			expect(
				new Vector3()
					.setFromMatrixPosition(fired)
					.distanceTo(m.palm(i, "right")),
			).toBeLessThan(1e-5);
			expect(
				new Vector3(0, 0, 0.308)
					.applyMatrix4(fired)
					.distanceTo(m.palm(i, "left")),
			).toBeLessThan(0.002);
			const lifted = rifle(i, time + 0.095);
			expect(new Vector3(0, 0, 1).transformDirection(lifted).y).toBeGreaterThan(
				0.108,
			);
			expect(muzzle(lifted).y - end.y).toBeGreaterThan(0.07);
			expect(muzzle(rifle(i, time)).distanceTo(end)).toBeLessThan(1e-6);
		}
		for (const [i, p] of soldiers.entries()) {
			if (!p.fall) continue;
			const atHand = rifle(i, p.fall + 0.126);
			const fall = (age: number) =>
				dropped(atHand, age, score.units[p.unit]!.facing, p.phase);
			const ground = fall(2);
			expect(muzzle(ground).y).toBeLessThan(0.1);
			expect(muzzle(ground).y).toBeGreaterThan(0);
			expect(muzzle(fall(0)).distanceTo(muzzle(atHand))).toBeLessThan(1e-5);
			expect(fall(4).equals(ground)).toBe(true);
		}
	} finally {
		m.crowd.dispose();
	}
});

test("どの斉射の開始音も銃口の火から1コマ以内。若い兵の一発も独立している", async () => {
	const { duration, sounds } = await readPart<{
		duration: number;
		sounds: Sounding[];
	}>("works/second-rank/sound.json");
	expect(duration).toBe(score.duration);
	const reports = sounds.filter(
		(c) => c.file.pathname.endsWith("/volley.mp3") && c.offset! < 0.5,
	);
	for (const g of score.units)
		for (const w of g.salvos) {
			expect(
				reports.some(
					(c) => Math.abs(c.at + (0.505 - c.offset!) / c.rate! - w.at) < 1 / 30,
				),
			).toBe(true);
		}
});

test("同じ弾での複数の被撃、まだ倒れていない人の補充、射撃の重複、逆順のカットを止める", () => {
	const bad = (change: (q: Score) => void) => {
		const q = structuredClone(score);
		change(q);
		return () => compile(q, seed);
	};
	expect(bad((q) => q.casualties.push(q.casualties[0]!))).toThrow("複数");
	expect(
		bad((q) => {
			q.casualties[0]!.fill![0] = 6.7;
		}),
	).toThrow("補充");
	expect(bad((q) => q.units[0].salvos.push(q.units[0].salvos[1]!))).toThrow(
		"発砲",
	);
	expect(
		bad((q) => {
			q.cuts[4]!.at = q.cuts[3]!.at;
		}),
	).toThrow("カメラ");
});

test("さく杖を上下する間は左手で長銃を支え、銃床は地面に付け、右手で棒を握る", async () => {
	const p = role("loader"),
		i = soldiers.indexOf(p),
		[a, b] = p.load!;
	const m = company(await people(), score, soldiers, seed);
	try {
		let high = 0,
			low = 2;
		for (let n = 0; n <= 108; n++) {
			const u = 0.58 + (0.22 * n) / 108,
				t = a + u * (b - a),
				state = loading(u);
			const gun = m.rifle(i, m.pose(i, t).yaw);
			const butt = new Vector3(0, 0, -0.325).applyMatrix4(gun);
			const cap = new Vector3(0, 0.038, 1.087 + state.rod).applyMatrix4(gun);
			const right = m.palm(i, "right");
			high = Math.max(high, right.y);
			low = Math.min(low, right.y);
			expect(butt.y).toBeGreaterThanOrEqual(0);
			expect(butt.y).toBeLessThan(0.025);
			expect(cap.distanceTo(right)).toBeLessThan(0.034);
			expect(
				new Vector3(0, 0, state.grip)
					.applyMatrix4(gun)
					.distanceTo(m.palm(i, "left")),
			).toBeLessThan(1e-5);
		}
		expect(high - low).toBeGreaterThan(0.35);
		expect(loading(0.5).rod).toBe(0);
		expect(loading(0.91).rod).toBe(0);
	} finally {
		m.crowd.dispose();
	}
});
test("若い兵は味方を追い越してからも走る。隊列が崩れても兵同士が重ならない", () => {
	const recruit = role("recruit"),
		mate = role("mate"),
		g = score.units[1];
	expect(recruit.sprint!.victim).toBe(soldiers.indexOf(role("guard")));
	expect(mate.fall).toBeGreaterThan(27.14);
	expect(at(g, recruit, 28.3).x).toBeLessThan(at(g, mate, 28.3).x - 4);
	expect(at(g, recruit, 27).x - at(g, recruit, 28).x).toBeGreaterThan(4);
	expect(at(score.units[0], role("guard"), 29.12).z).toBeGreaterThan(2.7);
	let min = Infinity;
	for (let f = 17 * 30; f < score.duration * 30; f++) {
		const here = soldiers
			.map((p) => at(score.units[p.unit]!, p, f / 30))
			.filter((p) => !p.down);
		for (const [i, a] of here.entries())
			for (let j = 0; j < i; j++) {
				const b = here[j]!,
					dx = a.x - b.x;
				if (Math.abs(dx) < 0.6) min = Math.min(min, Math.hypot(dx, a.z - b.z));
			}
	}
	expect(min).toBeGreaterThan(0.47);
});
test("十三人が踏み込み、両手で水平に突き、相手は刃先が体に届いてから倒れる", async () => {
	const m = company(await people(), score, soldiers, seed);
	try {
		let count = 0;
		for (const [i, p] of soldiers.entries()) {
			const s = p.sprint;
			if (s?.victim === undefined) continue;
			count++;
			const other = soldiers[s.victim]!;
			expect(other.unit).not.toBe(p.unit);
			expect(other.fall! - s.impact).toBeGreaterThan(0);
			expect(other.fall! - s.impact).toBeLessThan(1 / 30);
			const tip = (d: number) => {
				const pose = m.pose(i, s.impact + d);
				const gun = m.rifle(i, pose.yaw);
				const blade = new Vector3(0.046, 0.037, 1.416).applyMatrix4(gun);
				expect(blade.y).toBeGreaterThan(0.84);
				expect(blade.y).toBeLessThan(1.46);
				expect(
					m.palm(i, "right").distanceTo(m.palm(i, "left")),
				).toBeGreaterThan(0.285);
				return blade;
			};
			for (let f = -9; f <= 5; f++) tip(f / 30);
			const before = tip(-0.22),
				atHit = tip(0),
				after = tip(0.085);
			expect(before.x - atHit.x).toBeGreaterThan(0.91);
			expect(atHit.x - after.x).toBeGreaterThan(0.13);
			m.pose(s.victim, s.impact);
			const chest = new Vector3().setFromMatrixPosition(
				m.crowd.boneOf(s.victim, "spine_3"),
			);
			expect(atHit.distanceTo(chest)).toBeLessThan(0.15);
			expect(tip(0).distanceTo(atHit)).toBeLessThan(1e-6);
		}
		expect(count).toBe(13);
	} finally {
		m.crowd.dispose();
	}
});
test("装填中の発砲、同じ兵への二重の突撃、既に倒れた相手への突きは止める", () => {
	const q = structuredClone(score);
	q.units[0].salvos[2]!.at = 24.6;
	expect(() => compile(q, seed)).toThrow("再装填");
	const double = structuredClone(score);
	double.units[1].rush!.encounters.push([0, 1, "twist", 1.16]);
	expect(() => compile(double, seed)).toThrow("銃剣の相手");
	const dead = structuredClone(score);
	dead.units[1].rush!.encounters[0]![1] = 0;
	expect(() => compile(dead, seed)).toThrow("銃剣の相手");
});

test("両翼の士官が剣を振り下ろしてから撃つ。隣の銃より先に撃つ者と遅れる者がいる", async () => {
	const m = company(await people(), score, soldiers, seed);
	try {
		const officers = soldiers.filter((p) => p.commands);
		expect(officers).toHaveLength(4);
		for (const p of officers) {
			const i = soldiers.indexOf(p);
			expect(p.fire).toBeUndefined();
			for (const t of p.commands!) {
				m.pose(i, t - 0.38);
				const up = m.palm(i, "right");
				const at = m.pose(i, t + 0.14);
				const forward = m.palm(i, "right");
				expect(up.y - forward.y).toBeGreaterThan(0.4);
				expect(
					(forward.x - at.x) * score.units[p.unit]!.facing,
				).toBeGreaterThan(0.55);
			}
		}
		for (const g of score.units)
			for (const w of g.salvos) {
				expect(
					g
						.officers![w.officer!]!.slice(3)
						.some((t) => w.at > t + 0.2 && w.at - t < 1.5),
				).toBe(true);
				if (w.files[0] === w.files[1]) continue;
				const times = w.offsets!.filter(
					(_, i) =>
						!w.skip?.includes(
							w.files[0] + i * Math.sign(w.files[1] - w.files[0]),
						),
				);
				expect(
					times.filter((t, j) => j > 0 && times[j - 1]! > t).length,
				).toBeGreaterThanOrEqual(2);
			}
	} finally {
		m.crowd.dispose();
	}
});

test("白兵戦で青が退く一方で踏みとどまり、両軍が相手を替える。受けと銃床と銃剣はそれぞれ狙った所に届く", async () => {
	const { blows } = score.melee!;
	expect(blows).toHaveLength(210);
	expect(
		soldiers.filter((s) => s.unit === 0 && !s.fall && s.flee),
	).toHaveLength(
		soldiers.filter((s) => s.unit === 0 && !s.fall && !s.fight).length,
	);
	expect(
		soldiers.filter((s) => s.unit === 0 && !s.fall && s.flee).length,
	).toBeGreaterThan(25);
	const m = company(await people(), score, soldiers, seed);
	const point = (i: number, t: number) => {
		const gun = m.rifle(i, m.pose(i, t).yaw);
		return {
			tip: new Vector3(0.046, 0.037, 1.416).applyMatrix4(gun),
			butt: new Vector3(0, -0.036, -0.325).applyMatrix4(gun),
			grip: m.palm(i, "right"),
			chest: new Vector3().setFromMatrixPosition(m.crowd.boneOf(i, "spine_3")),
		};
	};
	const opponents = soldiers.map(() => new Set<number>());
	let blocks = 0,
		butts = 0;
	try {
		for (const [t, i, j, stroke, answer] of blows) {
			const a = soldiers[i]!,
				b = soldiers[j]!;
			expect(a.unit).not.toBe(b.unit);
			expect(t).toBeLessThan(a.fall ?? Infinity);
			expect(t).toBeLessThan(b.fall ?? Infinity);
			opponents[i]!.add(j);
			opponents[j]!.add(i);
			const by = point(i, t),
				to = point(j, t);
			if (answer === "beat") {
				const axis = to.tip.clone().sub(to.grip).normalize();
				const length = by.tip.clone().sub(to.grip).dot(axis);
				expect(length).toBeGreaterThan(0.2);
				expect(length).toBeLessThan(1.2);
				expect(
					by.tip.distanceTo(to.grip.clone().addScaledVector(axis, length)),
				).toBeLessThan(0.04);
				expect(by.tip.distanceTo(point(i, t + 0.18).tip)).toBeGreaterThan(0.65);
				blocks++;
			} else if (stroke === "butt") {
				expect(by.butt.distanceTo(to.chest)).toBeLessThan(0.13);
				expect(by.butt.distanceTo(point(i, t - 0.23).butt)).toBeGreaterThan(
					0.36,
				);
				butts++;
			} else expect(by.tip.distanceTo(to.chest)).toBeLessThan(0.1);
			if (answer === "knees" || answer === "twist")
				expect(b.fall! - t).toBeCloseTo(0.026);
		}
		expect(blocks).toBe(105);
		expect(butts).toBe(45);
		for (const u of [0, 1]) {
			expect(
				soldiers.filter((p, i) => p.unit === u && opponents[i]!.size >= 2)
					.length,
			).toBeGreaterThan(30);
			expect(soldiers.some((p) => p.unit === u && p.fight && p.fall)).toBe(
				true,
			);
		}
	} finally {
		m.crowd.dispose();
	}
});
test("合図より早い発砲、味方への攻撃、戦死後の再登場を禁じる", () => {
	const late = structuredClone(score);
	late.units[0].officers![0]![3] = 6;
	expect(() => compile(late, seed)).toThrow("射撃の合図");
	const wrong = structuredClone(score);
	wrong.melee!.blows[0]![2] = wrong.melee!.blows[0]![1];
	expect(() => compile(wrong, seed)).toThrow("白兵戦の相手");
	const dead = structuredClone(score);
	const fallen = dead.melee!.blows.find((b) => b[4] === "twist")!;
	dead
		.melee!.paths.find((p) => p[0] === fallen[2])!
		.push([fallen[0] + 1, 0, 1, 0]);
	expect(() => compile(dead, seed)).toThrow("白兵戦の時刻");
});
