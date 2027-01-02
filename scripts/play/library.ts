/** Episode data shared by Studio and the preview player.
 * The first line is enough for the menu. The second holds the recording or the script and its track.
 * Studio reads these as JSON and never executes a work on the server. */
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { scriptsFor } from "./needed";
import type { Listed } from "./program";

export type Listing = {
	title: string;
	sound: boolean;
	assets: string[];
	/** What of the program it is played with (./parts.ts); null for a film, which has a program of its own. Without it, it was made before there were any. */
	parts?: string[] | null;
	chapters?: Chapter[];
};
export type Chapter = { name: string; from: number };
export function readChapters(value: unknown): Chapter[] | undefined {
	if (
		Array.isArray(value) &&
		value.every(
			(chapter) =>
				chapter &&
				typeof chapter.name === "string" &&
				!chapter.name.startsWith("=") &&
				Number.isFinite(chapter.from) &&
				chapter.from >= 0,
		)
	)
		return value.map(({ name, from }) => ({ name, from }));
}
export type Kind = "film" | "sound" | "sample" | "listen";
export const library = (root: string) =>
	join(root, "verification-reports/theater");
export function keyOf(kind: Kind, id: string) {
	if (!/^[\p{L}\p{N}_-]+$/u.test(id))
		throw new Error(`作品名を確認してください。 ${id}`);
	return `${kind}/${id}`;
}
export const playURL = (root: string, kind: Kind, id: string) =>
	pathToFileURL(join(library(root), "play.html")).href +
	"#" +
	encodeURI(keyOf(kind, id));

export const listing = "window.episodeInfo=";
export const recording = "window.episodeData=";
/** Before which scripts a work is played with, in the page of the player. */
export const program = "window.theaterProgram=";
const isWord = (it: unknown) =>
	typeof it === "string" && /^[a-z][a-z0-9-]*$/.test(it);
export async function infoOf(path: string): Promise<Listing | undefined> {
	const file = Bun.file(path);
	if (!(await file.exists())) return;
	const line = (await file.slice(0, 65536).text()).split("\n", 1)[0]!;
	if (!line.startsWith(listing) || !line.endsWith(";")) return;
	let info: Listing;
	try {
		info = JSON.parse(line.slice(listing.length, -1)) as Listing;
	} catch {
		return;
	}
	if (
		typeof info?.title === "string" &&
		typeof info.sound === "boolean" &&
		Array.isArray(info.assets) &&
		info.assets.every((key) => /^[a-f0-9]{64}$/.test(key)) &&
		(!info.parts || (Array.isArray(info.parts) && info.parts.every(isWord)))
	) {
		const chapters = readChapters(info.chapters);
		if (chapters) info.chapters = chapters;
		else delete info.chapters;
		return info;
	}
}
export async function dataOf(path: string): Promise<unknown> {
	const file = Bun.file(path);
	if (!(await file.exists())) return;
	const line = (await file.text()).split("\n", 2)[1];
	if (line?.startsWith(recording) && line.endsWith(";"))
		return JSON.parse(line.slice(recording.length, -1));
}

/** The scripts that the work is played with, for the page has nowhere to load them from. */
function programIn(html: string, { parts }: Listing, path: string) {
	const line = html
		.split("\n", 2000)
		.find((it) => it.startsWith(program) && it.endsWith(";"));
	if (!line || parts === null || (!parts && path.includes("/film/"))) return [];
	return scriptsFor(
		JSON.parse(line.slice(program.length, -1)) as Listed,
		parts,
	);
}
/** The studio sends the same player and the selected local files in one response, under its script hashes. */
export async function filmHTML(
	root: string,
	path: string,
	info: Listing,
	silent = false,
) {
	const folder = library(root);
	const html = await Bun.file(join(folder, "play.html")).text();
	const scripts = await Promise.all(
		[
			...programIn(html, info, path).map((name) =>
				join(folder, "program", name),
			),
			path,
			...info.assets.map((key) => join(folder, "assets", key + ".js")),
		].map(async (file) => {
			const source = await Bun.file(file).text();
			const script =
				silent && file === path
					? source.replace(/^window\.episodeData=.*$/m, `${recording}null;`)
					: source;
			return script.replaceAll(/<\/script/gi, "<\\/script");
		}),
	);
	return html.replace("<!--episode-->", () =>
		scripts.map((code) => `<script>${code}</script>`).join("\n"),
	);
}
