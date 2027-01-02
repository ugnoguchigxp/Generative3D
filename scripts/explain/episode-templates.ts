/** bun scripts/explain/episode-templates.ts scan | plan | apply --plan ... | check */
import {
	existsSync,
	readFileSync,
	writeFileSync,
	renameSync,
	mkdirSync,
	realpathSync,
	unlinkSync,
	lstatSync,
} from "node:fs";
import { join, dirname } from "node:path";
import { parseArgs } from "node:util";
import { repositoryRoot } from "../root";
import { openWriter, waitForWriter } from "../sqlite";
import { indexText, textSearch } from "../notes/search";
import { indexFile } from "../notes/fill";
import { withRuri } from "../notes/ruri";
import { canonical, digest, scan, scanTales } from "./episodes/extract";
import {
	fingerprint,
	registryFile,
	select,
	totals,
	verified,
	type Book,
} from "./episodes/plan";
import { publish } from "./episodes/publish";
const root = repositoryRoot();
function report(path: string) {
	if (!/^verification-reports\/[\w-]+\/[\w-]+\.json$/.test(path))
		throw Error(
			"計画は verification-reports/<作業名>/<名前>.json に置いてください。",
		);
	const dest = join(root, path);
	for (const dir of [dirname(dirname(dest)), dirname(dest)]) {
		if (existsSync(dir) && realpathSync(dir) !== dir)
			throw Error("保存先を確認してください。");
	}
	if (existsSync(dest) && !lstatSync(dest).isFile())
		throw Error("計画の保存先が通常ファイルではありません。");
	return dest;
}
function atomic(path: string, text: string) {
	const next = path + "." + crypto.randomUUID() + ".tmp";
	writeFileSync(next, text, { flag: "wx" });
	try {
		renameSync(next, path);
	} catch (e) {
		unlinkSync(next);
		throw e;
	}
}
const read = (path: string) => readFileSync(path, "utf8");
function inputs(includeFilms: boolean) {
	const patterns = [
		"scripts/play/tales/*.json",
		...(includeFilms ? ["works/**/*.json"] : []),
		"scripts/explain/episodes/*",
		"scripts/explain/episode-templates.ts",
		"src/explain/core/templates/*",
		"scripts/play/registered.ts",
		"scripts/explain/space/room.ts",
	];
	const files = patterns
		.flatMap((pattern) => [...new Bun.Glob(pattern).scanSync(root)])
		.sort();
	return digest([files.map((path) => [path, fingerprint(path)]), verified()]);
}
async function plan(work: string | null, includeFilms = true) {
	const hash = inputs(includeFilms);
	const { tales, rows, works } = includeFilms
		? await scan()
		: { ...(await scanTales()), works: [] };
	const existing: Book = JSON.parse(read(registryFile));
	const approved = verified();
	const result = select(rows, existing, approved);
	const chosen = (id: string) => work === null || id.startsWith(work + "#");
	const decisions = result.decisions.filter((row) => chosen(row.id));
	if (!decisions.length) throw Error("指定した台本が見つかりません。");
	const sample = new Set(rows.filter((r) => r.sample).map((r) => r.id));
	const additions = Object.fromEntries(
		Object.entries(result.additions).filter(([key]) =>
			decisions.some((d) => d.template === key && d.action === "create"),
		),
	);
	for (const d of decisions)
		if (
			d.action === "reuse" &&
			d.template &&
			!Object.hasOwn(existing, d.template) &&
			!Object.hasOwn(additions, d.template)
		) {
			d.action = "hold";
			d.reason = "missing-representative";
			delete d.template;
			delete d.representative;
		}
	const issues = result.issues;
	if (hash !== inputs(includeFilms))
		throw Error("走査中に原本が変更されました。");
	return {
		format: 1,
		hash,
		work,
		tales,
		works,
		total: rows.length,
		counts: totals(decisions),
		sample: totals(decisions.filter((d) => sample.has(d.id))),
		decisions,
		additions,
		issues,
	};
}
type Plan = Awaited<ReturnType<typeof plan>>;
async function documents(next: Book) {
	// Resolve both the examples and the CLI's lookup table against the proposed
	// book in this one-shot command, before touching any published files.
	const { plugin } = await import("bun");
	plugin({
		name: "proposed-rooms",
		setup(builder) {
			builder.onLoad(
				{ filter: /\/explain\/core\/templates\/rooms\.json$/ },
				() => ({ loader: "json", contents: JSON.stringify(next) }),
			);
		},
	});
	const { templateNames } = await import("../../src/explain/core/templates");
	const { faultsOf } = await import("../notes/faults");
	const { fromNote } = await import("../notes/documents");
	const docs = [];
	for (const [id, definition] of Object.entries(next)) {
		const name = "scenes/" + id.split("@")[0];
		if (templateNames.get(name) !== id) throw Error(id + " を展開できません。");
		const text = read(join(root, "catalog", name + ".md"));
		const problems = await faultsOf(name, text);
		const doc = fromNote(name, text);
		if (problems.length || doc.title !== definition.title)
			throw Error(id + " の説明文を確認してください。" + problems.join(" "));
		docs.push(doc);
	}
	return docs;
}
async function apply(saved: Plan) {
	const proposal = await plan(saved.work);
	if (canonical(saved) !== canonical(proposal))
		throw Error("計画が一致しません。再作成してください。");
	if (proposal.issues.length) throw Error(proposal.issues.join("\n"));
	const before = read(registryFile);
	const added = Object.keys(proposal.additions);
	const next = { ...JSON.parse(before), ...proposal.additions };
	const docs = await documents(next);
	if (!docs.length) return { added, indexed: 0, embedded: 0 };
	using writer = await waitForWriter(indexFile, {
		create: false,
		timeout: 15000,
	});
	const updated = await withRuri(async (ruri) => {
		let wrote = false;
		const output = JSON.stringify(next, null, "\t") + "\n";
		try {
			return await publish(writer.db, docs, ruri, () => {
				if (inputs(true) !== proposal.hash || read(registryFile) !== before)
					throw Error("公開前に原本が変更されました。");
				if (added.length) {
					atomic(registryFile, output);
					wrote = true;
				}
			});
		} catch (error) {
			if (wrote && read(registryFile) === output) atomic(registryFile, before);
			throw error;
		}
	});
	return { added, ...updated };
}
async function main() {
	const { positionals, values: v } = parseArgs({
		args: Bun.argv.slice(2),
		allowPositionals: true,
		options: {
			json: { type: "boolean" },
			all: { type: "boolean" },
			work: { type: "string" },
			out: { type: "string" },
			plan: { type: "string" },
		},
	});
	const cmd = positionals[0];
	if (
		positionals.length !== 1 ||
		(v.work && v.all) ||
		((v.work || v.all || v.out) && cmd !== "plan") ||
		(v.plan && cmd !== "apply")
	)
		throw Error(
			"scan | plan [--work 作品名 | --all] [--out 計画.json] | apply --plan 計画.json | check",
		);
	if (cmd === "scan") {
		const found = await scan();
		const reasons: Record<string, number> = {};
		for (const { reason } of found.rows)
			reasons[reason] = (reasons[reason] ?? 0) + 1;
		return {
			tales: found.tales,
			total: found.rows.length,
			works: found.works.length,
			reasons,
			...(v.json ? { rows: found.rows, films: found.works } : {}),
		};
	}
	if (cmd === "apply" && v.plan) {
		const saved = JSON.parse(read(report(v.plan)));
		if (!saved || (saved.work !== null && typeof saved.work !== "string"))
			throw Error("計画を確認してください。");
		return apply(saved);
	}
	if (cmd !== "plan" && cmd !== "check")
		throw Error(
			"scan、plan、apply --plan、check のいずれかを指定してください。",
		);
	const result = await plan(v.work ?? null, cmd !== "check");
	if (cmd === "check") {
		if (result.issues.length) throw Error(result.issues.join("\n"));
		const docs = await documents(JSON.parse(read(registryFile)));
		using stage = openWriter(":memory:");
		indexText(stage.db, docs);
		for (const doc of docs) {
			const hits = textSearch(stage.db, doc.title, 12).filter(
				(hit) => hit.name === doc.name,
			);
			if (hits.length !== 1)
				throw Error(doc.name + " の全文検索を確認してください。");
		}
		return {
			registered: docs.map((d) => d.name),
			counts: result.counts,
			sample: result.sample,
		};
	}
	if (v.out) {
		const path = report(v.out);
		mkdirSync(dirname(path), { recursive: true });
		atomic(path, JSON.stringify(result, null, "\t") + "\n");
	}
	return v.json
		? result
		: {
				counts: result.counts,
				sample: result.sample,
				issues: result.issues,
				out: v.out,
			};
}
try {
	console.log(JSON.stringify(await main()));
} catch (error) {
	console.error(
		error instanceof Error ? error.message : "検査に失敗しました。",
	);
	process.exitCode = 1;
}
