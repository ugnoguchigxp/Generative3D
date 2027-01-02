import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";

const isRoot = (folder: string) => {
	const manifest = join(folder, "package.json");
	return (
		existsSync(manifest) &&
		JSON.parse(readFileSync(manifest, "utf8")).name === "@eumenes/backdrops"
	);
};

/** Find the repository from source or from any depth under studio/dist, where the API and its scripts run as one file. */
export function repositoryRoot(from = import.meta.dir) {
	for (let folder = from; ; folder = dirname(folder)) {
		if (isRoot(folder)) return folder;
		if (folder === dirname(folder))
			throw new Error(`The repository is not above ${from}`);
	}
}
