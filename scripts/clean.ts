/**
 * Deletes what work on this repository leaves behind and what can be made again (AGENTS.md, 「作った物の置き場所」).
 *   bun scripts/clean.ts                 tells what would go, and deletes nothing
 *   bun scripts/clean.ts --global --dry-run    preview media in Claude and Codex temporary work areas
 *   bun scripts/clean.ts --yes           deletes that
 *   bun scripts/clean.ts <folder>...     only these folders or files of verification-reports
 *     --downloads                        also what was fetched from elsewhere (downloads), to be fetched again
 * It leaves alone whatever git has, a .blend file that git does not have, finished episodes, and every folder with a
 * KEEP.md in it, whose first line says what the folder is kept for: in downloads too.
 */
import {
	existsSync,
	lstatSync,
	readdirSync,
	realpathSync,
	rmdirSync,
	rmSync,
} from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { parseArgs } from "node:util";
import {
	areas,
	candidateName,
	fingerprint,
	inspect,
	inUse,
	removeReviewed,
	roots,
	type Area,
} from "./clean-media";

const reports = "verification-reports";
const downloads = "downloads";
/** What the tests, Python and Blender leave outside of the reports. */
const leavings = [
	"test-results/**",
	"playwright-report/**",
	"studio/test-results/**",
	"studio/dist/{root-test,test}-*/**",
	"scripts/**/__pycache__/**",
	"scripts/**/*.blend{[0-9]*,@}",
];
/** Of the reports, what is no leaving. */
const lasting: readonly (readonly [files: string, why: string])[] = [
	[
		`${reports}/theater/{play.html,assets/*.js,program/*.js,film/*.js,sound/*.js}`,
		"全作共通の再生画面と作品データ",
	],
	[`${reports}/sound/{,*/}play.html`, "移行前の台本と録音"],
	[`${reports}/film/*/play.html`, "移行前の映像と合成音"],
	[`${reports}/models/{.turn/**,STOP}`, "Blender とブラウザーの順番待ち"],
	// Unlinking the file during an update would let a second writer lock a new inode.
	[
		`${reports}/part-search-*/parts.sqlite.owner.lock`,
		"SQLite の索引更新の排他",
	],
];
const NOTE = "KEEP.md";
const NO_BLEND = "git に無い .blend";

type Found = { file: string; bytes: number };
type Plan = {
	/** Files that would go, from the root of the repository. */
	go: Found[];
	/** What stays and why. */
	stay: { path: string; why: string; files: Found[] }[];
};

/** All files in a folder, or the one of that name. (Of a link, the link itself: what it leads to is not ours.) */
function* filesIn(root: string, path: string): Generator<string> {
	const entry = lstatSync(join(root, path), { throwIfNoEntry: false });
	if (!entry) return;
	if (!entry.isDirectory()) return yield path;
	for (const it of readdirSync(join(root, path), { withFileTypes: true })) {
		const own = join(path, it.name);
		if (it.isDirectory()) yield* filesIn(root, own);
		else yield own;
	}
}

async function git(root: string, args: string[], input = "") {
	const run = Bun.spawn(["git", "-C", root, ...args], {
		stdin: Buffer.from(input),
		stdout: "pipe",
		stderr: "pipe",
	});
	const [told, why] = await Promise.all([
		new Response(run.stdout).text(),
		new Response(run.stderr).text(),
	]);
	if (await run.exited) throw new Error(`git ${args[0]}: ${why.trim()}`);
	return told;
}

/** Those of these .blend files that git has nowhere, whatever they are called there. */
async function unknownBlends(root: string, files: string[]) {
	if (!files.length) return new Set<string>();
	const known = new Set(
		(await git(root, ["ls-files", "-s", "--", "*.blend"]))
			.split("\n")
			.map((line) => line.split(/\s/)[1]),
	);
	const ids = (
		await git(root, ["hash-object", "--stdin-paths"], files.join("\n"))
	).split("\n");
	return new Set(files.filter((_, i) => !known.has(ids[i])));
}

/** What would go of a repository and what would not. `only` names things in the reports; without it, it is all. */
export async function planOf(
	root: string,
	{ only = [], fetched = false }: { only?: string[]; fetched?: boolean } = {},
): Promise<Plan> {
	const asked = only.map((name) => {
		const own = join(root, reports, name);
		const none = new Error(`${reports} に ${name} はありません。`);
		if (!existsSync(own)) throw none;
		// (As it is written on the disk, which may take "Sound" for "sound": what is to stay is known by its name.)
		const path = relative(
			realpathSync.native(join(root, reports)),
			realpathSync.native(own),
		);
		if (!path || path.split(sep)[0] === "..") throw none;
		return join(reports, path);
	});
	const found = new Set(
		(asked.length ? asked : [reports]).flatMap((it) => [...filesIn(root, it)]),
	);
	if (!asked.length)
		for (const pattern of leavings)
			for (const file of new Bun.Glob(pattern).scanSync({
				cwd: root,
				dot: true,
			}))
				found.add(file);
	if (fetched) for (const file of filesIn(root, downloads)) found.add(file);
	for (const file of (await git(root, ["ls-files", "-z"])).split("\0"))
		found.delete(file);

	// (A note holds even where only a folder within its own is asked for.)
	const notes = new Map<string, string>();
	const noteOf = (file: string): string | undefined => {
		const folder = dirname(file);
		if ([".", reports, downloads].includes(folder)) return undefined;
		return existsSync(join(root, folder, NOTE)) ? folder : noteOf(folder);
	};
	const plan: Plan = { go: [], stay: [] };
	const stays = new Map<string, Plan["stay"][number]>();
	const stay = (path: string, why: string, it: Found) => {
		const own = stays.get(`${path} ${why}`) ?? { path, why, files: [] };
		own.files.push(it);
		stays.set(`${path} ${why}`, own);
	};
	const blends = await unknownBlends(
		root,
		[...found].filter((it) => it.endsWith(".blend")),
	);
	for (const file of [...found].sort()) {
		const { size } = lstatSync(join(root, file), {
			throwIfNoEntry: false,
		}) ?? { size: 0 };
		const it = { file, bytes: size };
		const noted = noteOf(file);
		const lasts = lasting.find(([files]) => new Bun.Glob(files).match(file));
		if (noted) {
			if (!notes.has(noted)) {
				const text = await Bun.file(join(root, noted, NOTE)).text();
				notes.set(
					noted,
					text
						.trim()
						.split("\n")[0]!
						.replace(/^#+\s*/, ""),
				);
			}
			stay(noted, notes.get(noted)!, it);
		} else if (lasts) stay(reports, lasts[1], it);
		else if (blends.has(file)) stay(file, NO_BLEND, it);
		else plan.go.push(it);
	}
	plan.stay = [...stays.values()];
	return plan;
}

/** Deletes files, and the folders that are empty without them. */
export function deleteAll(root: string, files: readonly Found[]) {
	const folders = new Set<string>();
	for (const { file } of files) {
		rmSync(join(root, file), { force: true });
		for (let it = dirname(file); it.includes(sep); it = dirname(it))
			folders.add(it);
	}
	// (The innermost first.)
	for (const it of [...folders].sort((a, b) => b.length - a.length))
		if (existsSync(join(root, it)) && !readdirSync(join(root, it)).length)
			rmdirSync(join(root, it));
}

const sum = (files: readonly { bytes: number }[]) =>
	files.reduce((all, { bytes }) => all + bytes, 0);
const line = (files: readonly Found[], called: string) =>
	`${(sum(files) / 1e6).toFixed(1).padStart(9)} MB ${String(files.length).padStart(6)}個  ${called}`;

function told({ go, stay }: Plan, done: boolean) {
	const folders = Map.groupBy(go, ({ file }) => {
		const parts = file.split(sep);
		return parts.slice(0, Math.min(2, parts.length)).join(sep);
	});
	const lines = [
		done ? "消した物" : "消える物",
		...[...folders]
			.toSorted(([, a], [, b]) => sum(b) - sum(a))
			.map(([name, files]) => line(files, name)),
		line(go, "計"),
	];
	if (stay.length)
		lines.push(
			"\n残す物",
			...stay.map(({ path, why, files }) => line(files, `${path}（${why}）`)),
		);
	if (!done && go.length)
		lines.push("\nまだ何も消していません。消すには --yes を付けます。");
	return lines.join("\n");
}

/** Global mode never guesses a project from the working directory. */
async function reportAreas(path: string): Promise<Area[]> {
	const project = realpathSync.native(path);
	if (
		realpathSync.native(
			(await git(project, ["rev-parse", "--show-toplevel"])).trim(),
		) !== project
	)
		throw new Error("--project には Git リポジトリのルートを指定してください");
	const root = join(project, reports);
	if (
		!lstatSync(root, { throwIfNoEntry: false })?.isDirectory() ||
		lstatSync(join(root, NOTE), { throwIfNoEntry: false }) ||
		lstatSync(join(root, ".git"), { throwIfNoEntry: false })
	)
		throw new Error("検証フォルダがないか保護されています " + root);
	// Git and the filesystem may use different spellings for the same name on a Mac.
	const key = (name: string) => name.normalize("NFC").toLowerCase();
	const tracked = new Set(
		(await git(project, ["ls-files", "-z", "--", reports]))
			.split("\0")
			.map(key),
	);
	const protectedFile = (file: string) => {
		const name = relative(project, file);
		return (
			tracked.has(key(name)) ||
			lasting.some(([pattern]) => new Bun.Glob(pattern).match(name))
		);
	};
	// One working directory per job. A render in progress protects its own folder.
	const folders: Area[] = [{ id: "project", root, protectedFile }];
	for (const entry of readdirSync(root, { withFileTypes: true })) {
		if (!entry.isDirectory() || !candidateName(entry.name)) continue;
		const folder = join(root, entry.name);
		if (
			lstatSync(join(folder, NOTE), { throwIfNoEntry: false }) ||
			lstatSync(join(folder, ".git"), { throwIfNoEntry: false })
		)
			continue;
		folders.push({ id: "project:" + entry.name, root: folder, protectedFile });
	}
	return folders;
}

const usage = `film-clean [--dry-run] [--project DIR] [--details] [--json]
film-clean --finished ID [--finished ID ...] [--file 相対パス ...] [--file-list 一覧]
film-clean --finished ID [同じ絞り込み] --yes --expect 確認番号

Claude の scratchpad と Codex の visualizations にある画像・動画・HTML の候補を表示します。
--project DIR で指定した Git ルートの verification-reports も調べます。
--finished は作業終了と確認した ID だけを指定します。ID は一覧の左端です。
--file は ID が一つのときに使えます。複数のファイルは --file を繰り返します。
--file-list で一時ファイルの一覧も指定できます。作業場所からの相対パスを1行に1件書きます。
削除するには同じ条件に --yes と確認番号を付けます。元に戻せません。
履歴・データベース・録音・モデルは対象外です。閉じた完成品や原本も候補に紛れる場合があります。
使用中の作業は保護します。残す物はフォルダに KEEP.md を置いて保護できます。`;

async function main(args: string[]) {
	const { values: v, positionals } = parseArgs({
		args,
		allowPositionals: true,
		options: {
			yes: { type: "boolean" },
			downloads: { type: "boolean" },
			"dry-run": { type: "boolean" },
			global: { type: "boolean" },
			project: { type: "string" },
			finished: { type: "string", multiple: true },
			file: { type: "string", multiple: true },
			"file-list": { type: "string" },
			expect: { type: "string" },
			details: { type: "boolean" },
			json: { type: "boolean" },
			help: { type: "boolean", short: "h" },
		},
	});
	if (v.help) {
		console.log(usage);
		return;
	}
	if (v["dry-run"] && v.yes)
		throw new Error("--dry-run と --yes は同時に指定できません");
	if (!v.global) {
		if (import.meta.file !== "clean.ts")
			throw new Error("インストール版は film-clean から起動してください");
		if (
			v.project !== undefined ||
			v.finished ||
			v.expect !== undefined ||
			v.file ||
			v["file-list"] !== undefined ||
			v.details ||
			v.json
		)
			throw new Error("この指定には --global が必要です");
		const root = join(import.meta.dir, "..");
		const plan = await planOf(root, {
			only: positionals,
			fetched: v.downloads,
		});
		if (v.yes) deleteAll(root, plan.go);
		console.log(told(plan, !!v.yes));
		return;
	}
	if (v.downloads || positionals.length || v.project === "")
		throw new Error(
			"グローバル掃除の引数を確認してください。使い方は --help で表示します",
		);
	const selected = new Set(v.finished);
	const requested = new Set(v.file);
	if (v["file-list"] !== undefined) {
		const path = v["file-list"];
		const stat = lstatSync(path);
		if (!stat.isFile() || stat.size > 4 * 1024 * 1024)
			throw new Error("一覧には 4 MiB 以下の通常ファイルを指定してください");
		const lines = (await Bun.file(path).text()).split(/\r?\n/).filter(Boolean);
		if (!lines.length) throw new Error("一時ファイルの一覧が空です");
		for (const line of lines) requested.add(line);
	}
	const files = [...requested];
	if (files.length && selected.size !== 1)
		throw new Error(
			"--file と --file-list には --finished を一つ指定してください",
		);
	if (
		files.some((name) =>
			name.split(sep).some((s) => !s || s === "." || s === ".."),
		)
	)
		throw new Error("作業場所からの相対パスを指定してください");
	if (v.yes && (!selected.size || !v.expect))
		throw new Error("--finished と dry-run の --expect 確認番号が必要です");
	if (!v.yes && v.expect !== undefined)
		throw new Error("--expect は削除時だけ指定します");
	const found = areas(roots());
	if (v.project !== undefined) found.push(...(await reportAreas(v.project)));
	for (const id of selected)
		if (found.filter((a) => a.id === id).length !== 1)
			throw new Error("指定した作業が一つに決まりません " + id);
	const open = inUse();
	const groups = found
		.filter((a) => !selected.size || selected.has(a.id))
		.map((a) => inspect(a, open, files))
		.filter((g) => g.files.length || selected.has(g.id));
	if (files.length && groups[0]!.files.length !== files.length)
		throw new Error("指定したファイルに対象外のものがあります");
	const eligible = groups.filter((g) => !g.blocked && g.files.length);
	const count = eligible.reduce((n, g) => n + g.files.length, 0);
	const bytes = eligible.reduce((n, g) => n + sum(g.files), 0);
	const totals = [...Map.groupBy(eligible, (g) => g.id.split(":")[0]!)].map(
		([source, jobs]) => ({
			source,
			count: jobs.reduce((n, g) => n + g.files.length, 0),
			bytes: jobs.reduce((n, g) => n + sum(g.files), 0),
		}),
	);
	const expect =
		selected.size && eligible.length === groups.length
			? fingerprint(groups)
			: undefined;
	if (v.yes) removeReviewed(groups, v.expect!, inUse());
	const list = groups
		.map(({ id, root, blocked, files }) => ({
			id,
			root,
			blocked,
			count: files.length,
			bytes: sum(files),
			modified: files.length
				? new Date(
						files.reduce((t, f) => Math.max(t, f.modified), 0),
					).toISOString()
				: null,
			...((v.json || v.details || selected.size) && {
				files: files.map(({ path, bytes }) => ({ path, bytes })),
			}),
		}))
		.sort((a, b) => b.bytes - a.bytes);
	if (v.json) {
		console.log(
			JSON.stringify(
				{
					dryRun: !v.yes,
					bytes,
					count,
					totals,
					groups: list,
					...(!v.yes && { expect }),
				},
				null,
				2,
			),
		);
		return;
	}
	console.log(
		v.yes
			? "削除結果"
			: "DRY-RUN  削除はしていません。画像・動画・HTML の候補です",
	);
	for (const item of list) {
		console.log(
			item.id.padEnd(44),
			(item.bytes / 1e6).toFixed(2).padStart(9),
			"MB",
			String(item.count).padStart(5),
			"件",
			item.modified ? new Date(item.modified).toLocaleString("ja-JP") : "",
			item.blocked ? "保護 " + item.blocked : "",
		);
		if (item.files) {
			console.log("  " + JSON.stringify(item.root));
			for (const f of item.files)
				console.log(String(f.bytes).padStart(13), "B", JSON.stringify(f.path));
		}
	}
	if (totals.length > 1)
		for (const item of totals)
			console.log(
				item.source,
				" ",
				item.count,
				"件 ",
				(item.bytes / 1e6).toFixed(2),
				"MB",
			);
	console.log(
		(v.yes ? "削除済み" : "使用中を除く候補") +
			"  " +
			count +
			" 件  " +
			(bytes / 1e6).toFixed(2) +
			" MB",
	);
	if (!v.yes) {
		if (expect)
			console.log(
				"全件が不要な一時ファイルで、作業が終了していることを確認した場合のみ、同じ条件で --dry-run を外し、次を追加してください。\n  --yes --expect " +
					expect,
			);
		else if (!selected.size)
			console.log(
				"終了した作業を --finished ID で選ぶとファイルごとの一覧を表示します。複数選択もできます。",
			);
		else console.log("保護中または候補が空の作業があるため、削除できません。");
	}
}

if (import.meta.main)
	await main(process.argv.slice(2)).catch((error: unknown) => {
		console.error(error instanceof Error ? error.message : String(error));
		process.exitCode = 1;
	});
