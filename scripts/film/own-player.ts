/** One player shows all works (docs/film.md#シアターのエピソード): none brings a page or a player of its own. */
import { existsSync } from "node:fs";
import { join } from "node:path";
import { repositoryRoot } from "../root";

const root = repositoryRoot();
const isWork = (name: string) =>
	existsSync(join(root, "works", name)) ||
	existsSync(join(root, "scripts/play/tales", `${name}.json`));

/** Of a path from the root of this repository: whether it is a page or a player that shows one work alone. */
export function isOwnPlayer(path: string, known = isWork) {
	const player = /\/(?:play|player)\.(?:html?|[cm]?[jt]sx?)$/i.test(path);
	if (!player && !/\.html?$/i.test(path)) return false;
	if (/^(?:works|examples\/film|scripts\/play\/tales)\//.test(path))
		return true;
	const [, film, id] = /^scripts\/(film\/)?([^/]+)\//.exec(path) ?? [];
	// (A model has a page to look at it in scripts/<name>/, and a work may come to have the same name.)
	return id !== undefined && known(id) && (player || film !== undefined);
}
/** Stops whatever is about to read such a file (its path from the root of this repository). */
export function refuse(path: string) {
	if (isOwnPlayer(path)) throw new Error(told(path));
}
const told = (path: string) =>
	`${path}: 作品別の再生画面は作れません。共通プレーヤーを使ってください（docs/film.md）。`;

if (import.meta.main) {
	const faults = ["works", "examples/film", "scripts"].flatMap((folder) =>
		[...new Bun.Glob(`${folder}/**/*.*`).scanSync(root)]
			.filter((path) => isOwnPlayer(path))
			.sort()
			.map(told),
	);
	if (faults.length) console.error(faults.join("\n"));
	process.exitCode = faults.length ? 1 : 0;
}
