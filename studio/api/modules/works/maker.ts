/**
 * Has an AI make models that explain something, step by step as the page asks: what it writes is never run here, only
 * in the page's cage, which then says what is wrong with it.
 */
import type { z } from "zod";
import {
	codeOf,
	drawingOf,
	lookOf,
	lookPrompt,
	mendPrompt,
	planOf,
	planPrompt,
	redrawPrompt,
	writePrompt,
	type Ask,
} from "../../../shared/making";
import type {
	keepFor,
	lookFor,
	mendFor,
	planFor,
	redrawFor,
	writeFor,
} from "../../../shared/schemas/made";
import { HttpError } from "../../app/http-error";
import type { Desk } from "./desk";
import type { Works } from "./works";

/**
 * Who is asked: one that answers soon what is to be made, one that writes it while somebody waits, another that looks at
 * it, and one that draws it anew when it is seen already, and so may take its time.
 */
export type Makers = { plan: Ask; write: Ask; look: Ask; redraw: Ask };
/** How much of what was said before is told once more. */
const SAID = 6;

export function createMaker(
	works: Works,
	{ plan, write, look, redraw }: Makers,
	desk: Desk,
	/** Where a model is looked at that is there already: that keeps nobody from asking. */
	aside: Desk,
) {
	const its = (id: string, revision: number) => {
		const open = works.unchanged(id, revision);
		if (open.episode) throw new HttpError(404, "この chat はありません。");
		return open;
	};
	return {
		plan: (
			id: string,
			{ revision, request, model }: z.infer<typeof planFor>,
			cut: AbortSignal,
		) =>
			desk.alone(cut, (signal, answered) => {
				const open = its(id, revision);
				const prompt = planPrompt(request, {
					said: works.said(id).slice(-SAID),
					scene: open.work.scenes.length > 0,
					model: open.model && model && { ...open.model, ...model },
				});
				return answered(async () => planOf((await plan(prompt, signal)).text));
			}),
		write: (
			id: string,
			{ revision, request, plan, values }: z.infer<typeof writeFor>,
			cut: AbortSignal,
		) =>
			desk.alone(cut, (signal, answered) => {
				const { model } = its(id, revision);
				const prompt = writePrompt(
					request,
					plan,
					model && values && { code: model.code, values },
				);
				return answered(async () => ({
					code: codeOf((await write(prompt, signal)).text),
				}));
			}),
		mend: (
			id: string,
			{ revision, request, plan, code, faults }: z.infer<typeof mendFor>,
			cut: AbortSignal,
		) =>
			desk.alone(cut, (signal, answered) => {
				its(id, revision);
				const prompt = mendPrompt(request, plan, code, faults);
				return answered(async () => ({
					code: codeOf((await write(prompt, signal)).text),
				}));
			}),
		look: (
			{ request, plan, numbers, picture, changes }: z.infer<typeof lookFor>,
			cut: AbortSignal,
		) =>
			aside.alone(cut, (signal, answered) =>
				answered(async () =>
					lookOf(
						(
							await look(
								lookPrompt(request, plan, numbers, picture, changes),
								signal,
							)
						).text,
					),
				),
			),
		redraw: (
			{ request, plan, code, weak, picture }: z.infer<typeof redrawFor>,
			cut: AbortSignal,
		) =>
			aside.alone(cut, (signal, answered) =>
				answered(async () => ({
					drawing: drawingOf(
						(
							await redraw(
								redrawPrompt(request, plan, code, weak, picture),
								signal,
							)
						).text,
					),
				})),
			),
		async keep(
			id: string,
			{ revision, request, says, without, model, key }: z.infer<typeof keepFor>,
		) {
			const open = model
				? await works.keepModel(id, revision, model, { by: "ai", says, key })
				: its(id, revision);
			if (request)
				await works.keepRequest(id, {
					versionId: open.version,
					request,
					says,
					without,
				});
			return open;
		},
	};
}
export type ModelMaker = ReturnType<typeof createMaker>;
