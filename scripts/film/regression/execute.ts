import { join, relative } from "node:path";
import { mkdirSync, mkdtempSync, readdirSync, rmSync, statSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { repositoryRoot } from "../../root";
import { ids, mode, registry, suite, type Suite, type Clock } from "./cases";
import { changes, prepare, working } from "./snapshot";
import { selection, type Inputs } from "./selection";
import { run, save, CaptureError } from "./runner";
import { compareCase, overview, type Side } from "./report";
import type { Result } from "./compare";

const here = repositoryRoot();
export const message = (e: unknown) =>
	String(e instanceof Error ? e.message : e)
		.replaceAll(here, ".")
		.replaceAll(process.env.HOME || "/nonexistent", "~")
		.slice(-1800);
export function requested() {
	const { base, commit } = registry(),
		options = mode(process.env);
	const proposal = options.migrate ? suite(options.migrate) : base;
	if (options.migrate === base.version)
		throw Error("移行先には新しい定義を指定してください");
	const candidate = process.env.FILM_COMMIT;
	if (candidate !== undefined && !/^[a-f0-9]{40}$/.test(candidate))
		throw Error("候補はコミットの完全なIDで指定してください");
	const entries = Array.from(
		new Set([...base.works, ...proposal.works].flatMap(ids)),
	);
	if (options.id && !entries.includes(options.id))
		throw Error("未登録 " + options.id);
	const clocks = Array.from(
		new Set([...base.works, ...proposal.works].map((w) => w.clock)),
	).filter((k) => !options.id || options.id.startsWith(k + "."));
	return { base, proposal, commit, candidate, options, clocks, entries };
}
type CaseResult = {
	id: string;
	result: Result;
	referenceInvalid: boolean;
	file: string;
};
export function tally(
	planned: string[],
	results: Pick<CaseResult, "id" | "result">[],
) {
	const totals = { ok: 0, review: 0, failed: 0, invalid: 0 };
	const remaining = new Set(planned);
	const unexpected = [];
	for (const { id, result } of results) {
		if (!remaining.delete(id)) unexpected.push(id);
		totals[result]++;
	}
	return { totals, missing: [...remaining], unexpected };
}
export function begin(settings: ReturnType<typeof requested>, reports: string) {
	const { base, proposal, commit, candidate, options, clocks, entries } =
		settings;
	const start = Date.now();
	mkdirSync(reports, { recursive: true });
	const dir = mkdtempSync(join(reports, start + "-")),
		tmp = join(dir, ".temp");
	mkdirSync(tmp);
	const report = join(dir, "report.json");
	const running = {
		state: "running",
		start,
		commit,
		candidate,
		options,
		entries,
	};
	save(report, running);
	console.log(relative(here, report));
	try {
		const snapshot = prepare(
			tmp,
			commit,
			candidate,
			process.env.FILM_BASE_DEPS,
		);
		const from = Date.now();
		const deps: Record<string, Inputs> = {},
			errors: string[] = [];
		for (const [name, v] of [
			["base", base],
			["work", proposal],
		] as const) {
			try {
				deps[name] = run({
					root: join(tmp, name),
					dir: join(tmp, name + "-inputs"),
					works: v.works,
				});
			} catch (e) {
				errors.push(name + " " + message(e));
			}
		}
		const { chosen, reason } =
			options.id || options.all || options.migrate
				? {
						chosen: clocks,
						reason: options.id ?? (options.migrate ? "migration" : "all"),
					}
				: selection(clocks, snapshot.changed, deps.base, deps.work);
		const planned = entries.filter((id) =>
			options.id
				? options.id === id
				: chosen.some((c) => id.startsWith(c + ".")),
		);
		const flags = [
			options.id && "FILM_CASE=" + options.id,
			options.all && "FILM_ALL=1",
			options.migrate && "FILM_MIGRATE=" + options.migrate,
			candidate && "FILM_COMMIT=" + candidate,
		].filter(Boolean);
		const meta = {
			...running,
			base,
			proposal: options.migrate ? proposal : undefined,
			reason,
			planned,
			skipped: entries.filter((e) => !planned.includes(e)),
			snapshot,
			deps,
			errors,
			selectMs: Date.now() - from,
			replay: [
				...flags,
				"bun run test:browser browser/film-regression.spec.ts",
			].join(" "),
		};
		save(report, meta);
		const results: CaseResult[] = [];
		const batches: Record<string, unknown> = {};
		let finalized = false;
		function incomplete(error: unknown) {
			save(report, {
				...meta,
				state: "incomplete",
				error: message(error),
				elapsedMs: Date.now() - start,
				results,
				batches,
				...tally(planned, results),
			});
			finalized = true;
		}
		async function captureBatch(clock: Clock) {
			if (!chosen.includes(clock)) return;
			const at = Date.now();
			function take(name: string, v: Suite): Side | undefined {
				const work = v.works.find((w) => w.clock === clock);
				if (!work) return;
				const folder = join(tmp, name + "-" + clock);
				const side = { dir: folder, work };
				try {
					const time = 580000 - (Date.now() - at);
					if (time <= 0) throw Error("撮影時間超過");
					const data = run(
						{
							root: join(tmp, name),
							dir: folder,
							work,
							rules: v.settings,
							only: options.id,
						},
						time,
					);
					return { ...side, data };
				} catch (e) {
					const error = message(e);
					if (!(e instanceof CaptureError)) throw e;
					return { ...side, error, drawing: e.drawing };
				}
			}
			const left = take("base", base),
				right = take("work", proposal);
			const captured = Date.now();
			const summary = ({ shots, ...data }: NonNullable<Side["data"]>) => ({
				...data,
				count: shots.length,
			});
			const file = (label: string) => join(dir, clock, label);
			const pictures = [];
			for (const [label, side] of [
				["base", left],
				["work", right],
			] as const) {
				if (side?.data)
					pictures.push({ label, files: await overview(file(label), side) });
			}
			for (const full of planned.filter((name) =>
				name.startsWith(clock + "."),
			)) {
				const id = full.slice(clock.length + 1),
					folder = file(id);
				mkdirSync(folder, { recursive: true });
				const row = await compareCase(
					folder,
					id,
					left,
					right,
					proposal.settings,
					!!options.migrate,
				);
				const path = join(folder, "case.json");
				save(path, row);
				results.push({
					id: full,
					result: row.status,
					referenceInvalid: row.referenceInvalid,
					file: relative(dir, path),
				});
			}
			batches[clock] = {
				captureMs: captured - at,
				reportMs: Date.now() - captured,
				pictures,
				base: left?.data ? summary(left.data) : left?.error,
				work: right?.data ? summary(right.data) : right?.error,
			};
			save(report, { ...meta, results, batches });
		}
		function finalizeReport() {
			const { totals, missing, unexpected } = tally(planned, results);
			if (missing.length || unexpected.length)
				throw Error(
					"検査対象が揃いません。場面の指定には FILM_CASE を使ってください " +
						relative(here, report),
				);
			const stale =
				snapshot.staleAtStart ||
				(!candidate &&
					(!isDeepStrictEqual(working(here), snapshot.after) ||
						!isDeepStrictEqual(snapshot.changed, changes(here, commit)))) ||
				!isDeepStrictEqual(settings, requested());
			const elapsedMs = Date.now() - start;
			const outputBytes = readdirSync(dir, {
				recursive: true,
				encoding: "utf8",
			})
				.filter((p) => !p.startsWith(".temp"))
				.reduce((s, p) => s + statSync(join(dir, p)).size, 0);
			const state = stale
				? "stale"
				: !planned.length
					? "no-target"
					: options.migrate
						? "migration"
						: "complete";
			const outcome = {
				...meta,
				state,
				elapsedMs,
				outputBytes,
				batches,
				results,
				totals,
			};
			save(report, outcome);
			finalized = true;
			console.log(
				state,
				totals,
				Math.round(elapsedMs / 1000) + "s",
				relative(here, report),
			);
			if (stale)
				throw Error("旧入力で検査。再実行が必要です " + relative(here, report));
			if (
				totals.failed ||
				totals.invalid ||
				(!options.migrate && totals.review)
			)
				throw Error(
					"確認が必要です " +
						relative(here, report) +
						" " +
						results
							.filter((r) => r.result !== "ok")
							.map(
								(r) => r.id + (r.referenceInvalid ? "（基準も検査不能）" : ""),
							)
							.join(" "),
				);
		}
		return {
			async batch(clock: Clock) {
				try {
					await captureBatch(clock);
				} catch (error) {
					incomplete(error);
					throw error;
				}
			},
			finish() {
				if (finalized) return;
				try {
					finalizeReport();
				} catch (error) {
					if (!finalized) incomplete(error);
					throw error;
				}
			},
			dispose: () => rmSync(tmp, { recursive: true, force: true }),
		};
	} catch (e) {
		save(report, { ...running, state: "incomplete", error: message(e) });
		rmSync(tmp, { recursive: true, force: true });
		throw e;
	}
}
