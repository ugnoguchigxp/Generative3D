import { randomUUID } from "node:crypto";
import { rename, rm } from "node:fs/promises";
import { join, resolve } from "node:path";
import {
	bundle,
	localPage,
	files,
	asset,
	courtPeople,
	askFor,
	everybody,
	inWords,
} from "../shared/making/build";
import type { Profile } from "../shared/schemas/profiles";
import { repositoryRoot } from "../shared/root";
import { buildPartsPreview } from "./parts-preview";
import { episodeScenes } from "../shared/making/scene-catalog";

async function buildScenePreviews(outdir: string) {
	const { templates, episodes } = await episodeScenes();
	for (const [name, data] of [
		["scenes", templates],
		["episode-scenes", episodes],
	] as const) {
		const file = join(outdir, "assets", `${name}.json`);
		const json = JSON.stringify(data);
		if (!(await Bun.file(file).exists())) {
			await Bun.write(file, json);
			continue;
		}
		if ((await Bun.file(file).text()) === json) continue;
		const next = `${file}.${randomUUID()}.tmp`;
		try {
			await Bun.write(next, json);
			await rename(next, file);
		} finally {
			await rm(next, { force: true });
		}
	}
}

/** A separate document so the styles, input handlers and module graph stay inside the explanation. */
export async function buildPreviews(outdir: string, inputs?: Set<string>) {
	const folder = join(outdir, "assets/explain");
	const result = await bundle(true);
	for (const path of Object.keys(result.metafile!.inputs))
		inputs?.add(resolve(path));
	for (const item of result.outputs)
		await Bun.write(join(folder, item.path), item);
	for (const id of files) {
		inputs?.add(
			join(repositoryRoot(), "src/props/modelled/assets", id + ".glb"),
		);
		await Bun.write(join(folder, "models", id + ".glb"), await asset(id));
	}
	await Bun.write(
		join(folder, "models/court-people.bin.gz"),
		await courtPeople(),
	);
	await Bun.write(join(folder, "index.html"), await localPage());
	await buildPartsPreview(outdir);
	await buildScenePreviews(outdir);

	const profiles: Profile[] = (await everybody())
		// Named figures from literature and myth need a cited profile. Episode-only roles stay in the cast.
		.filter(
			(person) =>
				person.kind === "real" ||
				((person.kind === "fiction" || person.kind === "legend") &&
					person.profile &&
					person.sources?.length),
		)
		.map((person) => {
			const { id, names, line, profile, sources, face, born, died } = person;
			const { terms, hair, beard, clothes } = inWords(person);
			return {
				id,
				names,
				keywords: [...terms, hair, beard, clothes].filter(
					(word): word is string => !!word,
				),
				line,
				profile,
				sources,
				face,
				born,
				died,
				portrait: askFor(person),
				outfits: person.card?.outfits?.map(({ age, label, costume }) => ({
					label: `${label}（${age}歳）`,
					portrait: askFor(person, age, costume),
				})),
			};
		});
	await Bun.write(
		join(outdir, "assets/profiles.json"),
		JSON.stringify(profiles),
	);
}
