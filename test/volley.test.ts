/** Archers who shoot as they gallop by, and the troop far off on whom that comes down. */
import { expect, test } from "bun:test";
import { InstancedMesh, Matrix4, SkinnedMesh, Vector3 } from "three";
import { ranks } from "../src/crowd/plan";
import { soldiers } from "../src/crowd/ranks";
import { joints } from "../src/crowd/shape";
import { troopOf } from "../src/crowd/troop";
import {
	flies,
	flight,
	hits,
	LOTS,
	rain,
	shotAt,
	SHOT,
	TARGET,
} from "../src/crowd/volley";
import { registered } from "../scripts/play/registered";
import { check, type Work } from "../src/play";
import { model } from "./people.fixture";

const make = soldiers(model);
/** One troop, and where a joint of one of its soldiers is. */
function troop(asked: Parameters<typeof make>[0]) {
	const cast = make(asked);
	const people = cast.object.children.find((it) => it instanceof SkinnedMesh)!;
	const at = (i: number, joint: string) =>
		new Vector3().setFromMatrixPosition(
			people.skeleton.bones[i * joints.length + joints.indexOf(joint)]!
				.matrixWorld,
		);
	return { ...cast, at };
}
/** How far each instance of one of its meshes is from there, and how large it is. */
const spots = (mesh: InstancedMesh) =>
	Array.from({ length: mesh.count }, (_, i) => {
		const place = new Matrix4();
		mesh.getMatrixAt(i, place);
		return {
			at: new Vector3().setFromMatrixPosition(place),
			seen: place.getMaxScaleOnAxis() > 0,
		};
	});
const lotsAt = (t: number) =>
	Array.from({ length: LOTS }, (_, k) => shotAt(k, t));

test("the riders stay in the saddle and draw their bows towards the enemy, ahead, abeam and behind", () => {
	const riders = troop({ does: "shoot", mount: "horse", era: "mongol" });
	const [bows] = riders.object.children
		.find((it) => !(it instanceof SkinnedMesh))!
		.children.filter((it) => it instanceof InstancedMesh);
	try {
		let drawn = 0;
		const sides = new Set<string>();
		for (let t = 1; t < 22; t += 0.85) {
			riders.runs!(t);
			for (let i = 0; i < 14; i++) {
				const hips = riders.at(i, "hips");
				// (On foot they would be at 0.9 to 1.0.)
				expect(hips.y + ranks.room().size[1] / 2).toBeGreaterThan(1.2);
				const [left, right, head] = ["left_hand", "right_hand", "head"].map(
					(it) => riders.at(i, it),
				) as [Vector3, Vector3, Vector3];
				const bow = spots(bows!)[i]!;
				expect(bow.at.distanceTo(left)).toBeLessThan(0.16);
				if (left.distanceTo(right) < 0.62) continue;
				// Who has the string at the chin holds the bow the way that the arrow is to go.
				const way = left.clone().sub(right).setY(0).normalize();
				const to = new Vector3(TARGET.x - hips.x, 0, TARGET.z - hips.z);
				if (right.distanceTo(head) > 0.3) continue;
				drawn++;
				expect(way.angleTo(to)).toBeLessThan(0.5);
				sides.add(to.x > 10 ? "ahead" : to.x < -10 ? "behind" : "abeam");
			}
		}
		expect(drawn).toBeGreaterThan(25);
		expect([...sides].toSorted()).toEqual(["abeam", "ahead", "behind"]);
	} finally {
		riders.dispose();
	}
});

test("an arrow on the string goes along with the bow and the hand, and never leaps", () => {
	for (const mount of ["horse", "foot"] as const) {
		const archers = troop({ does: "shoot", mount, era: "mongol" });
		const [bows, , laid] = archers.object.children.find(
			(it) => !(it instanceof SkinnedMesh),
		)!.children as InstancedMesh[];
		try {
			let steps = 0;
			let before: (Vector3 | undefined)[] = [];
			for (let t = 3; t < 7.5; t += 1 / 30) {
				archers.runs!(t);
				const [held, on] = [spots(bows!), spots(laid!)];
				const now = on.map(({ at, seen }, i) =>
					seen ? at.sub(held[i]!.at) : undefined,
				);
				for (const [i, at] of now.entries()) {
					if (!at || !before[i]) continue;
					steps++;
					expect(at.distanceTo(before[i]!)).toBeLessThan(0.12);
				}
				before = now;
			}
			expect(steps).toBeGreaterThan(300);
		} finally {
			archers.dispose();
		}
	}
});

test("archers on foot shoot from where they stand, and who has no bow does not", () => {
	const archers = troop({ does: "shoot", mount: "foot", era: "scythian" });
	const spears = troop({ does: "shoot", mount: "horse", era: "roman" });
	try {
		expect(archers.object.children).toHaveLength(2);
		expect(spears.object.children).toHaveLength(1);
		const from = archers.at(3, "hips");
		archers.runs!(1.7);
		expect(archers.at(3, "hips").setY(0).distanceTo(from.setY(0))).toBeLessThan(
			0.1,
		);
	} finally {
		archers.dispose();
		spears.dispose();
	}
});

test("the enemy is tens of metres away all the while that the shooting lasts", () => {
	for (const mount of ["horse", "foot"] as const) {
		const riders = troopOf({ does: "shoot", mount });
		const enemy = troopOf({ does: "under-fire", mount: "foot" });
		for (let t = 0; t <= 24; t++) {
			const [x, z] = riders.at(t);
			const [there, beyond] = enemy.at(t);
			expect(Math.hypot(there - x, beyond - z)).toBeGreaterThan(25);
		}
	}
	// Whoever is bending a bow at some time has done with it in the end.
	expect(lotsAt(5).some((it) => it.held)).toBeTrue();
	expect(lotsAt(40).every((it) => !it.held && it.raised === 0)).toBeTrue();
	expect(SHOT.looses).toBeLessThan(SHOT.every);
});

test("an arrow goes up in an arc and is where it was to go in the end, its head first", () => {
	const [from, to] = [
		[0, 2.2, -4],
		[46, 0, -36],
	] as const;
	const long = flies(from, to);
	for (const [k, v] of flight(from, to, long).at.entries())
		expect(v).toBeCloseTo(to[k]!, 6);
	expect(flight(from, to, long / 2).at[1]).toBeGreaterThan(2.2);
	expect(flight(from, to, 0).way[1]).toBeGreaterThan(0);
	expect(flight(from, to, long).way[1]).toBeLessThan(0);
});

test("those under fire are hit one after the other, lie there, and stand again when one seeks back", () => {
	const enemy = troop({ does: "under-fire", era: "ancient-china" });
	try {
		const down = () =>
			Array.from({ length: 28 }, (_, i) => i).filter(
				(i) => enemy.at(i, "hips").y + ranks.room().size[1] / 2 < 0.45,
			);
		enemy.runs!(0);
		expect(down()).toEqual([]);
		enemy.runs!(10);
		const some = down();
		expect(some.length).toBeGreaterThan(1);
		expect(some.length).toBeLessThan(hits.length);
		enemy.runs!(60);
		expect(down()).toEqual(hits.map(({ i }) => i).toSorted((a, b) => a - b));
		// Every arrow is in the ground, or in somebody.
		const arrows = spots(
			enemy.object.children.find((it) => it instanceof InstancedMesh)!,
		);
		expect(arrows.filter((it) => it.seen).length).toBeGreaterThanOrEqual(
			rain.length,
		);
		enemy.runs!(0);
		expect(down()).toEqual([]);
	} finally {
		enemy.dispose();
	}
});

test("riders under fire keep the saddle, and no arrow is lost among them", () => {
	const enemy = troop({ does: "under-fire", mount: "horse", era: "qing" });
	const all = enemy.object.children.find((it) => it instanceof InstancedMesh)!;
	try {
		for (const t of [0, 5.5, 14, 60]) {
			enemy.runs!(t);
			for (let i = 0; i < 28; i++)
				expect(
					enemy.at(i, "hips").y + ranks.room().size[1] / 2,
				).toBeGreaterThan(1.2);
		}
		expect(spots(all).every((it) => it.seen)).toBeTrue();
	} finally {
		enemy.dispose();
	}
});

test("a troop that shoots and one under fire set out from one mark, two that meet there do not", () => {
	const work = (one: string, other: string) =>
		({
			format: 2,
			title: "射掛ける",
			seed: 1,
			cast: [],
			props: [
				["riders", "mongol", "horse", one],
				["enemy", "ancient-china", "foot", other],
			].map(([id, era, mount, does]) => ({
				id,
				name: id,
				prop: "ranks",
				values: { era, mount, does },
			})),
			scenes: [
				{
					id: "volley",
					title: "射掛ける",
					stage: "plain-road",
					time: "morning",
					weather: "clear",
					begins: { at: { riders: "road-middle", enemy: "road-middle" } },
					seen: "as-film",
					beats: [
						{
							id: "b",
							events: [
								{ id: "e0", do: "shot", on: "riders", size: "whole" },
								{ id: "e1", do: "comeOpen", what: "riders" },
								{ id: "e2", do: "comeOpen", what: "enemy" },
							],
						},
					],
				},
			],
		}) as unknown as Work;
	const faults = (one: string, other: string) =>
		check(work(one, other), registered).faults.map((it) => it.kind);
	expect(faults("shoot", "under-fire")).toEqual([]);
	expect(faults("gallop", "alone")).toEqual(["crowded"]);
	// (The one runs right through the other later on.)
	expect(faults("past", "helped")).toEqual(["crowded"]);
	expect(faults("under-fire", "under-fire")).toEqual(["crowded"]);
});
