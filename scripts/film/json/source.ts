/** Reads the parts of works in JSON (docs/film-json.md) wherever a program is built of them, or run. */
import { relative, resolve } from "node:path";
import { isPart, partIn } from "../../../film/json/form";
import { moduleOf } from "../../../film/json/module";
import { repositoryRoot } from "../../root";

const root = repositoryRoot();

/** The program of a part; nothing for JSON of another kind, such as a cast. */
export async function programOf(path: string): Promise<string | undefined> {
	const json: unknown = await Bun.file(path).json();
	if (!isPart(json)) return undefined;
	try {
		return moduleOf(partIn(json));
	} catch (error) {
		throw new Error(`${relative(root, path)}\n${(error as Error).message}`);
	}
}

let reading = false;
/** What a part gives, for a program that runs here: `readPart<{ lines: Line[] }>("works/tea/script.json")`. */
export async function readPart<T>(path: string): Promise<T> {
	if (!reading) {
		reading = true;
		Bun.plugin({
			name: "works in JSON",
			setup(build) {
				build.onLoad(
					{ filter: /^(?!.*\/node_modules\/).*\.json$/ },
					async ({ path }) => {
						const program = await programOf(path);
						return program === undefined
							? { contents: await Bun.file(path).text(), loader: "json" }
							: { contents: program, loader: "js" };
					},
				);
			},
		});
	}
	return (await import(resolve(root, path))) as T;
}
