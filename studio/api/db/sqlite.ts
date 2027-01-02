import type { Database } from "bun:sqlite";
import type { BunSQLiteDatabase } from "drizzle-orm/bun-sqlite";
import { drizzle } from "drizzle-orm/bun-sqlite";
import { openReader, openWriter } from "../../shared/making/sqlite";
import type { AppEnv } from "../app/env";
import { createSingleWriterClient, type DatabaseClient } from "./client";
import { ensureDatabaseParentDirectory } from "./path";
import * as schema from "./schema";

export type AppDatabase = BunSQLiteDatabase<typeof schema>;
export type AppDatabaseClient = DatabaseClient<AppDatabase>;

export type DbRuntime = {
	client: AppDatabaseClient;
	close: () => Promise<void>;
};

export function createSqliteDbRuntime(env: AppEnv): DbRuntime {
	ensureDatabaseParentDirectory(env.databaseUrl);
	const owner = openWriter(env.databaseUrl);
	let reader: Database | undefined;
	function dispose() {
		try {
			reader?.close(true);
		} finally {
			owner.close();
		}
	}
	try {
		const db = drizzle(owner.db, { schema });
		if (!owner.memory) reader = openReader(owner.db.filename);
		const read = reader ? drizzle(reader, { schema }) : db;
		const write = createSingleWriterClient(db);
		let closing: Promise<void> | undefined;
		return {
			client: { read, write },
			// Keep the file lock through the last queued write, even for concurrent callers.
			close: () => (closing ??= write.close().finally(dispose)),
		};
	} catch (error) {
		dispose();
		throw error;
	}
}
