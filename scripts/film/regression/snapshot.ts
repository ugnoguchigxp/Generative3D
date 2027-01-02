import { execFileSync } from "node:child_process";
import { dirname, join, relative } from "node:path";
import {
	constants,
	copyFileSync,
	cpSync,
	existsSync,
	lstatSync,
	mkdirSync,
	readFileSync,
	rmSync,
	statfsSync,
	realpathSync,
} from "node:fs";
import { digest } from "./cases";
import { repositoryRoot } from "../../root";

const here = repositoryRoot();
const git = (root: string, ...args: string[]) =>
	execFileSync("git", args, {
		cwd: root,
		encoding: "utf8",
		maxBuffer: 64 * 1024 * 1024,
	});
const paths = (s: string) => s.split("\0").filter(Boolean);
const safe = (p: string) =>
	!p
		.split("/")
		.some(
			(s) =>
				["..", ".git", "node_modules", "verification-reports"].includes(s) ||
				s.startsWith(".env"),
		);
const fresh = (root: string) =>
	paths(git(root, "ls-files", "-z", "--others", "--exclude-standard"));
export function changes(root: string, base: string, read = git) {
	const diff = (...args: string[]) =>
		paths(
			read(root, "diff", "--no-renames", "--name-only", "-z", ...args, "--"),
		);
	return Array.from(
		new Set([
			...diff(base, "HEAD"),
			...diff("--cached", "HEAD"),
			...diff(),
			...paths(read(root, "ls-files", "-z", "--others", "--exclude-standard")),
		]),
	)
		.filter(safe)
		.sort();
}
export function tree(root: string, files: string[], copy?: string) {
	const list = [];
	let bytes = 0;
	for (const p of files) {
		const file = join(root, p),
			stat = lstatSync(file, { throwIfNoEntry: false });
		if (!stat) continue;
		if (!stat.isFile() || relative(root, realpathSync(file)) !== p)
			throw Error("通常のファイルが必要です " + p);
		list.push([p, stat.mode & 0o111 ? 1 : 0, digest(readFileSync(file))]);
		bytes += stat.size;
		if (copy) {
			mkdirSync(dirname(join(copy, p)), { recursive: true });
			copyFileSync(file, join(copy, p), constants.COPYFILE_FICLONE);
		}
	}
	return { hash: digest(JSON.stringify(list)), count: list.length, bytes };
}
export function working(root: string, copy?: string) {
	const files = Array.from(
		new Set([
			...paths(git(root, "ls-files", "--cached", "-z")),
			...fresh(root),
		]),
	)
		.filter(safe)
		.sort();
	const commit = git(root, "rev-parse", "HEAD").trim();
	const data = tree(root, files, copy);
	if (copy && tree(copy, files).hash !== data.hash)
		throw Error("作業中に入力が変わりました");
	return { ...data, commit };
}
function archived(parent: string, root: string, commit: string) {
	if (
		!/^[a-f0-9]{40}$/.test(commit) ||
		git(here, "rev-parse", "--verify", commit + "^{commit}").trim() !== commit
	)
		throw Error("履歴にない基準 " + commit);
	const pathsInGit = paths(git(here, "ls-tree", "-r", "-z", commit)).map(
		(v) => {
			const i = v.indexOf("\t"),
				path = v.slice(i + 1);
			if (!/^100(644|755) blob /.test(v))
				throw Error("基準の未対応ファイル " + path);
			return path;
		},
	);
	const excluded = pathsInGit.filter((p) => !safe(p));
	const files = pathsInGit.filter(safe);
	const tar = join(parent, "tree.tar");
	mkdirSync(root);
	try {
		git(
			here,
			"archive",
			"--format=tar",
			"--output=" + tar,
			commit,
			"--",
			".",
			...excluded.map((p) => ":(exclude,literal)" + p),
		);
		execFileSync("tar", ["-xf", tar, "-C", root]);
	} finally {
		rmSync(tar, { force: true });
	}
	const data = tree(root, files.sort());
	if (data.count !== files.length)
		throw Error("展開したファイル数が一致しません");
	return { ...data, commit };
}
function deps(root: string, from: string) {
	const json = (file: string) => JSON.parse(readFileSync(file, "utf8"));
	const lock = digest(readFileSync(join(root, "bun.lock")));
	const manifest = json(join(root, "package.json"));
	if (lock !== digest(readFileSync(join(from, "bun.lock"))))
		throw Error("準備済みの依存と bun.lock が異なります");
	if (manifest.packageManager !== "bun@" + Bun.version)
		throw Error("必要な版 " + manifest.packageManager);
	const target = join(root, "node_modules");
	cpSync(join(from, "node_modules"), target, {
		recursive: true,
		mode: constants.COPYFILE_FICLONE,
		verbatimSymlinks: true,
		filter: (f) =>
			![".cache", ".bin"].includes(relative(join(from, "node_modules"), f)),
	});
	const versions: Record<string, string> = {};
	for (const name of ["three", "@playwright/test", "sharp", "zod"]) {
		const file = join(target, name, "package.json");
		if (!existsSync(file) || !realpathSync(file).startsWith(target + "/"))
			throw Error("依存の取得元 " + name);
		versions[name] = json(file).version;
		if (versions[name] !== manifest.devDependencies[name])
			throw Error("依存の版 " + name);
	}
	return {
		lock,
		bun: Bun.version,
		versions,
		manifest: digest(
			JSON.stringify([
				manifest.dependencies,
				manifest.devDependencies,
				manifest.peerDependencies,
			]),
		),
	};
}
export function prepare(
	tmp: string,
	base: string,
	commit?: string,
	prepared?: string,
) {
	const start = performance.now();
	const { bavail, bsize } = statfsSync(tmp);
	const bytes = git(here, "ls-tree", "-rlz", base)
		.split("\0")
		.reduce(
			(n, line) =>
				n + (Number(line.split("\t")[0]!.trim().split(/\s+/)[3]) || 0),
			0,
		);
	const required = bytes * 3 + 2 ** 31;
	if (bavail * bsize < required)
		throw Error("空き容量不足 " + required + " bytes 必要");
	const ref = join(tmp, "base"),
		now = join(tmp, "work");
	const before = archived(tmp, ref, base);
	const after = commit ? archived(tmp, now, commit) : working(here, now);
	// Keep the frozen pictures useful even if somebody edited the originals.
	// A run with any such change cannot be certified, even if later reverted.
	const staleAtStart = !commit && working(here).hash !== after.hash;
	const a = deps(ref, prepared ?? here),
		b = deps(now, here);
	if (!prepared && JSON.stringify(a) !== JSON.stringify(b))
		throw Error("基準と作業版の依存が異なります");
	const changed = commit
		? paths(
				git(
					here,
					"diff",
					"--name-only",
					"-z",
					"--no-renames",
					base,
					commit,
					"--",
				),
			)
		: changes(here, base);
	return {
		before,
		after,
		staleAtStart,
		required,
		dependencies: [a, b],
		changed,
		prepareMs: performance.now() - start,
	};
}
