/** Where the lens may not be as it goes along with somebody, or comes near a thing as large as a car; and how much it leaves free round whoever starts back. */
import { expect, test } from "bun:test";
import { PerspectiveCamera, Vector3 } from "three";
import { registered } from "../scripts/play/registered";
import {
	check,
	hasRoom,
	headOf,
	type Scene,
	sceneAt,
	stopped,
	timetables,
} from "../src/play";
import type { Seen } from "../src/player/drawn";
import { createView } from "../src/player/view";
import { beat, body, type Loose } from "./play.fixture";

const EYES = 1.5;
function seenIn(
	stage: string,
	at: Loose,
	events: Loose[],
	props: Loose[] = [],
): { to: number; at(t: number): { scene: Scene; seen: Seen } } {
	const judged = check(
		{
			format: 2,
			title: "部屋",
			seed: 1,
			cast: ["ann", "ben"].map((id) => ({ id, name: id, person: {} })),
			props,
			scenes: [
				{
					id: "s",
					title: "場面",
					stage,
					time: "day",
					seen: "as-film",
					begins: { at },
					beats: [
						beat("b", ...events.map((it, i) => ({ id: `e${i}`, ...it }))),
					],
				},
			],
		},
		registered,
	);
	expect(judged.faults.map((it) => it.why)).toEqual([]);
	const table = timetables(judged as never, registered, {
		bodies: { ann: body, ben: body },
	})[0]!;
	const heights = { groundAt: () => 0, eyes: () => EYES };
	return {
		to: table.to,
		at(t) {
			const scene = sceneAt(table, t);
			const plan = registered.stages[stage]!;
			return { scene, seen: createView().seen(scene, plan, heights) };
		},
	};
}
function placed({ eye, to, fov }: Seen, point: readonly number[]) {
	const lens = new PerspectiveCamera(fov, 16 / 9, 0.05, 400);
	lens.position.set(...eye);
	lens.lookAt(...to);
	lens.updateMatrixWorld();
	return new Vector3(...(point as [number, number, number])).project(lens);
}

test("whatever is outside of a room stops short of its wall, in a corner too, and what is inside stays where it is", () => {
	const walls = [
		[-2, -3],
		[4, -3],
		[4, 3],
		[-2, 3],
	] as const;
	const room = { walls, stands: [] };
	expect(stopped(room, [1, 0.5])).toEqual([1, 0.5]);
	for (const at of [
		[9, 0],
		[1, 3.9],
		[-7, -8],
		[3.95, 2.95],
	] as const) {
		const inside = stopped(room, at);
		expect(hasRoom(room, inside)).toBe(true);
		expect(hasRoom(room, at)).toBe(false);
	}
	expect(stopped(room, [9, 1])[1]).toBeCloseTo(1, 6);
});

test("as it goes along with whoever walks through a hall, it goes through no wall, and they stay as large as they were", () => {
	for (const [stage, from, to] of [
		["station-hall", "inside-door", "hall-side"],
		["ship-bridge", "bridge-door", "bridge-port"],
		["room", "inside-door", "by-the-window"],
	] as const) {
		const { roam, within } = registered.stages[stage]!;
		for (const angle of ["front", "side", "back"]) {
			const film = seenIn(stage, { ann: from }, [
				{ do: "shot", on: "ann", size: "knees", from: angle },
				{ do: "walk", who: "ann", to },
			]);
			const sizes: number[] = [];
			for (let part = 0.05; part < 1; part += 0.1) {
				const { scene, seen } = film.at(film.to * part);
				const told = `${stage} ${angle} ${part.toFixed(2)}`;
				const [x, , z] = seen.eye;
				expect(hasRoom((roam ?? within)!, [x, z]), told).toBe(true);
				const { at } = headOf(scene.people.get("ann")!, EYES);
				const [head, foot] = [EYES, 0.7].map((y) =>
					placed(seen, [at[0], y, at[1]]),
				);
				expect(Math.abs(head!.x), told).toBeLessThan(1);
				expect(Math.abs(head!.y), told).toBeLessThan(1);
				sizes.push(head!.y - foot!.y);
			}
			expect(
				Math.max(...sizes) / Math.min(...sizes),
				`${stage} ${angle}`,
			).toBeLessThan(1.7);
		}
	}
});

test("whoever is beyond the gates is seen from out there, from before them, and whoever comes to the gates from the hall", () => {
	const { roam } = registered.stages["station-hall"]!;
	for (const size of ["chest", "whole", "far"]) {
		const seenAt = (mark: string) => {
			const film = seenIn("station-hall", { ann: mark }, [
				{ do: "shot", on: "ann", size, from: "front" },
				{ do: "wait", long: "short" },
			]);
			const { scene, seen } = film.at(0.1);
			const { at, yaw } = scene.people.get("ann")!;
			const [x, z] = [seen.eye[0] - at[0], seen.eye[2] - at[1]];
			return {
				inside: hasRoom(roam!, [seen.eye[0], seen.eye[2]]),
				before: x * Math.sin(yaw) + z * Math.cos(yaw),
			};
		};
		const out = seenAt("beyond-gate");
		expect([size, out.inside, out.before > 0.4]).toEqual([size, false, true]);
		expect([size, seenAt("before-gate").inside]).toEqual([size, true]);
	}
});

test("nobody is looked at from within a thing as large as a car, however near it is to be", () => {
	for (const prop of ["rocketbody", "rocketapart"]) {
		const { size, ahead = 0 } = registered.props[prop]!.room!({});
		for (const near of ["close", "chest", "knees"])
			for (const from of ["front", "side", "back", "above"]) {
				const film = seenIn(
					"log-yard",
					{ it: "centre" },
					[
						{
							do: "shot",
							on: "it",
							size: near,
							...(from === "above" ? { height: from } : { from }),
						},
						{ do: "wait", long: "short" },
					],
					[{ id: "it", name: "物", prop }],
				);
				const { scene, seen } = film.at(0.1);
				const { at, yaw } = scene.things.get("it") as never as {
					at: [number, number];
					yaw: number;
				};
				const [x, z] = [seen.eye[0] - at[0], seen.eye[2] - at[1]];
				const aside = Math.abs(x * Math.cos(yaw) - z * Math.sin(yaw));
				const before = Math.abs(x * Math.sin(yaw) + z * Math.cos(yaw) - ahead);
				expect(
					aside > size[0] / 2 || before > size[2] / 2 || seen.eye[1] > size[1],
					`${prop} ${near} ${from}`,
				).toBe(true);
			}
	}
});

test("two from head to foot have room for a skirt at the edge, and whoever starts back for their arms", () => {
	const edge = (events: Loose[]) => {
		const film = seenIn("log-yard", { ann: "left", ben: "right" }, [
			{ do: "shot", on: "ann", with: "ben", size: "whole" },
			...events,
		]);
		const { scene, seen } = film.at(film.to - 0.05);
		return Math.min(
			...["ann", "ben"].map((who) => {
				const [x, z] = scene.people.get(who)!.at;
				const line = Math.atan2(
					seen.to[0] - seen.eye[0],
					seen.to[2] - seen.eye[2],
				);
				const out = Math.sign(placed(seen, [x, 0.8, z]).x);
				/** Metres from the middle of them to where the picture ends. */
				let free = 0;
				for (; free < 3; free += 0.02) {
					const by = -out * free;
					const at = [x + by * Math.cos(line), 0.8, z - by * Math.sin(line)];
					if (Math.abs(placed(seen, at).x) > 1) break;
				}
				return free;
			}),
		);
	};
	const stands = edge([{ do: "wait", long: "short" }]);
	expect(stands).toBeGreaterThan(0.36);
	expect(edge([{ do: "startle", who: "ben", how: "back" }])).toBeGreaterThan(
		stands + 0.1,
	);
});
