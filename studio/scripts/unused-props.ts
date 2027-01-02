/** bun run props:unused [--all | --json | --review] from the repository root. */
import { existsSync } from "node:fs";
import { basename } from "node:path";
import { parseArgs } from "node:util";
import { readAppEnv } from "../api/app/env";
import { openReader } from "../shared/making/sqlite";
import { auditProps } from "../shared/making/unused-props";
import { repositoryRoot } from "../shared/root";
import { publishReview } from "./prop-review";

export function savedWorks(databaseUrl: string) {
	if (!existsSync(databaseUrl)) return;
	using db = openReader(databaseUrl);
	return db
		.query<{ id: number; work: string }, []>(
			"SELECT id, work FROM versions ORDER BY id",
		)
		.all()
		.map(({ id, work }) => ({
			source: `Studio #${id}`,
			work: JSON.parse(work) as unknown,
		}));
}

type Report = Awaited<ReturnType<typeof auditProps>>;
function print(report: Report, all: boolean) {
	const { total, unused, partial, used, published, saved, unresolved } = report;
	const count = (rows: typeof unused) =>
		rows.flatMap((row) => row.assets).filter((file) => !file.usedBy.length)
			.length;
	console.log(
		`舞台の小道具 ${total}種類　公開台本 ${published}件　Studio ${saved === null ? "DBなし（未確認）" : saved + "版"}`,
	);
	for (const path of unresolved)
		console.log(`要確認　動的な参照先が不明です　${path}`);
	console.log(
		`\n参照が見つからない小道具　${unused.length}種類（${count(unused)}ファイル）`,
	);
	function item(row: (typeof unused)[number]) {
		const files = row.assets
			.filter((file) => all || !file.usedBy.length)
			.map(({ path, triangles, usedBy }) => {
				const sources = all ? `　${usedBy.join("、") || "参照なし"}` : "";
				return `${basename(path)}（三角形数 ${triangles}）${sources}`;
			});
		console.log(
			`${row.name}　${row.label}　${files.join(all ? "\n  " : "、")}`,
		);
		for (const { path, triangles } of row.sameName)
			console.log(
				`  ${path === row.stock ? "再生時に使用" : "同名の別モデル"}　${path}（三角形数 ${triangles}）`,
			);
		if (row.stock || (!all && row.usedBy.length))
			console.log(`  登録の参照元　${row.usedBy.join("、")}`);
	}
	for (const row of unused) item(row);
	console.log(
		`\n使用中の小道具の別モデル（削除対象外）　${count(partial)}ファイル`,
	);
	for (const row of partial) item(row);
	if (all) {
		console.log(`\n全GLBを参照している小道具　${used.length}種類`);
		for (const row of used) item(row);
	}
}

if (import.meta.main) {
	const { values } = parseArgs({
		options: {
			all: { type: "boolean" },
			json: { type: "boolean" },
			review: { type: "boolean" },
		},
	});
	const report = await auditProps(
		repositoryRoot(),
		savedWorks(readAppEnv().databaseUrl),
	);
	if (values.review)
		console.error(
			`Studio の /parts/review を更新しました（${publishReview(repositoryRoot(), report)}件）`,
		);
	if (values.json) console.log(JSON.stringify(report, null, 2));
	else if (!values.review || values.all) print(report, !!values.all);
}
