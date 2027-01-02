import { expect, test } from "bun:test";
import { Vector3 } from "three";
import { riding } from "../film/riding";
import { performer, contactError } from "./riding.fixture";
import { motions } from "../src/people/motion";
import { poses } from "../src/people/pose";
import { builtFor } from "../src/acting";
import { acting } from "../src/acting/act";
import { handAt } from "../src/acting/arms";
import { createHorse, motion } from "../src/algorithms/horse";
import type { Around } from "../src/player";
import { model } from "./people.fixture";

const build = builtFor(model);
const missing = (): never => {
	throw Error("Unexpected prop");
};
const stage: Around = {
	groundAt: () => 0,
	seen: () => new Vector3(0, 1.75, 8),
	prop: missing,
	lying: missing,
	worn: missing,
	reach: missing,
	stature: missing,
	facing: missing,
	sits: () => false,
	feels: () => undefined,
};

test("乗馬用の鞍は、手に引く二本の手綱の分だけ軽くなり、はみの輪と座面は動く", () => {
	const values = { breed: "arab", tack: "saddle" } as const;
	const plain = createHorse(values, 7);
	const horse = createHorse(values, 7, { ridden: true });
	expect(plain.mount).toBeUndefined();
	expect(plain.leather!.index.length - horse.leather!.index.length).toBe(
		2 * 14 * 4 * 6,
	);
	expect(plain.metal!.position).toEqual(horse.metal!.position);
	expect(plain.cloth!.position).toEqual(horse.cloth!.position);
	expect(() => createHorse({ tack: "bridle" }, 1, { ridden: true })).toThrow(
		"鞍",
	);
	const { left, right, seat } = horse.mount!;
	expect(left[0]).toBeGreaterThan(0.02);
	expect(left[0]).toBeCloseTo(-right[0], 5);
	expect(seat[1]).toBeGreaterThan(horse.measures.high * 0.9);
	const pose = motion.horseAt(horse, {
		second: 1,
		seed: 7,
		acts: [],
		going: { gait: "canter", gone: 6, total: 20 },
	});
	for (const [bone, at] of [
		["ribs", seat],
		["head", left],
		["head", right],
	] as const) {
		const moved = motion.placeIn(horse.skeleton, pose, bone, at);
		expect(
			new Vector3(...moved).distanceTo(new Vector3(...at)),
		).toBeGreaterThan(0.001);
	}
});

test("異なる体格で鐙が両足から離れず、腰と肘が動き、片方だけ手綱を引ける", () => {
	const cases = [
		{ breed: "thoroughbred", seed: 321, sex: 1, height: 0.56 },
		{ breed: "kiso", seed: 73, sex: -1, height: -0.58 },
	] as const;
	for (const { breed, seed, sex, height } of cases) {
		const h = createHorse({ breed, tack: "saddle" }, 7, { ridden: true });
		const { seat, width } = h.mount!;
		const b = build({
			seed,
			sex,
			age: 30,
			pose: "plain",
			body: { height },
			wear: {
				top: "shirtTucked",
				bottom: "slim",
				shoes: "tallBoots",
				over: "none",
			},
		});
		const act = acting(b);
		const perform = (phase: number, pace = 1, right = 0) =>
			act(
				{
					at: [0, 0],
					yaw: 0,
					looks: { at: "road", how: 1 },
					rides: { seat, width, phase, pace, right },
				},
				2,
				stage,
			);
		const start = perform(0);
		const y: number[] = [],
			bend: number[] = [];
		for (let i = 0; i <= 48; i++) {
			const { bones, root, down } = perform(i / 48);
			expect(down).toEqual({ left: false, right: false });
			y.push(bones.at("hips").y);
			bend.push(bones.at("left_elbow").z);
			for (const side of ["left", "right"] as const) {
				const sign = side === "left" ? 1 : -1;
				const { high, ball } = b.feet[side];
				const sole = ball
					.clone()
					.setY(-high)
					.applyQuaternion(bones.turn(side + "_foot"))
					.add(bones.at(side + "_foot"))
					.applyMatrix4(root);
				expect(Math.abs(sole.x)).toBeGreaterThan(width);
				expect(sign * bones.at(side + "_knee").x).toBeGreaterThan(width);
				const planted = ball
					.clone()
					.setY(-high)
					.applyQuaternion(start.bones.turn(side + "_foot"))
					.add(start.bones.at(side + "_foot"))
					.applyMatrix4(start.root);
				expect(sole.distanceTo(planted)).toBeLessThan(0.0001);
				const palm = handAt(bones, b, side).palm;
				expect(palm.z - bones.at("hips").z).toBeGreaterThan(b.arm * 0.68);
				expect(sign * palm.x).toBeGreaterThan(0.045);
			}
		}
		expect(Math.max(...y) - Math.min(...y)).toBeGreaterThan(0.03);
		expect(Math.max(...bend) - Math.min(...bend)).toBeGreaterThan(0.02);
		const rest = perform(0, 0),
			pulled = perform(0, 0, 1);
		const change = (side: "left" | "right") =>
			handAt(pulled.bones, b, side).palm.sub(handAt(rest.bones, b, side).palm);
		expect(change("right").z).toBeLessThan(-0.04);
		expect(change("right").y).toBeGreaterThan(0.05);
		expect(change("left").length()).toBeLessThan(0.005);
		for (const replay of [perform(1), perform(0)]) {
			for (const joint of [
				"left_foot",
				"right_hand",
				"hips",
				"left_knee",
				"head",
			]) {
				expect(
					replay.bones.at(joint).distanceTo(start.bones.at(joint)),
				).toBeLessThan(1e-6);
			}
		}
		const clip = motions(
			{ rig: b.rig, joints: b.joints, sight: [...b.sight], age: 30 },
			poses.plain!.make(),
		).find((m) => m.name === "ride")!;
		expect(clip.at(0).hips.distanceTo(clip.at(clip.seconds).hips)).toBeLessThan(
			1e-6,
		);
		expect(
			clip.at(0).hips.distanceTo(clip.at(clip.seconds * 0.25).hips),
		).toBeGreaterThan(0.01);
	}
}, 15000);

test("三つの歩様で発進し、曲がり、停止する。鞍の揺れと手足が巻き戻しでも同期する", async () => {
	const h = createHorse({ breed: "kiso", tack: "saddle" }, 7, { ridden: true });
	const rider = await performer({
		seed: 921,
		age: 32,
		pose: "plain",
		wear: {
			top: "shirtTucked",
			bottom: "slim",
			shoes: "tallBoots",
			over: "none",
		},
	});
	const pair = riding(h, rider);
	const total = 19;
	const way = (d: number) => ({
		x: 12 * (1 - Math.cos(d / 12)),
		z: 12 * Math.sin(d / 12),
		yaw: d / 12,
	});
	const who = build({ seed: 921, age: 32, pose: "plain" });
	const clips = motions(
		{ rig: who.rig, joints: who.joints, sight: [...who.sight], age: 32 },
		poses.plain!.make(),
	);
	try {
		for (const [gait, clipName, peaks] of [
			["walk", "rideWalk", 2],
			["trot", "rideTrot", 2],
			["canter", "rideCanter", 1],
		] as const) {
			const clip = clips.find((m) => m.name === clipName)!;
			const y = Array.from(
				{ length: 64 },
				(_, i) => clip.at((i * clip.seconds) / 64).hips.y,
			);
			expect(
				y.filter((v, i) => v > y[(i + 63) % 64]! && v >= y[(i + 1) % 64]!)
					.length,
			).toBe(peaks);
			expect(
				clip.at(0).hips.distanceTo(clip.at(clip.seconds).hips),
			).toBeLessThan(1e-6);
			const route = motion.paced(gait, total, h.measures.high);
			const pose = (second: number) => {
				const gone = route.gone(second);
				pair.travel({
					second,
					seed: 7,
					acts: [],
					going: { gait, total, gone, way },
				});
				pair.object.updateMatrixWorld(true);
				expect(contactError(pair, rider)).toBeLessThan(0.0001);
				const p = way(gone);
				expect(
					pair.object.position.distanceTo(new Vector3(p.x, 0, p.z)),
				).toBeLessThan(0.000001);
				expect(pair.object.rotation.y).toBeCloseTo(p.yaw, 7);
				return pair.links.flatMap((l) => [
					...l.palm.toArray(),
					...l.bit.toArray(),
					...l.sole.toArray(),
				]);
			};
			const saved = pose(route.seconds * 0.44);
			for (let i = 0; i <= 72; i++) pose((route.seconds * i) / 72);
			expect(
				motion.strideAt({ gait, gone: 0, total }, h.measures.high).calm,
			).toBe(0);
			expect(
				motion.strideAt({ gait, gone: total, total }, h.measures.high).calm,
			).toBe(0);
			expect(pose(route.seconds * 0.44)).toEqual(saved);
		}
	} finally {
		pair.dispose();
		rider.actor.dispose();
	}
}, 15000);
