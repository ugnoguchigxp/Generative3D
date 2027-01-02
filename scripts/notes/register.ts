/** Register one published note in the shared SQLite index and optionally try both searches. */
import { parseArgs } from "node:util";
import { showAlike, showMatches } from "../search";
import { noteName } from "./documents";
import { updateIndex } from "./fill";

const usage =
	'bun scripts/notes/register.ts catalog/props/mug.md [--text "言葉"] [--vector "場面"] [--text-only]';

async function main() {
	const { values, positionals } = parseArgs({
		allowPositionals: true,
		options: {
			text: { type: "string" },
			vector: { type: "string" },
			"text-only": { type: "boolean" },
			help: { type: "boolean" },
		},
	});
	if (values.help) return console.log(usage);
	if (
		positionals.length !== 1 ||
		(values["text-only"] && values.vector !== undefined) ||
		[values.text, values.vector].some((q) => q !== undefined && !q.trim())
	)
		throw new Error(usage);
	const name = noteName(positionals[0]!);
	await updateIndex({ name }, values["text-only"]);
	console.log(
		values["text-only"]
			? `${name} の全文索引を更新しました`
			: `${name} の全文索引とベクトルを確認しました`,
	);
	if (!values["text-only"]) {
		console.log(
			"よく似た部品（同じ物を2つ作っていないか、説明文で選び分けられるか）",
		);
		showAlike(name);
	}
	for (const mode of ["text", "vector"] as const) {
		const query = values[mode];
		if (!query) continue;
		console.log(`${mode === "text" ? "全文検索" : "ベクトル検索"}「${query}」`);
		await showMatches(mode, query);
	}
}

try {
	await main();
} catch (error) {
	console.error(
		error instanceof Error ? error.message : "説明文を登録できませんでした",
	);
	process.exitCode = 1;
}
