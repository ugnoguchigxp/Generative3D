/** What people do of themselves (../src/play/manners.ts), as bodies do it: without a leap, and with no hand in what they wear. */
import { expect, test } from "bun:test";
import { Line3, Vector3 } from "three";
import { acting } from "../src/acting/act";
import { handAt } from "../src/acting/arms";
import { borneBy, pondered } from "../src/acting/manners";
import { deepIn } from "../src/acting/trunk";
import { Bones } from "../src/acting/turns";
import type { PersonNow } from "../src/play";
import {
	bearings,
	type Bears,
	mannersAt,
	type Tells,
	tellings,
} from "../src/play/manners";
import type { Around } from "../src/player";
import { asked, both, FRAME, palmOf, placed, player } from "./acting.fixture";

/** Each way of bearing arms after each that it may come after; and then whatever may be told with, out of three of them. */
const goes: Bears["arms"][] = [
	"hanging",
	"clasped",
	"hips",
	"folded",
	"clasped",
	"folded",
	"hips",
	"clasped",
	"hanging",
	"folded",
	"hanging",
	"hips",
	"hanging",
	"behind",
	"hanging",
];
const SHIFTS = 1.9;
const talks = 2 * goes.length + SHIFTS;
const LONG = 2.4;
const ends = talks + tellings.length * (LONG + 0.05);
/** They tell each as they stand in one way or another: `who` says in which. */
const manners = (who: number): { bears: Bears[]; tells: Tells[] } => ({
	bears: [
		...goes.map((arms, i) => ({ arms, weight: [1, -1, 0][i % 3]!, at: 2 * i })),
		...tellings.map((_, i) => ({
			arms: (["hanging", "clasped", "folded"] as const)[(who + i) % 3]!,
			weight: 0,
			at: talks + i * (LONG + 0.05) - SHIFTS,
		})),
	].map(({ at, ...it }) => ({ ...it, from: at, to: at + SHIFTS })),
	tells: tellings.map((how, i) => {
		const from = talks + i * (LONG + 0.05);
		return { from, to: from + LONG, how, much: 1 };
	}),
});
/** They look at something beside them all the time. */
const now = (second: number, does: ReturnType<typeof manners>): PersonNow => ({
	at: [0, 0],
	yaw: 0,
	looks: { at: "it", how: 1 },
	...(second > talks && {
		says: { since: second - talks, long: ends - talks },
	}),
	manners: mannersAt(does, second),
});
const around = {
	groundAt: () => 0,
	seen: () => new Vector3(1.4, 1, 1.8),
} as unknown as Around;

const people = asked.map((who) => player(who));
const acts = people.map(({ built }) => acting(built));

test("nothing jumps while they go from one way of standing to the next, and tell something with their hands", () => {
	const most = { hand: 0, head: 0, foot: 0 };
	let at = "";
	for (const who of [0, 5, 13, 20, 21]) {
		const one = people[who]!;
		const does = manners(who);
		let last: Record<string, Vector3> = {};
		for (let second = 0; second < ends; second += FRAME) {
			const body = placed(one, acts[who]!(now(second, does), second, around));
			const is: Record<string, Vector3> = {};
			for (const name of [
				...both.flatMap((it) => [`${it}_hand`, `${it}_foot`]),
				"head",
			]) {
				is[name] = body.joint(name);
				const part = name.replace(/.*_/, "") as keyof typeof most;
				const far = last[name] ? is[name].distanceTo(last[name]) : 0;
				if (far > most[part]) {
					most[part] = far;
					if (part === "hand") at = `${who} at ${second.toFixed(2)}`;
				}
			}
			last = is;
		}
	}
	if (process.env.ACTING) console.log(most, at);
	expect(at && most.hand).toBeLessThan(0.03);
	expect(most.head).toBeLessThan(0.02);
	expect(most.foot).toBeLessThan(0.0005);
}, 60_000);

test("no palm goes into what they wear, however they stand and whatever they tell", () => {
	const worst = { much: -Infinity, who: "" };
	for (const [who, one] of people.entries()) {
		const own = one.built.body.bears!;
		const palms = both.map((side) => palmOf(one, side));
		const { bears, tells } = manners(who);
		const suits = bears.map((it) => ({
			...it,
			arms: own.includes(it.arms) ? it.arms : ("hanging" as const),
		}));
		for (let second = 0; second < ends; second += 0.11) {
			const acted = acts[who]!(
				now(second, { bears: suits, tells }),
				second,
				around,
			);
			const body = placed(one, acted);
			// (As their breast has it: that turns and bends with what they do.)
			const back = new Vector3();
			const hips = body.joint("hips");
			for (const palm of palms) {
				const at = body.shape(palm);
				for (let i = 0; i < at.length; i += 3) {
					back.fromArray(at, i);
					back.x -= hips.x;
					back.y -= one.built.lift;
					const much = deepIn(one.built.trunk, back);
					if (much > worst.much)
						Object.assign(worst, {
							much,
							who: `${who} at ${second.toFixed(2)}`,
						});
				}
			}
		}
	}
	if (process.env.ACTING) console.log(worst);
	expect(worst.much < 0.03 ? "" : `${worst.who}: ${worst.much}`).toBe("");
}, 60_000);

test("most people can stand in every way", () => {
	for (const how of bearings) {
		const can = people.filter(({ built }) => built.body.bears!.includes(how));
		expect(can.length).toBeGreaterThan(0.8 * people.length);
	}
});

test("forearms stay clear of the trunk in think and folded poses", () => {
	for (const [who, one] of people.entries()) {
		const { built } = one;
		const checkForearm = (label: string, apply: (bones: Bones) => void) => {
			const bones = new Bones(built, built.idle.at(0));
			apply(bones);
			for (const side of both) {
				const elbow = bones.at(`${side}_elbow`);
				const hand = bones.at(`${side}_hand`);
				for (let k = 2; k <= 10; k++) {
					const depth = deepIn(built.trunk, elbow.clone().lerp(hand, k / 10));
					expect([who, label, side, k, depth < 0.02, depth]).toEqual([
						who,
						label,
						side,
						k,
						true,
						depth,
					]);
				}
			}
		};
		checkForearm("think", (bones) => pondered(bones, built, "right", 1, false));
		if (built.body.bears!.includes("folded"))
			checkForearm("folded", (bones) =>
				borneBy(bones, built, {
					arms: [{ how: "folded", much: 1 }],
					weight: 0,
				}),
			);
	}
});

test("the hand that holds the elbow of whoever thinks lies on the sleeve, and not in it", () => {
	for (const [who, { built }] of people.entries())
		for (const [side, other] of [both, both.toReversed()] as const) {
			const bones = new Bones(built, built.idle.at(0));
			pondered(bones, built, side!, 1, false);
			const { palm } = handAt(bones, built, other!);
			const [shoulder, elbow, wrist] = ["arm", "elbow", "hand"].map((it) =>
				bones.at(`${side}_${it}`),
			) as [Vector3, Vector3, Vector3];
			const off = (a: Vector3, b: Vector3) =>
				new Line3(a, b)
					.closestPointToPoint(palm, true, new Vector3())
					.distanceTo(palm);
			const { upper, fore } = built.arms[side!];
			const least = Math.min(
				off(shoulder, elbow) - upper,
				off(elbow, wrist) - fore,
			);
			expect([who, side, least > -0.024, least]).toEqual([
				who,
				side,
				true,
				least,
			]);
		}
});
