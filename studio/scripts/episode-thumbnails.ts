/** Save each episode's opening title to the Studio catalog, using the shared player. */
import { chromium, type Browser, type Page } from "@playwright/test";
import { rename, rm } from "node:fs/promises";
import {
	filmPlayPath,
	listEpisodes,
	openEpisode,
	thumbnailPath,
} from "../api/modules/works/episodes";
import { openPreview, playURL, turn } from "../shared/making";
import { check, registered, type Work } from "../shared/play";
import { repositoryRoot } from "../shared/root";

const SIZE = { width: 640, height: 360 };
/** Whoever the work is about looks at what it is about by then. */
const TITLE_SECOND = 2.6;

async function photograph(tab: Page, work: Work, root: string) {
	const [first] = work.scenes;
	if (first?.as !== "title") throw new Error("題の場面がありません。");
	const script = { ...work, scenes: [first], ends: undefined };
	const { faults } = check(script, registered);
	if (faults.length) throw new Error(faults[0]!.why);
	await openPreview(tab, root, script);
	const url = await tab.evaluate(
		({ second, width, height }) => {
			const { show, renderer } = window.play!;
			show.clock.stop(performance.now() / 1000);
			show.resize(width, height, 1);
			if (!show.draw(second)) throw new Error("その時刻の場面を描けません。");
			const canvas = document.createElement("canvas");
			canvas.width = width;
			canvas.height = height;
			canvas
				.getContext("2d")!
				.drawImage(renderer.domElement, 0, 0, width, height);
			return canvas.toDataURL("image/jpeg", 0.9);
		},
		{ second: TITLE_SECOND, ...SIZE },
	);
	if (!url.startsWith("data:image/jpeg;base64,"))
		throw new Error("JPEG に書き出せません。");
	return {
		second: TITLE_SECOND,
		image: Buffer.from(url.split(",")[1]!, "base64"),
	};
}

async function photographFilm(tab: Page, path: string) {
	await tab.goto(path, { timeout: 90_000 });
	await tab.waitForSelector("#start:not([disabled])", { timeout: 90_000 });
	const seek = tab.locator("#second");
	const second = Number(await seek.getAttribute("data-thumbnail-at"));
	await seek.fill(String(second));
	await tab.waitForTimeout(350);
	const url = await tab.evaluate(({ width, height }) => {
		const source = document.querySelector("canvas");
		if (!source) throw new Error("canvas が見つかりません。");
		const canvas = document.createElement("canvas");
		canvas.width = width;
		canvas.height = height;
		const ctx = canvas.getContext("2d")!;
		const sw = source.width || source.clientWidth || width;
		const sh = source.height || source.clientHeight || height;
		const scale = Math.min(width / sw, height / sh);
		const dw = sw * scale;
		const dh = sh * scale;
		ctx.fillStyle = "#0b141a";
		ctx.fillRect(0, 0, width, height);
		ctx.drawImage(source, (width - dw) / 2, (height - dh) / 2, dw, dh);
		return canvas.toDataURL("image/jpeg", 0.9);
	}, SIZE);
	if (!url.startsWith("data:image/jpeg;base64,"))
		throw new Error("JPEG に書き出せません。");
	return {
		second,
		image: Buffer.from(url.split(",")[1]!, "base64"),
	};
}

const root = repositoryRoot();

type Take = (work: Work) => ReturnType<typeof photograph>;
type TakeFilm = (path: string) => ReturnType<typeof photographFilm>;

async function withCamera(
	run: (take: Take, takeFilm: TakeFilm) => Promise<void>,
) {
	let browser: Browser | undefined;
	let leave: (() => void) | undefined;
	try {
		if (process.platform === "darwin") leave = await turn("browser", 2);
		const camera = await chromium.launch({
			args: [
				"--mute-audio",
				"--use-gl=angle",
				process.platform === "darwin"
					? "--use-angle=metal"
					: "--use-angle=swiftshader",
				"--enable-unsafe-swiftshader",
			],
		});
		browser = camera;
		await run(
			async (work) => {
				const tab = await camera.newPage({
					viewport: { width: 800, height: 600 },
				});
				try {
					return await photograph(tab, work, root);
				} finally {
					await tab.close();
				}
			},
			async (path) => {
				const tab = await camera.newPage({
					viewport: { width: 1280, height: 720 },
				});
				try {
					return await photographFilm(tab, path);
				} finally {
					await tab.close();
				}
			},
		);
	} finally {
		try {
			await browser?.close();
		} finally {
			leave?.();
		}
	}
}

async function saveEpisodes(ids: string[]) {
	const episodes = await listEpisodes();
	const selected = ids.length
		? episodes.filter(({ id }) => ids.includes(id))
		: episodes;
	const unknown = ids.filter(
		(id) => !selected.some((episode) => episode.id === id),
	);
	if (unknown.length)
		throw new Error(`エピソードがありません。 ${unknown.join(", ")}`);
	await withCamera(async (take, takeFilm) => {
		for (const { id } of selected) {
			try {
				const work = await openEpisode(id, root);
				let result: { image: Buffer; second: number };
				if (work) {
					result = await take(work);
					if (!Bun.deepEquals(work, await openEpisode(id, root)))
						throw new Error("撮影中に台本が変わりました。");
				} else {
					const filmPath = await filmPlayPath(id, root);
					if (!filmPath) throw new Error("台本がありません。");
					result = await takeFilm(playURL(root, "film", id));
				}
				const target = thumbnailPath(id, root);
				const temporary = `${target}.${crypto.randomUUID()}.tmp`;
				try {
					await Bun.write(temporary, result.image);
					await rename(temporary, target);
				} finally {
					await rm(temporary, { force: true });
				}
				console.log(`${id} ${result.second.toFixed(1)}秒`);
			} catch (error) {
				console.error(
					`${id} ${error instanceof Error ? error.message : String(error)}`,
				);
				process.exitCode = 1;
			}
		}
	});
}

await saveEpisodes(process.argv.slice(2));
