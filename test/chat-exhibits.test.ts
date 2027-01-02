import { expect, test } from "bun:test";
import { join } from "node:path";
import { workersFor } from "../scripts/play/build";
import { registered } from "../scripts/play/registered";
import { round } from "../scripts/write/round";
import { check, emptyWork, timetables } from "../src/play";

test("registered exhibits can be placed and framed in a scene without actors", async () => {
	const asked = {
		"solar-system": "太陽系",
		"celestial-globe": "土星",
		"moon-phases": "月の満ち欠け",
		"dinosaur-model": "恐竜",
		"train-model": "電車",
		"grand-piano": "ピアノ",
	};
	const requests = Object.values(asked);
	const edits = [
		{ op: "change", set: { title: "展示を見る" } },
		{
			op: "change",
			set: {
				stages: {
					hall: {
						name: "展示室",
						like: "room",
						values: { table: "none", wide: 12, deep: 10, high: 4 },
					},
				},
			},
		},
		...Object.keys(asked).flatMap((prop, i) => {
			const id = `model${i}`;
			return [
				{
					op: "addProp",
					thing: {
						id,
						name: requests[i],
						prop,
						values: prop === "celestial-globe" ? { body: "saturn" } : {},
					},
				},
				{
					op: "addScene",
					scene: {
						id: `scene${i}`,
						title: requests[i],
						stage: "hall",
						time: "day",
						seen: "as-film",
						begins: { at: { [id]: "floor-middle" } },
						beats: [
							{
								events: [
									{ do: "shot", on: id, size: "whole" },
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
		{ text: requests.join("、"), work: emptyWork() },
		registered,
		async ({ user }) => {
			for (const id of Object.keys(asked))
				expect(user).toContain(`"id":"${id}"`);
			return {
				text: JSON.stringify({
					edits,
					says: "展示を用意しました。",
					without: [],
				}),
			};
		},
	);
	expect(written).toBeDefined();
	const work = written!.work;
	const judged = check(work, registered);
	expect(judged.faults).toEqual([]);
	if (!judged.work) throw new Error("The generated work could not be read");
	const tables = timetables(judged, registered, { bodies: {} });
	expect(work.cast).toEqual([]);
	for (const [i, table] of tables.entries()) {
		expect(table.shots.at(-1)).toMatchObject({
			from: table.from,
			camera: {
				frame: {
					of: [
						{
							id: `model${i}`,
							thing: {
								bulk: { wide: expect.any(Number), deep: expect.any(Number) },
							},
						},
					],
				},
			},
		});
	}
	const root = join(import.meta.dir, "..");
	const embedded = await workersFor(root, work);
	for (const model of [
		"solar/saturn.glb",
		"solar/earth.glb",
		"commons/piano.glb",
	])
		expect(embedded).toContain(`"${model}":"`);
	expect(embedded).not.toContain('"solar/moon.glb":"');
});
