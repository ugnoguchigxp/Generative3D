import { begin, message, requested } from "../scripts/film/regression/execute";
import { test } from "@playwright/test";
import { mkdirSync, mkdtempSync, rmSync, copyFileSync } from "node:fs";
import { join, relative } from "node:path";
import assert from "node:assert/strict";
import { repositoryRoot } from "../scripts/root";
import type { Capture } from "../scripts/film/regression/capture";
import { compatible, complete } from "../scripts/film/regression/report";
import { run, save } from "../scripts/film/regression/runner";

const root = repositoryRoot();
const reports = join(root, "verification-reports/film-regression");
const plan = requested();
if (plan.options.calibrate) {
	test("はやぶさの連続描画と故障例", () => {
		test.setTimeout(600000);
		const { base } = plan,
			work = base.works.find((w) => w.clock === "hayabusa")!;
		mkdirSync(reports, { recursive: true });
		const dir = mkdtempSync(join(reports, "calibrate-"));
		console.log(relative(root, dir));
		const start = Date.now();
		const runs: Capture[] = [];
		function record(
			state: "running" | "complete" | "incomplete",
			error?: string,
		) {
			save(join(dir, "report.json"), {
				state,
				error,
				runs,
				elapsedMs: Date.now() - start,
			});
		}
		record("running");
		try {
			for (let i = 0; i < 3; i++) {
				const tmp = join(dir, "run-" + i);
				try {
					const timeout = 580000 - (Date.now() - start);
					if (timeout <= 0) throw Error("校正時間超過");
					const data = run(
						{
							root,
							work,
							rules: base.settings,
							only: "hayabusa.engine-choice",
							dir: tmp,
							calibrate: true,
						},
						timeout,
					);
					runs.push(data);
					const shot = data.shots[0]!;
					if (!i)
						copyFileSync(
							join(tmp, "sequence.webp"),
							join(dir, "sequence.webp"),
						);
					record("running");
					assert.ok(complete(shot, work), "校正の時点またはコマが不足");
					assert.ok(compatible(data, runs[0]!), "校正中に撮影条件が変化");
					assert.equal(data.hash, runs[0]!.hash);
					assert.deepEqual(shot.issues, []);
					assert.deepEqual(shot.actual, runs[0]!.shots[0]!.actual);
					assert.deepEqual(shot.faults, [
						"early B",
						"early A",
						"missing B",
						"early caption",
						"missing caption",
						"inverted red",
					]);
				} finally {
					rmSync(tmp, { recursive: true, force: true });
				}
			}
			record("complete");
		} catch (error) {
			record("incomplete", message(error));
			throw error;
		}
	});
} else {
	let runState: ReturnType<typeof begin> | undefined;
	test.describe.configure({ mode: "serial", timeout: 600000 });
	test.beforeAll(() => {
		runState = begin(plan, reports);
	});
	for (const clock of plan.clocks)
		test("回帰検査 " + clock, async () => {
			await runState!.batch(clock);
		});
	test("選択した全場面の集計と合否", () => {
		runState!.finish();
	});
	test.afterAll(() => {
		try {
			// Playwright filters can exclude the final test while running a batch.
			runState?.finish();
		} finally {
			runState?.dispose();
		}
	});
}
