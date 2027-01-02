/**
 * All that is done with works, whoever asks for it: the pages, and the studio's own writer.
 * What cannot be done is thrown as an HttpError, with a message that people can read.
 */
import { and, desc, eq, gt, isNotNull, isNull, ne, sql } from "drizzle-orm";
import {
	applyEffectChanges,
	type ChatEffect,
	type EffectChange,
} from "../../../shared/chat-effects";
import { parts } from "../../../shared/making";
import {
	assignChatVoices,
	type VoiceAssignment,
} from "../../../shared/chat-speech";
import {
	check,
	edited,
	emptyWork,
	happens,
	recorded,
	type Edit,
	type Fault,
	type Judgement,
	type Played,
	type Work,
} from "../../../shared/play";
import type { Chat } from "../../../shared/schemas/chats";
import type { Maker, OpenWork } from "../../../shared/schemas/works";
import { HttpError } from "../../app/http-error";
import type { AppDatabase, AppDatabaseClient } from "../../db";
import { requests, versions, views, works } from "../../db/schema";
import type { Model, View } from "../../../../scripts/made/forms";

type Reader = Pick<AppDatabase, "select">;
type Writer = Parameters<Parameters<AppDatabase["transaction"]>[0]>[0];
export type Works = ReturnType<typeof createWorks>;

/** That something sent has not the form it should have. */
export const formFault = (where: string, what: string): Fault => ({
	step: 1,
	kind: "form",
	names: [where, what],
	why: `${where}: ${what}`,
});

// (No letters or numbers that look like others.)
const LETTERS = "abcdefghjkmnpqrstuvwxyz23456789";
const newId = () =>
	`w${Array.from(
		crypto.getRandomValues(new Uint8Array(8)),
		(byte) => LETTERS[byte % LETTERS.length],
	).join("")}`;

/** What is stored as a work, with what there is to say of it; nothing if it cannot be read. */
function judged(text: string): Judgement | undefined {
	let raw: unknown;
	try {
		raw = JSON.parse(text);
	} catch {
		return undefined;
	}
	const all = check(raw, parts().registered);
	return all.work && all;
}

/** An open work with what is wrong with it, and what happens in it. */
export const judgedOf = ({ work }: OpenWork) => {
	const judged = check(work, parts().registered);
	if (!judged.work) throw new Error("A work that was open has no form");
	return judged;
};

/** History and deletion must agree on which versions are scripts. */
const versionKind = sql<"script" | "model" | "empty">`case
	when ${versions.model} is not null then 'model'
	when not json_valid(${versions.work}) then 'script'
	when json_array_length(${versions.work}, '$.scenes')=0
		and json_array_length(${versions.work}, '$.cast')=0
		and json_extract(${versions.work}, '$.title')='' then 'empty'
	else 'script' end`;

/** An explicit version selects an immutable chat script, never an episode or a model. */
function rowOf(db: Reader, id: string, version?: number) {
	const row = db
		.select({
			id: works.id,
			episode: works.episode,
			draft: works.draft,
			revision: works.revision,
			head: versions.id,
			updatedAt: works.updatedAt,
			text: versions.work,
			effects: versions.effects,
			voiceCast: versions.voiceCast,
			model: versions.model,
			view: views.view,
			before: versions.parentId,
			after: sql<
				number | null
			>`(select max(child.id) from ${versions} child where child.parent_id = ${versions.id})`,
		})
		.from(works)
		.innerJoin(
			versions,
			and(
				eq(versions.id, version ?? works.head),
				eq(versions.workId, works.id),
			),
		)
		.leftJoin(
			views,
			and(eq(views.workId, works.id), eq(views.versionId, versions.id)),
		)
		.where(
			and(
				eq(works.id, id),
				isNull(works.deletedAt),
				version === undefined
					? undefined
					: and(isNull(works.episode), eq(versionKind, "script")),
			),
		)
		.get();
	if (!row) throw new HttpError(404, "この作品はありません。");
	return row;
}
type Row = ReturnType<typeof rowOf>;

const idOfEpisode = (db: Reader, episode: string) =>
	db
		.select({ id: works.id })
		.from(works)
		.where(eq(works.episode, episode))
		.get()?.id;

/** Whether it is a draft that nobody has changed: any change makes a version from another one. */
const untouched = (db: Reader, id: string) =>
	rowOf(db, id).draft &&
	!db
		.select({ id: versions.id })
		.from(versions)
		.where(and(eq(versions.workId, id), isNotNull(versions.parentId)))
		.get();

function opened({
	id,
	episode,
	draft,
	revision,
	head,
	updatedAt,
	...row
}: Row): OpenWork {
	const work = judged(row.text)?.work;
	if (!work)
		throw new HttpError(
			500,
			"この作品は、保存された中身の形が合わないため、読めません。",
		);
	return {
		id,
		...(episode !== null && { episode, draft }),
		revision,
		version: head,
		work,
		...(row.effects.length && { effects: row.effects }),
		...(episode === null &&
			(work.scenes.length > 0 || work.cast.length > 0) && {
				voiceCast: assignChatVoices(work, row.voiceCast),
			}),
		...(row.model && {
			model: row.model,
			...(row.view && { view: row.view }),
		}),
		before: row.before !== null,
		after: row.after !== null,
		updatedAt,
	};
}

/**
 * Only independent Studio works can be exported as standalone HTML.
 * What is wrong is told as well: the pages do not ask while they know of any.
 */
export function exportable(open: OpenWork): Work {
	if (open.episode)
		throw new HttpError(
			409,
			"エピソードは共通プレーヤーで再生してください。作品別の HTML には書き出せません。",
		);
	const { work, faults } = judgedOf(open);
	if (!happens(work))
		faults.push(formFault("scenes", "nothing happens in the work yet"));
	if (faults.length)
		throw new HttpError(409, "間違いが残っているので、書き出せません。", {
			faults,
		});
	return work;
}

type Made = {
	by: Maker;
	says?: string | undefined;
	/** See `someEdits` (../../../shared/schemas/works.ts). */
	key?: string | undefined;
};
/** Stores a version, and gives its number. */
const put = (
	db: Writer,
	workId: string,
	work: Work,
	{
		by,
		says = "",
		key,
		parentId,
		madeAt,
		effects,
		voiceCast,
		model,
	}: Made & {
		parentId?: number;
		effects?: ChatEffect[];
		voiceCast?: VoiceAssignment[];
		model?: Model | null;
	} & {
		madeAt: string;
	},
) =>
	db
		.insert(versions)
		.values({
			workId,
			parentId,
			work: JSON.stringify(work),
			...(effects?.length && { effects }),
			...(voiceCast?.length && { voiceCast }),
			model,
			by,
			says,
			key,
			madeAt,
		})
		.returning({ id: versions.id })
		.get().id;

export function createWorks({ read, write }: AppDatabaseClient) {
	/** Does all of something or nothing, with no other writing in between. */
	const together = <T>(act: (db: Writer, now: string) => T) =>
		write.execute((db) =>
			db.transaction((tx) => act(tx, new Date().toISOString()), {
				behavior: "immediate",
			}),
		);
	function make(
		db: Writer,
		work: Work,
		by: Maker,
		now: string,
		episode?: string,
	) {
		let id = newId();
		while (
			db.select({ id: works.id }).from(works).where(eq(works.id, id)).get()
		)
			id = newId();
		db.insert(works)
			.values({
				id,
				episode,
				draft: episode !== undefined,
				head: 0,
				revision: 1,
				createdAt: now,
				updatedAt: now,
			})
			.run();
		const head = put(db, id, recorded(work, parts().registered), {
			by,
			madeAt: now,
			...(episode === undefined && { voiceCast: assignChatVoices(work) }),
		});
		db.update(works).set({ head }).where(eq(works.id, id)).run();
		return opened(rowOf(db, id));
	}
	/**
	 * Makes of a work the version that `next` gives, if nobody has changed it since `revision`. If there is one of that
	 * `key` it has been done, and is not done again.
	 */
	const change = (
		id: string,
		revision: number,
		next: (db: Writer, row: Row, now: string) => number | undefined,
		retry?: { key?: string; kind: "edit" | "model" },
	) =>
		together((db, now) => {
			const row = rowOf(db, id);
			if (retry?.key !== undefined) {
				const done = db
					.select({ by: versions.by, model: isNotNull(versions.model) })
					.from(versions)
					.where(and(eq(versions.workId, id), eq(versions.key, retry.key)))
					.get();
				if (done) {
					if (retry.kind === "model" ? !done.model : done.by !== "person")
						throw new HttpError(409, "別の依頼に使った番号です。");
					return opened(row);
				}
			}
			if (row.revision !== revision)
				throw new HttpError(409, "この作品は、ほかの所で先に変わっています。", {
					now: opened(row),
				});
			const head = next(db, row, now);
			if (head === undefined) return opened(row);
			db.update(works)
				.set({
					head,
					revision: revision + 1,
					updatedAt: now,
				})
				.where(eq(works.id, id))
				.run();
			return opened(rowOf(db, id));
		});

	return {
		/**
		 * The chats, the one changed last first: all works but the drafts of episodes. One that nothing has come of is as it
		 * was made, and is left out. One that cannot be read is among them, with a title that says so.
		 */
		list: (): Chat[] =>
			read
				.select({
					id: works.id,
					updatedAt: works.updatedAt,
					title: sql<
						string | null
					>`case when json_valid(${versions.model}) then json_extract(${versions.model}, '$.plan.title') when json_valid(${versions.work}) then json_extract(${versions.work}, '$.title') end`,
					request: sql<
						string | null
					>`(select ${requests.request} from ${requests} where ${requests.workId} = ${works.id} order by ${requests.id} limit 1)`,
				})
				.from(works)
				.innerJoin(versions, eq(versions.id, works.head))
				.where(
					and(
						isNull(works.deletedAt),
						eq(works.draft, false),
						gt(works.revision, 1),
					),
				)
				.orderBy(desc(works.updatedAt), works.id)
				.all()
				.map(({ title, request, ...row }) => ({
					...row,
					title: title ?? "（読めない作品）",
					...(request !== null && { request }),
				})),

		open: (id: string) => opened(rowOf(read, id)),
		script: (id: string, version: number) => opened(rowOf(read, id, version)),
		/** Replaying a lost response must not move the head or run the writer twice. */
		previousAnswer(id: string, key: string, parent: number, request: string) {
			const saved = read
				.select({
					version: versions.id,
					parent: versions.parentId,
					by: versions.by,
					model: isNotNull(versions.model),
					request: requests.request,
					says: requests.says,
					without: requests.without,
				})
				.from(versions)
				.leftJoin(
					requests,
					and(eq(requests.workId, id), eq(requests.versionId, versions.id)),
				)
				.where(and(eq(versions.workId, id), eq(versions.key, key)))
				.orderBy(requests.id)
				.get();
			if (!saved) return;
			if (
				saved.by !== "ai" ||
				saved.model ||
				saved.parent !== parent ||
				saved.request !== request ||
				saved.says === null ||
				!saved.without
			)
				throw new HttpError(409, "別の依頼に使った番号です。");
			return {
				...opened(rowOf(read, id)),
				made: [],
				says: saved.says,
				without: saved.without,
				branchVersion: saved.version,
			};
		},
		/** The same for somebody who saw it at `revision`, and who is told if it has changed since. */
		unchanged(id: string, revision: number) {
			const now = opened(rowOf(read, id));
			if (now.revision !== revision)
				throw new HttpError(409, "この作品は、ほかの所で先に変わっています。", {
					now,
				});
			return now;
		},

		/**
		 * The work that is played in place of the episode, if there is one. A draft that nobody has changed is not: it is
		 * what the episode was on the day it was opened, and may no longer go with the parts.
		 */
		idInPlaceOf(episode: string) {
			const id = idOfEpisode(read, episode);
			return id && !untouched(read, id) ? id : undefined;
		},

		revision: (id: string) => rowOf(read, id).revision,

		/** Of `raw`, or of nothing yet. */
		async create(raw: unknown, by: Maker) {
			const { work, faults } = check(
				raw === undefined ? emptyWork() : raw,
				parts().registered,
			);
			if (!work)
				throw new HttpError(422, "作品として読めない形です。", { faults });
			return together((db, now) => make(db, work, by, now));
		},

		/**
		 * One editable work per episode, which is opened from the episode gallery. As long as nobody has changed it,
		 * it becomes what the episode has become since. (The version it was stays, but is not one to go back to by undoing.)
		 */
		openEpisode: (episode: string, work: Work) =>
			together((db, now) => {
				const id = idOfEpisode(db, episode);
				if (!id) return make(db, work, "person", now, episode);
				const row = rowOf(db, id);
				const newest = recorded(work, parts().registered);
				if (row.text === JSON.stringify(newest) || !untouched(db, id))
					return opened(row);
				const head = put(db, id, newest, {
					by: "person",
					says: "エピソードの今の台本を取り込んだ",
					madeAt: now,
				});
				db.update(works)
					.set({ head, revision: row.revision + 1, updatedAt: now })
					.where(eq(works.id, id))
					.run();
				return opened(rowOf(db, id));
			}),

		/** Does all of `edits` or none. What the work then lacks to be played does not keep it from being stored. */
		async edit(
			id: string,
			revision: number,
			edits: Edit[],
			{
				played,
				effects = [],
				baseVersion,
				answer,
				signal,
				...as
			}: Made & {
				played?: Played | undefined;
				effects?: EffectChange[];
				baseVersion?: number;
				answer?: { request: string; without: string[] };
				signal?: AbortSignal;
			},
		) {
			let made: string[] = [];
			let branchVersion: number | undefined;
			const now = await change(
				id,
				revision,
				(db, current, madeAt) => {
					if (signal?.aborted) throw new HttpError(499, "やめました。");
					const row =
						baseVersion === undefined ? current : rowOf(db, id, baseVersion);
					const { work: before, voiceCast } = opened(row);
					const done = edited(before, edits, parts().registered, played);
					if (!done.work)
						throw new HttpError(422, "この直しはできません。", {
							faults: done.faults,
						});
					made = done.made;
					const next = row.episode
						? []
						: applyEffectChanges(before, done.work, row.effects, effects);
					const changed =
						(edits.length > 0 &&
							(baseVersion === undefined ||
								JSON.stringify(before) !== JSON.stringify(done.work))) ||
						(row.model && as.by === "ai") ||
						JSON.stringify(next) !== JSON.stringify(row.effects);
					const version = changed
						? put(db, id, done.work, {
								...as,
								parentId: row.head,
								madeAt,
								effects: next,
								...(row.episode === null && {
									voiceCast: assignChatVoices(done.work, voiceCast),
								}),
							})
						: undefined;
					if (answer && (version !== undefined || baseVersion === undefined)) {
						db.insert(requests)
							.values({
								...answer,
								workId: id,
								versionId: version ?? row.head,
								says: as.says ?? "",
								askedAt: madeAt,
							})
							.run();
					}
					if (baseVersion !== undefined) branchVersion = version;
					return version;
				},
				// Branch retries are checked before generation. A key taken during generation
				// must hit the revision conflict instead of reporting a successful no-op.
				baseVersion === undefined ? { key: as.key, kind: "edit" } : undefined,
			);
			return {
				...now,
				made,
				...(branchVersion !== undefined && { branchVersion }),
			};
		},

		/** Shows a model in place of the scenes, which stay as they are. */
		keepModel: (id: string, revision: number, model: Model, as: Made) =>
			change(
				id,
				revision,
				(db, row, madeAt) => {
					if (row.episode !== null)
						throw new HttpError(404, "この chat はありません。");
					const { work } = opened(row);
					return put(db, id, work, {
						...as,
						parentId: row.head,
						madeAt,
						effects: row.effects,
						voiceCast: row.voiceCast,
						model,
					});
				},
				{ key: as.key, kind: "model" },
			),

		/** Keeps how the model was looked at last. What was looked at before another version came is not kept. */
		keepView: (id: string, view: View) =>
			together((db) => {
				const { head, model } = rowOf(db, id);
				if (!model || head !== view.version) return;
				db.insert(views)
					.values({ workId: id, versionId: head, view })
					.onConflictDoUpdate({
						target: views.workId,
						set: { versionId: head, view },
					})
					.run();
			}),

		selectVoice: (
			id: string,
			revision: number,
			{ role, voice }: VoiceAssignment,
		) =>
			change(id, revision, (db, row, madeAt) => {
				if (row.episode !== null)
					throw new HttpError(404, "この chat はありません。");
				const { work } = opened(row);
				const cast = assignChatVoices(work, row.voiceCast);
				if (role !== null && !work.cast.some(({ id }) => id === role))
					throw new HttpError(404, "この役はありません。");
				const one = cast.find((item) => item.role === role);
				if (one?.voice === voice) return undefined;
				if (cast.some((item) => item.voice === voice))
					throw new HttpError(422, "この声は別の役で使っています。");
				if (one) one.voice = voice;
				else cast.push({ role, voice });
				return put(db, id, work, {
					by: "person",
					says: "声の配役を変更しました。",
					parentId: row.head,
					madeAt,
					effects: row.effects,
					voiceCast: cast,
					model: row.model,
				});
			}),

		/** To the version it was made from, to the newest made from it, or to any of its own by the number. */
		goTo: (id: string, revision: number, to: "before" | "after" | number) =>
			change(id, revision, (db, row) => {
				const found =
					typeof to === "string"
						? row[to]
						: db
								.select({ id: versions.id })
								.from(versions)
								.where(and(eq(versions.id, to), eq(versions.workId, id)))
								.get()?.id;
				if (found) return found;
				const message = {
					before: "これより前の版はありません。",
					after: "これより後の版はありません。",
				};
				throw new HttpError(
					422,
					typeof to === "string"
						? message[to]
						: "この作品に、その番号の版はありません。",
					{ faults: [formFault("to", `there is no version ${to}`)] },
				);
			}),

		/** Keeps what the writer was asked for, and what came of it. */
		keepRequest: (
			workId: string,
			asked: Omit<typeof requests.$inferInsert, "id" | "workId" | "askedAt">,
		) =>
			together((db, askedAt) => {
				// A deletion can intervene between saving a model and recording its answer.
				rowOf(db, workId);
				db.insert(requests)
					.values({ ...asked, workId, askedAt })
					.run();
			}),

		/** What was asked for, and what was answered, on the way to the version that it is now. */
		said(id: string) {
			const { head } = rowOf(read, id);
			const parents = new Map(
				read
					.select({ id: versions.id, parent: versions.parentId })
					.from(versions)
					.where(eq(versions.workId, id))
					.all()
					.map(({ id, parent }) => [id, parent]),
			);
			const way = new Set<number>();
			for (let at: number | null | undefined = head; at; at = parents.get(at))
				way.add(at);
			return read
				.select({
					version: requests.versionId,
					request: requests.request,
					says: requests.says,
				})
				.from(requests)
				.where(eq(requests.workId, id))
				.orderBy(requests.id)
				.all()
				.flatMap(({ version, ...said }) => (way.has(version) ? [said] : []));
		},

		/** The newest first, each with what was asked for. */
		versions(id: string) {
			const { head, revision } = rowOf(read, id);
			const asked = Map.groupBy(
				read
					.select({
						version: requests.versionId,
						request: requests.request,
						says: requests.says,
						without: requests.without,
					})
					.from(requests)
					.where(eq(requests.workId, id))
					.orderBy(requests.id)
					.all(),
				({ version }) => version,
			);
			const all = read
				.select({
					id: versions.id,
					parent: versions.parentId,
					by: versions.by,
					kind: versionKind,
					says: versions.says,
					madeAt: versions.madeAt,
				})
				.from(versions)
				.where(eq(versions.workId, id))
				.orderBy(desc(versions.id))
				.all();
			return {
				head,
				revision,
				versions: all.map((one) => ({
					...one,
					asked: (asked.get(one.id) ?? []).map(
						({ version: _, ...rest }) => rest,
					),
				})),
			};
		},

		/** Retain only the saved scripts of a deleted chat. */
		remove: (id: string) =>
			together((db, now) => {
				const { episode, head } = rowOf(db, id);
				const its = eq(requests.workId, id);
				if (episode !== null) {
					// Discarding a draft must free its unique episode ID.
					db.delete(requests)
						.where(and(its, eq(requests.without, [])))
						.run();
					db.update(requests).set({ request: "", says: "" }).where(its).run();
					db.delete(works).where(eq(works.id, id)).run();
					return;
				}
				db.delete(requests).where(its).run();
				db.delete(views).where(eq(views.workId, id)).run();
				const own = eq(versions.workId, id);
				db.delete(versions)
					.where(and(own, ne(versionKind, "script")))
					.run();
				const scripts = db
					.select({ id: versions.id })
					.from(versions)
					.where(own);
				const kept = scripts
					.orderBy(desc(eq(versions.id, head)), desc(versions.id))
					.get();
				if (!kept) {
					db.delete(works).where(eq(works.id, id)).run();
					return;
				}
				db.update(versions)
					.set({
						says: "",
						key: null,
						voiceCast: [],
						effects: [],
						parentId: sql`case when ${versions.parentId} in (select id from versions where work_id = ${id}) then ${versions.parentId} end`,
					})
					.where(own)
					.run();
				db.update(works)
					.set({
						deletedAt: now,
						head: kept.id,
						thumbnail: null,
						thumbnailVersion: null,
					})
					.where(eq(works.id, id))
					.run();
			}),
	};
}
