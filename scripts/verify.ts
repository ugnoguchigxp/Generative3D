/**
 * Checks the repository; only what fails is printed in full.
 *   bun run verify                          format, lint, types, unused code and no work in TypeScript: seconds
 *   bun run verify test/rooms.test.ts…      and these tests, whatever the others say
 *   bun run verify:all                      and all tests, if the others pass: minutes, one run at a time (./tests.ts)
 * Many work in one checkout. What format and lint find in a file that is as it was pushed is told, but fails nobody
 * here; on GitHub it does. Types and unused code always count: a change here can break them in a file left alone.
 */
import { existsSync, readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { runTests } from "./tests";

const root = join(import.meta.dirname, "..");
const checks: { name: string; command: string[]; byFile?: boolean }[] = [
	{ name: "整形", command: ["fmt", "--check"], byFile: true },
	{ name: "lint", command: ["lint", "--format", "unix"], byFile: true },
	{ name: "型", command: ["run", "typecheck"] },
	{ name: "使われていないコード", command: ["run", "deadcode"] },
	{ name: "再生画面は共通", command: ["scripts/film/own-player.ts"] },
];

/** The files that differ from what was last pushed; none said where that is not known, and then all count. */
function touched() {
	if (process.env.CI) return undefined;
	const [changed, fresh] = [
		["diff", "--name-only", "-z", "@{upstream}"],
		["ls-files", "--others", "--exclude-standard", "-z"],
	].map((args) => Bun.spawnSync(["git", ...args], { cwd: root }));
	if (changed!.exitCode || fresh!.exitCode) return undefined;
	return new Set(`${changed!.stdout}${fresh!.stdout}`.split("\0"));
}

/** What a check says line by line, `<file>` or `<file>:<line>:<column>: …`: what counts here, and what does not. */
export function sorted(
	output: string,
	mine: ReadonlySet<string> | undefined,
	isFile = (file: string) => existsSync(join(root, file)),
) {
	const counts: string[] = [];
	const others: string[] = [];
	for (const line of output.split("\n")) {
		const named = line.replace(/:\d+:\d+: .*/, "").trim();
		const file = named && relative(root, resolve(root, named));
		if (file && isFile(file))
			(!mine || mine.has(file) ? counts : others).push(line);
	}
	return { counts, others };
}

const commonIn = (text: string) =>
	/^## 共通の決まり\n[\s\S]*?(?=\n## |$(?![\s\S]))/m.exec(text)?.[0].trimEnd();
/** The rule files of the repositories beside this one whose common rules are not word for word those in `rules`. */
export function differing(rules: string, beside: Record<string, string>) {
	const here = commonIn(rules);
	return Object.keys(beside).filter((file) => {
		const there = commonIn(beside[file]!);
		return there !== undefined && there !== here;
	});
}

async function verify(args: string[]) {
	const all = args.includes("--all");
	const tests = args.filter((arg) => arg !== "--all");
	const mine = touched();
	const failed = (
		await Promise.all(
			checks.map(async ({ name, command, byFile }) => {
				const run = Bun.spawn([process.execPath, ...command], {
					cwd: root,
					stdout: "pipe",
					stderr: "pipe",
				});
				const [out, error, code] = await Promise.all([
					new Response(run.stdout).text(),
					new Response(run.stderr).text(),
					run.exited,
				]);
				if (!code) return [];
				const { counts, others } = sorted(
					out + error,
					byFile ? mine : undefined,
				);
				if (byFile && others.length)
					console.error(
						`△ ${name}: push 済みで、ここで変えていないファイル。失敗に数えません\n${others.join("\n")}`,
					);
				if (byFile && others.length && !counts.length) return [];
				console.error(
					`✗ ${name}\n${byFile && counts.length ? counts.join("\n") : `${out}${error}`.trimEnd()}`,
				);
				return [name];
			}),
		)
	).flat();
	if (!failed.length)
		console.log(`✓ ${checks.map(({ name }) => name).join("・")}`);

	const parent = join(root, "..");
	const other = differing(
		readFileSync(join(root, "AGENTS.md"), "utf8"),
		Object.fromEntries(
			[...new Bun.Glob("*/{AGENTS,CLAUDE}.md").scanSync(parent)].map((file) => [
				file,
				readFileSync(join(parent, file), "utf8"),
			]),
		),
	);
	if (other.length)
		console.error(
			`△ 「共通の決まり」が、ここの AGENTS.md と違います\n${other.join("\n")}`,
		);

	if (all && failed.length)
		console.error("全試験は走らせていません。上を直してからです。");
	else if (all || tests.length) {
		if (await runTests(tests)) failed.push("試験");
		else console.log(all ? "✓ 全試験" : `✓ 試験 ${tests.join(" ")}`);
	} else console.log("試験は、渡したファイルだけを走らせます。");
	if (failed.length) console.error(`✗ ${failed.join("・")}`);
	return failed.length ? 1 : 0;
}

if (import.meta.main) process.exitCode = await verify(process.argv.slice(2));
