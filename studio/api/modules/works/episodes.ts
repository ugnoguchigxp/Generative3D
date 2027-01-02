import { existsSync } from "node:fs";
import { join } from "node:path";
import {
	dataOf,
	infoOf,
	library,
	filmHTML,
	scoreFor,
} from "../../../shared/making";
import { form, voices, type Work } from "../../../shared/play";
import { repositoryRoot } from "../../../shared/root";
import { episodeId } from "../../../shared/schemas/episodes";
import { episodeAudio } from "../../../shared/schemas/sounds";
import { excluded, revisions, viewingOrder } from "./viewing-order";

const folderOf = (root: string) => join(root, "scripts/play/tales");
const filmFolderOf = (root: string) => join(library(root), "film");
const byTitle = new Intl.Collator("ja");
const viewingRank = new Map<string, number>(
	viewingOrder.map((id, index) => [id, index]),
);

export const thumbnailPath = (id: string, root = repositoryRoot()) =>
	join(root, "studio/web/assets/episodes", `${id}.jpg`);

/** Whether a film is made here. */
const filmSource = (id: string, root: string) =>
	existsSync(join(root, "works", id, "main.json"));

export async function filmPlayPath(id: string, root = repositoryRoot()) {
	if (!episodeId.safeParse(id).success) return undefined;
	if (await Bun.file(join(folderOf(root), `${id}.json`)).exists())
		return undefined;
	const path = join(filmFolderOf(root), id + ".js");
	if (!filmSource(id, root) || !existsSync(join(library(root), "play.html")))
		return undefined;
	const info = await infoOf(path);
	return info?.sound ? path : undefined;
}

export async function openFilmEpisode(
	id: string,
	root = repositoryRoot(),
	chapter?: number,
) {
	const path = await filmPlayPath(id, root);
	if (!path) return undefined;
	const info = await infoOf(path);
	if (!info) return undefined;
	const start =
		chapter === undefined ? undefined : info.chapters?.[chapter - 1];
	if (chapter !== undefined && !start) return undefined;
	return {
		id,
		title: info.title,
		start,
		html: await filmHTML(root, path, info, !!start),
	};
}

export async function openEpisode(id: string, root = repositoryRoot()) {
	if (!episodeId.safeParse(id).success) return undefined;
	const file = Bun.file(join(folderOf(root), `${id}.json`));
	if (!(await file.exists())) return undefined;
	return form.parse(await file.json());
}

export async function listEpisodes(root = repositoryRoot()) {
	const files = new Bun.Glob("*.json").scanSync(folderOf(root));
	const taleEpisodes = await Promise.all(
		Array.from(files, async (file) => {
			const id = file.slice(0, -5);
			const work = await openEpisode(id, root);
			return (
				work && {
					id,
					title: work.title,
					thumbnail: await Bun.file(thumbnailPath(id, root)).exists(),
				}
			);
		}),
	);
	const films = filmFolderOf(root);
	// (It is not in git: where no film has been made yet, it is not there.)
	const filmFiles = existsSync(films)
		? new Bun.Glob("*.js").scanSync(films)
		: [];
	const filmEpisodes = await Promise.all(
		Array.from(filmFiles, async (file) => {
			const id = file.slice(0, -3);
			const path = await filmPlayPath(id, root);
			if (!path) return undefined;
			return {
				id,
				title: (await infoOf(path))!.title,
				thumbnail: await Bun.file(thumbnailPath(id, root)).exists(),
			};
		}),
	);
	return [...taleEpisodes, ...filmEpisodes]
		.filter((episode) => episode !== undefined)
		.sort(
			(a, b) =>
				(viewingRank.get(a.id) ?? viewingOrder.length) -
					(viewingRank.get(b.id) ?? viewingOrder.length) ||
				byTitle.compare(a.title, b.title) ||
				a.id.localeCompare(b.id),
		);
}

/** Keep the list of playable episodes intact for the player and the production scripts. */
export async function episodeMenu(root = repositoryRoot()) {
	const episodes = await listEpisodes(root);
	const preparing = [];
	for (const [id, title] of revisions) {
		if (title && !episodes.some((e) => e.id === id) && filmSource(id, root))
			preparing.push({ id, title });
	}
	return {
		episodes,
		revisions: [...revisions.keys()],
		excluded: [...excluded],
		preparing,
	};
}

/** Brings the voices and readings of older scores into the copy that opens in the editor. */
export async function episodeDraft(id: string, work: Work): Promise<Work> {
	const score = (await scoreFor(id))?.heard;
	if (!score) return work;
	const voiceOf = (who: string) => {
		const part = score.voices[who];
		const name =
			part &&
			Object.keys(voices).find(
				(key) =>
					voices[key]?.voice === part.voice &&
					voices[key]?.model === part.model,
			);
		return name && part
			? {
					name,
					pace: part.pace,
					...(part.high !== undefined && { high: part.high }),
				}
			: undefined;
	};
	const told = work.sound?.told ?? voiceOf("");
	return {
		...work,
		...(told && { sound: { ...work.sound, told } }),
		cast: work.cast.map((it) => {
			const voice = it.voice ?? voiceOf(it.id);
			return voice ? { ...it, voice } : it;
		}),
		scenes: work.scenes.map((scene) => ({
			...scene,
			beats: scene.beats.map((beat) => ({
				...beat,
				events: beat.events.map((event) => {
					const read =
						"text" in event &&
						Object.hasOwn(score.readings, event.text) &&
						score.readings[event.text];
					return read && !event.voice?.read
						? { ...event, voice: { ...event.voice, read } }
						: event;
				}),
			})),
		})),
	};
}

/** The mix and the script that accompanied it, as saved together by scripts/sound.ts. */
export async function preparedAudio(id: string, root = repositoryRoot()) {
	if (!episodeId.safeParse(id).success) return undefined;
	try {
		const raw = await dataOf(join(library(root), "sound", id + ".js"));
		const { data } = episodeAudio.safeParse(raw);
		return data && { ...data, work: await episodeDraft(id, data.work) };
	} catch {
		// The script or the mix is no longer readable.
		return undefined;
	}
}
