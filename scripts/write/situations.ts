/** Retrieve examples by their titles, stage and visible actions. Deciding which, if any, to adapt is up to the writer. */
import type { Registered, Work } from "../../src/play";
import { collections, separate } from "../play/daily";
import { namesIn, told } from "../play/japanese";

const segmenter = new Intl.Segmenter("ja", { granularity: "word" });
/** Adjacent characters match inflected Japanese words, including in requests without spaces. */
function terms(text: string) {
	const words = new Set<string>();
	const normalized = text.normalize("NFKC").toLowerCase();
	for (const { segment } of segmenter.segment(normalized))
		if (segment.length >= 2 && /[一-龠々ァ-ヶ]/u.test(segment))
			words.add("=" + segment);
	for (const run of normalized.match(
		/[a-z0-9-]{2,}|[一-龠々ぁ-んァ-ヶー]{2,}/gu,
	) ?? []) {
		if (/^[a-z0-9]/.test(run)) words.add(run);
		else
			for (let i = 1; i < run.length; i++) {
				const pair = run.slice(i - 1, i + 1);
				if (/[一-龠々ァ-ヶ]/u.test(pair)) words.add(pair);
				else if (i >= 2) words.add(run.slice(i - 2, i + 1));
			}
	}
	return words;
}

const examples = collections.flatMap(({ work }) => {
	const name = namesIn(work);
	const objects = new Map(work.props.map((p) => [p.id, p.name]));
	return work.scenes.map((scene) => {
		const clip = separate(work, scene);
		const title = terms(scene.title);
		const stage = clip.stages?.[scene.stage]?.like ?? scene.stage;
		const actions = scene.beats.flatMap((b) =>
			b.events
				.filter((e) => e.do !== "shot" && e.do !== "wait")
				.map((e) => told(e, (id) => objects.get(id) ?? id)),
		);
		const description = terms(
			[
				scene.id,
				stage,
				name(scene.stage),
				...clip.props.map((p) => p.name),
				...actions,
			].join(" "),
		);
		return { clip, stage, title, description };
	});
});
const common = new Map<string, number>();
for (const { title, description } of examples)
	for (const key of new Set([...title, ...description]))
		common.set(key, (common.get(key) ?? 0) + 1);

export function situations(text: string, registered: Registered) {
	const keys = [...terms(text)].filter((key) => common.has(key));
	if (!keys.length) return [];
	const matches = examples
		.flatMap(({ clip, title, description, stage }) => {
			if (
				!registered.stages[stage] ||
				clip.props.some((p) => !registered.props[p.prop])
			)
				return [];
			let score = 0;
			for (const key of keys) {
				const weight = Math.log((examples.length + 1) / (common.get(key)! + 1));
				score +=
					weight *
					(key.startsWith("=") ? 1.6 : 1) *
					(title.has(key) ? 1.5 : description.has(key) ? 1 : 0);
			}
			return score >= 4 ? [{ clip, score }] : [];
		})
		.sort((a, b) => b.score - a.score);
	const best = matches[0]?.score ?? 0;
	return matches.filter((m) => m.score >= best * 0.45).map((item) => item.clip);
}

/** Omit face data and names so examples do not compete with the requested cast. */
export function examplesFor(text: string, registered: Registered) {
	const sample = situations(text, registered)
		.slice(0, 2)
		.map(({ cast, props, stages, scenes }: Work) => ({
			roles: cast.map((p) => p.id),
			props,
			stages,
			scene: scenes[0],
		}));
	return sample.length
		? [
				`Optional examples of staging and editing (local IDs only). Choose the actions, causes, order of shots and timing for the actual request. Keep the requested cast and constraints. Adapt or ignore these examples.\n${JSON.stringify(sample)}`,
			]
		: [];
}
