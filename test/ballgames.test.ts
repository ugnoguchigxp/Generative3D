/** Baseball and football: when a ball goes from one to another, and that a hand, a foot, a head or a bat is where it is met. */
import { describe, expect, test } from "bun:test";
import { Vector3 } from "three";
import { acting } from "../src/acting/act";
import { ballgameShape } from "../src/acting/ballgame-things";
import { BALLS, BAT } from "../src/acting/ballgames";
import { handAt } from "../src/acting/arms";
import { takes } from "../src/acting/takes-told";
import { BALL_MOVES, type BallMove } from "../src/play/ballgames";
import type { PersonNow } from "../src/play";
import type { Around } from "../src/player";
import { played, wrong } from "./acted.fixture";
import { player } from "./acting.fixture";

const does = (who: string, how: BallMove, to?: string) => ({
	do: "gesture",
	who,
	how,
	...(to && { to }),
});

describe("between two", () => {
	test.each([
		["pitch", "bat"],
		["pitch", "catch-low"],
		["throw-ball", "catch-ball"],
		["throw-ball", "scoop-ball"],
		["pass-ball", "trap-ball"],
		["shoot-ball", "save-ball"],
		["head-ball", "save-ball"],
		["pitch-side", "bunt"],
		["pitch-under", "knee-catch"],
		["pitch", "swing-miss"],
		["long-ball", "chest-trap"],
		["long-ball", "volley"],
		["throw-in", "thigh-trap"],
		["throw-in", "head-ball"],
		["pass-ball", "dive-head"],
		["long-ball", "catch-high"],
	] as const)("%s, and %s as it is there", (sends, gets) => {
		const { move, when } = played([
			[does("ann", sends, "ben"), does("ben", gets, "ann")],
		]);
		const [a, b] = [move("ann", "gesture"), move("ben", "gesture")];
		if (a.act !== "gesture" || b.act !== "gesture") throw new Error("no move");
		if (sends === "head-ball") return expect(a.rally).toBeUndefined();
		expect(a.from + a.rally!.until!).toBeCloseTo(
			b.from + BALL_MOVES[gets].strikes,
			6,
		);
		expect(a.rally!.until).toBeGreaterThan(BALL_MOVES[sends].strikes);
		expect(b.rally).toEqual({ sent: true });
		// (What the table says of each is when they do so.)
		expect(when("e0-0").to).toBeCloseTo(a.to, 6);
		expect(when("e0-1").to).toBeCloseTo(b.to, 6);
	});
	test.each(["ann", undefined])(
		"one catch is matched once with source %s",
		(to) => {
			const ann = does("ann", "throw-ball", "ben");
			const cat = does("cat", "pitch", "ben");
			const sends = to ? [cat, ann] : [ann, cat];
			const { move } = played([[...sends, does("ben", "catch-ball", to)]], {
				besides: ["cat"],
				at: { cat: "glasshouse" },
			});
			const [throwing, pitching, catching] = ["ann", "cat", "ben"].map((who) =>
				move(who, "gesture"),
			);
			if (
				throwing?.act !== "gesture" ||
				pitching?.act !== "gesture" ||
				catching?.act !== "gesture"
			)
				throw new Error("no move");
			expect(throwing.from + throwing.rally!.until!).toBeCloseTo(
				catching.from + BALL_MOVES["catch-ball"].strikes,
				6,
			);
			expect(pitching.rally).toBeUndefined();
			expect(catching.rally).toEqual({ sent: true });
		},
	);
	test("a swing that misses has the ball go by to the catcher", () => {
		const { move } = played(
			[
				[
					does("ann", "pitch", "cat"),
					does("ben", "swing-miss", "ann"),
					does("cat", "catch-low", "ann"),
				],
			],
			{ besides: ["cat"], at: { cat: "glasshouse" } },
		);
		const [a, b, c] = ["ann", "ben", "cat"].map((who) => move(who, "gesture"));
		if (a?.act !== "gesture" || b?.act !== "gesture" || c?.act !== "gesture")
			throw new Error("no move");
		expect(c.rally).toEqual({ sent: true });
		expect(b.rally).toEqual({ lost: true });
		const caught = a.from + a.rally!.until!;
		expect(c.from + BALL_MOVES["catch-low"].strikes).toBeCloseTo(caught, 6);
		expect(b.from + BALL_MOVES["swing-miss"].strikes).toBeLessThan(
			caught + 1e-6,
		);
	});
	test("whoever plays alone waits for nobody, and nobody does so with something in both arms", () => {
		const { move } = played([[does("ann", "shoot-ball")]]);
		expect(move("ann", "gesture")).not.toHaveProperty("rally");
		const peach = { props: { peach: "giant-peach" }, at: { peach: "ann" } };
		expect(wrong([[does("ann", "pitch")]], peach)).toEqual([
			["e0-0", "held", "ann", "peach"],
		]);
		expect(wrong([[does("ann", "shoot-ball")]], peach)).toEqual([]);
	});
});

const around = {
	groundAt: () => 0,
	sits: () => false,
} as unknown as Around;
const at = (how: BallMove, since: number): PersonNow => ({
	at: [0, 0],
	yaw: 0,
	gesture: { how, since, long: BALL_MOVES[how].long },
});
const kit = { top: "gameShirt", bottom: "gameShorts", shoes: "footballBoots" };
const people = [
	{ seed: 4, sex: 1, age: 27, wear: kit },
	{ seed: 9, sex: -1, age: 31, strong: "left", wear: kit },
	{ seed: 22, sex: 1, age: 30, body: { height: 2 }, wear: kit },
	{ seed: 7, sex: 1, age: 25, wear: { mitt: "fielder" } },
	{ seed: 7, sex: 1, age: 25, wear: { mitt: "fielder", mittHand: "right" } },
].map((asked) => {
	const { built } = player(asked);
	return { asked, built, act: acting(built) };
});
const moves = Object.keys(BALL_MOVES) as BallMove[];

describe.each(people)("as a body does it: $asked", ({ asked, built, act }) => {
	test.each([
		["bat", 0.24],
		["swing-miss", 0.24],
		["bunt", 0.5],
	] as const)(
		"both hands are round the bat as long as it lasts: %s",
		(how, most) => {
			const { strikes } = BALL_MOVES[how];
			for (let t = -0.8; t < 0.9; t += 1 / 30) {
				const { bones, plays } = act(at(how, strikes + t), 4, around);
				const to = plays!.bat!.clone().invert();
				const highs = (["left", "right"] as const).map((side) => {
					const { palm } = handAt(bones, built, side);
					const { x, y, z } = palm.applyMatrix4(to);
					expect(Math.hypot(x, z)).toBeLessThan(BAT.grip + 0.024);
					return y;
				});
				for (const high of highs) {
					expect(high).toBeGreaterThan(0.02);
					expect(high).toBeLessThan(most);
				}
				// The strong hand is the upper one.
				const [left, right] = highs as [number, number];
				expect(left > right).toBe(built.plays.strong === "left");
			}
		},
	);
	test("no wrist is bent as no wrist bends", () => {
		for (const how of moves) {
			const { long } = BALL_MOVES[how];
			for (let t = 0.5; t < long - 0.5; t += 1 / 15) {
				const { bones } = act(at(how, t), 4, around);
				for (const side of ["left", "right"] as const) {
					const [elbow, hand] = ["elbow", "hand"].map((it) =>
						bones.at(`${side}_${it}`),
					) as [Vector3, Vector3];
					const fingers = built.hands[side].fingers
						.clone()
						.applyQuaternion(bones.turn(`${side}_hand`));
					const bent = fingers.angleTo(hand.sub(elbow)) * (180 / Math.PI);
					expect(`${how} ${side} ${t.toFixed(2)} ${bent < 75}`).toBe(
						`${how} ${side} ${t.toFixed(2)} true`,
					);
				}
			}
		}
	});
	test("a ball is where it is met, and goes on from there", () => {
		for (const how of moves) {
			if (how === "dribble") continue;
			const { strikes } = BALL_MOVES[how];
			const { bones, plays, root } = act(at(how, strikes), 4, around);
			const r = plays!.wide / 2;
			const ball = plays!.ball!.at;
			// (Never in the ground.)
			expect(ball.clone().applyMatrix4(root).y).toBeGreaterThan(r - 0.012);
			const near = (name: string) => bones.at(name).distanceTo(ball);
			const { throws, strong } = built.plays;
			const catches = throws === "left" ? "right" : "left";
			const foot = () => near(`${strong}_foot`) - 0.1;
			const thrown = () => near(`${throws}_hand`);
			const caught = () => near(`${catches}_hand`);
			const both = () => Math.max(near("left_hand"), near("right_hand"));
			const head = () => near("head") - 0.1;
			const least = {
				pitch: thrown,
				"pitch-side": thrown,
				"pitch-under": thrown,
				"throw-ball": thrown,
				"catch-ball": caught,
				"scoop-ball": caught,
				"catch-low": caught,
				"knee-catch": caught,
				"save-ball": both,
				"catch-high": both,
				"throw-in": both,
				"head-ball": head,
				"dive-head": head,
				"shoot-ball": foot,
				"long-ball": foot,
				volley: foot,
				"pass-ball": foot,
				"trap-ball": foot,
				"chest-trap": () => near("spine_3") - 0.2,
				"thigh-trap": () => near(`${strong}_knee`) - 0.15,
				bat: () => 0,
				bunt: () => 0,
				"swing-miss": () => 0,
			}[how]();
			expect(`${how} ${least < r + 0.13}`).toBe(`${how} true`);
			const then = act(at(how, strikes + 1 / 240), 4, around).plays!.ball!.at;
			expect(then.distanceTo(ball)).toBeLessThan(0.2);
		}
	});
	test("an arm never leaps from one side to the other", () => {
		const steps = 120;
		// (Those with a glove do what is done with one, and the others the rest.)
		const gloved = "mitt" in asked.wear;
		for (const how of moves) {
			if (/^(pitch|throw-b|catch-[bl]|scoop|knee)/.test(how) !== gloved)
				continue;
			const was = new Map<string, { at: Vector3; fast: number }>();
			for (let i = 0; i < BALL_MOVES[how].long * steps; i++) {
				const { bones } = act(at(how, i / steps), 4, around);
				for (const side of ["left", "right"])
					for (const joint of ["elbow", "hand"]) {
						const name = `${side}_${joint}`;
						const now = bones.at(name);
						const last = was.get(name);
						const fast = last ? now.distanceTo(last.at) * steps : 0;
						// (Whoever throws has the ball off a hand that gains that much itself.)
						const most =
							joint === "hand" && /^(pitch|throw-b)/.test(how) ? 12 : 9;
						if (last && i > 1 && fast - last.fast > most)
							throw new Error(
								`${how}: ${name} leaps at ${(i / steps).toFixed(2)}, ${fast.toFixed(0)} m/s`,
							);
						was.set(name, { at: now, fast });
					}
			}
		}
	}, 30_000);
	test("an arm that swings back in a kick hangs from its shoulder", () => {
		// (With the upper arm level, a short sleeve is seen from its end: as if there were none.)
		for (const how of ["shoot-ball", "long-ball", "pass-ball"] as const) {
			const { strikes } = BALL_MOVES[how];
			for (let t = -0.1; t < 0.4; t += 0.05) {
				const { bones } = act(at(how, strikes + t), 4, around);
				const { strong } = built.plays;
				const [from, to] = ["arm", "elbow"].map((it) =>
					bones.at(`${strong}_${it}`),
				) as [Vector3, Vector3];
				const falls = (from.y - to.y) / from.distanceTo(to);
				expect(falls).toBeGreaterThan(0.25);
			}
		}
	});
	test.each(["save-ball", "dive-head", "knee-catch"] as const)(
		"nobody who is down is in the ground: %s",
		(how) => {
			const { strikes } = BALL_MOVES[how];
			for (let t = -0.4; t < 2; t += 0.05) {
				const { bones } = act(at(how, strikes + t), 4, around);
				for (const name of [
					"head",
					"left_elbow",
					"right_elbow",
					"left_arm",
					"right_arm",
					"hips",
					"left_knee",
					"right_knee",
				])
					expect(`${name} ${t.toFixed(2)} ${bones.at(name).y > 0.005}`).toBe(
						`${name} ${t.toFixed(2)} true`,
					);
			}
		},
	);
	test("a ball that is stopped on the breast or on a thigh comes down before them", () => {
		for (const how of ["chest-trap", "thigh-trap"] as const) {
			const { strikes, long } = BALL_MOVES[how];
			const high = (t: number) =>
				act(at(how, strikes + t), 4, around).plays!.ball!.at;
			let last = high(0.1).y;
			for (let t = 0.1; t < 0.4; t += 0.02) {
				expect(high(t).y).toBeLessThan(last + 0.01);
				last = high(t).y;
			}
			expect(high(long - strikes - 0.02).y).toBeCloseTo(BALLS.football / 2, 1);
			expect(high(1).z).toBeGreaterThan(0.1);
		}
	});
});

test("balls and bats are as large as they are played with, and all their faces look out", () => {
	for (const name of ["baseball", "football", "oldFootball", "bat"] as const) {
		const { position, index } = ballgameShape(name);
		const corner = (v: number) => new Vector3().fromArray(position, v * 3);
		const middle = new Vector3(0, name === "bat" ? BAT.long / 2 : 0, 0);
		let volume = 0;
		for (let i = 0; i < index.length; i += 3) {
			const [a, b, c] = [0, 1, 2].map((k) =>
				corner(index[i + k]!).sub(middle),
			) as [Vector3, Vector3, Vector3];
			volume += a.dot(b.cross(c)) / 6;
		}
		const wide = name === "baseball" ? BALLS.baseball : BALLS.football;
		const whole = name === "bat" ? 0.0013 : (Math.PI * wide ** 3) / 6;
		expect(volume).toBeGreaterThan(0.85 * whole);
		expect(volume).toBeLessThan(1.15 * whole);
	}
});

test("what was recorded begins and ends with the move, and is met when it says", () => {
	for (const [how, { moments }] of Object.entries(takes)) {
		const { strikes, long } = BALL_MOVES[how as keyof typeof takes];
		// (Hundredths of a second: to the nearest frame.)
		expect(Math.min(...moments.map(Math.abs))).toBeLessThan(0.5);
		expect(moments[0]! / -100).toBeCloseTo(strikes, 2);
		expect(moments.at(-1)! / 100).toBeLessThan(long - strikes);
	}
});
