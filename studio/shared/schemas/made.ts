/** What the API and the chat tell each other of models that an AI makes for a question. */
import { z } from "zod";
import {
	describedForm,
	modelForm,
	planForm,
	valuesForm,
} from "../../../scripts/made/forms";

const revision = z.int().min(1);
const request = z.string().trim().min(1).max(1000);
const code = z.string().min(1).max(200_000);
const some = z.array(z.string().max(2000)).max(40);
const picture = z.strictObject({
	type: z.literal("image/jpeg"),
	data: z.base64().max(3_000_000),
});

/** POST /api/works/:id/made/plan: what is to be made, and the answer in words. */
export const planFor = z.strictObject({
	revision,
	request,
	/** What the model that is there says of itself, and what it is set to. */
	model: describedForm
		.pick({ params: true, quantities: true, assumes: true })
		.extend({ values: valuesForm, against: valuesForm.optional() })
		.optional(),
});
export const planned = planForm;

/** POST …/write: `values` there if the model that is there is written anew. */
export const writeFor = z.strictObject({
	revision,
	request,
	plan: planForm,
	values: valuesForm.optional(),
});
/** POST …/mend */
export const mendFor = writeFor
	.omit({ values: true })
	.extend({ code, faults: some.min(1) });
export const writtenCode = z.object({ code });

/** POST …/look: what of it cannot be seen, and which numbers cannot be so. */
export const lookFor = z.strictObject({
	request,
	plan: planForm,
	numbers: z.string().max(20_000),
	picture,
	/** What the lower rows of the picture are to show. */
	changes: z.array(z.string().max(900)).max(4).default([]),
});
export const looked = z.object({
	weak: z.array(z.string()),
	doubts: z.array(z.string()),
});
/** POST …/redraw: what draws it anew, and none of its sums. */
export const redrawFor = z.strictObject({
	request,
	plan: planForm,
	code,
	weak: some.min(1),
	picture,
});
export const redrawn = z.object({ drawing: z.string() });

/**
 * POST …/keep: what came of a request, or, without one, of looking at the model once more. Without a model it was
 * answered in words, or by the values of the one that is there.
 */
export const keepFor = z.strictObject({
	revision,
	request: request.optional(),
	says: z.string().max(2000),
	without: z.array(z.string().max(400)).max(8).default([]),
	model: modelForm.optional(),
	key: z.string().min(1).max(40).optional(),
});
