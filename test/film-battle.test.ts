import { expect, test } from "bun:test";
import { archeryKit, sight } from "../film/battle/bow";
import { DRAWS, LOOSED, bowAt } from "../src/play/archery";
import { flanking } from "../film/battle/flank";
import { Box3, Vector3 } from "three";
import { arrowAt, board, missile } from "../film/battle";
import { rankFile } from "../film/battle/files";
import { release } from "../film/battle/armour";
import { cast } from "../film/cast";
import { people } from "../film/people";
import { melee } from "../film/battle/melee";
import { line } from "../film/battle/line";
import { volley } from "../film/battle/volley";
import { bashGap, fighter, site } from "../film/battle/fighter";
import {
	drill,
	impact,
	moved,
	validateBattle,
	type Score,
} from "../film/battle/drill";
import { readPart } from "../scripts/film/json/source";
import { textureBrush } from "./riding.fixture";

const { score } = await readPart<{ score: Score }>(
	"works/shield-line/timing.json",
);
const roles: Record<string, Record<string, unknown>> = await Bun.file(
	new URL("../works/shield-line/cast.json", import.meta.url),
).json();

test("盾の列は4場の中で構えから着弾、反撃、追撃までを映す", () => {
	validateBattle(score, roles);
	expect(score.fields.map((f) => f.start)).toEqual([0, 11, 17, 29]);
	expect(score.fields.flatMap((f) => f.cuts)).toHaveLength(25);
	const first = score.fields[0]!;
	expect(first.rain!.count + first.attacks.length).toBe(23);
	const wall = first.formations[first.rain!.into]!;
	expect(wall.era).toBe("roman");
	expect(wall.brace![0]).toBeLessThan(
		first.rain!.at + first.rain!.flight * 0.94,
	);
	expect(wall.brace![1]).toBeGreaterThan(
		first.rain!.at + first.rain!.flight * 1.06 + 0.4,
	);
	for (const f of score.fields)
		for (const a of f.attacks) {
			const defender = f.orders.find((o) => o.role === a.to)!;
			const t = impact(a);
			expect(drill(f, defender, t - 0.01).hit).toBe(0);
			expect(drill(f, defender, t + 0.085).hit).toBeGreaterThan(0.5);
			if (a.how === "loose" || a.how === "rush")
				expect(drill(f, defender, t).high).toBe(1);
		}
	const [flee, follow] = score.fields[3]!.formations;
	expect(moved(flee!.move, 0.7)).toBe(0);
	expect(moved(flee!.move, 1.15)).toBeLessThan(0);
	expect(moved(follow!.move, 1.15)).toBe(0);
	expect(moved(follow!.move, 5)).toBeGreaterThan(9);
});

test("矢じりの位置と向きは発射から着弾まで同じ放物線上で、逆送りでも再現する", () => {
	const from = new Vector3(-11, 1.5, 1),
		to = new Vector3(9, 1.5, 0.8);
	const sample = (t: number) => arrowAt(from, to, t, 1.4);
	expect(sample(0).point).toEqual(from);
	expect(sample(1.4).point).toEqual(to);
	expect(sample(0.7).point.y).toBeCloseTo(1.5 + 4.905 * 0.7 ** 2, 6);
	const last = sample(1.39);
	expect(last.axis.y).toBeLessThan(0);
	expect(sample(0.01).axis.y).toBeGreaterThan(0);
	expect(
		sample(1.391)
			.point.sub(sample(1.389).point)
			.normalize()
			.distanceTo(last.axis),
	).toBeLessThan(1e-9);
	expect(sample(1.39)).toEqual(last);
	expect(() => arrowAt(from, to, 0, 0)).toThrow();
});

test("装備、飛行時間、標的、同じ手の重複、隊列、カメラの破綻は読み込み時に止める", () => {
	for (const change of [
		(s: Score) => delete s.fields[1]!.orders[0]!.ride,
		(s: Score) => (s.fields[0]!.orders[0]!.shield = "round"),
		(s: Score) => (s.fields[0]!.attacks[0]!.flight = -1),
		(s: Score) => (s.fields[0]!.cuts[0]!.arrow = "archer"),
		(s: Score) => (s.fields[2]!.orders[0]!.charge = [2.8, 5]),
		(s: Score) => (s.fields[2]!.orders[1]!.collapse = "twist"),
		(s: Score) => (s.fields[2]!.orders[2]!.fall = 4.3),
		(s: Score) => (s.fields[2]!.attacks[0]!.to = "absent"),
		(s: Score) => (s.fields[2]!.attacks[0]!.mark = [0.45, 0]),
		(s: Score) => s.fields[2]!.attacks.push({ ...s.fields[2]!.attacks[0]! }),
		(s: Score) => (s.fields[0]!.rain!.into = 12),
		(s: Score) => (s.fields[2]!.formations[0]!.press = [3, 5, 0]),
		(s: Score) => (s.fields[2]!.formations[1]!.disorder = 1.5),
		(s: Score) =>
			(s.fields[3]!.formations[0]!.move = [
				[1, 0],
				[0.2, 1],
			]),
		(s: Score) => (s.fields[1]!.cuts[0]!.follow = "absent"),
		(s: Score) => (s.fields[1]!.cuts[1]!.at = 0),
	]) {
		const changed = structuredClone(score);
		change(changed);
		expect(() => validateBattle(changed, roles)).toThrow();
	}
});

function battleTextures() {
	// Keep the real skeleton and grips. The boot and tunic textures are painted in the Chromium preview.
	const painter = textureBrush(),
		offscreen = globalThis.OffscreenCanvas;
	globalThis.OffscreenCanvas = class {
		getContext() {
			return document.createElement("canvas").getContext("2d");
		}
	} as never;
	return () => {
		painter.mockRestore();
		globalThis.OffscreenCanvas = offscreen;
	};
}

test("配役の骨格と装具で馬上槍、歩兵の槍と剣、盾の打ち込みが盾面の1cm以内に届く", async () => {
	const restore = battleTextures();
	try {
		const make = await cast();
		let seen = 0;
		for (const f of score.fields.slice(1, 3)) {
			const bodies = await Promise.all(
				f.orders.map((o) => fighter(make, roles[o.role]!, o)),
			);
			try {
				for (const a of f.attacks) {
					const i = f.orders.findIndex((o) => o.role === a.by),
						j = f.orders.findIndex((o) => o.role === a.to);
					const by = bodies[i]!,
						to = bodies[j]!;
					const now = (n: number, t: number) => {
						const state = drill(f, f.orders[n]!, t);
						bodies[n]!.pose(t, state);
						return state;
					};
					const aim = () => {
						now(j, a.at);
						const point = to.shield!.localToWorld(site(to.shield!, a.mark));
						by.strike(now(i, a.at), point);
						if (a.how === "bash")
							return Math.abs(bashGap(by.shield!, to.shield!));
						return by.muzzle.distanceTo(point);
					};
					const gap = aim();
					if (a.how === "thrust") {
						const track = (dt: number) => {
							const t = a.at + dt;
							const target = now(j, t);
							to.strike(target);
							by.strike(
								now(i, t),
								to.shield!.localToWorld(site(to.shield!, a.mark)),
							);
							const joint = (b: typeof by, name: string) =>
								b.root.getObjectByName(name)!.getWorldPosition(new Vector3());
							return {
								front: joint(by, "left_foot"),
								rear: joint(by, "right_foot"),
								hip: joint(by, "hips"),
								defending: joint(to, "hips"),
								stepping: joint(to, "right_foot"),
							};
						};
						const load = track(-0.39),
							lift = track(-0.25),
							land = track(-0.12),
							touch = track(0),
							yielded = track(0.24);
						expect(lift.front.y - land.front.y).toBeGreaterThan(0.04);
						expect(land.front.x - load.front.x).toBeGreaterThan(0.25);
						expect(load.rear.distanceTo(touch.rear)).toBeLessThan(0.002);
						expect(land.front.distanceTo(touch.front)).toBeLessThan(0.002);
						expect(touch.hip.x - land.hip.x).toBeGreaterThan(0.06);
						expect(land.hip.y - touch.hip.y).toBeGreaterThan(0.025);
						expect(yielded.defending.x - touch.defending.x).toBeGreaterThan(
							0.11,
						);
						expect(yielded.stepping.x - touch.stepping.x).toBeGreaterThan(0.17);
					}
					if (a.how === "rush") {
						const joint = (name: string) =>
							by.root
								.getObjectByName("right_" + name)!
								.getWorldPosition(new Vector3());
						const reach = joint("hand").sub(joint("arm"));
						expect(reach.x).toBeGreaterThan(0.38);
						expect(reach.z).toBeGreaterThan(0.18);
					}
					expect(gap).toBeLessThan(0.01);
					now(i, a.at + 0.27);
					now(j, a.at - 0.7);
					expect(aim()).toBeCloseTo(gap, 7);
					seen++;
				}
			} finally {
				for (const b of bodies) b.dispose();
			}
		}
		expect(seen).toBe(7);
	} finally {
		restore();
	}
}, 60000);

test("走行中は腰の高さを保ち、初撃を振り抜くまで腰と切っ先が進む", async () => {
	const restore = battleTextures();
	try {
		const make = await cast();
		const field = score.fields[2]!;
		for (const a of field.attacks.slice(0, 2)) {
			const order = field.orders.find((o) => o.role === a.by)!;
			const target = field.orders.find((o) => o.role === a.to)!;
			const by = await fighter(make, roles[order.role]!, order);
			const to = await fighter(make, roles[target.role]!, target);
			try {
				const pin = site(to.shield!, a.mark);
				const sample = (dt: number) => {
					const t = a.at + dt;
					to.pose(t, drill(field, target, t));
					const s = drill(field, order, t);
					by.pose(t, s);
					by.strike(s, to.shield!.localToWorld(pin.clone()));
					return {
						hip: by.root
							.getObjectByName("hips")!
							.getWorldPosition(new Vector3()),
						tip: by.muzzle.clone(),
					};
				};
				const hips = Array.from(
					{ length: 19 },
					(_, i) => sample(-1.5 + i / 20).hip.y,
				);
				expect(Math.max(...hips) - Math.min(...hips)).toBeLessThan(0.09);
				expect(Math.min(...hips)).toBeGreaterThan(0.88);
				const advance = Array.from(
					{ length: 21 },
					(_, i) => sample((i - 18) / 30).hip.x * order.facing,
				);
				expect(
					Math.min(...advance.slice(1).map((x, i) => x - advance[i]!)),
				).toBeGreaterThan(0.009);
				const before = sample(-1 / 30).tip,
					impact = sample(0).tip,
					after = sample(1 / 30).tip;
				if (a.how === "slash") {
					expect(before.y - impact.y).toBeGreaterThan(0.08);
					expect(impact.y - after.y).toBeGreaterThan(0.09);
					expect(impact.y - sample(0.17).tip.y).toBeGreaterThan(0.75);
				} else {
					expect((impact.x - before.x) * order.facing).toBeGreaterThan(0.015);
				}
				expect(sample(0).tip.distanceTo(impact)).toBeLessThan(1e-7);
			} finally {
				by.dispose();
				to.dispose();
			}
		}
	} finally {
		restore();
	}
}, 60000);

test("膝、肩、前の三通りに崩れ、離れた装具の接地も逆送りで再現する", async () => {
	const restore = battleTextures();
	try {
		const make = await cast();
		for (const collapse of ["knees", "twist", "forward"] as const) {
			const field = structuredClone(score.fields[2]!);
			const o = field.orders.find((it) => it.fall !== undefined)!;
			o.collapse = collapse;
			const b = await fighter(make, roles[o.role]!, o);
			try {
				b.prepareFall(field);
				const at = (dt: number) => {
					const t = o.fall! + dt;
					const state = drill(field, o, t);
					b.pose(t, state);
					b.strike(state);
					const joint = (name: string) =>
						b.root.getObjectByName(name)!.getWorldPosition(new Vector3());
					return {
						head: joint("head"),
						hip: joint("hips"),
						knee: joint("right_knee"),
						hand: joint("left_hand"),
						board: b.shield!.position.clone(),
					};
				};
				const knee = at(0.47),
					rest = at(1.35);
				if (collapse === "knees") {
					expect(knee.knee.y).toBeLessThan(0.1);
					expect(knee.head.y).toBeGreaterThan(0.98);
				} else if (collapse === "twist") {
					expect(knee.head.y).toBeLessThan(0.92);
					expect(rest.hip.x).toBeLessThan(-1.35);
				} else expect(rest.head.x).toBeGreaterThan(-0.4);
				expect(rest.head.y).toBeLessThan(0.35);
				expect(rest.head.y).toBeGreaterThan(0.08);
				expect(rest.hip.y).toBeLessThan(0.36);
				expect(rest.board.distanceTo(rest.hand)).toBeGreaterThan(0.49);
				for (const prop of [b.shield!, b.root.children[1]!]) {
					const floor = new Box3().setFromObject(prop, true).min.y;
					expect(floor).toBeGreaterThanOrEqual(0);
					expect(floor).toBeLessThan(0.015);
				}
				at(-0.12);
				expect(at(1.35).board.distanceTo(rest.board)).toBeLessThan(1e-7);
				expect(at(0.47).head.distanceTo(knee.head)).toBeLessThan(1e-7);
			} finally {
				b.dispose();
			}
		}
	} finally {
		restore();
	}
}, 60000);

test("弓を引く前のコマを先に描かなくても斉射を途中から再生できる", async () => {
	const restore = battleTextures();
	try {
		const model = await people();
		const field = score.fields[0]!;
		const rain = { ...field.rain!, count: 1, columns: 1, into: 0 };
		const wall = {
			...field.formations[field.rain!.into]!,
			columns: 1,
			count: 1,
		};
		const troop = line(model, [wall], 114)!;
		try {
			const arrows = await volley(model, rain, 308, troop, wall);
			try {
				const at = (t: number) => {
					troop.draw(t);
					arrows.draw(t);
					const dart = arrows.root.children.at(-1)!;
					return { visible: dart.visible, point: dart.position.clone() };
				};
				const end = rain.at + rain.flight + 1;
				const after = at(end);
				expect(after.visible).toBe(true);
				expect(at(0).visible).toBe(false);
				expect(at(rain.at + 0.6).point.distanceTo(after.point)).toBeGreaterThan(
					1,
				);
				expect(at(end).point.distanceTo(after.point)).toBeLessThan(1e-7);
			} finally {
				arrows.dispose();
			}
		} finally {
			troop.dispose();
		}
	} finally {
		restore();
	}
}, 60000);

test("単体の長盾と矢でも、矢じりが湾曲した盾の表面を追う", () => {
	const shield = board("long"),
		dart = missile();
	try {
		const box = new Box3().setFromObject(dart, true);
		expect(Math.abs(box.max.z)).toBeLessThan(0.001);
		expect(box.min.z).toBeLessThan(-0.8);
		const mark: [number, number] = [0.17, 0.25];
		const anchor = site(shield, mark);
		expect(anchor.z).toBeCloseTo(0.116, 3);
		expect(site(shield).z - anchor.z).toBeGreaterThan(0.12);
		const from = new Vector3(-1.3, 0.81, 1.4);
		const { point, axis } = arrowAt(from, anchor, 0.52, 0.52);
		dart.position.copy(point);
		dart.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), axis);
		shield.add(dart);
		for (const tilt of [-0.65, -0.12]) {
			shield.rotation.set(tilt, -Math.PI / 2, 0);
			shield.position.set(9.6, 1.4 + tilt * 0.25, 1);
			const impact = shield.localToWorld(anchor.clone());
			const tip = dart.localToWorld(new Vector3(0, 0, box.max.z));
			expect(tip.distanceTo(impact)).toBeLessThan(0.001);
		}
	} finally {
		release(shield);
	}
});

test("隣り合う兵は別々に攻めて受け、巻き戻しても同じ兵同士が向き合う", () => {
	const clash = score.fields[2]!;
	const row = (index: number) =>
		Array.from({ length: 10 }, (_, i) =>
			rankFile(clash.formations[index]!, i, 96131 + 13 * clash.start),
		);
	const a = row(2),
		b = row(3);
	const stamp = a.map((m) => m.at(4.66));
	const pitches = stamp.map((it) => it.pitch);
	expect(Math.max(...pitches) - Math.min(...pitches)).toBeGreaterThan(19);
	let contacts = 0;
	for (let t = 3; t < 6.7; t += 0.025) {
		for (const [i, file] of a.entries()) {
			if (file.at(t).lean > 0.985) {
				expect(b[i]!.at(t + 0.125).lean).toBeLessThan(-0.5);
				contacts++;
			}
		}
	}
	expect(contacts).toBeGreaterThan(18);
	expect(a.map((m) => m.at(4.66))).toEqual(stamp);
});
test("敗走と追撃の間、向きを変える時刻は分かれても隣の兵の足元を通らない", () => {
	const f = score.fields[3]!;
	const troops = f.formations.flatMap((g) =>
		Array.from({ length: g.count }, (_, i) => ({
			place: rankFile(g, i, 96131 + 13 * f.start),
			mounted: g.mount,
		})),
	);
	const turns = troops.slice(0, 64).map((p) => p.place.location(0.8).turned);
	expect(Math.min(...turns)).toBeLessThan(0.1);
	expect(Math.max(...turns)).toBeGreaterThan(0.94);
	let least = Infinity;
	for (let i = 0; i < 180; i++) {
		const men = troops.map((m) => ({
			...m.place.location(i / 30),
			mounted: m.mounted,
		}));
		for (const [k, a] of men.entries())
			for (let j = 0; j < k; j++) {
				const b = men[j]!,
					mounted = a.mounted || b.mounted;
				const dz = (a.z - b.z) / (mounted ? 0.86 : 0.54);
				if (Math.abs(dz) > 2) continue;
				const dx =
					(a.x - b.x) / (a.mounted && b.mounted ? 2.5 : mounted ? 1.4 : 0.53);
				least = Math.min(least, dx * dx + dz * dz);
			}
	}
	expect(least).toBeGreaterThanOrEqual(1);
});

test("奥の斬り合いは組ごとに違い、倒れた兵の横を抜けて次の列まで斬り込む", async () => {
	const f = score.fields[2]!,
		duels = f.duels!;
	const model = await people();
	const troop = line(model, f.formations, 96131 + 13 * f.start, duels)!;
	const skirmish = melee(model, duels, 96131 + 523, troop)!;
	const frame = (t: number) => {
		troop.draw(t);
		skirmish.draw(t);
	};
	const head = (n: number) =>
		new Vector3().setFromMatrixPosition(skirmish.cast.boneOf(n, "head"));
	const tip = (n: number) =>
		skirmish.players[n]!.sword.localToWorld(new Vector3(0, 0, skirmish.reach));
	try {
		expect(duels.length).toBeGreaterThanOrEqual(15);
		let base = 0,
			falls = 0,
			relays = 0,
			through = 0;
		const poses = skirmish.players;
		for (const d of duels) {
			for (const [when, side, how] of d.blows) {
				frame(when);
				const n = side === "greek" ? 0 : 1;
				const mark = poses[base + 1 - n]!.shield.localToWorld(
					new Vector3(0, how === "slash" ? 0.16 : 0, 0.19),
				);
				expect(tip(base + n).distanceTo(mark)).toBeLessThan(0.01);
			}
			const [last, side] = d.blows.at(-1)!;
			const loser = base + (side === "greek" ? 1 : 0);
			if (d.defeat) {
				falls++;
				frame(last + 1.12);
				const rest = head(loser),
					dropped = poses[loser]!.shield.position.clone();
				expect(rest.y).toBeLessThan(0.35);
				expect(dropped.y).toBeLessThan(0.33);
				frame(last - 0.03);
				expect(head(loser).y).toBeGreaterThan(1.12);
				frame(last + 1.12);
				expect(head(loser).distanceTo(rest)).toBeLessThan(1e-6);
				expect(poses[loser]!.shield.position.distanceTo(dropped)).toBeLessThan(
					1e-6,
				);
			}
			if (d.pass !== undefined) {
				through++;
				const t = d.pass,
					runner = poses[base + 2]!.place;
				const dir = side === "greek" ? 1 : -1;
				expect((runner(t + 0.33).x - runner(t - 0.33).x) * dir).toBeGreaterThan(
					0.85,
				);
				expect((runner(t).z - poses[loser]!.place(t).z) * dir).toBeGreaterThan(
					0.82,
				);
			}
			if (d.into) {
				relays++;
				const [g, c, time] = d.into;
				frame(time);
				const next = new Vector3().setFromMatrixPosition(
					troop.pin(g, c, 0, 0.08)(),
				);
				expect(tip(base + 2).distanceTo(next)).toBeLessThan(0.01);
			}
			base += d.pass === undefined ? 2 : 3;
		}
		expect([falls, through, relays]).toEqual([9, 6, 4]);
		let distance = Infinity;
		for (let k = 0; k < 360; k++) {
			const points = poses.map((p) => p.place(k / 30));
			for (const [i, p] of points.entries())
				for (const q of points.slice(i + 1))
					distance = Math.min(distance, Math.hypot(p.x - q.x, p.z - q.z));
		}
		expect(distance).toBeGreaterThan(0.74);
	} finally {
		skirmish.dispose();
		troop.dispose();
	}
});

test("追撃では走る相手の背中に穂先が届き、馬は倒れた兵の脇を抜ける", async () => {
	const f = score.fields[3]!,
		a = f.attacks.find((a) => a.how === "pursue")!;
	const rider = f.orders.find((o) => o.role === a.by)!,
		runner = f.orders.find((o) => o.role === a.to)!;
	const restore = battleTextures();
	try {
		const make = await cast();
		const horse = await fighter(make, roles[rider.role]!, rider),
			man = await fighter(make, roles[runner.role]!, runner);
		try {
			man.prepareFall(f);
			const sample = (dt: number) => {
				const t = a.at + dt;
				const thrust = drill(f, rider, t),
					flee = drill(f, runner, t);
				man.pose(t, flee);
				man.strike(flee);
				const back = man.back();
				horse.pose(t, thrust);
				horse.strike(thrust, thrust.attack ? back : undefined);
				return {
					miss: horse.muzzle.distanceTo(back),
					horse: horse.focus.clone(),
					runner: man.focus.clone(),
					head: man.root
						.getObjectByName("head")!
						.getWorldPosition(new Vector3()),
				};
			};
			const approach = sample(-0.24),
				hit = sample(0),
				down = sample(1.28);
			expect(approach.miss).toBeGreaterThan(0.28);
			expect(hit.miss).toBeLessThan(0.01);
			expect(
				(hit.runner.x - approach.runner.x) * runner.facing,
			).toBeGreaterThan(0.5);
			expect((down.head.x - hit.head.x) * runner.facing).toBeGreaterThan(1);
			expect(down.head.y).toBeLessThan(0.3);
			expect(Math.abs(down.head.z - down.horse.z)).toBeGreaterThan(0.75);
			expect((down.horse.x - down.head.x) * runner.facing).toBeGreaterThan(2);
			expect(sample(0).miss).toBeCloseTo(hit.miss, 7);
		} finally {
			horse.dispose();
			man.dispose();
		}
	} finally {
		restore();
	}
});

test("味方を狙う突破、早すぎる通過、相手が逆向きの追撃を止める", () => {
	const changed = structuredClone(score);
	const d = changed.fields[2]!.duels![0]!;
	d.into![0] = 0;
	expect(() => validateBattle(changed, roles)).toThrow("突破の相手");
	d.into![0] = 1;
	d.pass = d.blows.at(-1)![0];
	expect(() => validateBattle(changed, roles)).toThrow("突破の時刻");
	const reversed = structuredClone(score);
	reversed.fields[3]!.orders.find((o) => o.flee)!.facing = 1;
	expect(() => validateBattle(reversed, roles)).toThrow("攻防の装備");
});

test("正面と横の二人を一人が受け、助けに入る兵が二撃目を止める", async () => {
	const f = score.fields[2]!,
		play = f.flank!,
		g = play.groups[0]!;
	const order = Object.keys(play.tracks),
		[officer, front, flank, relief] = [
			"leader",
			"front",
			"flank",
			"relief",
		].map((n) => order.indexOf(n)) as [number, number, number, number];
	const cast = flanking(play);
	const at = (id: number, t: number) => cast[id]!.place(g.at + t / g.speed);
	expect(cast[officer]!.side).toBe(cast[relief]!.side);
	expect(cast[front]!.side).toBe(cast[flank]!.side);
	expect(cast[front]!.side).not.toBe(cast[officer]!.side);
	expect([0, 0.8, 1.54].map((t) => officer + at(officer, t).enemy!)).toEqual([
		front,
		flank,
		front,
	]);
	expect(Math.cos(at(officer, 0).yaw - at(officer, 0.8).yaw)).toBeLessThan(
		-0.5,
	);
	expect(at(flank, 1.54).move).toBe("checked");
	expect(at(relief, 1.88).enemy! + relief).toBe(flank);
	expect(at(officer, 2.48).move).toBe("slash");
	expect(at(flank, 3.4).down).toBeGreaterThan(0.4);
	expect(
		cast.filter((m, i) => i % order.length === officer && m.side === "greek")
			.length,
	).toBeGreaterThan(7);
	const mixed = cast.map((m) => ({ ...m.place(6), side: m.side }));
	for (const [side, sign] of [
		["greek", 1],
		["roman", -1],
	] as const) {
		expect(
			mixed.filter((m) => m.side === side && m.x * sign > 3.5).length,
		).toBeGreaterThan(15);
	}
	const fight = melee(await people(), [], 96131, undefined, play)!;
	try {
		const contact = (t: number, by: number, to: number, how: string) => {
			fight.draw(g.at + t / g.speed);
			const mark = fight.players[to]!.shield.localToWorld(
				new Vector3(0, how === "slash" ? 0.16 : 0, 0.19),
			);
			const point = fight.players[by]!.sword.localToWorld(
				new Vector3(0, 0, fight.reach),
			);
			expect(point.distanceTo(mark)).toBeLessThan(0.01);
			return point;
		};
		const first = contact(0.8, flank, officer, "slash");
		for (const [t, by, to, how] of play.hits.filter((b) => b[0] >= 0))
			contact(t, order.indexOf(by), order.indexOf(to), how);
		expect(
			contact(0.8, flank, officer, "slash").distanceTo(first),
		).toBeLessThan(1e-7);
	} finally {
		fight.dispose();
	}
	const bad = structuredClone(score);
	bad.fields[2]!.flank!.hits[0]![2] = "front";
	expect(() => validateBattle(bad, roles)).toThrow("攻撃相手");
});

test("古参兵は一人を斬り倒し、別の二人に挟まれた味方の横まで走って敵を引き受ける", () => {
	const scene = score.fields[2]!,
		play = scene.flank!,
		cast = flanking(play);
	const veteran = cast.find((p) => p.id === "veteran")!;
	const young = cast.find((p) => p.id === "young")!;
	const archer = cast.find((p) => p.id === "bowman")!;
	const first = cast.find((p) => p.id === "hunter")!;
	const target = (p: typeof veteran, t: number) =>
		cast[cast.indexOf(p) + p.place(t).enemy!]!.key;
	const kill = first.fall!,
		intercept = play.groups[0]!.at + 1.88;
	expect(veteran.place(kill).move).toBe("slash");
	expect(target(veteran, kill)).toBe(first.key);
	expect(target(archer, play.groups[0]!.at + 0.8)).toBe(young.key);
	const run = veteran.place(9.24);
	expect(run.move).toBe("run");
	expect(first.place(9.24).down).toBeGreaterThan(0.7);
	expect(veteran.place(kill).x - veteran.place(intercept).x).toBeGreaterThan(
		2.8,
	);
	expect(target(veteran, intercept)).toBe(archer.key);
	expect(target(archer, intercept)).toBe(veteran.key);
	expect(veteran.place(intercept).move).toBe("slash");
	expect(archer.place(intercept).move).toBe("checked");
	expect(veteran.place(9.24)).toEqual(run);
	const shot = scene.cuts.findLast((c) => c.at <= kill)!;
	expect(scene.cuts.findLast((c) => c.at <= intercept)).toBe(shot);
	expect(shot.travel![1]).toBeLessThan(intercept);
	let turn = 0,
		step = 0;
	for (let i = 1; i <= 60; i++) {
		const a = veteran.place(kill + i / 30),
			b = veteran.place(kill + (i - 1) / 30);
		turn = Math.max(turn, Math.acos(Math.min(1, Math.cos(a.yaw - b.yaw))));
		step = Math.max(step, Math.hypot(a.x - b.x, a.z - b.z));
	}
	expect(turn).toBeLessThan(0.38);
	expect(step).toBeLessThan(0.15);
});

test("別の組との攻防にも両者の盾と剣が届き、元の相手に空振りしない", async () => {
	const play = score.fields[2]!.flank!,
		cast = flanking(play),
		ids = new Map(cast.map((p, i) => [p.key, i]));
	const groups = new Set<string>(),
		fighters = new Set<string>();
	const fight = melee(await people(), [], 96131, undefined, play)!;
	try {
		for (const [time, by, to, how] of play.links!.hits) {
			const a = ids.get(by)!,
				b = ids.get(to)!;
			if (by.split(".")[0] !== to.split(".")[0])
				for (const key of [by, to]) {
					fighters.add(key);
					groups.add(key.split(".")[0]!);
				}
			const p = cast[a]!.place(time),
				q = cast[b]!.place(time);
			expect(p.move).toEqual(how);
			expect(a + p.enemy!).toEqual(b);
			expect(b + q.enemy!).toEqual(a);
			expect(q.down).toBe(0);
			fight.draw(time);
			const blade = fight.players[a]!.sword.localToWorld(
				new Vector3(0, 0, fight.reach),
			);
			const mark = fight.players[b]!.shield.localToWorld(
				new Vector3(0, how === "slash" ? 0.16 : 0, 0.19),
			);
			expect(blade.distanceTo(mark)).toBeLessThan(0.01);
		}
	} finally {
		fight.dispose();
	}
	expect(groups.size).toBe(play.groups.length);
	expect(fighters.size).toBeGreaterThanOrEqual(79);
	for (const [i, actor] of cast.entries()) {
		for (const time of actor.strikes) {
			if (time >= 12) continue;
			const j = i + actor.place(time).enemy!;
			expect(j + cast[j]!.place(time).enemy!).toBe(i);
			expect(["block", "checked"]).toContain(cast[j]!.place(time).move);
		}
	}
	let nearest = Infinity;
	for (let n = 113; n < 360; n++) {
		const live = cast.map((p) => p.place(n / 30)).filter((p) => !p.down);
		for (const [i, p] of live.entries())
			for (let j = 0; j < i; j++) {
				const q = live[j]!;
				nearest = Math.min(nearest, (p.x - q.x) ** 2 + (p.z - q.z) ** 2);
			}
	}
	expect(Math.sqrt(nearest)).toBeGreaterThan(0.85);
});

test("加勢先の同士討ち、転倒後の再戦、合流点の重複を禁じる", () => {
	const bad = structuredClone(score),
		links = bad.fields[2]!.flank!.links!;
	const end = links.hits.find((h) => h[2] === "2.leader" && h[7] === "twist")!;
	const original = end[1];
	end[1] = "2.relief";
	expect(() => validateBattle(bad, roles)).toThrow("攻撃相手");
	end[1] = original;
	links.hits.push([10, "2.leader", "2.front", "jab", 7, 9, 40]);
	expect(() => validateBattle(bad, roles)).toThrow("転倒後");
	links.hits.pop();
	links.paths[original]!.via!.push([end[0], 8, 9]);
	expect(() => validateBattle(bad, roles)).toThrow("経路");
});

test("後列の二十人も引き切ってから仰角を取り、それぞれの矢の向きと位置を引き継ぐ", async () => {
	const restore = battleTextures();
	try {
		const field = score.fields[0]!,
			model = await people(),
			rain = field.rain!,
			kit = archeryKit();
		const troop = line(model, field.formations, 96131)!;
		try {
			const arrows = await volley(
				model,
				rain,
				96131 + 915,
				troop,
				field.formations[rain.into]!,
			);
			try {
				expect(arrows.shots.length).toBe(20);
				for (const shot of arrows.shots) {
					const { draw, bow, when, dart } = shot;
					draw(when);
					const axis = new Vector3(0, 0, 1).applyQuaternion(dart.quaternion);
					const from = dart.position.clone();
					expect(dart.visible).toBe(false);
					expect(axis.y).toBeGreaterThan(0.16);
					expect(kit.direction(bow.matrix).distanceTo(axis)).toBeLessThan(1e-6);
					expect(kit.point(bow.matrix).distanceTo(from)).toBeLessThan(1e-6);
					draw(when + DRAWS[1] - LOOSED);
					expect(Math.abs(kit.direction(bow.matrix).y)).toBeLessThan(0.02);
					draw(when - 0.03);
					expect(kit.direction(bow.matrix).distanceTo(axis)).toBeLessThan(
						0.004,
					);
					expect(dart.visible).toBe(false);
					draw(when);
					expect(dart.position.distanceTo(from)).toBeLessThan(1e-7);
					draw(when + 1 / 30);
					expect(dart.visible).toBe(true);
					expect(dart.position.distanceTo(from)).toBeGreaterThan(0.9);
				}
			} finally {
				arrows.dispose();
			}
		} finally {
			troop.dispose();
		}
	} finally {
		restore();
	}
}, 60000);

test("三人の射手が弦を頬の外で引き、放すまで引き手を添える", async () => {
	const restore = battleTextures();
	try {
		const make = await cast(),
			f = score.fields[0]!;
		const archers = f.orders.filter((o) => o.weapon === "bow");
		expect(archers).toHaveLength(3);
		for (const o of archers) {
			const role = roles[o.role]!,
				built = make.actors.built(role),
				a = f.attacks.find((a) => a.by === o.role)!;
			const actor = await fighter(make, role, o);
			try {
				const bow = actor.bowstring!,
					kit = archeryKit();
				const order = f.orders.find((o) => o.role === a.to)!;
				const defender = await fighter(make, roles[order.role]!, order);
				const target = new Vector3();
				try {
					const t = impact(a);
					defender.pose(t, drill(f, order, t));
					const shield = defender.shield!;
					target.copy(shield.localToWorld(site(shield, a.mark)));
				} finally {
					defender.dispose();
				}
				actor.pose(a.at, drill(f, o, a.at), target);
				const start = actor.muzzle.clone();
				expect(start.distanceTo(target)).toBeGreaterThan(48);
				const tangent = arrowAt(start, target, 0, a.flight!).axis;
				expect(tangent.y).toBeGreaterThan(0.17);
				expect(tangent.y).toBeLessThan(0.24);
				const measure = (dt: number) => {
					const t = a.at + dt;
					actor.pose(t, drill(f, o, t));
					actor.root.updateMatrixWorld(true);
					const hand = (side: "left" | "right") =>
						built.hands[side].palm
							.clone()
							.applyMatrix4(
								actor.root.getObjectByName(side + "_hand")!.matrixWorld,
							);
					const pulls = bowAt("shoot", LOOSED + dt).pulled;
					const nock = new Vector3(...bow.draws!.string(pulls)).applyMatrix4(
						bow.object.matrix,
					);
					const grip = new Vector3(...bow.grips.right!.palm).applyMatrix4(
						bow.object.matrix,
					);
					const head = actor.root
						.getObjectByName("head")!
						.getWorldPosition(new Vector3());
					return {
						nock,
						axis: kit.direction(bow.object.matrix),
						tip: kit.point(bow.object.matrix),
						grip,
						clear: nock.z - head.z,
						draw: nock.distanceTo(hand("right")),
						hold: grip.distanceTo(hand("left")),
					};
				};
				const level = measure(DRAWS[1] - LOOSED),
					lifting = measure(-0.5),
					loose = measure(0);
				expect(Math.abs(level.axis.y)).toBeLessThan(0.02);
				expect(lifting.axis.y).toBeGreaterThan(level.axis.y + 0.045);
				expect(loose.axis.y).toBeGreaterThan(lifting.axis.y + 0.04);
				expect(loose.grip.y - level.grip.y).toBeGreaterThan(0.1);
				expect(loose.tip.distanceTo(start)).toBeLessThan(1e-6);
				expect(loose.axis.distanceTo(tangent)).toBeLessThan(1e-6);
				expect(measure(-1 / 30).axis.distanceTo(tangent)).toBeLessThan(0.003);
				// The same actor aiming at a nearby shield has a short, nearly flat flight.
				measure(DRAWS[1] - LOOSED);
				const short = sight(
					kit,
					bow.object.matrix,
					actor.root
						.getObjectByName("spine_2")!
						.getWorldPosition(new Vector3()),
					level.tip.clone().add(new Vector3(20, 0, 0)),
					0.5,
				);
				expect(
					Math.abs(level.axis.clone().applyQuaternion(short.angle).y),
				).toBeLessThan(0.065);
				const first = measure(-0.32);
				for (const t of [-1.38, -1.21, -1, -0.62, -0.28, -0.033, 0]) {
					const pose = measure(t);
					expect(pose.clear).toBeGreaterThan(0.135);
					expect(pose.draw).toBeLessThan(0.082);
					expect(pose.hold).toBeLessThan(0.04);
				}
				expect(measure(0.08).draw).toBeGreaterThan(0.52);
				expect(measure(-0.32).nock.distanceTo(first.nock)).toBeLessThan(1e-7);
			} finally {
				actor.dispose();
			}
		}
	} finally {
		restore();
	}
});
