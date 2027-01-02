/** The ways of the API to works, with their answers read. */
import { chatVoiceOptions } from "@shared/schemas/chats";
import { form } from "@shared/play";
import { episodeAudio } from "@shared/schemas/sounds";
import {
	askedWork,
	editedWork,
	openWork,
	pageSize,
	scriptVersion,
	versionList,
	workRevision,
} from "@shared/schemas/works";
import { client, read } from "../../api";
import type { Server } from "../editor/session";

const one = client.works[":id"];

/** A work of its own, in which nothing is yet. */
export const createWork = async () =>
	read(await client.works.$post({ json: {} }), openWork);
export async function copyScene(id: string, scene: string) {
	const work = await read(
		await client.episodes[":id"].scenes[":scene"].$get({
			param: { id, scene },
		}),
		form,
	);
	return read(await client.works.$post({ json: { work } }), openWork);
}
export const openEpisode = async (id: string, signal: AbortSignal) =>
	read(
		await client.episodes[":id"].work.$post(
			{ param: { id } },
			{ init: { signal } },
		),
		openWork,
	);
export const loadEpisodeAudio = async (id: string, signal: AbortSignal) =>
	read(
		await one.audio.$get({ param: { id } }, { init: { signal } }),
		episodeAudio.nullable(),
	);
export const sizeOf = async (id: string) =>
	read(await one.page.size.$get({ param: { id } }), pageSize);
export const versionsOf = async (id: string) =>
	read(await one.versions.$get({ param: { id } }), versionList);
export const versionOf = async (
	id: string,
	version: number,
	signal: AbortSignal,
) =>
	read(
		await one.versions[":version"].$get(
			{ param: { id, version: String(version) } },
			{ init: { signal } },
		),
		scriptVersion,
	);
export const chatVoiceOptionsOf = async (id: string, signal: AbortSignal) =>
	read(
		await one["voice-cast"].$get({ param: { id } }, { init: { signal } }),
		chatVoiceOptions,
	);

export function serverOf(id: string, chat = false): Server {
	const param = { id };
	return {
		open: async () => read(await one.$get({ param }), openWork),
		revision: async () =>
			(await read(await one.revision.$get({ param }), workRevision)).revision,
		edit: async (json) =>
			read(await one.edits.$post({ param, json }), editedWork),
		goTo: async (json) => read(await one.head.$post({ param, json }), openWork),
		...(chat && {
			selectVoice: async (json) =>
				read(await one["voice-cast"].$post({ param, json }), openWork),
		}),
		ask: async (json, signal) =>
			read(
				await one.ask.$post(
					{ param, json: chat ? { ...json, chat: true } : json },
					{ init: { signal } },
				),
				askedWork,
			),
	};
}
