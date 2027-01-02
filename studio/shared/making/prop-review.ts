import { join } from "node:path";
import { readFileSync, realpathSync } from "node:fs";
import { repositoryRoot } from "../root";

export const reviewFile = (root = repositoryRoot()) =>
	join(root, "verification-reports/stage-props/review.json");

/** Only the selected GLB in the repository, never a path from a request. */
export function reviewedModel(
	file: string,
	hash: string,
	root = repositoryRoot(),
) {
	if (!/^[a-z0-9_-]+\.glb$/.test(file)) return;
	const path = join(root, "src/props/modelled/assets", file);
	if (realpathSync(path) !== path) return;
	const data = readFileSync(path);
	if (Bun.SHA256.hash(data, "hex") === hash) return data;
}
