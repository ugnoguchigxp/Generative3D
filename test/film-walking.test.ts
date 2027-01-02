import { expect, test } from "bun:test";
import { walkMotion, type WalkMotion } from "../film/walking";
import { acting } from "../src/acting/act";
import { gap, onStage } from "../src/play/ways";
import { both, placed, player, soleOf } from "./acting.fixture";

const body = { speed: 1.2, quickening: 1.2, turning: 1.7 };
const from = 2;
const at = [3, -2] as const;
const yaw = Math.PI - 0.4;
const distance = 2;
const quarter = Math.PI / 2;

const ends = [
	["straight", 0, 2, 0],
	["curve-right", -1, 1, -quarter],
	["curve-left", 1, 1, quarter],
	["backward", 0, -2, 0],
	["right-then-straight", -2, 0, -quarter],
	["left-then-straight", 2, 0, quarter],
	["back-and-forth", 0, 0, 0],
] as const satisfies readonly (readonly [WalkMotion, number, number, number])[];

test.each(ends)(
	"%s starts and stops at the intended place and facing",
	(kind, x, z, angle) => {
		const motion = walkMotion(kind, { body, at, yaw, from, distance });
		const end = motion.at(motion.to);
		expect(motion.at(from - 1)).toEqual({ at, yaw });
		expect(motion.at(motion.to + 1)).toEqual(end);
		expect(gap(end.at, onStage({ at, yaw }, [x, 0, z]))).toBeLessThan(1e-9);
		expect(end.yaw).toBeCloseTo(yaw + angle, 9);
		expect(end.walk).toBeUndefined();
		for (const [i, step] of motion.way.slice(1).entries()) {
			expect(step.when).toBeGreaterThan(motion.way[i]!.when);
			expect(step.gone).toBeGreaterThanOrEqual(motion.way[i]!.gone);
		}
		const middle = (from + motion.to) / 2;
		const drawn = motion.at(middle);
		expect(drawn.walk?.way).toBe(motion.way);
		motion.at(motion.to);
		motion.at(from);
		expect(motion.at(middle)).toEqual(drawn);
	},
);

test("forward and backward steps stay on the same line and face the same way", () => {
	const forward = walkMotion("straight", { body, distance });
	const backward = walkMotion("backward", { body, distance });
	expect(backward.to).toBeGreaterThan(forward.to);
	for (const [sign, { way }] of [
		[1, forward],
		[-1, backward],
	] as const) {
		for (const [i, step] of way.entries()) {
			expect(step.yaw).toBe(0);
			expect(step.at[0]).toBe(0);
			expect(sign * step.at[1]).toBeGreaterThanOrEqual(
				sign * (way[i - 1]?.at[1] ?? 0),
			);
		}
	}
});

test.each(["curve-right", "curve-left"] as const)(
	"%s changes heading while moving around the corner",
	(kind) => {
		const { way } = walkMotion(kind, { body, distance });
		const rounded = way.filter(
			({ yaw }) => Math.abs(yaw) > 1e-5 && Math.abs(yaw) < quarter - 1e-5,
		);
		expect(rounded.length).toBeGreaterThan(1);
		for (const step of rounded) {
			expect(step.pace).toBeGreaterThan(0);
			expect(Math.abs(step.at[0])).toBeGreaterThan(0);
			expect(step.at[1]).toBeLessThan(distance / 2);
		}
	},
);

test.each([
	["right-then-straight", -1],
	["left-then-straight", 1],
] as const)(
	"%s finishes even a full turn before the actor moves",
	(kind, sign) => {
		const motion = walkMotion(kind, { body, from, distance, turnDegrees: 360 });
		const turned = motion.way.findLast(({ gone }) => gone === 0)!;
		const halfway = motion.at((from + turned.when) / 2);
		expect(halfway.at).toEqual([0, 0]);
		expect(halfway.yaw).toBeCloseTo(sign * Math.PI);
		expect(turned.yaw).toBeCloseTo(sign * 2 * Math.PI);
		expect(motion.way.slice(2).every((step) => step.yaw === turned.yaw)).toBe(
			true,
		);
		expect(gap(motion.at(motion.to).at, [0, distance])).toBeLessThan(1e-9);
	},
);

test("the return walk turns at each end and can start the next lap in the same pose", () => {
	const motion = walkMotion("back-and-forth", { body, distance });
	const tip = motion.way.filter(({ at }) => at[1] === distance);
	expect(tip.map(({ yaw, pace }) => [yaw, pace])).toEqual([
		[0, 0],
		[-Math.PI, 0],
	]);
	expect(motion.way.every(({ at }) => at[0] === 0)).toBe(true);
	const end = motion.at(motion.to);
	const again = walkMotion("back-and-forth", {
		body,
		distance,
		...end,
		from: motion.to,
	});
	expect(again.at(again.from - 1e-6)).toEqual(end);
	expect(motion.way.at(-1)!.gone).toBeCloseTo(distance * 2);
});

test("all seven walks keep a foot down without sinking into the floor", () => {
	const fps = 30;
	const one = player({
		seed: 763184,
		age: 38,
		sex: -0.8,
		blend: "westAfrican",
	});
	const act = acting(one.built);
	const around = { ...one.scene(0).around, groundAt: () => 0 };
	const feet = both.map((side) => ({ side, sole: soleOf(one, side) }));
	for (const [kind] of ends) {
		const motion = walkMotion(kind, { body, distance: 2.4 });
		const end = Math.ceil(motion.to * fps);
		for (let frame = Math.floor(motion.from * fps); frame <= end; frame++) {
			const time = frame / fps;
			const acted = act(motion.at(time), time, around);
			expect(acted.down.left || acted.down.right).toBe(true);
			const pose = placed(one, acted);
			for (const { side, sole } of feet) {
				const points = pose.shape(sole);
				let low = Infinity;
				for (let i = 1; i < points.length; i += 3)
					low = Math.min(low, points[i]!);
				expect(low).toBeGreaterThan(-0.01);
				if (acted.down[side]) expect(low).toBeLessThan(0.01);
			}
		}
	}
});
