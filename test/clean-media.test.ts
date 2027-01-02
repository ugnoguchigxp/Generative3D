/** Real files in private fixtures only. The command-line tests are previews. */
import { afterEach, beforeEach, expect, test } from "bun:test";
import {
	existsSync,
	linkSync,
	mkdirSync,
	mkdtempSync,
	realpathSync,
	renameSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import {
	areas,
	fingerprint,
	inspect,
	removeReviewed,
} from "../scripts/clean-media";

const session = "aaaa0000-1234-1234-1234-1234567890ab";
const id = "claude:123456789012";
let home: string;
let roots: { claude: string; codex: string };
let claude: string;
let codex: string;

function put(path: string, value = "123") {
	mkdirSync(dirname(path), { recursive: true });
	writeFileSync(path, value);
	return path;
}

beforeEach(() => {
	home = realpathSync(mkdtempSync(join(tmpdir(), "media-check-")));
	roots = { claude: join(home, "claude"), codex: join(home, "codex") };
	claude = join(roots.claude, "s/123456789012/scratchpad");
	codex = join(roots.codex, "visualizations/2026/12/26", session);
	put(join(claude, "clip.mp4"));
	put(join(codex, "shots/a.webp"));
});
afterEach(() => rmSync(home, { recursive: true, force: true }));

const preview = () => areas(roots).map((area) => inspect(area, new Set()));
test("only recognized scratch areas, with no links, saved work, sources or histories", () => {
	const kept = [
		join(home, ".claude/projects/history.jsonl"),
		join(roots.codex, "sessions/chat/a.webp"),
		join(roots.codex, "visualizations/tmp/a.webp"),
		join(roots.claude, "s/123456789012/output.mp4"),
		join(roots.claude, "s/abc/scratchpad/preview.mp4"),
		...[
			".local/a.webp",
			"conversation.jsonl",
			"history.html",
			"state.sqlite",
			"final.mov",
			"cut-final.mp4",
			"play.html",
			"index.html",
			"assets/x.png",
			"recordings/voice.mp3",
			"source.blend",
			"model.glb",
			"main.ts",
			"test.wav",
			"review/KEEP.md",
			"review/held.mp4",
			"repo/.git/config",
			"repo/example.jpg",
		].map((name) => join(claude, name)),
	];
	for (const path of kept) put(path);
	const external = put(join(home, "other/image.webp"));
	symlinkSync(external, join(claude, "shortcut.webp"));
	symlinkSync(dirname(external), join(claude, "shortcut"));
	linkSync(external, join(claude, "duplicate.webp"));
	symlinkSync(dirname(claude), join(roots.claude, "s/999999999999"));
	const plan = preview();
	expect(plan.map((g) => g.id)).toEqual([id, "codex:" + session]);
	expect(plan.flatMap((g) => g.files.map((f) => f.path))).toEqual([
		"clip.mp4",
		"shots/a.webp",
	]);
	expect(preview()).toEqual(plan);
	removeReviewed(plan, fingerprint(plan), new Set());
	expect(preview().flatMap((g) => g.files)).toHaveLength(0);
	for (const path of [...kept, external, join(claude, "shortcut.webp")])
		expect(existsSync(path), path).toBe(true);
});

test("only the selected temporary media can be removed, even when mixed with other images", () => {
	const keep = put(join(claude, "screenshot.png"));
	const groups = [inspect(areas(roots)[0]!, new Set(), ["clip.mp4"])];
	const token = fingerprint(groups);
	expect(() => removeReviewed(preview(), token, new Set())).toThrow();
	expect(existsSync(join(claude, "clip.mp4"))).toBe(true);
	removeReviewed(groups, token, new Set());
	expect(existsSync(join(claude, "clip.mp4"))).toBe(false);
	expect(existsSync(keep)).toBe(true);
	expect(existsSync(join(codex, "shots/a.webp"))).toBe(true);
});

test("a change, lock, open path or new KEEP in a later group stops the whole batch before deletion", () => {
	const plan = preview();
	const token = fingerprint(plan);
	const run = (open: string[] = []) =>
		removeReviewed(plan, token, new Set(open));
	expect(() => run([join(codex, "output.log")])).toThrow();
	for (const name of [".active", "batch.lock", "RUNNING", "shots/KEEP.md"]) {
		const path = put(join(codex, name));
		expect(() => run()).toThrow();
		rmSync(path);
	}
	put(join(codex, "shots/a.webp"), "changed");
	expect(() => run()).toThrow();
	expect(existsSync(join(claude, "clip.mp4"))).toBe(true);
});

test("a folder switched to a symlink after review is never followed", () => {
	const plan = preview();
	const elsewhere = join(home, "elsewhere");
	renameSync(join(codex, "shots"), elsewhere);
	symlinkSync(elsewhere, join(codex, "shots"));
	expect(() => removeReviewed(plan, fingerprint(plan), new Set())).toThrow();
	expect(existsSync(join(elsewhere, "a.webp"))).toBe(true);
	expect(existsSync(join(claude, "clip.mp4"))).toBe(true);
});

function cli(...args: string[]) {
	return Bun.spawnSync(
		[
			process.execPath,
			"--no-env-file",
			join(import.meta.dir, "../scripts/clean.ts"),
			"--global",
			"--json",
			...args,
		],
		{
			cwd: home,
			env: {
				...process.env,
				CLAUDE_CODE_TMPDIR: roots.claude,
				CODEX_HOME: roots.codex,
				CODEX_THREAD_ID: session,
			},
		},
	);
}
function report(...args: string[]) {
	const p = cli(...args);
	expect(p.exitCode, p.stderr.toString()).toBe(0);
	return JSON.parse(p.stdout.toString());
}

test("default and explicit dry runs agree, report protected work, and only issue tokens after selection", () => {
	const all = report();
	expect(all).toEqual(report("--dry-run"));
	expect(all.dryRun).toBe(true);
	expect(all.count).toBe(1);
	expect(all.bytes).toBe(3);
	expect(all.totals).toEqual([{ source: "claude", count: 1, bytes: 3 }]);
	expect(all.expect).toBeUndefined();
	expect(
		all.groups.find((g: { id: string }) => g.id === "codex:" + session).blocked,
	).toBe("使用中");
	const picked = report("--finished", id, "--file", "clip.mp4");
	expect(picked.expect).toMatch(/^[a-f0-9]{20}$/);
	const list = put(join(home, "checked.txt"), "clip.mp4\n");
	expect(report("--dry-run", "--finished", id, "--file-list", list)).toEqual(
		picked,
	);
	expect(existsSync(join(claude, "clip.mp4"))).toBe(true);
});

test("empty lists, paths outside the selected area and unknown IDs are rejected", () => {
	for (const args of [
		["--file", "clip.mp4"],
		["--finished", "not-an-id"],
		["--finished", id, "--file", "../other.mp4"],
		["--finished", id, "--file", "missing.mp4"],
		["--finished", id, "--file-list", put(join(home, "empty.txt"), "")],
		["--downloads"],
		["--expect", "test"],
	])
		expect(cli("--dry-run", ...args).exitCode, args.join(" ")).toBe(1);
	expect(existsSync(join(claude, "clip.mp4"))).toBe(true);
});

test("only explicit project scans include untracked previews and keep separate jobs independent", () => {
	const out = join(home, "verification-reports");
	for (const name of [
		"shots/a.webp",
		"shots/b.webp",
		"sound/tale/play.html",
		"private/KEEP.md",
		"private/old.mov",
		"busy/.active",
		"busy/shot.jpg",
		"shots/a.blend",
	])
		put(join(out, name));
	for (const args of [
		["init", "-q"],
		["add", "-f", "verification-reports/shots/b.webp"],
	])
		expect(Bun.spawnSync(["git", "-C", home, ...args]).exitCode).toBe(0);
	expect(report().groups.length).toBe(2);
	const job = report("--project", ".", "--finished", "project:shots");
	expect(job.count).toBe(1);
	expect(job.groups[0].files).toEqual([{ path: "a.webp", bytes: 3 }]);
	expect(job.expect).toBeDefined();
	const all = report("--project", ".");
	expect(all.groups.length).toBe(4);
	expect(all.count).toBe(2);
	expect(all.bytes).toBe(6);
});

test("a session lock excludes the entire selection and a changed file invalidates the preview", () => {
	const args = ["--finished", id, "--dry-run"];
	const first = report(...args);
	expect(first.expect).toBeDefined();
	put(join(claude, "clip.mp4"), "a replacement");
	const second = report(...args);
	expect(second.expect).toBeDefined();
	expect(second.expect).not.toBe(first.expect);
	put(join(dirname(claude), "session.lock"));
	const locked = report(...args);
	expect(locked.groups[0].blocked).toBe("作業中の印");
	expect(locked.count).toBe(0);
	expect(locked.expect).toBeUndefined();
});
