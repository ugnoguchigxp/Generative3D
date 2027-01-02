import { expect, test } from "bun:test";
import { join } from "node:path";
import { readModel } from "../src/people/model";
import { bodiesOf } from "../src/acting";
import { collections, separate } from "../scripts/play/daily";
import { registered } from "../scripts/play/registered";
import { round } from "../scripts/write/round";
import { situations } from "../scripts/write/situations";
import { check, emptyWork, sceneAt, timetables, type Work } from "../src/play";
import { canned } from "./canned";

const file = join(import.meta.dir, "../src/people/assets/people.bin");
const bodyOf = bodiesOf(readModel(await Bun.file(file).bytes()));
function play(work: Work) {
	const result = check(work, registered);
	expect(result.faults).toEqual([]);
	if (!result.work) throw new Error("invalid script");
	const bodies = Object.fromEntries(
		work.cast.map(({ id, person }) => [id, bodyOf(person)]),
	);
	const tables = timetables(result, registered, { bodies });
	expect(tables.length).toBe(work.scenes.length);
	return tables;
}

test("everyday scenes stand alone and the preceding scene leaves no unrequested object in hand", () => {
	const ids = new Set<string>(),
		actions = new Set<string>();
	for (const { work } of collections) {
		const tables = play(work);
		for (const [i, s] of work.scenes.entries()) {
			expect(s.seen).toBe("as-film");
			const clip = separate(work, s);
			const [single] = play(clip),
				t = tables[i]!;
			expect(single!.to - single!.from).toBeCloseTo(t.to - t.from, 6);
			const before = sceneAt(t, t.from);
			expect([...before.people.keys()].sort()).toEqual(
				clip.cast.map((p) => p.id).sort(),
			);
			expect(
				[...before.things.keys()]
					.filter((k) => work.props.some((p) => p.id === k))
					.sort(),
			).toEqual(clip.props.map((p) => p.id).sort());
			for (const p of clip.props)
				expect(before.things.get(p.id)).toEqual(
					sceneAt(single!, single!.from).things.get(p.id),
				);
			const sequence = s.beats
				.map((b) =>
					b.events.flatMap((e) => {
						if (e.do === "shot" || e.do === "wait") return [];
						return [
							e.do === "gesture" ||
							e.do === "use" ||
							e.do === "startle" ||
							e.do === "together"
								? e.how
								: e.do === "feel"
									? e.mood
									: e.do,
						];
					}),
				)
				.filter((row) => row.length);
			const signature = JSON.stringify(sequence);
			expect(actions.has(signature), s.id).toBe(false);
			actions.add(signature);
			expect(ids.has(s.id)).toBe(false);
			ids.add(s.id);
			expect(t.shots.length).toBeGreaterThanOrEqual(3);
			for (const { from, to } of t.events) {
				const point = (from + to) / 2;
				const seen = sceneAt(t, point);
				expect(seen.camera?.frame).toBeDefined();
				sceneAt(t, t.to - 0.001);
				expect(sceneAt(t, point)).toEqual(seen);
			}
		}
	}
	expect(ids.size).toBeGreaterThanOrEqual(100);
}, 30000);

test("the finder picks up the phone, then hands it back to its owner", () => {
	const [clip] = situations("駅で携帯を拾って返す", registered);
	expect(clip!.scenes[0]!.id).toBe("dropped-phone");
	const [t] = play(clip!);
	const hands = t!.events.flatMap((e) => {
		const action = clip!.scenes[0]!.beats.flatMap((b) => b.events).find(
			(a) => a.id === e.id,
		)!;
		return action.do === "pickUp" || action.do === "give"
			? [sceneAt(t!, e.to - 0.01).things.get("mobile")?.by]
			: [];
	});
	expect(hands).toEqual(["a", "b"]);
});

test("the writer may use a matching scene without importing its cast or committing an edit", async () => {
	for (const [text, id] of [
		["会議で居眠りする", "dozing"],
		["手紙を手渡し", "post"],
		["台所で皿を洗う", "rinse-plate"],
		["片足立ちでよろける", "balance"],
		["お辞儀を返す", "two-bows"],
	] as const) {
		expect(situations(text, registered)[0]?.scenes[0]?.id).toBe(id);
	}
	expect(situations("握手", { ...registered, stages: {} })).toEqual([]);
	expect(situations("ペンを借りる", { ...registered, props: {} })).toEqual([]);
	expect(situations("色を変えてください", registered)).toEqual([]);
	const { ask, prompts } = canned({ edits: [], says: "", without: [] });
	const { written } = await round(
		{ text: "会議で居眠りする", work: emptyWork() },
		registered,
		ask,
	);
	const user = prompts[0]!.user;
	expect(user).toContain('"id":"dozing"');
	expect(user).toContain('"how":"rap"');
	expect(user).not.toContain('"seed":381221');
	expect(written?.work.scenes).toEqual([]);
});
