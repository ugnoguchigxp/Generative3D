/** Has works written on by a model, as somebody at the page asks. */
import type { z } from "zod";
import { type Helps, parts, round, type Ask } from "../../../shared/making";
import { HttpError } from "../../app/http-error";
import type { askFor } from "../../../shared/schemas/works";
import type { Desk } from "./desk";
import type { Works } from "./works";
import {
	actionPresets,
	ambientPresets,
	effectChanges,
	musicPresets,
	readEffectChanges,
} from "../../../shared/chat-effects";

type Asked = z.infer<typeof askFor>;

/** What comes back is one version, or nothing. */
export function createWriter(
	works: Works,
	ask: Ask,
	desk: Desk,
	helps?: Helps,
) {
	const written = (
		{ request, selected = [], watched, chat }: Asked,
		open: ReturnType<Works["open"]>,
		signal: AbortSignal,
	) =>
		round(
			{
				text: request,
				work: open.work,
				selected,
				watched,
				...(chat &&
					!open.episode && {
						effectCues: {
							schema: effectChanges,
							prompt: [
								"For this chat, propose Csound effectCues for audible actions and scene ambience. Choose only a fitting preset. Use action with the ID of the event, ambient with the ID of the scene, or clear to remove an existing assignment. Give new targets explicit, unique IDs in the edits. Omit assignments that should be kept. Use at most one cue per target. Standard footsteps already play. Leave unsupported or intentionally silent moments without a cue. Omit after and loud unless an adjustment serves the story.",
								`Action presets: ${JSON.stringify(actionPresets)}`,
								`Ambient presets: ${JSON.stringify(ambientPresets)}`,
								'When a quiet instrumental score suits the whole story, choose one cue with kind "music", target "@music" and a music preset. Keep actions and ambience independent. For silence, omit music or clear "@music" if previously set.',
								`Music presets: ${JSON.stringify(musicPresets)}`,
								`Existing cues: ${JSON.stringify(open.effects ?? [])}`,
							].join("\n"),
						},
					}),
			},
			parts().registered,
			ask,
			signal,
			helps,
		);
	return (id: string, asked: Asked, cut: AbortSignal) =>
		desk.alone(cut, async (signal, answered) => {
			const { baseVersion, key, revision, request } = asked;
			if (baseVersion !== undefined && key !== undefined) {
				const saved = works.previousAnswer(id, key, baseVersion, request);
				if (saved) return saved;
			}
			const current = works.unchanged(id, revision);
			const now =
				baseVersion === undefined ? current : works.script(id, baseVersion);
			const { tries, written: done } = await answered(() =>
				written(asked, now, signal),
			);
			if (!done)
				throw new HttpError(
					422,
					"AI の直しでは、作品がつながりませんでした。言い方を変えて頼んでください。",
					{ faults: tries.at(-1)!.faults },
				);
			const { edits, without, notes, order, effectCues } = done;
			// (What is not to be had is counted: see scripts/missing.ts. What was only changed for it to be played is not that.)
			const says = [done.says, ...notes.map((it) => `${it}。`)].join("\n");
			const effects = readEffectChanges(effectCues);
			const played = asked.watched?.played;
			const open = await works.edit(id, revision, edits, {
				by: "ai",
				says,
				played,
				effects,
				baseVersion,
				key,
				answer: { request, without },
				signal,
			});
			return { ...open, says, without, ...(order && { order }) };
		});
}
export type Writer = ReturnType<typeof createWriter>;
