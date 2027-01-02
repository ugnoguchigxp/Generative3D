import { join } from "node:path";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import sharp, { type OverlayOptions } from "sharp";
import type { Session, openFilm } from "../session";
import type { readPart } from "../json/source";
import { digest, type Rules, type Work } from "./cases";
import { resolveScenes, numbers, type Scene } from "./clocks";
import { difference, inspect, observe, opaque, type Issue } from "./compare";

export type Request = {
	root: string;
	dir: string;
	work: Work;
	rules: Rules;
	only?: string;
	calibrate?: boolean;
};
type Frame = Awaited<ReturnType<Session["frame"]>>;
type Sample = {
	id: string;
	n: number;
	state: Record<string, unknown>;
	hash: string;
	expected?: Scene["points"][number]["expected"];
};
export type Taken = {
	id: string;
	points: Sample[];
	issues: Issue[];
	checks: ReturnType<typeof observe>[];
	planned: number[];
	actual: { n: number; hash: string }[];
	wait?: number;
	start?: number;
	stop?: number;
	faults: string[];
	repeats?: {
		n: number;
		mode: string;
		hash: string;
		state?: unknown;
		stats?: ReturnType<typeof difference>;
	}[];
};
export type Capture = Awaited<ReturnType<typeof capture>>;
export function raw(dir: string, n: number) {
	return Bun.inflateSync(readFileSync(join(dir, n + ".rgba.deflate")));
}
function keep(dir: string, n: number, rgba: Uint8Array) {
	writeFileSync(
		join(dir, n + ".rgba.deflate"),
		Bun.deflateSync(new Uint8Array(rgba)),
	);
}
const hash = (a: Frame) => digest(a.rgba);
// Only the part drawn by the answer layer is substituted. The oracle and the film never change.
export function faults(
	scene: Scene,
	rules: Rules,
	load: (n: number) => Uint8Array,
) {
	const spec = scene.answer!.spec,
		[before, b, , both] = scene.points.map((p) => p.n) as [
			number,
			number,
			number,
			number,
		];
	const results: string[] = [];
	function fault(
		name: string,
		n: number,
		from: number,
		box: number[],
		reason: string,
	) {
		const data = load(n).slice(),
			source = load(from);
		const [x, y, w, h] = box as [number, number, number, number];
		for (let row = y; row < y + h; row++) {
			const i = (row * 960 + x) * 4;
			data.set(source.subarray(i, i + 4 * w), i);
		}
		if (
			!observe(scene, n, data, rules).issues.some(
				(i) =>
					i.reason.startsWith(reason) && i.result === "failed" && i.n === n,
			)
		)
			throw Error("故障を見逃しました " + name);
		results.push(name);
	}
	const box = spec.annuli.map(({ center: [x, y], outer: r }) => [
		x - r,
		y - r,
		2 * r + 1,
		2 * r + 1,
	]);
	const [x, y, x2, y2] = spec.captionRect;
	const text = [x, y, x2 - x, y2 - y];
	fault("early B", before, b, box[0]!, "B+");
	fault("early A", b + 4, both, box[1]!, "A-");
	fault("missing B", b + 4, before, box[0]!, "B+");
	fault("early caption", before, b, text, "字幕");
	fault("missing caption", b + 4, before, text, "字幕");
	return results;
}
export async function capture(req: Request) {
	const { root, dir, work, rules } = req;
	const moduleAt = (p: string) => join(root, "scripts/film", p + ".ts");
	const { openFilm: open }: { openFilm: typeof openFilm } = await import(
		moduleAt("session")
	);
	const { readPart: read }: { readPart: typeof readPart } = await import(
		moduleAt("json/source")
	);
	const signal = new AbortController().signal;
	const start = performance.now();
	mkdirSync(dir, { recursive: true });
	const [width, height] = work.size;
	const session = () =>
		draw(
			open(
				join(root, work.entry),
				dir,
				{ take: work.take, width, preview: false, cache: false },
				signal,
			),
		);
	const shots: Taken[] = [];
	const first = await session();
	let scenes: Scene[];
	const { plan, size, meta, environment } = first;
	const originals = new Map<number, string>();
	async function readFrame(source: Session, n: number) {
		const frame = await draw(source.frame(n));
		const { info, rgba } = frame;
		if (
			info.frame !== n ||
			info.localFrame !== n ||
			info.take !== work.take ||
			info.reused
		)
			throw Error("コマの取り違え " + n);
		opaque(rgba, width, height);
		return frame;
	}
	let directCount = 0,
		rewindCount = 0;
	const preview: OverlayOptions[] = [];
	try {
		if ("cuts" in meta || size.width !== width || size.height !== height)
			throw Error("単独の Film と指定寸法が必要です");
		scenes = await resolveScenes(work, plan, read, root, req.only);
		if (!scenes.length) throw Error("指定場面がありません");
		for (const scene of scenes) {
			const { id, answer } = scene;
			const row: Taken = {
				id,
				planned: numbers(scene),
				actual: [],
				checks: [],
				points: [],
				issues: [],
				wait: answer?.wait,
				start: answer?.start,
				stop: answer?.stop,
				faults: [],
			};
			shots.push(row);
			if (answer && answer.wait < answer.spec.window.minWaitSeconds)
				row.issues.push({
					result: "failed",
					reason: "選択の時間 " + answer.wait + " 秒",
				});
			for (const n of row.planned) {
				const frame = await readFrame(first, n);
				const { info, rgba } = frame;
				const value = hash(frame);
				row.actual.push({ n, hash: value });
				const point = scene.points.find((p) => p.n === n);
				if (point) {
					const state = info.state as Record<string, unknown>;
					row.issues.push(...inspect(n, state, point, work.clock === "train"));
					row.points.push({ ...point, state, hash: value });
				}
				if (answer) {
					const observed = observe(scene, n, rgba, rules);
					row.checks.push(observed);
					row.issues.push(...observed.issues);
					if (req.calibrate) {
						const i = n - answer.first;
						preview.push({
							input: await sharp(rgba, { raw: { width, height, channels: 4 } })
								.resize(160, 90)
								.webp({ quality: 90 })
								.toBuffer(),
							left: (i % 8) * 160,
							top: Math.floor(i / 8) * 90,
						});
					}
				}
				if (
					point ||
					row.issues.at(-1)?.n === n ||
					(req.calibrate && answer && n === scene.points[1]!.n + 4)
				) {
					if (originals.has(n) && originals.get(n) !== value)
						throw new DrawingError("場面間で同一コマの画素が変化 " + n);
					originals.set(n, value);
					keep(dir, n, rgba);
				}
			}
			if (req.calibrate && answer)
				row.faults.push(...faults(scene, rules, (n) => raw(dir, n)));
			// Check that a colour fault in just one sample reaches the review threshold.
			const probe = raw(dir, row.points[0]!.n),
				bad = new Uint8Array(probe);
			for (let i = 0; i < bad.length; i += 4) bad[i] = 255 - bad[i]!;
			if (difference(probe, bad, width, height, rules).match !== "review")
				throw Error(id + " 色の反転を見逃しました");
			row.faults.push("inverted red");
		}
	} finally {
		await first.dispose();
	}
	if (preview.length)
		await sharp({
			create: {
				width: 1280,
				height: 90 * Math.ceil(preview.length / 8),
				channels: 3,
				background: "#111",
			},
		})
			.composite(preview)
			.webp({ quality: 92 })
			.toFile(join(dir, "sequence.webp"));
	// No cache. A new session seeks directly, the same session then goes back past the frame.
	const second = await session();
	try {
		if (
			!isDeepStrictEqual(second.environment, environment) ||
			second.sources[0]?.hash !== first.sources[0]?.hash
		)
			throw Error("再撮影時の入力変更");
		for (const row of shots) {
			for (const p of row.points.toReversed()) {
				for (const mode of ["direct", "rewind"]) {
					if (mode === "rewind") {
						await readFrame(second, p.n > 0 ? p.n - 1 : 1);
					}
					const f = await readFrame(second, p.n);
					if (mode === "rewind") rewindCount++;
					else directCount++;
					const again = hash(f),
						pixels = again !== p.hash,
						state = !isDeepStrictEqual(f.info.state, p.state);
					if (pixels || state) {
						const repeated = join(dir, mode);
						if (pixels) {
							mkdirSync(repeated, { recursive: true });
							keep(repeated, p.n, f.rgba);
						}
						(row.repeats ??= []).push({
							n: p.n,
							mode,
							hash: again,
							state: state ? f.info.state : undefined,
							stats: pixels
								? difference(raw(dir, p.n), f.rgba, width, height, rules)
								: undefined,
						});
						row.issues.push({
							n: p.n,
							result: "failed",
							reason:
								mode +
								" で" +
								[pixels && "画素", state && "観測値"]
									.filter(Boolean)
									.join("と") +
								"が変化",
						});
					}
				}
			}
			// Keep adjacent frames for a later difference, without retaining the entire sequence.
			const around = new Set<number>();
			for (const n of [
				...row.points.map((p) => p.n),
				...row.issues.flatMap((i) => (i.n === undefined ? [] : [i.n])),
			]) {
				for (
					let i = Math.max(0, n - 2);
					i <= Math.min(plan.total - 1, n + 2);
					i++
				)
					around.add(i);
			}
			// A neighbour can be the original sample of a different scene.
			for (const n of around)
				if (!originals.has(n)) keep(dir, n, (await readFrame(second, n)).rgba);
		}
	} finally {
		await second.dispose();
	}
	return {
		shots,
		environment,
		seed: meta.seed,
		size,
		fps: plan.fps,
		take: work.take,
		hash: first.sources[0]!.hash,
		directCount,
		rewindCount,
		metrics: [first.metrics, second.metrics],
		elapsedMs: performance.now() - start,
		peakRss: process.resourceUsage().maxRSS * 1024,
	};
}

export class DrawingError extends Error {}
async function draw<T>(result: Promise<T>) {
	try {
		return await result;
	} catch (e) {
		throw new DrawingError(String(e));
	}
}
