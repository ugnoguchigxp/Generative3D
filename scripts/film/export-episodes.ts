/** Export the prepared theater episodes one at a time through the common player. */
import { mkdir, link, rename, rm } from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";
import { chromium, type Page } from "@playwright/test";
import { type Work } from "../../src/play";
import { type Track } from "../../src/player";
import { linesOf } from "../../src/player/track";
import { dataOf, infoOf, library, playURL, type Kind } from "../play/library";
import { turn } from "../workshop";
import { root } from "./build";

export type Episode = { kind: Extract<Kind, "film" | "sound">; id: string };
export type NumberedEpisode = Episode & { title: string; number: number };

/** Refuse a second export rather than silently queueing another heavy job. */
export async function exportTurn(kind = "episode-export") {
	const signal = AbortSignal.timeout(500);
	try {
		return await turn(kind, 1, signal);
	} catch (error) {
		if (signal.aborted) throw new Error("動画の一括書き出しは既に実行中です。");
		throw error;
	}
}

/** Include every source even when its screening data has not yet been prepared. */
export function episodesIn(folder: string): Episode[] {
	const entries: Episode[] = [
		...Array.from(
			new Bun.Glob("works/*/episode.json").scanSync(folder),
			(path) => ({
				kind: "film" as const,
				id: basename(dirname(path)),
			}),
		),
		...Array.from(
			new Bun.Glob("scripts/play/tales/*.json").scanSync(folder),
			(path) => ({
				kind: "sound" as const,
				id: basename(path, ".json"),
			}),
		),
	];
	return entries.sort((a, b) =>
		`${a.kind}/${a.id}`.localeCompare(`${b.kind}/${b.id}`),
	);
}

/** The supplied theater menu gives both the selection and its displayed numbering. */
export function orderedEpisodes(
	episodes: Episode[],
	order: unknown,
): NumberedEpisode[] {
	if (!Array.isArray(order) || !order.length)
		throw new Error("番号付きのエピソード一覧がありません。");
	const seen = new Set<string>();
	return order.map((item: unknown, index) => {
		if (
			!item ||
			typeof item !== "object" ||
			!("id" in item) ||
			!("title" in item) ||
			typeof item.id !== "string" ||
			typeof item.title !== "string" ||
			!item.title.trim() ||
			seen.has(item.id)
		)
			throw new Error(`一覧の ${index + 1} 件目を確認してください。`);
		seen.add(item.id);
		const matches = episodes.filter((episode) => episode.id === item.id);
		if (matches.length !== 1)
			throw new Error(`原本を一つに特定できません: ${item.id}`);
		return { ...matches[0]!, title: item.title, number: index + 1 };
	});
}

/** Exclude after assigning the theater's numbers, so the remaining names never shift. */
export function includedEpisodes<T extends Episode>(
	episodes: T[],
	excluded: ReadonlySet<string>,
) {
	return episodes.filter(({ id }) => !excluded.has(id));
}

export function configuredExclusions(value: unknown): string[] {
	if (
		!value ||
		typeof value !== "object" ||
		!("exclude" in value) ||
		!Array.isArray(value.exclude) ||
		value.exclude.some(
			(id: unknown) => typeof id !== "string" || !/^[\p{L}\p{N}_-]+$/u.test(id),
		)
	)
		throw new Error("動画の除外設定を確認してください。");
	return value.exclude as string[];
}

export function numberedName(episode: NumberedEpisode) {
	const cleaned = Array.from(episode.title, (letter) =>
		letter.charCodeAt(0) < 32 ? "_" : letter,
	)
		.join("")
		.replace(/[\\/:*?"<>|]/g, "_")
		.trim();
	let title = "";
	for (const letter of cleaned) {
		if (Buffer.byteLength(title + letter) > 180) break;
		title += letter;
	}
	return `${String(episode.number).padStart(2, "0")}_${title || episode.id}.mp4`;
}

/** Stop at the first failure; the caller can rerun the same list. */
export async function eachEpisode(
	episodes: Episode[],
	run: (episode: Episode) => Promise<void>,
	failure: (episode: Episode, error: unknown) => void,
) {
	for (const episode of episodes) {
		try {
			await run(episode);
		} catch (error) {
			failure(episode, error);
			return 1;
		}
	}
	return 0;
}

export function taleIssue(
	source: Work,
	data: { work: Work; track: Track | null },
) {
	if (!Bun.deepEquals(source, data.work))
		return "再生データが原本と異なります。再生データを更新してください。";
	const missing = linesOf(data.work).filter(
		(line) => !data.track?.voices.some((voice) => voice.event === line.event),
	);
	if (missing.length)
		return `録音が足りません: ${missing.map((line) => line.event).join(", ")}`;
}

async function checkMovie(file: string, hasSound: boolean) {
	const ffprobe = Bun.which("ffprobe");
	const ffmpeg = Bun.which("ffmpeg");
	if (!ffprobe || !ffmpeg) throw new Error("ffprobe と ffmpeg が必要です。");
	const probe = Bun.spawn(
		[
			ffprobe,
			"-v",
			"error",
			"-show_streams",
			"-show_format",
			"-of",
			"json",
			file,
		],
		{ stdout: "pipe", stderr: "pipe" },
	);
	const [out, errors, status] = await Promise.all([
		new Response(probe.stdout).text(),
		new Response(probe.stderr).text(),
		probe.exited,
	]);
	if (status) throw new Error(`動画を読めません: ${errors.trim()}`);
	const data = JSON.parse(out) as {
		format?: { format_name?: string; duration?: string };
		streams?: { codec_type?: string; codec_name?: string }[];
	};
	if (
		!data.format?.format_name?.split(",").includes("mp4") ||
		!(Number(data.format.duration) > 0) ||
		!data.streams?.some(
			(s) => s.codec_type === "video" && s.codec_name === "h264",
		) ||
		(hasSound &&
			!data.streams.some(
				(s) => s.codec_type === "audio" && s.codec_name === "aac",
			))
	)
		throw new Error("MP4 の映像または音声を確認できませんでした。");
	const decode = Bun.spawn(
		[ffmpeg, "-v", "error", "-xerror", "-i", file, "-f", "null", "-"],
		{ stdout: "ignore", stderr: "pipe" },
	);
	const [message, code] = await Promise.all([
		new Response(decode.stderr).text(),
		decode.exited,
	]);
	if (code) throw new Error(`動画を最後まで読めません: ${message.trim()}`);
}

export function checkSubtitles(text: string) {
	const entries = text.trim().split(/\r?\n\s*\r?\n/);
	if (
		!text.trim() ||
		entries.some(
			(entry) =>
				!/^\d+\r?\n\d{2}:\d{2}:\d{2},\d{3} --> \d{2}:\d{2}:\d{2},\d{3}\r?\n\S/m.test(
					entry,
				),
		)
	)
		throw new Error("日本語 SRT 字幕を確認できませんでした。");
}

/** Preserve any existing movie, and replace the subtitle only after a new movie is reserved. */
export async function saveOutput(
	movie: string,
	destination: string,
	subtitles?: string,
) {
	await link(movie, destination);
	try {
		if (subtitles)
			await rename(subtitles, destination.replace(/\.mp4$/, ".ja.srt"));
	} catch (error) {
		await rm(destination, { force: true });
		throw error;
	}
}

async function render(
	page: Page,
	episode: Episode,
	destination: string,
	hasSound: boolean,
	noSubtitles: boolean,
) {
	await page.goto(playURL(root, episode.kind, episode.id), {
		waitUntil: "load",
		timeout: 120_000,
	});
	const button = page.getByRole("button", { name: "動画出力", exact: true });
	await button.waitFor({ state: "visible", timeout: 120_000 });
	await button.click();
	const dialog = page.getByRole("dialog", { name: "動画出力" });
	const start = dialog.getByRole("button", { name: "書き出す", exact: true });
	if (await start.isVisible()) {
		if (noSubtitles) await dialog.getByRole("checkbox").uncheck();
		await start.click();
	} else if (noSubtitles) {
		throw new Error(
			"字幕を外す操作ができません。再生データを確認してください。",
		);
	}
	const status = dialog.getByRole("status");
	for (;;) {
		const current = (await status.textContent())?.trim() ?? "";
		if (current === "動画ができました。") break;
		if (
			current &&
			!current.startsWith("動画出力中") &&
			current !== "動画出力の準備中…" &&
			current !== "MP4 を仕上げています…"
		)
			throw new Error(current);
		await page.waitForTimeout(1000);
	}
	const receiving = page.waitForEvent("download", { timeout: 120_000 });
	await dialog.getByRole("link", { name: "MP4 を保存" }).click();
	const download = await receiving;
	const temporary = `${destination}.${crypto.randomUUID()}.part`;
	const subtitle = destination.replace(/\.mp4$/, ".ja.srt");
	const subtitleTemporary = `${subtitle}.${crypto.randomUUID()}.part`;
	try {
		await download.saveAs(temporary);
		if (noSubtitles) {
			const link = dialog.getByRole("link", { name: "日本語 SRT を保存" });
			if (!(await link.isVisible()))
				throw new Error("字幕データが生成されませんでした。");
			const receivingSubtitles = page.waitForEvent("download", {
				timeout: 120_000,
			});
			await link.click();
			await (await receivingSubtitles).saveAs(subtitleTemporary);
			checkSubtitles(await Bun.file(subtitleTemporary).text());
		}
		await checkMovie(temporary, hasSound);
		await saveOutput(
			temporary,
			destination,
			noSubtitles ? subtitleTemporary : undefined,
		);
	} finally {
		await rm(temporary, { force: true });
		await rm(subtitleTemporary, { force: true });
	}
}

async function main(args: string[]) {
	if (
		args.some(
			(arg) =>
				arg !== "--list" &&
				arg !== "--no-subtitles" &&
				!arg.startsWith("--exclude=") &&
				!arg.startsWith("--order-file=") &&
				!arg.startsWith("--output="),
		)
	)
		throw new Error(
			"使い方: bun scripts/film/export-episodes.ts [--list] [--no-subtitles] [--order-file=一覧.json] [--exclude=作品名,作品名] [--output=フォルダ]",
		);
	const excluded = new Set([
		...configuredExclusions(
			await Bun.file(join(import.meta.dir, "export-episodes.json")).json(),
		),
		...args
			.filter((arg) => arg.startsWith("--exclude="))
			.flatMap((arg) =>
				arg.slice("--exclude=".length).split(",").filter(Boolean),
			),
	]);
	const orderArgs = args.filter((arg) => arg.startsWith("--order-file="));
	if (orderArgs.length > 1)
		throw new Error("順番の一覧は一つ指定してください。");
	const episodes = episodesIn(root);
	const ordered = orderArgs[0]
		? orderedEpisodes(
				episodes,
				await Bun.file(
					resolve(root, orderArgs[0].slice("--order-file=".length)),
				).json(),
			)
		: episodes;
	const entries = includedEpisodes(ordered, excluded);
	const noSubtitles = args.includes("--no-subtitles");
	if (!entries.length) throw new Error("エピソードの原本が見つかりません。");
	const outputArgs = args.filter((arg) => arg.startsWith("--output="));
	if (outputArgs.length > 1 || outputArgs[0] === "--output=")
		throw new Error("保存先を一つ指定してください。");
	const folder = resolve(
		root,
		outputArgs[0]?.slice("--output=".length) ?? "movie",
	);
	if (args.includes("--list")) {
		for (const episode of entries) {
			const info = await infoOf(
				join(library(root), episode.kind, `${episode.id}.js`),
			);
			console.log(
				`${episode.kind}/${episode.id}\t${info?.title ?? "再生データなし"}${info && !info.sound ? "（音声なし）" : ""}`,
			);
		}
		console.log(`合計 ${entries.length} 件。保存先: ${folder}`);
		return;
	}
	const leave = await exportTurn();
	try {
		if (!Bun.which("ffmpeg") || !Bun.which("ffprobe"))
			throw new Error("ffmpeg と ffprobe が必要です。");
		await mkdir(folder, { recursive: true });
		const browser = await chromium.launch({
			channel: "chrome",
			headless: true,
			args: ["--mute-audio", "--allow-file-access-from-files"],
		});
		try {
			const failures = await eachEpisode(
				entries,
				async (episode) => {
					const info = await infoOf(
						join(library(root), episode.kind, `${episode.id}.js`),
					);
					if (!info)
						throw new Error(
							"共通プレーヤーの再生データがありません。作品データを用意してください。",
						);
					if (episode.kind === "sound") {
						const source = (await Bun.file(
							join(root, "scripts/play/tales", `${episode.id}.json`),
						).json()) as Work;
						const data = (await dataOf(
							join(library(root), "sound", `${episode.id}.js`),
						)) as { work: Work; track: Track | null } | undefined;
						if (!data?.work) throw new Error("台本の再生データを読めません。");
						const issue = taleIssue(source, data);
						if (issue) throw new Error(issue);
					}
					const destination = join(
						folder,
						"number" in episode
							? numberedName(episode as NumberedEpisode)
							: `${episode.kind}-${episode.id}.mp4`,
					);
					if (await Bun.file(destination).exists()) {
						await checkMovie(destination, info.sound);
						if (noSubtitles)
							checkSubtitles(
								await Bun.file(destination.replace(/\.mp4$/, ".ja.srt")).text(),
							);
						return;
					}
					if (!info.sound)
						throw new Error("この再生データには音声がありません。");
					const page = await browser.newPage({ acceptDownloads: true });
					try {
						await render(page, episode, destination, info.sound, noSubtitles);
					} finally {
						await page.close();
					}
				},
				(episode, error) =>
					console.error(`失敗 ${episode.kind}/${episode.id}: ${String(error)}`),
			);
			if (failures) process.exitCode = 1;
		} finally {
			await browser.close();
		}
	} finally {
		leave();
	}
}

if (import.meta.main) await main(Bun.argv.slice(2));
