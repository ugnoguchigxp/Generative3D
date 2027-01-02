/** What the API and the pages tell each other of works. */
import { z } from "zod";
import { modelForm, viewForm } from "../../../scripts/made/forms";
import {
	editForm,
	form,
	name,
	orderForm,
	playedForm,
	type Fault,
} from "../play";
import { episodeId } from "./episodes";
import { chatEffects } from "../chat-effects";
import { chatVoiceCast } from "../chat-speech";

const id = z.string().regex(/^[a-z0-9]{1,40}$/);
/** Times are in ISO 8601, in UTC. */
const when = z.string();

/** Who made a version: a person at the page, or the page's writer. */
const maker = z.enum(["person", "ai"]);
export type Maker = z.infer<typeof maker>;
/** Words to a version: what it is about. */
const says = z.string().max(200);
/** What is told with a version, or in its place: an answer can be longer. */
const told = z.string().max(2000);

/** One work as it is now: GET /api/works/:id, and the answer to all that changes it. */
export const openWork = z.object({
	id,
	episode: episodeId.optional(),
	draft: z.boolean().optional(),
	/** One more each time that the work becomes another, forward or back. Whoever changes it says which they saw. */
	revision: z.number(),
	/** The version that it is now. */
	version: z.number(),
	work: form,
	effects: chatEffects.optional(),
	voiceCast: chatVoiceCast.optional(),
	/** There if a model is shown in place of the scenes, and how it was looked at last. */
	model: modelForm.optional(),
	view: viewForm.optional(),
	/** Whether there is one to go back to, and one to go forward to. */
	before: z.boolean(),
	after: z.boolean(),
	updatedAt: when,
});
export type OpenWork = z.infer<typeof openWork>;

/** A read-only script. Its ID never means a different script. */
export const scriptVersion = openWork.pick({
	id: true,
	version: true,
	work: true,
	effects: true,
	voiceCast: true,
});
export type ScriptVersion = z.infer<typeof scriptVersion>;

/** POST /api/works: an empty one if none is given. */
export const newWork = z.strictObject({ work: z.unknown().optional() });

const revision = z.int().min(1);
/** POST /api/works/:id/edits */
export const someEdits = z.strictObject({
	revision,
	edits: z.array(editForm).min(1).max(200),
	says: says.optional(),
	/** Another for each lot of edits, and the same when one is sent again: it is done once, whoever changed the work since. */
	key: z.string().min(1).max(40).optional(),
});
export const editedWork = openWork.extend({
	/** The ids of all that was put in; none if it had been done before (see `key`). */
	made: z.array(z.string()),
});

/** POST /api/works/:id/head: to the version it was made from, to the newest made from it, or to any by its number. */
export const goTo = z.strictObject({
	revision,
	to: z.union([z.enum(["before", "after"]), z.int().min(1)]),
});

/** GET /api/works/:id/revision: asked for again and again, to see whether somebody else has changed it. */
export const workRevision = z.object({ revision: z.number() });

/** GET /api/works/:id/versions, the newest first. */
export const versionList = z.object({
	revision: revision.optional(),
	head: z.number(),
	versions: z.array(
		z.object({
			id: z.number(),
			/** The version it was made from. */
			parent: z.number().nullable(),
			kind: z.enum(["script", "empty", "model"]).optional(),
			by: maker,
			says: told,
			madeAt: when,
			/** What the writer was asked for that led to it, and then what was asked for while it was this one and changed nothing. */
			asked: z.array(
				z.object({
					request: z.string(),
					says: told,
					/** What was asked for and is not to be had. */
					without: z.array(z.string()),
				}),
			),
		}),
	),
});

export type VersionList = z.infer<typeof versionList>;

/** POST /api/works/:id/ask: has the work written on, or changed. */
export const askFor = z
	.strictObject({
		revision,
		chat: z.literal(true).optional(),
		baseVersion: revision.optional(),
		key: z.string().min(1).max(40).optional(),
		request: z.string().trim().min(1).max(1000),
		/** Ids of parts: what "this" means in the request. */
		selected: z.array(z.string().max(40)).max(40).optional(),
		/** There if it is being watched: how far it has been played, and the shot it is seen in. */
		watched: z
			.strictObject({
				played: playedForm.optional(),
				shot: name.optional(),
			})
			.optional(),
	})
	.refine(({ chat, baseVersion, key, selected, watched }) =>
		baseVersion === undefined
			? key === undefined
			: chat === true && key !== undefined && !selected && !watched,
	);
export type Watched = NonNullable<z.infer<typeof askFor>["watched"]>;
export const askedWork = editedWork.extend({
	/** On a retry this child may no longer be the head. */
	branchVersion: revision.optional(),
	/** What was done, in a sentence. */
	says: told,
	/** What was asked for and is not to be had. */
	without: z.array(z.string()),
	/** What the show is to do. */
	order: orderForm.optional(),
});

/** GET /api/works/:id/page/size: letters, in bytes, of the page that is exported. */
export const pageSize = z.object({
	/** Of the work alone. */
	work: z.number(),
	/** Of what plays it: the same for every work. */
	rest: z.number(),
});

const fault = z.custom<Fault>(
	(it) => typeof it === "object" && it !== null && "kind" in it,
);
/**
 * Any answer that is no success. 409: somebody was faster, and `now` is the work as it is. 422: what was sent would
 * spoil the work, or cannot be done with it, and `faults` say why.
 */
export const problem = z.object({
	message: z.string(),
	/** What led to it, for whoever is to find out why. */
	detail: z.string().optional(),
	faults: z.array(fault).optional(),
	now: openWork.optional(),
});
export type Problem = z.infer<typeof problem>;
