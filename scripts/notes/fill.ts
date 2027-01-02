/** bun scripts/notes/fill.ts — wait for LARM and fill in missing embeddings of published notes. */
import type { Database } from "bun:sqlite";
import { join } from "node:path";
import { waitForWriter } from "../sqlite";
import type { Document, Scope } from "./documents";
import { RuriBusy, withRuri, type Ruri } from "./ruri";
import { indexText, indexVectors, pendingVectors } from "./search";

export const indexPath =
	"verification-reports/part-search-2026-12-30/parts.sqlite";
export const indexFile = join(import.meta.dir, "../..", indexPath);

type Run = {
	scope: Scope;
	read: () => Document[];
	connect?: (work: (ruri: Ruri) => Promise<void>) => Promise<void>;
	tell?: (message: string) => void;
	sleep?: (ms: number) => Promise<void>;
	textOnly?: boolean;
};

/** Wait without holding a provider or its turn. A new lease may use a different model:
 * on every attempt, compare the remaining work with the space LARM actually supplies. */
export async function fill(
	db: Database,
	{
		scope,
		read,
		connect = withRuri,
		tell = console.log,
		sleep = Bun.sleep,
		textOnly,
	}: Run,
) {
	let docs = read();
	let made = 0;
	for (;;) {
		indexText(db, docs, scope);
		const count = docs.reduce((n, d) => n + d.passages.length, 0);
		const target =
			typeof scope === "object"
				? docs[0]!.source
				: scope === "notes"
					? "説明文"
					: scope === "scenes"
						? "シーン説明文"
						: "全文索引";
		tell(`${target} ${docs.length}点、${count}件`);
		if (textOnly || !count) return made;
		for (;;) {
			try {
				await connect(async (ruri) => {
					let last = 0;
					await indexVectors(
						db,
						ruri,
						(done, all) => {
							made += done - last;
							last = done;
							tell(`変換済み ${done}/${all}件、残り${all - done}件`);
						},
						scope,
					);
					const left = pendingVectors(db, ruri, scope).length;
					if (left) throw new Error(`未変換の文が${left}件残っています`);
					tell(`${ruri.space.model.id}（${ruri.space.dimension}次元）`);
				});
				break;
			} catch (error) {
				if (!(error instanceof RuriBusy)) throw error;
				tell(
					`LARM の順番待ち中です。${Math.ceil(error.wait / 1000)}秒後に再開します`,
				);
				await sleep(error.wait);
			}
		}
		if (scope === "all") break;
		// Someone may have finished or revised a note while we were waiting.
		const latest = read();
		if (JSON.stringify(latest) === JSON.stringify(docs)) break;
		tell("説明文が変わったので、差分を確認します");
		docs = latest;
	}
	tell(`新たに変換した文 ${made}件、未変換 0件`);
	return made;
}

/** The full indexer and the note queue share the database. Read the files after our turn arrives. */
export async function updateIndex(
	scope: Scope,
	textOnly = false,
	tell = console.log,
) {
	using writer = await waitForWriter(indexFile, {
		waiting: () => tell("ほかの索引更新が終わるのを待っています"),
	});
	const { documents } = await import("./documents");
	await fill(writer.db, {
		scope,
		textOnly,
		tell,
		read: () => documents(scope),
	});
}

if (import.meta.main) {
	try {
		const args = process.argv.slice(2);
		if (
			args.some((arg) => !["--scenes", "--text-only"].includes(arg)) ||
			new Set(args).size !== args.length
		)
			throw new Error("bun scripts/notes/fill.ts [--scenes] [--text-only]");
		await updateIndex(
			args.includes("--scenes") ? "scenes" : "notes",
			args.includes("--text-only"),
		);
	} catch (error) {
		console.error(
			error instanceof Error ? error.message : "説明文を変換できませんでした",
		);
		process.exitCode = 1;
	}
}
