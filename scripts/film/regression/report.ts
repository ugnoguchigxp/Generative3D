import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import sharp from "sharp";
import { sheets } from "../sheet";
import { raw, type Capture, type Taken } from "./capture";
import { difference, heat, outcome, type Issue } from "./compare";
import { digest, type Rules, type Work } from "./cases";
import { choiceWindow } from "./clocks";

export type Side = {
	dir: string;
	work: Work;
	data?: Capture;
	error?: string;
	drawing?: boolean;
};
const width = 960,
	height = 540;
function labels(s: Exclude<Work["scenes"][number], { samples: unknown }>) {
	if ("events" in s) return s.events.flatMap((e) => [e + "-before", e]);
	if ("seconds" in s) return ["before", "at", "after"];
	if ("view" in s) return ["before", "in", "out", "after"];
	if ("cue" in s) return ["before", "start", "middle"];
	return ["before", "after", "middle"];
}
export function complete(row: Taken, work: Work) {
	const scene = work.scenes.find((s) => s.id === row.id);
	const { planned, actual, points, checks, start, stop, wait } = row;
	if (
		!scene ||
		!planned.length ||
		actual.length !== planned.length ||
		!planned.every(
			(n, i) =>
				Number.isSafeInteger(n) &&
				n >= 0 &&
				(!i || n > planned[i - 1]!) &&
				actual[i]!.n === n,
		) ||
		!points.every((p) => actual.some((f) => f.n === p.n && p.hash === f.hash))
	)
		return false;
	if ("samples" in scene) {
		if (
			start === undefined ||
			stop === undefined ||
			wait === undefined ||
			!(start >= wait && wait >= 0 && stop > start)
		)
			return false;
		const expected = choiceWindow(scene, work.fps, start - wait, start, stop);
		const { first, end } = expected.answer;
		return (
			planned.length === end - first &&
			checks.length === planned.length &&
			planned.every((n, i) => n === first + i && checks[i]!.n === n) &&
			isDeepStrictEqual(
				points.map(({ id, n }) => ({ id, n })),
				expected.points,
			)
		);
	}
	return (
		isDeepStrictEqual(
			points.map((p) => p.id),
			labels(scene),
		) &&
		isDeepStrictEqual(
			points.map((p) => p.n),
			planned,
		)
	);
}
export function compatible(a: Capture, b: Capture) {
	return ["environment", "fps", "seed", "size", "take"].every((k) =>
		isDeepStrictEqual(a[k as keyof Capture], b[k as keyof Capture]),
	);
}
type Tile = Parameters<typeof sheets>[1][number][number];
async function image(
	folder: string,
	rgba: Uint8Array,
	name: string,
	frame: number,
	fps: number,
	take: string,
	cut: string,
): Promise<Tile> {
	const file = name + ".webp";
	mkdirSync(folder, { recursive: true });
	await sharp(Buffer.from(rgba), { raw: { width, height, channels: 4 } })
		.webp({ quality: 94 })
		.toFile(join(folder, file));
	return { image: file, frame, take, cut, time: frame / fps };
}
function issuesOf(
	side: Side | undefined,
	shot: Taken | undefined,
	id: string,
	reference: boolean,
): Issue[] {
	if (!side || !side.work.scenes.some((s) => s.id === id)) return [];
	if (side.error)
		return [
			{
				reason: (reference ? "基準 " : "作業版 ") + side.error,
				result: reference || !side.drawing ? "invalid" : "failed",
			},
		];
	const issues: Issue[] = [];
	if (!shot || !complete(shot, side.work))
		issues.push({ reason: "未取得または件数不一致 " + id, result: "invalid" });
	issues.push(...(shot?.issues ?? []));
	return reference
		? issues.map((i) => ({
				...i,
				result: "invalid",
				reason: "基準 " + i.reason,
			}))
		: issues;
}
export async function compareCase(
	folder: string,
	id: string,
	base: Side | undefined,
	work: Side | undefined,
	rules: Rules,
	migration: boolean,
) {
	const a = base?.data?.shots.find((s) => s.id === id),
		b = work?.data?.shots.find((s) => s.id === id);
	const old = base?.work.scenes.find((s) => s.id === id),
		now = work?.work.scenes.find((s) => s.id === id);
	const referenceIssues = issuesOf(base, a, id, true);
	const issues = issuesOf(work, b, id, false);
	if (base?.data && work?.data && !compatible(base.data, work.data))
		issues.push({
			result: migration ? "review" : "invalid",
			reason: "撮影条件が異なります",
		});
	if (!old || !now)
		issues.push({
			result: migration ? "review" : "invalid",
			reason: old ? "削除" : "追加",
		});
	const rows: Tile[][] = [],
		points = [];
	const neighbours: Tile[] = [];
	const seen = new Set<string>();
	async function context(side: Side, label: string, n: number) {
		for (let i = Math.max(0, n - 2); i <= n + 2; i++) {
			const key = label + "-" + i;
			if (seen.has(key) || !existsSync(join(side.dir, i + ".rgba.deflate")))
				continue;
			seen.add(key);
			neighbours.push(
				await image(folder, raw(side.dir, i), key, i, side.work.fps, label, id),
			);
		}
	}
	const names = new Set(
		[...(a?.points ?? []), ...(b?.points ?? [])].map((p) => p.id),
	);
	for (const name of names) {
		const x = a?.points.find((p) => p.id === name),
			y = b?.points.find((p) => p.id === name);
		const left = x && base ? raw(base.dir, x.n) : undefined;
		const right = y && work ? raw(work.dir, y.n) : undefined;
		const mismatch = "撮影時と保存画像の画素が異なります " + name;
		if (left && digest(left) !== x?.hash)
			referenceIssues.push({ result: "invalid", reason: "基準 " + mismatch });
		if (right && digest(right) !== y?.hash)
			issues.push({ result: "invalid", reason: "作業版 " + mismatch });
		const stats =
			left && right
				? difference(
						left,
						right,
						width,
						height,
						rules,
						now && "annuli" in now ? now : undefined,
					)
				: undefined;
		const point = {
			id: name,
			base: x?.n,
			work: y?.n,
			baseTime: x && x.n / base!.work.fps,
			workTime: y && y.n / work!.work.fps,
			stats,
		};
		points.push(point);
		if (!stats)
			issues.push({
				result: migration ? "review" : "invalid",
				reason: "時点の対応なし " + name,
			});
		if (stats?.match === "review")
			issues.push({ result: "review", n: y?.n, reason: "画像差 " + name });
		const show =
			migration ||
			!stats ||
			stats.match === "review" ||
			a?.issues.some((i) => i.n === x?.n) ||
			b?.issues.some((i) => i.n === y?.n);
		if (show && x && y && left && right) {
			const prefix = "point-" + points.length;
			rows.push([
				await image(
					folder,
					left,
					prefix + "-base",
					x.n,
					base!.work.fps,
					"base",
					name,
				),
				await image(
					folder,
					right,
					prefix + "-work",
					y.n,
					work!.work.fps,
					"work",
					name,
				),
				await image(
					folder,
					heat(left, right),
					prefix + "-delta",
					y.n,
					work!.work.fps,
					"diff",
					name,
				),
			]);
		}
		if (show && x) await context(base!, "base", x.n);
		if (show && y) await context(work!, "work", y.n);
	}
	for (const [side, shot, label] of [
		[base, a, "base"],
		[work, b, "work"],
	] as const) {
		if (!side || !shot) continue;
		for (const repeat of shot.repeats ?? []) {
			if (!repeat.stats) continue;
			const { n, mode } = repeat;
			const a = raw(side.dir, n),
				b = raw(join(side.dir, mode), n),
				stem = label + "-" + mode + "-" + n;
			rows.push([
				await image(
					folder,
					a,
					stem + "-first",
					n,
					side.work.fps,
					label,
					"forward",
				),
				await image(folder, b, stem + "-repeat", n, side.work.fps, label, mode),
				await image(
					folder,
					heat(a, b),
					stem + "-delta",
					n,
					side.work.fps,
					label,
					"diff",
				),
			]);
		}
		const ns = Array.from(
			new Set(shot.issues.flatMap((i) => (i.n === undefined ? [] : [i.n]))),
		).sort((a, b) => a - b);
		for (const [i, n] of ns.entries())
			if (ns[i - 1] !== n - 1 || ns[i + 1] !== n + 1)
				await context(side, label, n);
	}
	const images = rows.length ? await sheets(folder, rows, width, height) : [];
	if (neighbours.length) {
		const extra = join(folder, "neighbours");
		mkdirSync(extra, { recursive: true });
		const copies = neighbours.map((t) => ({ ...t, image: "../" + t.image }));
		images.push(
			...(await sheets(extra, [copies], width, height)).map(
				(f) => "neighbours/" + f,
			),
		);
	}
	issues.unshift(...referenceIssues);
	const status = outcome(issues);
	return {
		id,
		status,
		referenceInvalid: referenceIssues.length > 0,
		issues,
		points,
		images,
		definition: migration ? { old, now } : undefined,
		intent: now?.intent ?? old?.intent,
		base: a,
		work: b,
	};
}

export async function overview(folder: string, side: Side) {
	if (!side.data) return [];
	const cells: Tile[] = [];
	for (const shot of side.data.shots) {
		const sample =
			shot.points.find((p) => p.id === "middle") ??
			shot.points[1] ??
			shot.points[0]!;
		cells.push(
			await image(
				folder,
				raw(side.dir, sample.n),
				shot.id,
				sample.n,
				side.work.fps,
				side.work.clock,
				shot.id,
			),
		);
	}
	return cells.length ? await sheets(folder, [cells], width, height) : [];
}
