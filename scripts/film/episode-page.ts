/** Compiles an episode into scene data. All playback and controls live in the shared theater. */
import { basename, dirname, extname, join, relative } from "node:path";
import type { Episode } from "../../film/episode";
import { fileNames } from "../../src/props/modelled/load";
import { dataOf, infoOf, library } from "../play/library";
import {
	assetsFor,
	publish,
	publishChapters,
	publishTale,
} from "../play/theater";
import type { Work } from "../../src/play";
import type { Track } from "../../src/player";
import { ofPeople, type PartName, peopleIn, withCrowds } from "../play/parts";
import { apart } from "../play/program";
import { carried } from "../play/worker";
import { secondsOfMp3 } from "../sound/mp3";
import { programOf, readPart } from "./json/source";
import { requireModelNotes } from "./model-notes";
import { refuse } from "./own-player";
import { neighbour } from "./neighbours";
import { episodeIn, reports, root, source } from "./build";

/** Seconds by which the sound may be longer or shorter than the film. */
const APART = 0.2;
/** What starts a page. It is on no disk. */
const ENTRY = "episode-entry.ts";
/** What is fetched from src/ in a page, ../play/worker.ts has ready there under these names. */
const ready = /^\.\/(?:assets\/[\w-]+\.(?:glb|bin)|[\w-]+-worker\.ts)$/;
const kinds: Record<string, string> = {
	".glb": "model/gltf-binary",
	".webp": "image/webp",
};

const chaptersOf = ({ scenes }: Episode) =>
	scenes.map(({ name, from }) => ({ name, from }));

/** Index older publications through the same trusted production source as `film page`. */
export async function episodeChapters() {
	const entries = [];
	for (const path of [
		...new Bun.Glob("works/*/episode.json").scanSync(root),
	].sort()) {
		const id = basename(dirname(path));
		if (!(await Bun.file(join(root, dirname(path), "main.json")).exists()))
			continue;
		const published = join(library(root), "film", `${id}.js`);
		const info = await infoOf(published);
		if (!info) continue;
		const { episode } = await readPart<{ episode: Episode }>(path);
		const chapters = chaptersOf(episode);
		await publishChapters(published, { ...info, chapters });
		entries.push({ id, chapters: chapters.length });
	}
	return entries;
}

/** Writes the files that a film's own sources name into them: those of all that is not in src/, nor in a package. */
const beside = (
	inputs: Set<string>,
	keep: (data: string) => Promise<string>,
): Bun.BunPlugin => ({
	name: "beside",
	setup(build) {
		// Keep the renderer and the scene on the same instance of three.js.
		build.onResolve({ filter: /^three$/ }, () => ({
			path: "three",
			namespace: "shared",
		}));
		build.onLoad({ filter: /^three$/, namespace: "shared" }, async () => ({
			loader: "js",
			contents: Object.keys(await import("three"))
				.map((name) => `export const ${name}=window.theaterThree.${name};`)
				.join("\n"),
		}));
		build.onLoad({ filter: /\.(?:ts|json)$/ }, async ({ path }) => {
			if (path.endsWith(ENTRY)) return;
			refuse(relative(root, path));
			inputs.add(path);
			if (/^(?:src|node_modules)\//.test(relative(root, path))) return;
			const json = path.endsWith(".json");
			const text = json ? await programOf(path) : await Bun.file(path).text();
			if (text === undefined) return;
			const loader = json ? "js" : "ts";
			if (!text.includes("import.meta.url"))
				return json ? { loader, contents: text } : undefined;
			const addresses = new Map<string, string>();
			for (const [, name] of text.matchAll(neighbour)) {
				const file = join(dirname(path), name!);
				const kind = extname(file);
				// Every recording is in the finished sound already.
				if (kind === ".mp3") addresses.set(name!, '"about:blank"');
				else {
					inputs.add(file);
					const bytes = await Bun.file(file).bytes();
					addresses.set(
						name!,
						`"data:${kinds[kind] ?? "application/octet-stream"};base64,"+window.theaterAssets["${await keep(bytes.toBase64())}"]`,
					);
				}
			}
			return {
				loader,
				contents: text.replace(
					neighbour,
					(_, name: string) => `new URL(${addresses.get(name)})`,
				),
			};
		});
	},
});

/** During migration the previous HTML may be the only surviving copy of the mix. */
async function soundOf(out: string, entry: string) {
	const mix = Bun.file(join(out, "mix.mp3"));
	if (await mix.exists()) return mix.bytes();
	if ((await infoOf(entry))?.sound) {
		const data = await dataOf(entry);
		if (typeof data !== "string" || !data)
			throw new Error("音付きの作品を無音で上書きできません。");
		return Uint8Array.fromBase64(data);
	}
	const previous = Bun.file(join(out, "play.html"));
	if (await previous.exists()) {
		const html = await previous.text();
		const found = /<audio [^>]*src="data:audio\/mpeg;base64,([^"]+)"/.exec(
			html,
		);
		if (found) return Uint8Array.fromBase64(found[1]!);
		if (html.includes("<audio "))
			throw new Error("旧画面の音を取り出せません。");
	}
}

/** The parts of ../play/parts.ts that the people of a film are made with. */
async function peopleOf(inputs: ReadonlySet<string>) {
	const named = (path: string) => relative(root, path);
	const all = [...inputs].map(named);
	if (!all.includes("src/people/costumes.ts")) return [];
	// (Crowds have on what their time wore, whatever that is.)
	const crowd = all.some((path) => path.startsWith("src/crowd/"))
		? withCrowds
		: [];
	const own = all.filter(
		(path) =>
			/\.(?:ts|json)$/.test(path) &&
			!/^(?:src\/(?:people|acting|play)|node_modules)\//.test(path),
	);
	const texts = await Promise.all(
		own.map(async (path) => {
			const file = join(root, path);
			// The compiled expressions contain string literals without JSON escaping.
			const program = path.endsWith(".json")
				? await programOf(file)
				: undefined;
			return program ?? Bun.file(file).text();
		}),
	);
	return [...new Set([...crowd, ...texts.flatMap(peopleIn)])];
}

export async function episodePage(input: string) {
	const file = source(input);
	const folder = dirname(file);
	const beginning = episodeIn(folder);
	if (basename(file) !== "main.json" || !beginning)
		throw new Error(
			`作品の main.json を指定し、題名と場面の一覧を隣の episode.json に書いてください（中身は film/episode.ts の Episode 型）。${input}`,
		);
	const { episode } = await readPart<{ episode: Episode }>(beginning);
	const { title, about, scenes, props } = episode;
	const out = join(reports, basename(folder));
	const id = basename(folder);
	if (relative(root, file).startsWith("works/")) {
		await requireModelNotes(root, id);
		for (const page of new Bun.Glob("**/*.{html,htm}").scanSync(folder)) {
			throw new Error(
				`${id}/${page}：作品別の HTML は置かず、共通プレーヤーを使ってください。`,
			);
		}
	}
	const kind = relative(root, file).startsWith("works/") ? "film" : "sample";
	const sound = await soundOf(out, join(library(root), kind, id + ".js"));
	const { assets, keep } = assetsFor(root);
	const seconds = scenes.at(-1)!.to;
	if (sound) {
		const heard = secondsOfMp3(sound) ?? 0;
		if (Math.abs(heard - seconds) > APART)
			throw new Error(
				`音声は${heard}秒、映像は${seconds}秒です。録音を合わせ直してください。`,
			);
	}
	const entry = join(root, ENTRY);
	const build = async (without: readonly PartName[]) => {
		const inputs = new Set<string>();
		const built = await Bun.build({
			entrypoints: [entry],
			files: {
				[entry]: `import film from ${JSON.stringify(file)};
import { episode } from ${JSON.stringify(beginning)};
window.theaterScene={film:{...film,dialogueCaptions:true},episode};`,
			},
			target: "browser",
			minify: true,
			plugins: [apart(root, without), beside(inputs, keep)],
		});
		return { inputs, code: await built.outputs[0]!.text() };
	};
	// (What its people wear and play is told by its sources, and these are known once it has been put together.)
	let made = await build(ofPeople);
	const worn = await peopleOf(made.inputs);
	if (worn.length)
		made = await build(ofPeople.filter((name) => !worn.includes(name)));
	const { inputs, code } = made;
	for (const [, name] of code.matchAll(neighbour))
		if (!ready.test(name!)) throw new Error(`埋め込めない素材です。${name}`);
	const worker = await carried(
		root,
		code,
		props
			? fileNames
					.filter((name) => !props.includes(name))
					.map((name) => name + ".glb")
			: [],
		code,
		inputs,
		[],
		keep,
	);
	return publish(
		root,
		kind,
		id,
		{
			title: about ? `${title}　${about}` : title,
			sound: !!sound,
			assets: [...assets],
			parts: null,
			chapters: chaptersOf(episode),
		},
		sound?.toBase64() ?? null,
		`${worker}\n${code.replaceAll("import.meta.url", "document.baseURI")}\nreturn window.theaterScene;`,
	);
}

/** Read the previous script and track once. Neither contains a player. */
async function migrateTale(id: string) {
	const old = Bun.file(
		join(root, "verification-reports/sound", id, "play.html"),
	);
	if (
		!(await old.exists()) ||
		(await infoOf(join(library(root), "sound", id + ".js")))
	)
		return;
	const text = await old.text();
	const read = (name: string) => {
		const value = text
			.split(`<script type="application/json" id="${name}">`, 2)[1]
			?.split("</script>", 1)[0];
		if (!value) throw new Error(`旧画面に ${name} がありません。`);
		return JSON.parse(value);
	};
	return publishTale(root, id, read("work") as Work, read("track") as Track);
}

const describe = (error: unknown): string =>
	error instanceof AggregateError
		? error.errors.map(describe).join("\n")
		: String(error);

/** Rebuild prepared films and import the recordings of older tales. */
export async function episodePages() {
	const made: Awaited<ReturnType<typeof episodePage>>[] = [];
	const failed: { work: string; error: string }[] = [];
	const works = new Bun.Glob("*/episode.json").scanSync(join(root, "works"));
	for (const work of [...works].map(dirname).sort()) {
		const has = [
			join(reports, work, "mix.mp3"),
			join(reports, work, "play.html"),
			join(library(root), "film", work + ".js"),
		].map((path) => Bun.file(path).exists());
		if (!(await Promise.all(has)).includes(true)) continue;
		try {
			made.push(await episodePage(join(root, "works", work, "main.json")));
		} catch (error) {
			failed.push({ work, error: describe(error) });
		}
	}
	for (const file of new Bun.Glob("*.json").scanSync(
		join(root, "scripts/play/tales"),
	)) {
		const work = basename(file, ".json");
		try {
			const item = await migrateTale(work);
			if (item) made.push(item);
		} catch (error) {
			failed.push({ work, error: describe(error) });
		}
	}
	return { made, failed };
}
