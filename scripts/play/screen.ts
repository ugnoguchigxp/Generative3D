/** Browser entry for all finished episodes. Only the chosen work is loaded. */
import * as three from "three";
import { play } from "../../film/player";
import type { Episode } from "../../film/episode";
import type { Film } from "../../film/types";
import type { Listing } from "./library";
import type { Listed } from "./program";
import { scriptsFor } from "./needed";

declare global {
	interface Window {
		theaterThree: typeof three;
		theaterAssets: Record<string, string>;
		/** What the scripts of the program said that were loaded (./program.ts). */
		theaterCode: { need(file: string): unknown; has(name: string): boolean };
		theaterProgram: Listed;
		episodeInfo?: Listing;
		episodeData:
			string | { work: unknown; track: unknown; people: string } | null;
		episodeScene: () => Promise<{ film: Film; episode: Episode } | undefined>;
		episodeClips: { title: string; clips: [string, string][] };
	}
}
function load(path: string) {
	return new Promise<void>((resolve, reject) => {
		const script = document.createElement("script");
		script.onload = () => resolve();
		script.onerror = () =>
			reject(new Error(`再生データを読み込めません。 ${path}`));
		script.src = path;
		document.head.append(script);
	});
}

function data(id: string, text: string) {
	const tag = document.createElement("script");
	tag.type = "application/json";
	tag.id = id;
	if (id === "model") tag.dataset.raw = "true";
	tag.textContent = text;
	document.body.append(tag);
}

function panel(heading: string) {
	const main = document.querySelector("main")!;
	const list = document.createElement("section");
	list.className = "library";
	const title = document.createElement("h1");
	title.textContent = heading;
	document.title = heading;
	list.append(title);
	main.replaceChildren(list);
	document.getElementById("bar")!.hidden = true;
	document.getElementById("side")!.hidden = true;
	return list;
}
function listen() {
	const { title, clips } = window.episodeClips;
	const list = panel(title);
	const note = document.createElement("p");
	note.textContent = "音量をそろえる前の録音です。";
	list.append(note);
	for (const [name, path] of clips) {
		const row = document.createElement("div");
		const sound = new Audio();
		sound.controls = true;
		sound.preload = "none";
		sound.src = path;
		row.append(name, sound);
		list.append(row);
	}
}

async function open() {
	window.theaterThree = three;
	if (!window.episodeInfo) {
		addEventListener("hashchange", () => location.reload());
		const key = decodeURIComponent(location.hash.slice(1));
		if (!key) {
			panel("シアター").append(
				"Studio の「エピソード一覧」から作品を選んでください。",
			);
			return;
		}
		if (!/^(film|sound|sample|listen)\/[\p{L}\p{N}_-]+$/u.test(key))
			throw new Error("作品名を確認してください。");
		await load(key + ".js");
		if (key.startsWith("listen/")) return listen();
	}
	const info = window.episodeInfo;
	if (!info) throw new Error("作品の情報がありません。");
	document.title = info.title;
	await Promise.all(
		info.assets.map((key) =>
			window.theaterAssets[key] === undefined
				? load("assets/" + key + ".js")
				: undefined,
		),
	);
	const scene = await window.episodeScene();
	const item = window.episodeData;
	if (scene) {
		if (typeof item === "string") {
			const audio = new Audio();
			audio.preload = "auto";
			audio.src = "data:audio/mpeg;base64," + item;
			document.body.append(audio);
		}
		await play(scene.film, scene.episode);
	} else if (item && typeof item === "object") {
		data("work", JSON.stringify(item.work));
		data("track", JSON.stringify(item.track));
		data("model", window.theaterAssets[item.people]!);
		await Promise.all(
			scriptsFor(window.theaterProgram, info.parts ?? undefined).map((name) =>
				window.theaterCode.has(name) ? undefined : load("program/" + name),
			),
		);
		window.theaterCode.need("scripts/play/page.ts");
	} else throw new Error("台本がありません。");
}
open().catch((error: unknown) => window.playbackFailed(String(error)));
