import { expect, test } from "bun:test";
import { Box3, Mesh, type Object3D } from "three";
import { registered } from "../scripts/play/registered";
import { round } from "../scripts/write/round";
import { check, emptyWork, timetables } from "../src/play";
import { chatModelMakers } from "../src/props/chat-models";
import { chatModelPlans } from "../src/props/chat-models/plans";
import { playedAt } from "../src/stages/station/plan";

const names = Object.keys(chatModelPlans) as (keyof typeof chatModelPlans)[];
function meshSize(object: Object3D) {
	let triangles = 0;
	let parts = 0;
	object.traverse((child) => {
		if (!(child instanceof Mesh)) return;
		triangles += (child.geometry.getIndex()?.count ?? 0) / 3;
		parts++;
	});
	return { triangles, parts };
}

test("chat models are available to the writer, and fit a checked preview scene", async () => {
	const edits = [
		{ op: "change", set: { title: "Models" } },
		{
			op: "change",
			set: {
				stages: {
					hall: {
						name: "Hall",
						like: "room",
						values: { table: "none", wide: 12, deep: 10, high: 4 },
					},
				},
			},
		},
		...names.flatMap((prop, i) => {
			const id = `model${i}`;
			const train = prop === "commuter-train";
			return [
				{ op: "addProp", thing: { id, name: prop, prop, values: {} } },
				{
					op: "addScene",
					scene: {
						id: `scene${i}`,
						title: prop,
						stage: train ? "station-platform" : "hall",
						time: "day",
						seen: "as-film",
						begins: { at: { [id]: train ? "rail-car" : "floor-middle" } },
						beats: [
							{
								events: [
									train
										? { do: "shot", shot: "from-platform" }
										: { do: "shot", on: id, size: "whole" },
									{ do: "wait", long: "long" },
								],
							},
						],
					},
				},
			];
		}),
	];
	const { written } = await round(
		{ text: "一匹の猫が座っている場面", work: emptyWork() },
		registered,
		async ({ user }) => {
			expect(user).toContain('"id":"cat"');
			return {
				text: JSON.stringify({
					edits,
					says: "小道具を並べました。",
					without: [],
				}),
			};
		},
	);
	expect(written).toBeDefined();
	const judged = check(written!.work, registered);
	expect(judged.faults).toEqual([]);
	if (!judged.work)
		throw new Error("The newly generated work could not be read");
	expect(timetables(judged, registered, { bodies: {} })).toHaveLength(
		names.length,
	);
	const place = playedAt("station-platform").stage.places?.["rail-car"];
	expect(place?.at[1]).toBeGreaterThan(0);
});

test("geometry is indexed, untextured and shares a batch across static pieces", () => {
	for (const name of names) {
		const make = chatModelMakers[name]!;
		const prop = make({});
		try {
			prop.object.updateMatrixWorld(true);
			const bounds = new Box3().setFromObject(prop.object);
			expect(bounds.isEmpty()).toBe(false);
			expect(bounds.min.y).toBeGreaterThanOrEqual(-0.005);
			const { triangles, parts } = meshSize(prop.object);
			expect(triangles).toBeGreaterThan(0);
			expect(triangles).toBeLessThan(name === "commuter-train" ? 6_000 : 5_000);
			expect(parts).toBeLessThanOrEqual(6);
			prop.object.traverse((node) => {
				if (!(node instanceof Mesh)) return;
				expect(node.geometry.getAttribute("uv")).toBeUndefined();
				expect(node.geometry.getAttribute("color")).toBeDefined();
				expect(node.material.map).toBeNull();
			});
		} finally {
			prop.dispose?.();
		}
	}
});

test("train doors and animal walk are reproducible after a backward seek", () => {
	for (const [name, values, second] of [
		["commuter-train", { motion: "arrive" }, 4.12],
		["dog", { pose: "walk" }, 1.15],
		["railway-barrier", { motion: "lower" }, 2.1],
	] as const) {
		const prop = chatModelMakers[name]!(values);
		try {
			const state = (at: number) => {
				prop.runs!(0, 30 + at, undefined, at);
				prop.object.updateMatrixWorld(true);
				const items: (number | boolean)[][] = [];
				prop.object.traverse((part) =>
					items.push([...part.matrixWorld.elements, part.visible]),
				);
				return items;
			};
			const initial = state(0);
			const middle = state(second);
			expect(middle).not.toEqual(initial);
			state(8);
			expect(state(second)).toEqual(middle);
		} finally {
			prop.dispose?.();
		}
	}
});
