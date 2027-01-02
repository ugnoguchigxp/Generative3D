/** Publishes data separately from the single browser program and the models used by several works. */
import { rename, rm } from "node:fs/promises";
import { basename, join, relative } from "node:path";
import { pathToFileURL } from "node:url";
import type { Page } from "@playwright/test";
import type { Work } from "../../src/play";
import type { Track } from "../../src/player";
import { framed, licenceOf, partsFor, workersFor } from "./build";
import { begins, keeper, programOf } from "./program";
import {
	keyOf,
	library,
	listing,
	playURL,
	program,
	recording,
	type Kind,
	type Listing,
} from "./library";

async function replace(path: string, text: string) {
	const temp = path + "." + crypto.randomUUID() + ".tmp";
	try {
		await Bun.write(temp, text);
		await rename(temp, path);
	} finally {
		await rm(temp, { force: true });
	}
}

/** Update the index of an earlier publication, preserving its mix and film program. */
export async function publishChapters(path: string, info: Listing) {
	const previous = await Bun.file(path).text();
	const next = previous.replace(
		/^window\.episodeInfo=.*$/m,
		() => `${listing}${JSON.stringify(info)};`,
	);
	if (next !== previous) await replace(path, next);
}

const screens = new Map<string, Promise<void>>();
async function player(root: string) {
	const { scripts, screen, listed } = await programOf(root);
	const folder = join(library(root), "program");
	await Promise.all(
		[...scripts].map(async ([name, code]) => {
			const file = join(folder, name);
			if (!(await Bun.file(file).exists())) await replace(file, code);
		}),
	);
	return framed(root, {
		title: "シアター",
		data:
			(await licenceOf(root)) +
			`\n<script>\nwindow.theaterAssets=Object.create(null);\n${program}${JSON.stringify(listed)};\n${keeper}\n</script>\n<!--episode-->`,
		worker: screen.map((name) => scripts.get(name)!).join("\n"),
		code: begins.screen,
	});
}

/** Address models by their bytes. Do not put another copy in the program of each work. */
export function assetsFor(root: string) {
	const assets = new Set<string>();
	const keep = async (base64: string) => {
		const key = new Bun.CryptoHasher("sha256").update(base64).digest("hex");
		assets.add(key);
		const file = join(library(root), "assets", key + ".js");
		if (!(await Bun.file(file).exists()))
			await replace(file, `window.theaterAssets["${key}"]="${base64}";`);
		return key;
	};
	return { assets, keep };
}

/** Updating the controls needs no work, recording or scene build. */
export async function refreshPlayer(root: string) {
	const path = join(library(root), "play.html");
	let ready = screens.get(path);
	if (!ready) {
		ready = player(root).then((html) => replace(path, html));
		screens.set(path, ready);
		ready.catch(() => screens.delete(path));
	}
	await ready;
	return { path, url: pathToFileURL(path).href };
}

/** A cue sheet links to the original local sounds without copying them into an extra page. */
export async function publishClips(
	root: string,
	id: string,
	title: string,
	items: { file: string; called: string }[],
) {
	const folder = library(root);
	const clips = items.map(({ file, called }) => [
		called,
		relative(folder, file).split("/").map(encodeURIComponent).join("/"),
	]);
	await replace(
		join(folder, keyOf("listen", id) + ".js"),
		`window.episodeClips=${JSON.stringify({ title, clips })};`,
	);
	return playURL(root, "listen", id);
}

export async function publish(
	root: string,
	kind: Exclude<Kind, "listen">,
	id: string,
	info: Listing,
	data: unknown,
	scene: string,
) {
	const folder = library(root);
	const path = join(folder, keyOf(kind, id) + ".js");

	const code = `${listing}${JSON.stringify(info)};\n${recording}${JSON.stringify(data)};\nwindow.episodeScene=async()=>{\n${scene}\n};\n`;
	const { path: html } = await refreshPlayer(root);
	await replace(path, code);
	return {
		path: html,
		url: playURL(root, kind, id),
		size: Bun.file(path).size,
		sound: info.sound,
	};
}

export async function publishTale(
	root: string,
	out: string,
	work: Work,
	track?: Track,
	preview = false,
) {
	const { assets, keep } = assetsFor(root);
	const people = await keep(
		(
			await Bun.file(join(root, "src/people/assets/people.bin")).bytes()
		).toBase64(),
	);
	const scene = await workersFor(root, work, keep);
	return publish(
		root,
		preview ? "sample" : "sound",
		basename(out),
		{
			title: String(work?.title || "シアター"),
			sound: !!track,
			assets: [...assets],
			parts: partsFor(work),
		},
		{ work, track: track ?? null, people },
		scene,
	);
}

/** For inspection, keep the temporary script only until the first frame is ready. */
export async function openPreview(
	tab: Page,
	root: string,
	work: Work,
	timeout = 90_000,
) {
	const id = "preview-" + crypto.randomUUID();
	const { url } = await publishTale(root, id, work, undefined, true);
	try {
		await tab.goto(url);
		await tab.waitForFunction(() => !!window.play?.shown(), undefined, {
			timeout,
		});
	} finally {
		await rm(join(library(root), keyOf("sample", id) + ".js"), { force: true });
	}
}
