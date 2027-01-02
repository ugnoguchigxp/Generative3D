/** Draws several scripts with one browser: this machine has two of them for all who draw, and most of the time of one drawing alone goes by in waiting for its turn. */
import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	statSync,
} from "node:fs";
import { basename, dirname, join, relative } from "node:path";
import sharp from "sharp";
import type { openBrowser } from "../film/browser";
import { reports, root, source } from "../film/build";
import { sheets } from "../film/sheet";
import { isFilm } from "./example";
import { filesOf } from "./known";

/** So many go into one turn: then others have theirs. */
const TURN = 8;
/** Pixels across: enough to tell what a thing looks like. */
const WIDE = 1280;
type Wanted = { file: string; at: readonly number[] };
type Browser = Awaited<ReturnType<typeof openBrowser>>;

/** What the folder of its pictures is called. */
const labelOf = (file: string) =>
	basename(isFilm(file) ? dirname(file) : file, ".json");
/** Where the pictures of this script lie, if neither it nor the model that it shows has changed since. */
export function drawnOf(file: string, model?: string) {
	const parent = join(reports, labelOf(file));
	if (!model || !existsSync(parent)) return;
	const last = readdirSync(parent)
		.filter((it) => existsSync(join(parent, it, "contact-1.webp")))
		.sort()
		.at(-1);
	if (!last) return;
	const begun = Number.parseInt(last, 10);
	const changed = [file, ...filesOf(model)].some(
		(it) => statSync(join(root, it)).mtimeMs > begun,
	);
	return changed ? undefined : relative(root, join(parent, last));
}

/** Tells of each script where its pictures lie, or why there are none. */
export async function draw(
	all: readonly Wanted[],
	tell: (file: string, folder?: string, fault?: string) => void,
) {
	mkdirSync(reports, { recursive: true });
	const { signal } = new AbortController();
	// (Whoever draws nothing does without the time that it takes to load.)
	const { openBrowser } = await import("../film/browser");
	for (let i = 0; i < all.length; i += TURN) {
		// (Those who wait look every 0.4 seconds at most: whoever asked again at once would always be before them.)
		if (i) await Bun.sleep(1000);
		const browser = await openBrowser(reports, signal);
		try {
			for (const it of all.slice(i, i + TURN))
				try {
					tell(it.file, await pictured(browser, it));
				} catch (e) {
					tell(it.file, undefined, e instanceof Error ? e.message : String(e));
				}
		} finally {
			await browser.dispose();
		}
	}
}

async function pictured(browser: Browser, { file, at }: Wanted) {
	const work = await browser.load(source(file));
	try {
		const { plan, meta } = await work.info("default");
		const [wide, high] = meta.size;
		const [width, height] = [WIDE, Math.round((WIDE * high) / wide)];
		await work.start("default", width, height);
		const parent = join(reports, labelOf(file));
		mkdirSync(parent, { recursive: true });
		const folder = mkdtempSync(join(parent, `${Date.now()}-`));
		const frames = at.map((t) =>
			Math.min(plan.total - 1, Math.max(0, Math.round(t * plan.fps))),
		);
		const row = [];
		for (const frame of new Set(frames)) {
			const { bytes } = await work.draw(frame);
			const image = `1-${String(frame).padStart(6, "0")}.webp`;
			await sharp(Bun.inflateSync(bytes), {
				raw: { width, height, channels: 4 },
			})
				.webp({ quality: 88 })
				.toFile(join(folder, image));
			const time = frame / plan.fps;
			row.push({ image, frame, time, take: "default", cut: "main" });
		}
		await sheets(folder, [row], width, height);
		return relative(root, folder);
	} finally {
		await work.dispose();
	}
}
