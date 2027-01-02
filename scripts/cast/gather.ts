/** Everybody who acts in a tale or a work, as they are asked for there. */
import { join } from "node:path";
import { misasked } from "../play/asked";

const root = join(import.meta.dir, "../..");
export interface Part {
	/** The file and the part in it: "tales/archimedes#letter". */
	role: string;
	/** What the tale calls them; a work has no names for its parts. */
	name?: string;
	person: Record<string, unknown>;
}
const files = (glob: string) =>
	[...new Bun.Glob(glob).scanSync({ cwd: root })].sort();
const isObject = (it: unknown): it is Record<string, unknown> =>
	!!it && typeof it === "object" && !Array.isArray(it);
/** Written into a film itself, and not beside it in cast.json. */
const isPerson = (it: Record<string, unknown>) =>
	typeof it.seed === "number" &&
	["costume", "kinds", "portrait"].some((key) => key in it);

/** Without the names that nobody knows ("trousers"): the makers of people drop them in silence, so nobody looks otherwise. */
export function meant(person: Part["person"]): Part["person"] {
	const unknown = misasked(person).flatMap(({ why }) => {
		const way = /^cannot have (\S+) /.exec(why)?.[1];
		return way && way !== "pose" ? [way.split(".")] : [];
	});
	if (!unknown.length) return person;
	const own = structuredClone(person);
	for (const way of unknown) {
		const last = way.pop()!;
		const at = way.reduce<unknown>(
			(it, key) => (isObject(it) ? it[key] : undefined),
			own,
		);
		if (isObject(at)) delete at[last];
	}
	return own;
}

export async function gathered(): Promise<Part[]> {
	const all: Part[] = [];
	for (const file of files("scripts/play/tales/*.json")) {
		const { cast = [] } = (await Bun.file(join(root, file)).json()) as {
			cast?: { id: string; name: string; person: Part["person"] }[];
		};
		const tale = file.split("/").pop()!.replace(".json", "");
		for (const { id, name, person } of cast)
			all.push({ role: `tales/${tale}#${id}`, name, person: meant(person) });
	}
	for (const file of files("works/*/*.json")) {
		const [, work, own] = file.split("/");
		const within = own === "cast.json" ? "" : `/${own!.replace(".json", "")}`;
		const look = (it: unknown, key: string) => {
			if (isObject(it) && isPerson(it))
				all.push({ role: `works/${work}${within}#${key}`, person: meant(it) });
			else if (it && typeof it === "object")
				for (const [name, inner] of Object.entries(it)) look(inner, name);
		};
		look(await Bun.file(join(root, file)).json(), "");
	}
	return all;
}
