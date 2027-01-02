import { episodeList } from "@shared/schemas/episodes";
import { client, read } from "../../api";

export async function listEpisodes() {
	const { episodes, revisions, excluded, preparing } = await read(
		await client.episodes.$get(),
		episodeList,
	);
	return {
		main: episodes.filter(
			({ id }) => !revisions.includes(id) && !excluded.includes(id),
		),
		revisions: episodes.filter(({ id }) => revisions.includes(id)),
		excluded: episodes.filter(({ id }) => excluded.includes(id)),
		preparing,
	};
}
