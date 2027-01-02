/** Everybody on file, and whom a name means. */
import { rename } from "node:fs/promises";
import { join } from "node:path";
import { repositoryRoot } from "../root";
import { type OnFile, person } from "./form";

export const folder = join(repositoryRoot(), "catalog/people");

/** Whole or not at all: whoever is stopped halfway leaves no half of a person. */
export async function keep(it: OnFile) {
	const file = join(folder, it.id + ".json");
	const part = join(folder, `.${it.id}.${process.pid}.part`);
	await Bun.write(part, JSON.stringify(it, null, "\t") + "\n");
	await rename(part, file);
}

export async function everybody(): Promise<OnFile[]> {
	const files = [...new Bun.Glob("*.json").scanSync({ cwd: folder })].sort();
	return Promise.all(
		files.map(async (file) => {
			const json: unknown = await Bun.file(join(folder, file))
				.json()
				.catch((error) => {
					throw new Error(`${file}: ${error.message}`);
				});
			const read = person.safeParse(json);
			if (!read.success)
				throw new Error(
					`${file}: ${read.error.issues.map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}`,
				);
			if (read.data.id + ".json" !== file)
				throw new Error(`${file}: id は ${read.data.id} です`);
			return read.data;
		}),
	);
}

/** As the check of the repository wants the files: once, after all are written. */
export async function tidy() {
	const { exitCode, stderr } = Bun.spawnSync([process.execPath, "fmt", folder]);
	if (exitCode) throw new Error(`整形できません: ${stderr}`);
}

/** The same name, however it is written: wide or narrow, with a dot or a space between or not. */
export const plain = (name: string) =>
	name
		.normalize("NFKC")
		.toLowerCase()
		.replace(/[\s・･=＝\-‐.,、。'’]/g, "")
		.replace(/(?:さん|氏|先生|博士)$/, "");

/** Only who bears that very name. Nobody is better than somebody else who is merely like them. */
export function named(all: readonly OnFile[], name: string) {
	const wanted = plain(name);
	return wanted
		? all.filter((it) => it.names.some((own) => plain(own) === wanted))
		: [];
}
