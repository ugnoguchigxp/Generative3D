import { z } from "zod";
import { episodeId } from "./episodes";

const sourceScene = z.object({
	episode: episodeId,
	work: z.string(),
	scene: z.string().min(1),
	title: z.string(),
	stage: z.string(),
	cast: z.array(z.string()),
	continues: z.boolean().optional(),
	chapter: z.number().int().positive().optional(),
	available: z.boolean().optional(),
	template: z.string().optional(),
	status: z.enum(["registered", "hold", "skip"]).optional(),
});

export const sceneCatalog = z.array(
	z.object({
		id: z.string().regex(/^[a-z][a-z0-9-]+@[1-9]\d*$/),
		title: z.string(),
		item: z.string(),
		kind: z.enum(["tale", "film"]).optional(),
		sources: z.array(sourceScene).nonempty(),
	}),
);

export type SceneCatalog = z.infer<typeof sceneCatalog>;
export type SourceScene = z.infer<typeof sourceScene>;

export function sceneNoteName({ id, kind, sources }: SceneCatalog[number]) {
	if (!kind) return `scenes/${id.split("@")[0]}`;
	const first = sources.toSorted((a, b) =>
		`${a.episode}#${a.scene}`.localeCompare(`${b.episode}#${b.scene}`),
	)[0]!;
	return kind === "film"
		? `scenes/film-${first.episode}-chapter-${first.chapter}`
		: `scenes/tale-${first.episode}-${first.scene}`;
}

export const sceneSearchResult = z.object({
	mode: z.enum(["text", "hybrid"]),
	hits: z.array(
		z.object({
			name: z.string(),
			title: z.string(),
			about: z.string(),
			use: z.string(),
		}),
	),
});
export const episodeSceneCatalog = z.array(
	z.object({
		episode: episodeId,
		title: z.string(),
		kind: z.enum(["tale", "film"]),
		prepared: z.boolean(),
		indexed: z.boolean(),
		scenes: z.array(sourceScene),
	}),
);
