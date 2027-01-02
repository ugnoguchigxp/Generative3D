/** The only external tool offered for discovery. Neither the command nor its flags come from a proposal. */
import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { keys, spec, type Key } from "../../src/explain/core/catalog";
import {
	templateNames as sets,
	type Template,
} from "../../src/explain/core/templates";
import type { Search } from "./discovery";

const run = promisify(execFile);
const limit = 12;
const command = fileURLToPath(new URL("../search.ts", import.meta.url));
const supported = new Map<string, Key>();
for (const k of keys) {
	const source = spec(k).source;
	if (source) supported.set(source.split("@")[0]!, k);
}

export function searchNames(scope: string) {
	return new Set(scope === "template" ? sets.keys() : supported.keys());
}
type Hit = { name: string; about: string; use: string; choice?: string };
type Results = {
	mode: "hybrid" | "text";
	matches: { hits: Hit[] }[];
};

/** Interleave queries so the second object can compete with matches for the first. */
function candidates({ mode, matches }: Results, scope?: string) {
	const templates = new Map<Template, string>();
	const notes = new Map<Key, string>();
	// The scene CLI reserves slots for places and motions. An object query only needs its best overall matches.
	const count = Math.min(limit, Math.max(...matches.map((m) => m.hits.length)));
	for (let i = 0; i < count; i++) {
		for (const { hits } of matches) {
			const hit = hits[i];
			if (!hit) continue;
			if (scope === "template") {
				const key = sets.get(hit.name);
				if (key && hit.about.includes(key + "。") && templates.size < limit)
					templates.set(key, [hit.about, hit.use].join("\n"));
				continue;
			}
			const key = supported.get(hit.name);
			if (!key || notes.has(key)) continue;
			const about = hit.about.split("\n- 別名:")[0]!;
			notes.set(key, [hit.choice, about, hit.use].filter(Boolean).join("\n"));
		}
	}
	return scope === "template" ? { mode, notes, templates } : { mode, notes };
}

export function catalogSearch(signal: AbortSignal, textOnly = false): Search {
	return async (terms, ms, scope) => {
		signal.throwIfAborted();
		const args = [
			command,
			"find",
			"--json",
			"--indexed",
			"--limit",
			String(limit),
		];
		if (scope) args.push("--scope", scope);
		if (textOnly) args.push("--text-only");
		let stdout: string;
		try {
			({ stdout } = await run(
				process.versions.bun ? process.execPath : "bun",
				[...args, "--", ...terms],
				{
					signal,
					timeout: Math.max(1, ms),
					killSignal: "SIGKILL",
					maxBuffer: 1024 * 1024,
					encoding: "utf8",
				},
			));
		} catch (error) {
			signal.throwIfAborted();
			if (
				(error as { stderr?: string }).stderr?.includes(
					"先に bun scripts/search.ts index",
				)
			)
				throw new Error(
					"索引がありません。bun scripts/search.ts index を実行してください。",
				);
			throw new Error("検索CLIから結果を取得できませんでした。");
		}
		return candidates(JSON.parse(stdout), scope);
	};
}
