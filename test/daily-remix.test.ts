import { expect, test } from "bun:test";
import { join } from "node:path";
import { readModel } from "../src/people/model";
import { bodiesOf } from "../src/acting";
import { collections, separate } from "../scripts/play/daily";
import data from "../scripts/play/daily-remix.json";
import { registered } from "../scripts/play/registered";
import { check, form, sceneAt, timetables, type Work } from "../src/play";

const work = form.parse(data);
const file = join(import.meta.dir, "../src/people/assets/people.bin");
const bodyOf = bodiesOf(readModel(await Bun.file(file).bytes()));

function play(script: Work) {
	const result = check(script, registered);
	expect(result.faults).toEqual([]);
	if (!result.work) throw new Error("invalid script");
	const bodies = Object.fromEntries(
		script.cast.map(({ id, person }) => [id, bodyOf(person)]),
	);
	return timetables(result, registered, { bodies });
}

function actions(scene: Work["scenes"][number]) {
	return scene.beats.flatMap((beat) =>
		beat.events.flatMap((e) => {
			if (e.do === "shot" || e.do === "wait") return [];
			if (e.do === "feel") return [e.mood];
			if (
				e.do === "gesture" ||
				e.do === "use" ||
				e.do === "startle" ||
				e.do === "together"
			)
				return [e.how];
			return [e.do];
		}),
	);
}

test("six new sequences combine actions already performed in the daily scenes", () => {
	const source = collections.flatMap(({ work }) => work.scenes.map(actions));
	const known = new Set(source.flat());
	const sets = source.map((a) => new Set(a));
	const sequences = new Set(source.map((a) => a.join(" ")));
	expect(work.scenes).toHaveLength(6);
	for (const scene of work.scenes) {
		const take = actions(scene);
		expect(
			take.filter((a) => !known.has(a)),
			scene.id,
		).toEqual([]);
		// Even ignoring the order and cast, two source scenes cannot account for all the actions.
		const pair = sets.some((a, i) =>
			sets.slice(i).some((b) => take.every((act) => a.has(act) || b.has(act))),
		);
		expect(pair, scene.id).toBe(false);
		expect(sequences.has(take.join(" ")), scene.id).toBe(false);
		sequences.add(take.join(" "));
	}
});

test("each shot keeps the requested subjects and framing when screened alone or in sequence", () => {
	const tables = play(work);
	for (const [i, scene] of work.scenes.entries()) {
		const clip = separate(work, scene);
		const t = tables[i]!,
			single = play(clip)[0]!;
		expect(single.to - single.from).toBeCloseTo(t.to - t.from, 6);
		const before = sceneAt(t, t.from);
		expect([...before.people.keys()].sort()).toEqual(
			clip.cast.map((p) => p.id).sort(),
		);
		expect(
			[...before.things.keys()]
				.filter((id) => work.props.some((p) => p.id === id))
				.sort(),
		).toEqual(clip.props.map((p) => p.id).sort());
		for (const prop of clip.props)
			expect(before.things.get(prop.id)).toEqual(
				sceneAt(single, single.from).things.get(prop.id),
			);
		for (const beat of scene.beats) {
			const shots = beat.events.filter((e) => e.do === "shot");
			expect(shots).toHaveLength(1);
			const shot = shots[0]!;
			for (const table of [t, single]) {
				const events = table.events.filter((e) => e.beat === beat.id);
				const from = Math.min(...events.map((e) => e.from));
				const to = Math.max(...events.map((e) => e.to));
				expect(to).toBeGreaterThan(from);
				const frame = sceneAt(table, (from + to) / 2).camera?.frame;
				expect(frame?.of.map((p) => p?.id).filter(Boolean), shot.id).toEqual(
					[shot.on, shot.with].filter(Boolean),
				);
				expect(frame?.size, shot.id).toBe(shot.size);
				if (shot.height) expect(frame?.height, shot.id).toBe(shot.height);
			}
		}
	}
}, 30000);
