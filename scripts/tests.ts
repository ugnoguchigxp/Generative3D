/**
 * Runs the tests so that this machine can still be worked on, however many sessions test at once.
 *   bun run test                                  all of them
 *   bun run test test/rooms.test.ts               only these files; a part of a name will do, bun's own flags go through
 *   bun run test:browser browser/parts.spec.ts    in Chromium
 * All of them, many of them and those in Chromium take turns: one such run at a time on this machine. A few files do
 * not wait for that, only for a place among the files tested at a time (test/watched.ts).
 */
import { join } from "node:path";
import { turn } from "./workshop";

const root = join(import.meta.dirname, "..");
/** So few, for on this Mac several sessions test at once and it is worked on besides, and the machines of GitHub are small. */
const WORKERS = 2;
/** More files than this wait for their turn. */
const FEW = 12;
/** Flags whose value stands behind them as a word of its own, and is no name of a file. */
const VALUED = ["-t", "--test-name-pattern"];

/** How the files among `files` that the arguments name are run: all of them, if they name none. */
export function planOf(args: string[], files: string[]) {
	const names = args
		.filter(
			(arg, i) => !arg.startsWith("-") && !VALUED.includes(args[i - 1] ?? ""),
		)
		.map((name) => name.replace(/^\.\//, ""));
	const chosen = names.length
		? files.filter((file) => names.some((name) => file.includes(name)))
		: files;
	return {
		workers: Math.min(WORKERS, Math.max(1, chosen.length)),
		waits: chosen.length > FEW,
	};
}

/** Runs them, and gives the code they end with. */
export async function runTests(args: string[], browser = false) {
	const files = [...new Bun.Glob("test/**/*.test.ts").scanSync(root)];
	const { workers, waits } = planOf(args, files);
	// (Where the tests run on GitHub, nobody else is on the machine.)
	const leave =
		(browser || waits) && process.platform === "darwin"
			? await turn("tests", 1, undefined, () =>
					console.error(
						"このMacで動いている、別の全試験かブラウザー試験が終わるのを待っています。",
					),
				)
			: undefined;
	try {
		const command = browser
			? [
					process.execPath,
					// (Node could not read the works, which are in JSON: film/json/source.ts.)
					"--bun",
					join(root, "node_modules/.bin/playwright"),
					"test",
				]
			: [
					process.execPath,
					"test",
					"--environment=jsdom",
					`--parallel=${workers}`,
					"--only-failures",
					"--timeout=60000",
					...["browser", "verification-reports", "studio"].map(
						(folder) => `--path-ignore-patterns=${folder}/**`,
					),
				];
		return await Bun.spawn([...command, ...args], {
			cwd: root,
			stdio: ["inherit", "inherit", "inherit"],
		}).exited;
	} finally {
		leave?.();
	}
}

if (import.meta.main) {
	const args = process.argv.slice(2);
	const browser = args[0] === "--browser";
	process.exitCode = await runTests(browser ? args.slice(1) : args, browser);
}
