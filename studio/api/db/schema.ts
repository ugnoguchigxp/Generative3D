import {
	blob,
	index,
	integer,
	sqliteTable,
	text,
	uniqueIndex,
} from "drizzle-orm/sqlite-core";
import type { ChatEffect } from "../../shared/chat-effects";
import type { VoiceAssignment } from "../../shared/chat-speech";
import type { Model, View } from "../../../scripts/made/forms";
import type { Maker } from "../../shared/schemas/works";

/** Each work, and which of its versions it is now. Times are in ISO 8601, in UTC. */
export const works = sqliteTable("works", {
	id: text("id").primaryKey(),
	/** The episode this was made from, if any. */
	episode: text("episode").unique(),
	/** An episode that is being changed: it is no chat, and kept out of their list. */
	draft: integer("draft", { mode: "boolean" }).notNull().default(false),
	/** The version that it is now. */
	head: integer("head").notNull(),
	/** One more each time that `head` becomes another. */
	revision: integer("revision").notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
	/** A deleted chat keeps its scripts out of the active workspace. */
	deletedAt: text("deleted_at"),
	/** Neither is written any more: they were the picture in a list of works that the pages had. */
	thumbnail: blob("thumbnail", { mode: "buffer" }),
	thumbnailVersion: integer("thumbnail_version"),
});

/** Versions are immutable until chat deletion strips everything except the scripts. */
export const versions = sqliteTable(
	"versions",
	{
		// (A number is never used again, so an old one cannot come to mean another version.)
		id: integer("id").primaryKey({ autoIncrement: true }),
		workId: text("work_id")
			.notNull()
			.references(() => works.id, { onDelete: "cascade" }),
		/** The version it was made from; the first has none. */
		parentId: integer("parent_id"),
		/** The whole work, in JSON. */
		work: text("work").notNull(),
		effects: text("effects", { mode: "json" })
			.$type<ChatEffect[]>()
			.notNull()
			.default([]),
		voiceCast: text("voice_cast", { mode: "json" })
			.$type<VoiceAssignment[]>()
			.notNull()
			.default([]),
		/** The model that is shown in place of the scenes, if there is one. */
		model: text("model", { mode: "json" }).$type<Model>(),
		by: text("by").$type<Maker>().notNull(),
		says: text("says").notNull(),
		/** What whoever made it called it, to find out whether it was made should the answer be lost. */
		key: text("key"),
		madeAt: text("made_at").notNull(),
	},
	(table) => [
		index("versions_work_id").on(table.workId),
		index("versions_parent_id").on(table.parentId),
		uniqueIndex("versions_key").on(table.workId, table.key),
	],
);

/** How the model of a work was looked at last. That makes no version: it is changed all the time. */
export const views = sqliteTable("views", {
	workId: text("work_id")
		.primaryKey()
		.references(() => works.id, { onDelete: "cascade" }),
	/** The version it belongs to: of another it says nothing. */
	versionId: integer("version_id").notNull(),
	view: text("view", { mode: "json" }).$type<View>().notNull(),
});

/** What the writer was asked for in words, and what came of it. */
export const requests = sqliteTable(
	"requests",
	{
		id: integer("id").primaryKey({ autoIncrement: true }),
		/** Older deletions and discarded episode drafts can leave anonymous counts. */
		workId: text("work_id").references(() => works.id, {
			onDelete: "set null",
		}),
		/** The version that the work was after it, whether that was made for it or was there before. */
		versionId: integer("version_id").notNull(),
		request: text("request").notNull(),
		says: text("says").notNull(),
		/** What was asked for and is not to be had, in the writer's words. */
		without: text("without", { mode: "json" }).$type<string[]>().notNull(),
		askedAt: text("asked_at").notNull(),
	},
	(table) => [index("requests_work_id").on(table.workId)],
);
