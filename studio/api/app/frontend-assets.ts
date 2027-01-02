import {
	existsSync,
	linkSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	renameSync,
	rmSync,
	statSync,
} from "node:fs";
import { basename, dirname, join, resolve } from "node:path";

/** Keep one build's original hashed assets for tabs that were open before the swap. */
export function keepPreviousWebAssets(webRoot: string | undefined) {
	if (!webRoot) return;
	const web = resolve(webRoot);
	const build = dirname(web);
	const cache = dirname(build);
	if (
		basename(web) !== "web" ||
		!basename(build).startsWith("build-") ||
		basename(cache) !== "dev-cache"
	)
		return;

	// The launcher removes the old build after this child signals that it is listening.
	// Keep the fallback beside web/, outside the build's verified web output.
	const fallback = join(build, "previous-web");
	if (existsSync(fallback)) return fallback;
	const previous = readdirSync(cache, { withFileTypes: true })
		.filter((entry) => entry.isDirectory() && entry.name.startsWith("build-"))
		.map(({ name }) => join(cache, name))
		.filter((path) => path !== build && existsSync(join(path, "server.js")))
		.flatMap((path) => {
			const index = statSync(join(path, "web", "index.html"), {
				throwIfNoEntry: false,
			});
			return index && existsSync(join(path, "web", "assets"))
				? [{ path, completed: index.mtimeMs }]
				: [];
		})
		.sort((a, b) => b.completed - a.completed)[0];
	if (!previous) return;

	const origin = join(previous.path, "web", "assets");
	const staging = mkdtempSync(join(build, "previous-web-"));
	try {
		const assets = join(staging, "assets");
		mkdirSync(assets);
		for (const entry of readdirSync(origin, { withFileTypes: true })) {
			if (entry.isFile() && /-[a-z0-9]{8,}\.[a-z0-9.]+$/.test(entry.name))
				linkSync(join(origin, entry.name), join(assets, entry.name));
		}
		renameSync(staging, fallback);
		return fallback;
	} catch (error) {
		rmSync(staging, { recursive: true, force: true });
		throw error;
	}
}
