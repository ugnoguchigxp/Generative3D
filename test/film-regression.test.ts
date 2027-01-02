import { changes, tree } from "../scripts/film/regression/snapshot";
import { expect, test } from "bun:test";
import { join } from "node:path";
import {
	existsSync,
	mkdtempSync,
	mkdirSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { repositoryRoot } from "../scripts/root";
import { readPart } from "../scripts/film/json/source";
import { plan } from "../scripts/film/clock";
import type { Timing } from "../scripts/film/hayabusa/parts";
import { digest, registry, ids, mode } from "../scripts/film/regression/cases";
import {
	hayabusa,
	numbers,
	resolveScenes,
} from "../scripts/film/regression/clocks";
import {
	observe,
	opaque,
	inspect,
	difference,
	outcome,
} from "../scripts/film/regression/compare";
import { faults, type Taken } from "../scripts/film/regression/capture";
import { selection } from "../scripts/film/regression/selection";
import { complete, compareCase } from "../scripts/film/regression/report";
import { checkCapture, save } from "../scripts/film/regression/runner";
import { tally } from "../scripts/film/regression/execute";
import { failures } from "../scripts/film/regression/hands";
import lengths from "../works/hayabusa/lengths.json" with { type: "json" };

const root = repositoryRoot(),
	{ base } = registry(),
	rules = base.settings;
const work = base.works.find((w) => w.clock === "hayabusa")!;
const timing = await readPart<Timing>("works/hayabusa/timing.json");
const p = plan({
	size: [960, 540],
	fps: 24,
	duration: timing.duration,
	seed: 1,
});
const answer = hayabusa(work, p, timing.cues, lengths).find((s) => s.answer)!;
test("五作品の全場面に時刻があり、作品が書き出した値と一致する", async () => {
	expect(base.works.length).toBe(5);
	expect(new Set(base.works.flatMap(ids)).size).toBe(50);
	const expected: Record<string, number[]> = {
		hayabusa: [7395, 7396, 7457, 7458],
		"quantum-cat": [6774, 6775, 6870, 6871],
		pascal: [4102, 4103, 4125],
		train: [224, 225, 226],
		"six-wheels": [15336, 15337, 15349, 15350, 15503, 15504],
	};
	for (const w of base.works) {
		expect(w.scenes).toHaveLength(10);
		expect(existsSync(join(root, w.entry))).toBe(true);
		const clock =
			w.clock === "train"
				? { duration: 15, fps: 30 }
				: await readPart<{ duration: number; fps: number }>(
						"works/" + w.clock + "/timing.json",
					);
		const scenes = await resolveScenes(
			w,
			plan({ size: w.size, seed: 1, fps: clock.fps, duration: clock.duration }),
			readPart,
			root,
		);
		expect(scenes[0]!.points.map((v) => v.n)).toEqual(expected[w.clock]!);
		for (const s of scenes) {
			expect(new Set(s.points.map((v) => v.id)).size).toBe(s.points.length);
			if (s.answer) continue;
			const planned = numbers(s);
			const row = {
				id: s.id,
				planned,
				actual: planned.map((n) => ({ n, hash: String(n) })),
				points: s.points.map((q) => ({ ...q, hash: String(q.n), state: {} })),
				checks: [],
				faults: [],
				issues: [],
			};
			expect(complete(row, w)).toBe(true);
			row.points.pop();
			row.planned.pop();
			row.actual.pop();
			expect(complete(row, w)).toBe(false);
		}
	}
});
test("1場面を指定したとき、別の場面の改稿で検査を止めない", async () => {
	const copy = structuredClone(work);
	const earth = copy.scenes.find((s) => s.id === "earth")!;
	if (!("text" in earth)) throw Error("台詞が必要");
	earth.text = "改稿後";
	expect(
		(
			await resolveScenes(copy, p, readPart, root, "hayabusa.engine-choice")
		).map((s) => s.id),
	).toEqual(["engine-choice"]);
	await expect(resolveScenes(copy, p, readPart, root)).rejects.toThrow("本文");
});
test("表示の先後は録音に追従する。本文違い、仮尺、重複、範囲外は検査しない", () => {
	const cues = timing.cues.map((c) => ({
		...c,
		start: c.start + 1,
		stop: c.stop + 1,
		end: c.end + 1,
	}));
	const moved = hayabusa(work, p, cues, lengths)[0]!;
	expect(moved.points.map((v) => v.n)).toEqual(
		answer.points.map((v) => v.n + 24),
	);
	const idx = cues.findIndex((c) => c.id === "5-9");
	cues[idx]!.stop += 1;
	const longer = { ...lengths, "5-9": lengths["5-9"] + 1 };
	expect(hayabusa(work, p, cues, longer)[0]!.points[3]!.n).toBeGreaterThan(
		moved.points[3]!.n,
	);
	expect(() => hayabusa(work, p, cues, lengths)).toThrow("実測尺");
	expect(() => hayabusa(work, p, cues, {})).toThrow("実測尺");
	expect(() => hayabusa(work, p, [...cues, cues[0]!], longer)).toThrow("重複");
	expect(() => hayabusa(work, { ...p, total: 100 }, cues, longer)).toThrow();
	cues[idx - 1]!.text = "別の問い";
	expect(() => hayabusa(work, p, cues, longer)).toThrow("本文");
});
function frame(n: number) {
	const a = new Uint8Array(960 * 540 * 4).fill(160);
	for (let i = 3; i < a.length; i += 4) a[i] = 255;
	if (n >= 7396) a.fill(255, 450 * 960 * 4, 455 * 960 * 4);
	for (const [j, r] of answer.answer!.spec.annuli.entries()) {
		if (n < (j ? 7458 : 7396)) continue;
		const [cx, cy] = r.center;
		for (let x = -r.outer; x <= r.outer; x++)
			for (let y = -r.outer; y <= r.outer; y++) {
				if (Math.abs(Math.hypot(x, y) - (r.outer + r.inner) / 2) > 2.5)
					continue;
				const i = ((cy + y) * 960 + cx + x) * 4;
				a.fill(0, i, i + 3);
			}
	}
	return a;
}
test("224コマすべての丸と字幕。境界の間に1コマだけ異常を入れる", () => {
	const list = numbers(answer);
	expect(list.length).toBe(224);
	const states = [0, 0, 0];
	const blank = frame(7395),
		one = frame(7396),
		both = frame(7458);
	for (const n of list) {
		const result = observe(
			answer,
			n,
			n < 7396 ? blank : n < 7458 ? one : both,
			rules,
		);
		expect(result.issues).toEqual([]);
		states[result.rings.filter((r) => r.seen).length]!++;
	}
	expect(states).toEqual([96, 62, 66]);
	expect(faults(answer, rules, frame)).toHaveLength(5);
	const swapped = frame(7458);
	for (let y = 150; y < 270; y++)
		swapped.set(blank.subarray(y * 3840, (y + 1) * 3840), y * 3840);
	expect(
		observe(answer, 7400, swapped, rules).issues.filter(
			(i) => i.result === "failed",
		),
	).toHaveLength(2);
	for (const solid of [true, false]) {
		const data = frame(7458);
		for (let y = 300; y <= (solid ? 420 : 366); y++)
			for (let x = 240; x <= 356; x++) {
				const i = (y * 960 + x) * 4;
				data.fill(solid ? 0 : 160, i, i + 3);
			}
		expect(outcome(observe(answer, 7458, data, rules).issues)).toBe("review");
	}
});
test("画素差の境界、端の区画、注目領域、アルファを区別する", () => {
	const a = new Uint8Array(100 * 100 * 4);
	expect(difference(a, a, 100, 100, rules).match).toBe("exact");
	const b = a.slice();
	b[0] = 8;
	expect(difference(a, b, 100, 100, rules)).toMatchObject({
		changed: 0,
		match: "within",
	});
	for (let i = 0; i < 50; i++) b[i * 4] = 9;
	expect(difference(a, b, 100, 100, rules)).toMatchObject({
		changed: 50,
		match: "within",
	});
	b[50 * 4] = 9;
	expect(difference(a, b, 100, 100, rules).match).toBe("review");
	const edge = new Uint8Array(65 * 65 * 4),
		last = edge.slice();
	last[last.length - 4] = 9;
	expect(difference(edge, last, 65, 65, rules).worst.ratio).toBe(1);
	const picture = frame(7458),
		altered = picture.slice();
	for (let i = 0; i < 67; i++) altered[(366 * 960 + 265 + i) * 4] = 17;
	expect(
		difference(picture, altered, 960, 540, rules, answer.answer!.spec).match,
	).toBe("review");
	expect(() => opaque(a, 100, 100)).toThrow();
	opaque(picture, 960, 540);
});
test("状態の欠落は検査不能、異なるカットは失敗、1コマ不足は未完了", () => {
	const q = {
		id: "in",
		n: 6775,
		expected: { view: "august", lens: "letter", cut: 6775 },
	};
	expect(outcome(inspect(q.n, {}, q, false))).toBe("invalid");
	expect(outcome(inspect(q.n, { ...q.expected, cut: 6774 }, q, false))).toBe(
		"failed",
	);
	expect(outcome(inspect(q.n, {}, answer.points[0]!, true))).toBe("invalid");
	const row: Taken = {
		id: "earth",
		planned: [1, 2, 3],
		actual: [
			{ n: 1, hash: "x" },
			{ n: 2, hash: "y" },
		],
		points: ["before", "start", "middle"].map((id, i) => ({
			n: i + 1,
			id,
			hash: "xyz"[i]!,
			state: {},
		})),
		issues: [],
		checks: [],
		faults: [],
	};
	expect(complete(row, work)).toBe(false);
	row.actual.push({ n: 3, hash: "z" });
	expect(complete(row, work)).toBe(true);
	row.actual[1]!.n = 1;
	expect(complete(row, work)).toBe(false);
});
test("連続区間の予定と実績を同時に削っても、時刻から不足を検出する", () => {
	const { start, stop, wait } = answer.answer!;
	const planned = numbers(answer);
	const rgba = frame(7395);
	const row: Taken = {
		id: answer.id,
		planned,
		start,
		stop,
		wait,
		points: answer.points.map((p) => ({ ...p, hash: String(p.n), state: {} })),
		actual: planned.map((n) => ({ n, hash: String(n) })),
		checks: planned.map((n) => observe(answer, n, rgba, rules)),
		issues: [],
		faults: [],
	};
	expect(complete(row, work)).toBe(true);
	expect(complete({ ...row, wait: undefined }, work)).toBe(false);
	expect(complete({ ...row, points: row.points.slice(1) }, work)).toBe(false);
	expect(complete({ ...row, checks: row.checks.slice(1) }, work)).toBe(false);
	row.planned.shift();
	row.actual.shift();
	row.checks.shift();
	expect(complete(row, work)).toBe(false);
});
test("改名前後、別読み、素材、Worker、依存不明、説明文と明示指定", () => {
	const a = { one: ["old", "a.glb", "worker.ts"], two: ["w.ts"] },
		b = { one: ["new", "time.json"], two: ["w.ts"] };
	const select = (...files: string[]) => selection(["one", "two"], files, a, b);
	for (const path of ["old", "new", "worker.ts", "time.json", "a.glb"])
		expect(select(path).chosen).toEqual(["one"]);
	expect(select("old", "w.ts").chosen).toHaveLength(2);
	expect(select("untracked.glb").chosen).toHaveLength(2);
	expect(select("readme.md").reason).toBe("no-target");
	expect(select("scripts/film/build.ts").chosen).toHaveLength(2);
	expect(selection(["one", "two"], ["old"], a, {}).chosen).toHaveLength(2);
	expect(() => mode({ FILM_ALL: "1", FILM_CASE: "one" })).toThrow();
	expect(() => mode({ FILM_MIGRATE: "v2", FILM_CASE: "one" })).toThrow();
});
test("校正が比較の指定を上書きしない", () => {
	expect(mode({ FILM_CALIBRATE: "1" }).calibrate).toBe(true);
	expect(() => mode({ FILM_CALIBRATE: "0" })).toThrow();
	for (const key of [
		"FILM_ALL",
		"FILM_CASE",
		"FILM_COMMIT",
		"FILM_MIGRATE",
		"FILM_BASE_DEPS",
	])
		expect(() => mode({ FILM_CALIBRATE: "1", [key]: "1" })).toThrow();
});
test("集計は件数が同じでも、未撮影の場面と重複を区別する", () => {
	const planned = ["a", "b"];
	const ok = { id: "a", result: "ok" as const };
	expect(tally(planned, [ok, ok])).toMatchObject({
		missing: ["b"],
		unexpected: ["a"],
	});
	expect(tally(planned, [{ id: "b", result: "failed" }, ok])).toEqual({
		missing: [],
		unexpected: [],
		totals: { ok: 1, review: 0, failed: 1, invalid: 0 },
	});
});
test("基準の失敗、作業版の描画失敗、報告の途中終了は合格にならない", async () => {
	const reports = join(root, "verification-reports/film-regression");
	mkdirSync(reports, { recursive: true });
	const dir = mkdtempSync(join(reports, "case-"));
	try {
		const side = { dir, work, error: "素材がありません", drawing: true };
		const missing = { dir, work, error: "時刻表がありません" };
		expect(
			(await compareCase(dir, "engine-choice", side, missing, rules, false))
				.status,
		).toBe("invalid");
		const both = await compareCase(
			dir,
			"engine-choice",
			missing,
			side,
			rules,
			false,
		);
		expect(both.status).toBe("failed");
		expect(both.referenceInvalid).toBe(true);
		expect(both.issues.map((i) => i.reason)).toContain(
			"基準 時刻表がありません",
		);
		const file = join(dir, "status.json");
		save(file, { state: "running" });
		writeFileSync(file + ".part", '{"state":"complete"');
		expect(JSON.parse(readFileSync(file, "utf8")).state).toBe("running");
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});
test("木箱の把持点は1cm未満、手首の移動は3.5cm以下。1コマだけの5cmの跳びを特定", () => {
	const at = {
		action: "give",
		side: "left",
		actor: "one",
		metric: "wrist" as const,
		metres: 0.035,
	};
	const samples = [0, 1, 2].map((i) => ({ ...at, second: i / 24 }));
	expect(failures(samples)).toEqual([]);
	samples[1]!.metres += 0.05;
	expect(failures(samples)).toEqual([samples[1]!]);
	expect(
		failures([
			{ ...at, second: 1, metric: "palm", metres: 0.01 },
			{ ...at, second: 2, metres: NaN },
		]),
	).toHaveLength(2);
});

test("ステージした後で作業ツリーだけを戻しても、改名前後、削除、未追跡を残す", () => {
	const paths = changes(".", "base", (_root, command, ...args) => {
		if (command === "ls-files") return "追加.glb\0.env.local\0";
		expect(args).toContain("--no-renames");
		expect(args).toContain("-z");
		if (args.includes("base")) return "改名前.ts\0改名後.ts\0";
		if (args.includes("--cached")) return "stage.ts\0削除.ts\0";
		return "stage.ts\0";
	});
	expect(new Set(paths)).toEqual(
		new Set(["stage.ts", "改名前.ts", "改名後.ts", "削除.ts", "追加.glb"]),
	);
});
test("撮影中に時刻表や素材が変われば識別値が変わる。採取済みの版は変わらない", () => {
	const parent = join(root, "verification-reports/film-regression");
	mkdirSync(parent, { recursive: true });
	const src = mkdtempSync(join(parent, "fixture-")),
		copy = join(src, "frozen");
	try {
		const paths = ["timing.json", "model.glb"];
		for (const p of paths) writeFileSync(join(src, p), "original");
		const first = tree(src, paths, copy);
		expect(tree(copy, paths)).toEqual(first);
		for (const p of paths) {
			writeFileSync(join(src, p), "modified");
			expect(tree(src, paths).hash).not.toBe(first.hash);
			expect(tree(copy, paths)).toEqual(first);
			writeFileSync(join(src, p), "original");
		}
	} finally {
		rmSync(src, { recursive: true, force: true });
	}
});
test("丸を100画素移したとき、旧座標と新座標はそれぞれの版でだけ通る", () => {
	const old = frame(7458),
		candidate = old.slice(),
		next = structuredClone(answer);
	const a = next.answer!.spec.annuli[1]!;
	const [cx, cy] = a.center;
	const r = a.outer;
	for (let y = cy - r; y <= cy + r; y++) {
		const i = (y * 960 + cx - r) * 4,
			stop = i + 4 * (2 * r + 1);
		candidate.set(old.subarray(i, stop), i + 400);
		for (let j = i; j < stop; j += 4) candidate.fill(160, j, j + 3);
	}
	a.center[0] += 100;
	const status = (s: typeof answer, rgba: Uint8Array) =>
		outcome(observe(s, 7458, rgba, rules).issues);
	expect(status(answer, old)).toBe("ok");
	expect(status(next, candidate)).toBe("ok");
	expect(status(next, old)).toBe("failed");
	expect(status(answer, candidate)).toBe("failed");
});
test("秒がずれても同じ時点の画像を並べ、差がある時は前後の絵も報告する", async () => {
	const parent = join(root, "verification-reports/film-regression");
	mkdirSync(parent, { recursive: true });
	const dir = mkdtempSync(join(parent, "report-"));
	function side(label: string, n: number, pixels: Uint8Array<ArrayBuffer>) {
		const folder = join(dir, label);
		mkdirSync(folder);
		const points = ["before", "start", "middle"].map((id, i) => {
			const data = i ? frame(7395) : pixels;
			const at = n + i;
			writeFileSync(join(folder, at + ".rgba.deflate"), Bun.deflateSync(data));
			return { id, n: at, hash: digest(data), state: {} };
		});
		const shot: Taken = {
			id: "earth",
			planned: points.map((p) => p.n),
			actual: points.map(({ n, hash }) => ({ n, hash })),
			points,
			issues: [],
			checks: [],
			faults: [],
		};
		const data = {
			shots: [shot],
			environment: ["test"],
			seed: 1,
			size: { width: 960, height: 540 },
			fps: 24,
			take: "default",
			hash: label,
			directCount: 3,
			rewindCount: 3,
			metrics: [],
			elapsedMs: 0,
			peakRss: 0,
		};
		return { work, dir: folder, data };
	}
	try {
		const a = side("old", 7458, frame(7458)),
			b = side("new", 7482, frame(7457));
		const req = { work, only: "hayabusa.earth" };
		checkCapture(req, a.data);
		expect(() => checkCapture(req, { ...a.data, rewindCount: 2 })).toThrow(
			"再撮影",
		);
		expect(() => checkCapture(req, { ...a.data, directCount: 2 })).toThrow(
			"再撮影",
		);
		expect(() =>
			checkCapture(req, {
				...a.data,
				shots: [...a.data.shots, ...a.data.shots],
			}),
		).toThrow("重複");
		const result = await compareCase(dir, "earth", a, b, rules, false);
		expect(result.status).toBe("review");
		expect(result.referenceInvalid).toBe(false);
		expect(result.points[0]).toMatchObject({ base: 7458, work: 7482 });
		expect(result.images).toEqual([
			"contact-1.webp",
			"neighbours/contact-1.webp",
		]);
		for (const p of result.images)
			expect(readFileSync(join(dir, p)).toString("ascii", 8, 12)).toBe("WEBP");
		writeFileSync(
			join(b.dir, "7482.rgba.deflate"),
			Bun.deflateSync(frame(7458)),
		);
		const changed = await compareCase(dir, "earth", a, b, rules, false);
		expect(changed.status).toBe("invalid");
		expect(changed.referenceInvalid).toBe(false);
		expect(changed.issues[0]!.reason).toContain("保存画像");
		expect(
			(await compareCase(dir, "earth", b, a, rules, false)).referenceInvalid,
		).toBe(true);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});
