import { existsSync } from "node:fs";
import { join } from "node:path";
import {
	digest,
	extract,
	type Entry,
} from "../../../scripts/explain/episodes/extract";
import { select, verified } from "../../../scripts/explain/episodes/plan";
import { infoOf, library, readChapters } from "../../../scripts/play/library";
import { halls, isHall } from "../../../src/explain/core/templates/rooms";
import rooms from "../../../src/explain/core/templates/rooms.json";
import { form, nameOf, type Work } from "../play";
import { repositoryRoot } from "../root";
import { episodeId } from "../schemas/episodes";
import {
	episodeSceneCatalog,
	sceneCatalog,
	type SceneCatalog,
	type SourceScene,
} from "../schemas/scenes";

const folder = "scripts/play/tales";

async function filmSource(path: string) {
	try {
		const source: {
			do?: { let?: { episode?: { title?: unknown; scenes?: unknown } } }[];
		} = await Bun.file(path).json();
		const episode = Array.isArray(source?.do)
			? source.do.find((line) => line?.let?.episode)?.let?.episode
			: undefined;
		return {
			title:
				typeof episode?.title === "string" && !episode.title.startsWith("=")
					? episode.title
					: undefined,
			chapters: readChapters(episode?.scenes),
		};
	} catch {
		return undefined;
	}
}

async function filmScenes(root: string, tales: Map<string, Work>) {
	const works = join(root, "works");
	if (!existsSync(works)) return [];
	const player = await Bun.file(join(library(root), "play.html")).exists();
	return (
		await Promise.all(
			[...new Bun.Glob("*/episode.json").scanSync(works)]
				.sort()
				.map(async (file) => {
					const episode = file.split("/")[0]!;
					if (!episodeId.safeParse(episode).success || tales.has(episode))
						return;
					if (!(await Bun.file(join(works, episode, "main.json")).exists()))
						return;
					const info = await infoOf(
						join(library(root), "film", `${episode}.js`),
					);
					const source = info?.chapters
						? undefined
						: await filmSource(join(works, file));
					const title = info?.title ?? source?.title ?? episode;
					const chapters = info?.chapters ?? source?.chapters;
					const prepared =
						player && !!info?.sound && info.chapters !== undefined;
					return {
						episode,
						title,
						kind: "film" as const,
						indexed: chapters !== undefined,
						prepared,
						scenes: (chapters ?? []).map(({ name }, index) => ({
							episode,
							work: title,
							scene: String(index + 1),
							chapter: index + 1,
							available: prepared,
							title: name,
							stage: "",
							cast: [],
						})),
					};
				}),
		)
	).filter((entry) => entry !== undefined);
}

function sourceOf(
	episode: string,
	work: Work,
	scene: Work["scenes"][number],
): SourceScene {
	const at = scene.begins === "as-left" ? {} : scene.begins.at;
	const cast = work.cast
		.filter(({ id }) => Object.hasOwn(at, id))
		.map(({ name }) => name);
	for (const { id, prop, values } of work.props) {
		if (!Object.hasOwn(at, id)) continue;
		if (prop === "chessrows" && values?.seats !== "seats-empty")
			cast.push("対局者");
		if (prop === "tierseats" && values?.who !== "nobody") cast.push("聴衆");
		if (prop === "stoa" && values?.with !== "nobody") cast.push("見物人");
	}
	return {
		episode,
		work: work.title,
		scene: scene.id,
		title: scene.title || scene.id,
		stage: work.stages?.[scene.stage]?.name || nameOf(scene.stage),
		cast: [...new Set(cast)],
		...(scene.begins === "as-left" && { continues: true }),
	};
}

export async function episodeScenes(root = repositoryRoot()) {
	const sources = new Map<string, Work>();
	const entries: Entry[] = [];
	for (const file of [
		...new Bun.Glob("*.json").scanSync(join(root, folder)),
	].sort()) {
		const episode = file.slice(0, -5);
		if (!episodeId.safeParse(episode).success) continue;
		const parsed = form.safeParse(
			await Bun.file(join(root, folder, file)).json(),
		);
		if (!parsed.success) continue;
		entries.push(...extract(episode, parsed.data, true));
		sources.set(episode, parsed.data);
	}
	const { decisions } = select(entries, rooms, verified());
	const catalog: SceneCatalog = Object.keys(rooms).flatMap((id) => {
		if (!isHall(id) || !halls[id]) return [];
		const { title, roles } = halls[id];
		const usages = decisions
			.filter((d) => d.template === id && d.action === "reuse")
			.sort(
				(a, b) =>
					Number(b.id === b.representative) - Number(a.id === a.representative),
			);
		const rows = usages.map(({ id: key }) => {
			const episode = key.slice(0, key.indexOf("#"));
			const work = sources.get(episode)!;
			const scene = work.scenes.find(({ id }) => episode + "#" + id === key)!;
			return sourceOf(episode, work, scene);
		});
		return rows.length ? [{ id, title, item: roles.item, sources: rows }] : [];
	});
	const bySource = new Map(
		decisions.map((decision) => [decision.id, decision]),
	);
	const setups = new Map(entries.map(({ id, setup }) => [id, setup]));
	const groups = new Map(catalog.map((entry) => [entry.id, entry]));
	const episodes = [...sources].map(([episode, work]) => ({
		episode,
		title: work.title,
		kind: "tale" as const,
		prepared: true,
		indexed: true,
		scenes: work.scenes
			.filter((s) => s.as !== "title")
			.map((s) => {
				const key = `${episode}#${s.id}`;
				const decision = bySource.get(key);
				const saved =
					decision?.action === "reuse" ? decision.template : undefined;
				const id = saved ?? `setup-${setups.get(key) ?? digest(key)}@1`;
				const source: SourceScene = {
					...sourceOf(episode, work, s),
					status:
						decision?.action === "reuse"
							? "registered"
							: decision?.action === "skip"
								? "skip"
								: "hold",
					template: id,
				};
				if (!saved) {
					const known = groups.get(id);
					if (known) known.sources.push(source);
					else
						groups.set(id, {
							id,
							title: source.title,
							item: source.stage,
							kind: "tale",
							sources: [source],
						});
				}
				return source;
			}),
	}));
	const films = (await filmScenes(root, sources)).map((work) => ({
		...work,
		scenes: work.scenes.map((scene) => {
			const id = `film-${scene.episode}-${scene.chapter}@1`;
			const source = { ...scene, template: id };
			groups.set(id, {
				id,
				title: scene.title,
				item: scene.work,
				kind: "film",
				sources: [source],
			});
			return source;
		}),
	}));
	return {
		templates: sceneCatalog.parse([...groups.values()]),
		episodes: episodeSceneCatalog.parse([...episodes, ...films]),
	};
}
