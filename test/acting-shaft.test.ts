/** Both hands stay on the moving spear up to the impact, including the last running stride. */
import { expect, test } from "bun:test";
import { Vector3 } from "three";
import { acting } from "../src/acting/act";
import { handAt } from "../src/acting/arms";
import { castOf } from "../src/acting";
import { registered } from "../scripts/play/registered";
import tale from "../scripts/play/tales/socrates.json";
import { socrates } from "../scripts/sound/socrates";
import { check, sceneAt, timetables, type Timetable } from "../src/play";
import { withOwn } from "../src/play/own-stages";
import type { PersonDrawn } from "../src/player";
import { placing } from "../src/player/places";
import { runClock } from "../src/player/scene";
import { drawnModel } from "../src/props/modelled";
import { laches } from "../src/props/modelled/laches";
import { playedAt } from "../src/props/modelled/playing";
import { both, handSkin, placed, player } from "./acting.fixture";

const scenes = ["sea-hook", "sea-run", "sea-slip", "sea-gone"];
const cast = tale.cast.filter(({ id }) =>
	["laches", "fighter", "mate"].includes(id),
);
const judged = check(
	{
		...tale,
		cast,
		scenes: tale.scenes.filter(({ id }) => scenes.includes(id)),
		props: tale.props.filter(({ prop }) => prop === "seafight"),
	},
	registered,
);
if (!judged.work) throw new Error("that is no work");
const { stages } = withOwn(judged.work, registered);
const actors = new Map(cast.map(({ id, person }) => [id, player(person)]));
const fighter = actors.get("fighter")!;
const tables = timetables(judged, registered, {
	bodies: Object.fromEntries(
		[...actors].map(([id, actor]) => [id, actor.built.body]),
	),
});

function onDeck(table: Timetable, actor: ReturnType<typeof player>) {
	const { built } = actor;
	const fingers = {
		left: handSkin(actor, "left"),
		right: handSkin(actor, "right"),
	};
	const [name] = [...table.things.keys()] as [string];
	const prop = tale.props.find((p) => p.id === name)!;
	expect(prop.prop).toBe("seafight");
	const draw = drawnModel("seafight")(prop.values);
	const places = placing(
		stages[table.stage]!,
		{ groundAt: () => 0, waterAt: () => 0 },
		new Map([
			["fighter", { eyes: built.eyes, stature: built.stature } as PersonDrawn],
		]),
		new Map([[name, draw]]),
	);
	const act = acting(built);
	const opened = table.opens.get(name)!.from;
	const clock = runClock(table, new Map([[name, draw]]));
	const sample = (t: number) => {
		const scene = sceneAt(table, t);
		draw.runs!(clock(name, t));
		const { around } = places(scene, t);
		const pose = act(scene.people.get("fighter")!, t, around);
		const { bones, root } = pose;
		const { head, butt, diameter } = around.shaft!(name)!;
		expect(head.distanceTo(butt)).toBeCloseTo(3, 5);
		const axis = head.sub(butt).normalize();
		const along = (v: Vector3) => v.clone().sub(butt).dot(axis);
		const off = (v: Vector3) =>
			v.distanceTo(butt.clone().addScaledVector(axis, along(v)));
		const skin = placed({ built }, pose);
		return both.map((side) => {
			const touch = handAt(bones, built, side);
			const palm = touch.palm.applyMatrix4(root);
			const hand = bones.at(`${side}_hand`);
			const elbow = bones.at(`${side}_elbow`);
			const bend = touch.along!.angleTo(hand.sub(elbow));
			const finger = (joint: string) =>
				off(bones.at(`${side}_hand_${joint}`).applyMatrix4(root));
			const distance = (points: Float32Array) => {
				let nearest = Infinity;
				const v = new Vector3();
				for (let i = 0; i < points.length; i += 3) {
					v.fromArray(points, i);
					if (along(v) >= 0 && along(v) <= 3)
						nearest = Math.min(nearest, off(v));
				}
				return nearest;
			};
			const center = palm
				.clone()
				.addScaledVector(touch.into.transformDirection(root), diameter / 2)
				.addScaledVector(touch.along!.transformDirection(root), 0.012);
			return {
				nearest: distance(skin.shape(fingers[side])),
				sampled: distance(skin.shape(built.fists[side])),
				center: off(center),
				wrist: bones.at(side + "_hand").applyMatrix4(root),
				palm: off(palm),
				from: along(palm),
				bend,
				diameter,
				shoulder: bones.at(`${side}_arm`).y,
				tips: [
					"thumb_3",
					"thumb_4",
					"index_3",
					"index_4",
					"middle_3",
					"middle_4",
				].map(finger),
			};
		});
	};
	return { sample, opened, draw };
}

test.each(scenes)(
	"the spear is between the palms and the fingers in %s",
	(key) => {
		const table = tables.find((t) => t.scene === key)!;
		const { sample, opened, draw } = onDeck(table, fighter);
		const last = key === "sea-gone" ? opened - 0.4 : table.to;
		const rear: number[] = [];
		try {
			for (let i = 0; table.from + i / 24 < last; i++) {
				const hands = sample(table.from + i / 24);
				const at = hands.map((h) => h.from);
				expect(Math.max(...at) - Math.min(...at)).toBeGreaterThan(0.32);
				rear.push(Math.min(...at));
				for (const h of hands) {
					expect(h.from).toBeGreaterThan(0.07);
					expect(h.nearest).toBeGreaterThan(
						(h.diameter / 2) * Math.cos(Math.PI / 8),
					);
					expect(h.nearest).toBeLessThan(h.diameter / 2 + 0.001);
					expect(h.palm).toBeLessThan(0.028);
					expect(h.palm).toBeGreaterThan(h.diameter / 2);
					expect(h.bend).toBeLessThan(Math.PI / 3);
					expect(h.shoulder).toBeGreaterThan(1.1);
					for (const tip of h.tips) {
						expect(tip).toBeGreaterThan(h.diameter / 2);
						expect(tip).toBeLessThan(0.036);
					}
				}
			}
			expect(rear.length).toBeGreaterThan(24);
			if (key === "sea-slip") {
				expect(rear[0]! - rear.at(-1)!).toBeGreaterThan(0.14);
				expect(rear.at(-1)!).toBeCloseTo(0.08, 2);
			}
			if (key === "sea-gone") {
				const { stone, spear } = laches.seafight.plays.hangs;
				if (!stone || !spear)
					throw new Error("the stone and spear are required");
				expect(playedAt(stone, -0.4).to).toEqual([0, 0, 0]);
				expect(playedAt(spear, 0.25).turn).toBeGreaterThan(
					playedAt(spear, -0.4).turn,
				);
				// No idle pose between the grip and the flinch. Revisit the transition
				// after a seek and check both wrists at quarter-frame intervals.
				const released = sample(opened);
				let before = sample(opened - 0.25);
				for (let i = 1; i <= 24; i++) {
					const current = sample(opened - 0.25 + i / 96);
					current.forEach(({ wrist, nearest }, side) => {
						expect(wrist.distanceTo(before[side]!.wrist)).toBeLessThan(0.055);
						expect(wrist.y).toBeGreaterThan(0.98);
						expect(nearest).toBeGreaterThan(0.013);
					});
					before = current;
				}
				expect(before.map((h) => h.wrist)).toEqual(
					released.map((h) => h.wrist),
				);
				for (const hand of sample(opened + 0.25))
					expect(hand.palm).toBeGreaterThan(0.1);
			}
		} finally {
			draw.dispose();
		}
	},
	30000,
);

test("the stone and the splash sound when they hit the deck and the water", () => {
	const { stone, spear } = laches.seafight.plays.hangs;
	if (!stone || !spear) throw new Error("the stone and spear are required");
	// The attack peaks 10 ms into both recordings.
	const hit = (clip: string) => {
		const cue = socrates.heard.deeds.find(
			(it) => it.clip === clip && it.event === "sea-gone comeOpen",
		);
		if (!cue) throw new Error(clip);
		return (cue.after ?? 0) + 0.01;
	};
	expect(hit("stone-1")).toBeCloseTo(-0.4, 2);
	expect(playedAt(stone, hit("stone-1")).to[1]).toBeCloseTo(0, 3);
	const at = hit("splash-1");
	const height = (t: number) =>
		1.42 - 3 * Math.sin((playedAt(spear, t).turn * Math.PI) / 180);
	expect(height(at - 1 / 24)).toBeGreaterThan(0.24);
	expect(height(at)).toBeCloseTo(0.24, 2);
});

test.each([
	{ height: -1.8, armLength: -1.5, handSize: -1.2 },
	...[-2, -1, 0, 1, 2].map((height) => ({ height })),
	...[-2, 2].flatMap((n) => [
		{ armLength: n },
		{ handSize: n },
		{ shoulderWidth: n },
	]),
	...[-2, 2].flatMap((armLength) =>
		[-2, 2].map((handSize) => ({ armLength, handSize })),
	),
])(
	"hands stay on the shaft through the run and slip with %o",
	(body) => {
		const source = cast.find(({ id }) => id === "fighter")!.person;
		const actor = player({
			...source,
			body: { ...castOf(source).body, ...body },
		});
		const changed = timetables(judged, registered, {
			bodies: Object.fromEntries(
				[...actors].map(([id, a]) => [
					id,
					id === "fighter" ? actor.built.body : a.built.body,
				]),
			),
		});
		for (const table of changed) {
			const { sample, opened, draw } = onDeck(table, actor);
			const last = table.scene === "sea-gone" ? opened - 0.4 : table.to;
			try {
				for (let i = 0; table.from + i / 24 < last; i++)
					for (const hand of sample(table.from + i / 24)) {
						expect(hand.center).toBeLessThan(0.02);
						// The shaft is an octagon. Check the deformed skin against its inscribed cylinder.
						const radius = (hand.diameter / 2) * Math.cos(Math.PI / 8);
						expect(hand.sampled).toBeGreaterThan(radius);
						expect(hand.sampled).toBeLessThan(0.021);
						expect(hand.nearest).toBeGreaterThan(radius);
						expect(hand.nearest).toBeLessThan(hand.diameter / 2 + 0.001);
						expect(hand.from).toBeWithin(0.06, 2.94);
					}
			} finally {
				draw.dispose();
			}
		}
	},
	30000,
);
