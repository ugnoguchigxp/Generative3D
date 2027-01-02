/** Pages made of works, with the voices that they have. */
import { withEpisodeAudio } from "../../../shared/episode-audio";
import { pageOf } from "../../../shared/making";
import { emptyWork, type Work } from "../../../shared/play";
import { repositoryRoot } from "../../../shared/root";
import type { Voices } from "../sounds/voices";
import { preparedAudio } from "./episodes";

type Heard = Pick<Voices, "track">;

export function heardBy(voices: Heard, episode?: string): Heard {
	if (!episode) return voices;
	const audio = preparedAudio(episode);
	return {
		async track(work) {
			const [ordinary, ready] = await Promise.all([voices.track(work), audio]);
			return withEpisodeAudio(work, ordinary, ready);
		},
	};
}

/** A page that plays a work without the studio. The first of them takes seconds to make. */
export const pageFor = async (work: Work, voices: Heard, header?: string) =>
	pageOf(work, repositoryRoot(), await voices.track(work), header);

/** How much of that page is the work's own, and how much is in the page of any. */
export async function sizesOf(work: Work, voices: Heard) {
	const [whole, rest] = (
		await Promise.all([work, emptyWork()].map((it) => pageFor(it, voices)))
	).map((page) => Buffer.byteLength(page)) as [number, number];
	return { work: whole - rest, rest };
}
