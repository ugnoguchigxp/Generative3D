/** On-demand media cleanup. Discover session work areas by layout, never by reading a conversation. */
import { createHash } from "node:crypto";
import { lstatSync, readdirSync, realpathSync, unlinkSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import {
	basename,
	dirname,
	extname,
	isAbsolute,
	join,
	resolve,
	sep,
} from "node:path";

const stat = (file: string) => lstatSync(file, { throwIfNoEntry: false });
const present = (file: string) => !!stat(file);
const uid = process.getuid?.();
const media = new Set(
	".webp .png .jpg .jpeg .gif .avif .mp4 .webm .mov .m4v .mkv .html .htm".split(
		" ",
	),
);
const reserved =
	/^(?:play|index)\.html?$|^(master|final|original|deliverables?|output|exports?|source|assets?|recordings?|voices|node_modules|dist|vendor|downloads|backups?|sessions|archived_sessions|projects|history|chats?|transcripts?|完成品|原本|素材|録音|履歴)([._ -]|$)/i;
const finished = /(?:^|[_. -])(final|master|original|完成版)(?:[_. -]|$)/i;
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const entries = (folder: string) => readdirSync(folder).sort();
const below = (file: string, root: string) =>
	file === root || file.startsWith(root + sep);

export type Area = {
	id: string;
	root: string;
	/** For project reports only, intersect with the existing Git/KEEP/finished work rules. */
	protectedFile?: (path: string) => boolean;
};
type File = { path: string; bytes: number; modified: number; stamp: string };
export type Group = {
	id: string;
	root: string;
	files: File[];
	skipped: number;
	blocked: string;
};
type Roots = { claude: string; codex: string };
export function roots(): Roots {
	const temp = process.platform === "darwin" ? "/private/tmp" : tmpdir();
	return {
		claude: process.env.CLAUDE_CODE_TMPDIR || join(temp, "claude-" + uid),
		codex: process.env.CODEX_HOME || join(homedir(), ".codex"),
	};
}

// An explicit root may have an OS alias such as /tmp. Never follow a link inside it.
function base(folder: string) {
	if (!isAbsolute(folder)) throw new Error("一時領域には絶対パスが必要です");
	const info = stat(folder);
	if (!info) return;
	if (!info.isDirectory() || info.uid !== uid || resolve(folder) === sep)
		throw new Error("一時領域の所有者またはパスを確認してください " + folder);
	return realpathSync.native(folder);
}

function directory(path: string) {
	const s = stat(path);
	return (
		s?.isDirectory() &&
		s.uid === uid &&
		!present(join(path, "KEEP.md")) &&
		!present(join(path, ".git"))
	);
}
function children(root: string, pattern: RegExp) {
	if (!directory(root)) return [];
	return entries(root)
		.filter((name) => pattern.test(name) && directory(join(root, name)))
		.map((name) => join(root, name));
}

/** Select only Claude scratchpads and dated Codex visualization directories. */
export function areas(locations: Roots): Area[] {
	const result: Area[] = [];
	const claude = base(locations.claude);
	if (claude && directory(claude)) {
		for (const parent of children(join(claude, "s"), /^\d{12}$/)) {
			const root = join(parent, "scratchpad");
			if (directory(root))
				result.push({ id: "claude:" + basename(parent), root });
		}
	}
	const codex = base(locations.codex);
	if (codex && directory(codex)) {
		let dirs = [join(codex, "visualizations")];
		for (const pattern of [
			/^\d{4}$/,
			/^(0[1-9]|1[0-2])$/,
			/^(0[1-9]|[12]\d|3[01])$/,
			uuid,
		])
			dirs = dirs.flatMap((d) => children(d, pattern));
		for (const root of dirs)
			result.push({ id: "codex:" + basename(root), root });
	}
	return result;
}

/** Files open by this user, including working directories. Fail closed when the OS cannot tell. */
export function inUse() {
	if (uid === undefined) throw new Error("利用者を確認できません");
	const program = ["/usr/sbin/lsof", "/usr/bin/lsof"].find(present);
	if (!program)
		throw new Error("使用中のファイルを確認するには lsof が必要です");
	const p = Bun.spawnSync([program, "-nP", "-a", "-u", String(uid), "-Fn0"], {
		stdin: "ignore",
	});
	if (!p.success || !p.stdout.length)
		throw new Error("使用中のファイルを確認できません。削除は中止しました");
	const paths = new Set<string>();
	for (const field of p.stdout.toString().split("\0")) {
		const line = field.trimStart();
		if (line.startsWith("n/")) paths.add(line.slice(1));
	}
	if (!paths.size) throw new Error("lsof の結果を確認できません");
	return paths;
}

function identity(path: string) {
	const s = stat(path);
	if (!s?.isFile() || s.nlink !== 1 || s.uid !== uid) return;
	return {
		bytes: s.size,
		modified: s.mtimeMs,
		stamp: [s.dev, s.ino, s.ctimeMs, s.mtimeMs, s.size].join(":"),
	};
}

export function candidateName(name: string) {
	return (
		!name.startsWith(".") &&
		!reserved.test(name) &&
		!finished.test(name) &&
		!/\p{Cc}/u.test(name)
	);
}

const active = (name: string) =>
	name === ".active" || name === "RUNNING" || name.endsWith(".lock");

export function inspect(
	area: Area,
	open: Set<string>,
	only: string[] = [],
): Group {
	const { root, id, protectedFile } = area;
	const group: Group = { id, root, skipped: 0, files: [], blocked: "" };
	const session = id.startsWith("claude:") ? dirname(root) : root;
	const sessionId = id.startsWith("project") ? undefined : id.split(":")[1];
	const selected = new Set(only);
	const current = [
		process.env.CODEX_THREAD_ID,
		process.env.CODEX_SESSION_ID,
		process.env.CLAUDE_CODE_SESSION_ID,
	];
	if (
		(sessionId && current.includes(sessionId)) ||
		[...open].some((path) => below(path, session))
	)
		group.blocked = "使用中";
	if (!directory(root) || realpathSync.native(root) !== root)
		throw new Error("作業場所が変わりました " + root);
	if (session !== root && entries(session).some(active))
		group.blocked = "作業中の印";
	function walk(folder: string) {
		const files = entries(folder);
		if (files.some((name) => /^(KEEP\.md|\.git)$/i.test(name))) return;
		if (files.some(active)) group.blocked = "作業中の印";
		for (const name of files) {
			if (!candidateName(name)) continue;
			const path = join(folder, name);
			const s = stat(path);
			if (s?.isDirectory() && s.uid === uid) {
				if (id !== "project") walk(path);
				continue;
			}
			const rel = path.slice(root.length + 1);
			if (
				!media.has(extname(name).toLowerCase()) ||
				protectedFile?.(path) ||
				(selected.size && !selected.has(rel))
			)
				continue;
			const info = identity(path);
			if (info) group.files.push({ path: rel, ...info });
			else group.skipped++;
		}
	}
	walk(root);
	return group;
}

export function fingerprint(groups: Group[]) {
	return createHash("sha256")
		.update(JSON.stringify(groups))
		.digest("hex")
		.slice(0, 20);
}

/** The dry run and the final check use the same walk. Delete individual unchanged files only. */
export function removeReviewed(
	groups: Group[],
	expected: string,
	open: Set<string>,
) {
	if (
		!groups.length ||
		groups.some((g) => g.blocked || !g.files.length) ||
		fingerprint(groups) !== expected
	)
		throw new Error(
			"確認番号が一致しないか使用中です。もう一度 dry-run してください",
		);
	const ready = groups.map((g) => {
		const area = { root: g.root, id: g.id };
		const now = inspect(
			area,
			open,
			g.files.map((f) => f.path),
		);
		if (now.blocked || JSON.stringify(now.files) !== JSON.stringify(g.files))
			throw new Error("作業状況が変わりました。削除を中止しました");
		return now;
	});
	for (const { root, files } of ready)
		for (const file of files) {
			const path = join(root, file.path);
			if (
				!below(path, root) ||
				realpathSync.native(path) !== path ||
				identity(path)?.stamp !== file.stamp
			)
				throw new Error("対象が変わりました。以後の削除を中止しました");
			for (let d = dirname(path); ; d = dirname(d)) {
				if (!directory(d))
					throw new Error("保護対象に変わりました。以後の削除を中止しました");
				if (d === root) break;
			}
			unlinkSync(path);
		}
}
