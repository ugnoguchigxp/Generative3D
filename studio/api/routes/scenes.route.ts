import { Hono } from "hono";
import {
	readSceneNote,
	searchSceneCatalog,
} from "../../shared/making/scene-search";
import { HttpError } from "../app/http-error";
import { patient } from "../middleware/patient";

export const createScenesRoute = (textOnly: boolean) =>
	new Hono()
		.get("/search", patient, async (c) => {
			const query = c.req.query("q")?.trim();
			if (!query || query.length > 300)
				throw new HttpError(400, "検索文は1〜300文字で入力してください。");
			c.header("Cache-Control", "no-store");
			return c.json(await searchSceneCatalog(query, textOnly));
		})
		.get("/notes/:name", async (c) => {
			const note = await readSceneNote(c.req.param("name"));
			if (!note) throw new HttpError(404, "この説明文はありません。");
			c.header("Cache-Control", "no-store");
			return c.text(note);
		});
