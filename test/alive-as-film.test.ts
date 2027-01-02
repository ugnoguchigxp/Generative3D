/** What is alive and no person is seen in a film as people are: so much of it, from there, with somebody, or over its back. */
import { expect, test } from "bun:test";
import { PerspectiveCamera, Vector3 } from "three";
import { grounds } from "../scripts/judge/acting";
import { registered } from "../scripts/play/registered";
import { check, headOf, type Scene, sceneAt, timetables } from "../src/play";
import { onStage } from "../src/play/ways";
import type { Seen } from "../src/player/drawn";
import { inWay } from "../src/player/near";
import { createView } from "../src/player/view";
import { body } from "./play.fixture";

const EYES = 1.5;
type Raw = Readonly<Record<string, unknown>>;
/** Ann at the shoulder of a horse and Ben before it, as they are seen in each beat by so many pictures. */
function cuts(stage: string, shots: Raw[], at: Raw = {}) {
	const judged = check(
		{
			format: 2,
			title: "馬",
			seed: 3,
			cast: ["ann", "ben"].map((id) => ({ id, name: id, person: {} })),
			props: [{ id: "hans", name: "ハンス", prop: "horse" }],
			scenes: [
				{
					id: "s",
					title: "場面",
					stage,
					time: "day",
					seen: "as-film",
					begins: {
						at: {
							ann: "by-the-horse",
							ben: "facing-the-horse",
							hans: "ring",
							...at,
						},
						faces: { ann: "hans", ben: "hans" },
					},
					beats: shots.map((it, i) => ({
						id: `b${i}`,
						events: [
							{ id: `e${i}`, do: "shot", ...it },
							{ id: `w${i}`, do: "wait", long: "short" },
						],
					})),
				},
			],
		},
		registered,
	);
	expect(judged.faults.map(({ why }) => why)).toEqual([]);
	const table = timetables(judged as never, registered, {
		bodies: { ann: body, ben: body },
	})[0]!;
	const ground = grounds[stage as keyof typeof grounds] ?? (() => 0);
	const heights = {
		groundAt: (x: number, z: number) => ground(x, z),
		eyes: () => EYES,
	};
	const pictures = table.shots.flatMap(({ from, camera }) => {
		if (!camera) return [];
		const scene = sceneAt(table, from + 0.01);
		const plan = registered.stages[stage]!;
		return [{ scene, seen: createView().seen(scene, plan, heights) }];
	});
	expect(pictures).toHaveLength(shots.length);
	const horse = pictures[0]!.scene.camera!.stood!.creatures[0]!;
	const [x, z] = onStage(horse, horse.is.head);
	const head = [x, ground(x, z) + horse.is.head[1], z] as const;
	const face = (scene: Scene, who: string) => {
		const { at } = headOf(scene.people.get(who)!, EYES);
		return [at[0], ground(...at) + EYES, at[1]] as const;
	};
	return { pictures, head, face };
}
/** Where a point is in a picture: within 1 of its middle both ways. */
function placed({ eye, to, fov }: Seen, point: readonly number[]) {
	const lens = new PerspectiveCamera(fov, 16 / 9, 0.05, 400);
	lens.position.set(...eye);
	lens.lookAt(...to);
	lens.updateMatrixWorld();
	const { x, y, z } = new Vector3(
		...(point as [number, number, number]),
	).project(lens);
	return z < 1 ? Math.max(Math.abs(x), Math.abs(y)) : Infinity;
}
const stages = ["apartment-court", "canvas-tent"];

test("its head is in every picture that is of it, however much of it that has and from wherever", () => {
	const asked = [
		{ size: "close" },
		{ size: "chest", from: "side" },
		{ size: "whole", from: "front" },
		{ size: "whole", how: "push-in" },
		{ size: "far" },
		{ how: "round" },
	];
	for (const stage of stages) {
		const { pictures, head } = cuts(
			stage,
			asked.map((it) => ({ on: "hans", ...it })),
		);
		for (const [i, { seen, scene }] of pictures.entries()) {
			const told = `${stage} ${JSON.stringify(asked[i])}`;
			expect(placed(seen, head), told).toBeLessThan(0.95);
			const eye = [seen.eye[0], seen.eye[2]] as const;
			expect(
				(scene.bodies ?? []).some((it) => inWay(it, eye, eye)),
				told,
			).toBe(false);
		}
	}
});

test("with somebody both their faces are in it, whoever of the two is named first", () => {
	const asked = [
		{ on: "ann", with: "hans", size: "whole" },
		{ on: "hans", with: "ann", size: "chest" },
		{ on: "hans", with: "ben", size: "whole" },
	];
	for (const stage of stages) {
		const { pictures, head, face } = cuts(stage, asked);
		for (const [i, { seen, scene }] of pictures.entries()) {
			const told = `${stage} ${JSON.stringify(asked[i])}`;
			expect(placed(seen, head), told).toBeLessThan(1);
			const who = i < 2 ? "ann" : "ben";
			expect(placed(seen, face(scene, who)), told).toBeLessThan(1);
		}
	}
});

test("whoever stands at its side has their face free, though the horse is right before them", () => {
	const asked = [
		{ size: "close" },
		{ size: "chest" },
		{ size: "chest", from: "side" },
		{ how: "push-in" },
	];
	for (const stage of stages) {
		const { pictures, face } = cuts(
			stage,
			asked.map((it) => ({ on: "ann", ...it })),
		);
		for (const [i, { seen, scene }] of pictures.entries()) {
			const told = `${stage} ${JSON.stringify(asked[i])}`;
			const [x, , z] = face(scene, "ann");
			const eye = [seen.eye[0], seen.eye[2]] as const;
			expect(scene.bodies?.length, told).toBeGreaterThan(0);
			expect(
				scene.bodies!.some((it) => inWay(it, eye, [x, z])),
				told,
			).toBe(false);
			expect(placed(seen, [x, EYES, z]), told).toBeLessThan(0.95);
		}
	}
});

test("over its back is seen who stands beyond it, but not through somebody who is between", () => {
	const over = { how: "over-shoulder", with: "hans", size: "chest" };
	for (const stage of stages) {
		const { pictures, face } = cuts(stage, [{ on: "ann", ...over }]);
		const [{ seen, scene }] = pictures as [(typeof pictures)[0]];
		const [x, , z] = face(scene, "ann");
		expect(placed(seen, [x, EYES, z]), stage).toBeLessThan(0.8);
		const eye = [seen.eye[0], seen.eye[2]] as const;
		expect(scene.bodies!.some((it) => inWay(it, eye, [x, z]))).toBe(true);
	}
	const behind = cuts("canvas-tent", [{ on: "ben", ...over }], {
		ben: "by-the-horse-beside",
	});
	const [{ seen, scene }] = behind.pictures as [(typeof behind.pictures)[0]];
	const [ax, , az] = behind.face(scene, "ann");
	const [bx, , bz] = behind.face(scene, "ben");
	const [ex, , ez] = seen.eye;
	const long = Math.hypot(bx - ex, bz - ez);
	const part = ((ax - ex) * (bx - ex) + (az - ez) * (bz - ez)) / long ** 2;
	const aside = Math.abs((ax - ex) * (bz - ez) - (az - ez) * (bx - ex)) / long;
	expect(part > 0 && part < 1 && aside < 0.28).toBe(false);
});
