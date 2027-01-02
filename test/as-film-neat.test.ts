/** Whoever is only there as well, in the pictures of a place that a work has put together: nobody's head is cut off at the edge if that can be helped. */
import { expect, test } from "bun:test";
import { PerspectiveCamera, Vector3 } from "three";
import { registered } from "../scripts/play/registered";
import { randomOf } from "../src/algorithms/random";
import { check, sceneAt, timetables, withOwn } from "../src/play";
import type { Seen } from "../src/player/drawn";
import { flawsOf } from "../src/player/flaws";
import { framing } from "../src/player/framing";
import { createView } from "../src/player/view";
import { beat, body } from "./play.fixture";

const EYES = 1.5;
const heights = { groundAt: () => 0, eyes: () => EYES };
const who = ["ann", "ben", "cas", "dot"] as const;
/** Whether the edge of a picture goes through the head of whoever is there. */
function cut({ eye, to, fov }: Seen, [x, z]: readonly [number, number]) {
	const lens = new PerspectiveCamera(fov, 16 / 9, 0.05, 400);
	lens.position.set(...eye);
	lens.lookAt(...to);
	lens.updateMatrixWorld();
	const at = new Vector3(x, EYES, z).project(lens);
	if (at.z > 1) return false;
	const far = Math.hypot(x - eye[0], z - eye[2]);
	const r = 0.15 / (Math.tan((fov * Math.PI) / 360) * far);
	const [a, b] = [Math.abs(at.x), Math.abs(at.y)];
	const [rx, ry] = [(r * 9) / 16, r];
	return a < 1 + rx && b < 1 + ry && (a > 1 - rx || b > 1 - ry);
}

test("in a place that a work has put together fewer heads are cut off at the edge than where nobody looks to that", () => {
	const random = randomOf(7);
	let [neat, plain, seen] = [0, 0, 0];
	const near = ["front", "back", "left", "right"] as const;
	for (let i = 0; i < 12; i++) {
		const side = () => near[Math.floor(random() * 4)]!;
		const set = {
			things: [{ id: "table", prop: "table", at: { in: "middle" } }],
			spots: [
				{ id: "a", at: { of: "table", side: near[i % 4]! } },
				{ id: "b", at: { of: "a", side: side() }, faces: { to: "a" } },
				{ id: "c", at: { of: "table", side: side() } },
				{ id: "d", at: { of: "c", side: side() } },
			],
			laid: 2 as const,
		};
		const work = {
			format: 2,
			seed: 1,
			title: "試し",
			cast: who.map((id) => ({ id, name: id, person: { seed: 1 } })),
			props: [],
			stages: { place: { like: "room", set } },
			scenes: [
				{
					id: "s",
					title: "場面",
					stage: "place",
					time: "day",
					seen: "by-rule",
					faced: true,
					begins: { at: { ann: "a", ben: "b", cas: "c", dot: "d" } },
					beats: who.map((it, k) =>
						beat(`b${k}`, {
							id: `e${k}`,
							do: "say",
							who: it,
							text: "きょうは いい天気ですね。",
						}),
					),
				},
			],
		};
		const judged = check(work, registered);
		expect(judged.faults.map((it) => it.why)).toEqual([]);
		const bodies = Object.fromEntries(who.map((it) => [it, body]));
		const table = timetables(judged as never, registered, { bodies })[0]!;
		const stage = withOwn(work as never, registered).stages.place!;
		for (const { from } of table.shots) {
			const scene = sceneAt(table, from + 0.1);
			const frame = scene.camera?.frame;
			if (!frame) continue;
			expect(frame.neat).toBe(true);
			const { neat: _, ...rest } = frame;
			const asked = { scene, stage, heights, aspect: 16 / 9 };
			const own = new Set(frame.of.map((it) => it?.id));
			const by = (scene.of?.by ?? []).filter((it) => !own.has(it.who));
			const [one, other] = [frame, rest].map((it) => {
				const view = framing({ ...asked, frame: it } as never);
				return by.filter(({ at }) => cut(view, at)).length;
			});
			neat += one!;
			plain += other!;
			seen++;
		}
	}
	expect(seen).toBeGreaterThan(30);
	expect(neat).toBeLessThan(plain * 0.3);
});

/** Four who stand about, of whom the first speaks: as it opens. */
function opened(
	stage: string,
	at: Readonly<Record<string, string>>,
	more: object = {},
) {
	const ids = Object.keys(at);
	const work = {
		format: 2,
		seed: 3,
		title: "試し",
		cast: ids.map((id, seed) => ({ id, name: id, person: { seed } })),
		props: [],
		scenes: [
			{
				id: "s",
				title: "場面",
				stage,
				time: "day",
				seen: "by-rule",
				faced: true,
				begins: { at },
				beats: [
					beat("b0", {
						id: "e0",
						do: "say",
						who: ids[0],
						text: "みなさん、よく聞いてください。これから大事な話をします。",
					}),
				],
			},
		],
		...more,
	};
	const judged = check(work, registered);
	expect(judged.faults.map((it) => it.why)).toEqual([]);
	const bodies = Object.fromEntries(ids.map((it) => [it, body]));
	const table = timetables(judged as never, registered, { bodies })[0]!;
	return {
		scene: sceneAt(table, 0.1),
		stage: withOwn(work as never, registered).stages[stage]!,
	};
}
/** How much of the height of a picture somebody takes, and how far from its middle they are. */
function sizeIn({ eye, to, fov }: Seen, [x, z]: readonly [number, number]) {
	const lens = new PerspectiveCamera(fov, 16 / 9, 0.05, 400);
	lens.position.set(...eye);
	lens.lookAt(...to);
	lens.updateMatrixWorld();
	const [feet, head] = [0, 1.65].map((y) => new Vector3(x, y, z).project(lens));
	return { high: (head!.y - feet!.y) / 2, aside: Math.abs(head!.x) };
}
const hall = (spots: object[], values: object = {}) => ({
	stages: {
		hall: {
			like: "room",
			values,
			set: {
				things: [{ id: "table", prop: "table", at: { in: "back-right" } }],
				spots,
				laid: 2,
			},
		},
	},
});

test("all of a place is seen from where those who are there then are seen best, and not all who ever come there", () => {
	const spots = [
		{ id: "a", at: { in: "middle" } },
		{ id: "b", at: { of: "a", side: "left" }, faces: { to: "a" } },
		{ id: "far", at: { in: "back-left" } },
		{ id: "front", at: { in: "front-right" } },
	];
	const { scene, stage } = opened("hall", { ann: "a", ben: "b" }, hall(spots));
	const seen = createView().seen(scene, stage, heights);
	const usual = stage.shots.wide;
	for (const who of ["ann", "ben"]) {
		const { at } = scene.people.get(who)!;
		const [now, was] = [seen, usual as unknown as Seen].map((it) =>
			sizeIn(it, at),
		);
		expect(now!.high).toBeGreaterThan(was!.high);
		expect(now!.high).toBeGreaterThan(0.35);
		expect(now!.aside).toBeLessThan(0.95);
	}
});

test("more than two who are to be seen together are seen as all of the place is, and not past the edge of its floor", () => {
	const spots = [
		{ id: "a", at: { in: "left" } },
		{ id: "b", at: { in: "middle" } },
		{ id: "c", at: { in: "right" } },
	];
	const at = { ann: "a", ben: "b", cas: "c" };
	const { scene, stage } = opened("hall", at, hall(spots));
	const heads = [...scene.people].map(([who, { at }]) => ({ who, at }));
	const { there: _, ...rest } = scene;
	const together = { ...rest, shot: "medium", of: { heads, low: [] } };
	const view = createView();
	expect(view.seen(together, stage, heights)).toEqual(
		view.seen(scene, stage, heights),
	);
});

test("on a stage that was there before, too, a scene opens nearer to those who are in it", () => {
	const stages = Object.entries(registered.stages);
	const [name, plan] = stages.find(([it]) => it === "stone-town")!;
	const marks = Object.keys(plan.marks).slice(0, 2);
	const { scene, stage } = opened(name, { ann: marks[0]!, ben: marks[1]! });
	const seen = createView().seen(scene, stage, heights);
	const usual = stage.shots[stage.opening] as unknown as Seen;
	for (const { at } of scene.people.values()) {
		expect(sizeIn(seen, at).high).toBeGreaterThan(sizeIn(usual, at).high);
		expect(sizeIn(seen, at).aside).toBeLessThan(0.98);
	}
	// (Whoever has chosen a shot has that.)
	const view = createView();
	view.choose(stage.opening);
	expect(view.seen(scene, stage, heights).eye).toEqual(usual.eye);
});

test("as it opens nobody stands there with their arms down, and who listens is turned to whoever speaks", () => {
	const spots = [
		{ id: "a", at: { in: "left" } },
		{ id: "b", at: { in: "middle" }, faces: "audience" },
		{ id: "c", at: { in: "right" }, faces: "right" },
	];
	const at = { ann: "a", ben: "b", cas: "c" };
	const { scene } = opened("hall", at, hall(spots));
	const ann = scene.people.get("ann")!;
	for (const who of ["ben", "cas"]) {
		const { at: here, yaw, manners } = scene.people.get(who)!;
		expect(manners!.arms.length).toBeGreaterThan(0);
		const to = Math.atan2(ann.at[0] - here[0], ann.at[1] - here[1]);
		expect(Math.cos(to - yaw)).toBeGreaterThan(Math.cos(0.5));
	}
});

test("a style puts no shelves into a room that a work puts together, but where it asks for them", () => {
	const spots = [{ id: "a", at: { in: "middle" } }];
	const made = (values: object) =>
		opened("hall", { ann: "a" }, hall(spots, values)).stage.made!.values;
	expect(made({ style: "office" }).filing).toBe("none");
	expect(made({ style: "office", filing: "binders" }).filing).toBe("binders");
});

test("what is amiss in a picture is told: who is not in it, who is hidden, and what stands right before the lens", () => {
	const seen = { eye: [0, 1.5, 4], to: [0, 1.5, 0], fov: 30 } as const as never;
	const head = (x: number, z: number) => ({
		at: [x, 1.5, z] as [number, number, number],
		times: 1,
	});
	const flaws = (
		own: number[][],
		others: number[][] = [],
		stands: object[] = [],
	) =>
		flawsOf(
			seen,
			{
				own: own.map(([x, z]) => head(x!, z!)),
				others: others.map(([x, z]) => head(x!, z!)),
				stands: stands as never,
			},
			16 / 9,
		);
	expect(flaws([[0, 0]])).toBe(0);
	expect(flaws([[9, 0]])).toBeGreaterThan(1);
	expect(flaws([[0, 0]], [[0.05, 2]])).toBeGreaterThan(1);
	expect(flaws([[0, 0]], [[1.9, 0]])).toBeGreaterThan(0.3);
	const screen = { from: [-1, 3.2], to: [0.2, 3.2], wide: 0.1, head: 1.8 };
	expect(flaws([[0.6, 0]], [], [screen])).toBeGreaterThan(0.5);
});
