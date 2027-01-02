/**
 * File ownership and synchronous snapshots adapted from Eumenes 256626d1,
 * api/infrastructure/sqlite/index.ts (MIT, see LICENSE). A reader can run
 * on its own, and CLI writers can hand ownership to the next process.
 */
import { Database } from "bun:sqlite";
import {
	closeSync,
	constants,
	lstatSync,
	mkdirSync,
	openSync,
	realpathSync,
	statSync,
} from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { flock, LOCK_EX_NB, LOCK_UN } from "./flock";

export class WriterOwnedError extends Error {
	constructor() {
		super("この SQLite ファイルは別の Writer が使用中です。");
	}
}

function canonicalFile(filename: string, create: boolean) {
	const requested = resolve(filename);
	// lstat distinguishes a dangling link from a database that is yet to be created.
	if (lstatSync(requested, { throwIfNoEntry: false })) {
		const file = realpathSync(requested);
		if (statSync(file).nlink > 1)
			throw new Error(
				"ハードリンクが複数ある SQLite ファイルは更新できません。",
			);
		return file;
	}
	if (!create) throw new Error("SQLite ファイルがありません。");
	mkdirSync(dirname(requested), { recursive: true, mode: 0o700 });
	return join(realpathSync(dirname(requested)), basename(requested));
}

function claim(file: string) {
	const fd = openSync(
		file + ".owner.lock",
		constants.O_CREAT | constants.O_RDWR | constants.O_NOFOLLOW,
		0o600,
	);
	try {
		if (flock(fd, LOCK_EX_NB) !== 0) throw new WriterOwnedError();
	} catch (error) {
		closeSync(fd);
		throw error;
	}
	// Keep the file itself. Unlinking it would allow two separate lock inodes.
	return () => {
		try {
			flock(fd, LOCK_UN);
		} finally {
			closeSync(fd);
		}
	};
}

function connect(file: string, mode: "read" | "create" | "update") {
	const db = new Database(
		file,
		mode === "read"
			? { readonly: true }
			: mode === "create"
				? { create: true }
				: { readwrite: true },
	);
	try {
		db.run("PRAGMA busy_timeout = 5000;");
		db.run("PRAGMA foreign_keys = ON;");
		if (mode !== "read") {
			db.run("PRAGMA journal_mode = WAL;");
			// Initialize the WAL before a readonly client opens a fresh file.
			db.query("SELECT count(*) FROM sqlite_schema").get();
		}
		return db;
	} catch (error) {
		db.close(true);
		throw error;
	}
}

export function openReader(filename: string) {
	return connect(realpathSync(filename), "read");
}

/** Fail immediately on contention. Always dispose the handle, including on setup failure. */
export function openWriter(filename: string, create = true) {
	const memory =
		filename === ":memory:" || filename.startsWith("file::memory:");
	const file = memory ? ":memory:" : canonicalFile(filename, create);
	const release = memory ? undefined : claim(file);
	let db: Database;
	try {
		db = connect(file, create ? "create" : "update");
	} catch (error) {
		release?.();
		throw error;
	}
	let closed = false;
	function close() {
		if (closed) return;
		closed = true;
		try {
			// Finalize outstanding statements before handing the file to another process.
			db.close(true);
		} finally {
			release?.();
		}
	}
	return { db, memory, close, [Symbol.dispose]: close };
}

/** Wait outside SQLite, without blocking another request in this process. */
export async function waitForWriter(
	filename: string,
	{
		create = true,
		timeout = Infinity,
		waiting,
	}: {
		create?: boolean;
		timeout?: number;
		waiting?: () => void;
	} = {},
) {
	const until = performance.now() + timeout;
	for (;;) {
		try {
			return openWriter(filename, create);
		} catch (error) {
			const left = until - performance.now();
			if (!(error instanceof WriterOwnedError) || left <= 0) throw error;
			waiting?.();
			waiting = undefined;
			await Bun.sleep(Math.min(left, 50 + Math.random() * 50));
		}
	}
}

type SyncResult<T> = T extends PromiseLike<unknown> ? never : T;

/** All SELECTs see one committed version. Never hold the transaction across an await. */
export function readSnapshot<T>(
	reader: Database,
	operation: (db: Database) => SyncResult<T>,
): T {
	return reader.transaction(() => {
		const value = operation(reader);
		if (
			value !== null &&
			(typeof value === "object" || typeof value === "function") &&
			"then" in value &&
			typeof value.then === "function"
		) {
			void Promise.resolve(value).catch(() => {});
			throw new Error("async_snapshot_callback");
		}
		return value;
	})();
}
