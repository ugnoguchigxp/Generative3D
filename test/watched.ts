/**
 * Before every test file (bunfig.toml): sees to it that no test run is left behind, and that no more files are tested
 * at a time than this machine can bear. A thread of its own looks on, for a test that never gives way cannot be
 * stopped from its own thread, not by bun's `--timeout` either.
 */
import { afterAll, afterEach, beforeEach } from "bun:test";
import { Worker } from "node:worker_threads";
import { turn } from "../scripts/workshop";

/** Minutes that one test may take before it counts as stuck: far more than the slowest does on a busy machine. */
const MINUTES = 10;
/**
 * So many files may be tested at a time on this Mac of ten cores, whoever started them and however: `bun test` alone,
 * with any `--parallel`, or `bun run test`, which takes two unless it is given another number, and so leaves some for others.
 */
const FILES_AT_ONCE = 6;

const looker = new Worker(new URL("./watched-thread.ts", import.meta.url), {
	workerData: {
		pid: process.pid,
		parent: process.ppid,
		seconds: Number(process.env.TEST_STUCK_SECONDS ?? MINUTES * 60),
	},
});
looker.unref();
const alive = () => looker.postMessage("alive");
beforeEach(alive);
afterEach(alive);

// (What a test starts belongs to it, and has its place already. On GitHub nobody else is on the machine.)
if (process.platform === "darwin" && !process.env.TEST_HAS_PLACE) {
	const waiting = setInterval(alive, 1000);
	const leave = await turn("test-files", FILES_AT_ONCE, undefined, () =>
		console.error("このMacで動いている、ほかの試験が終わるのを待っています。"),
	);
	clearInterval(waiting);
	process.env.TEST_HAS_PLACE = "yes";
	// (With `--parallel` and `--isolate` this file is read anew for every test file, and this is called after each.)
	afterAll(leave);
}
