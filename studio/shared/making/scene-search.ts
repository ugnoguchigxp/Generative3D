import { join } from "node:path";
import { realpath } from "node:fs/promises";
import { indexPath } from "../../../scripts/notes/fill";
import { searchSceneNotes } from "../../../scripts/notes/scene-search";
import { repositoryRoot } from "../root";

export const searchSceneCatalog = (query: string, textOnly: boolean) =>
	searchSceneNotes(query, {
		file: join(repositoryRoot(), indexPath),
		limit: 100,
		textOnly,
	});

export async function readSceneNote(name: string) {
	if (!/^[a-z0-9]+(?:[-_][a-z0-9]+)*$/.test(name)) return;
	const path = join(repositoryRoot(), "catalog/scenes", `${name}.md`);
	if ((await realpath(path).catch(() => undefined)) === path)
		return Bun.file(path).text();
}
