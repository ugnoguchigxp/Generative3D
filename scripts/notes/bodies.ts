/** What the seconds of a script need to know of a person. To dress somebody takes seconds, and here it is always the same few: what came of it is kept until the code of people changes. */
import { join } from "node:path";
import { statSync } from "node:fs";
import { people } from "../../film/people";
import type { Body } from "../../src/play/registered";
import { root } from "../film/build";
import { createMakers } from "../play/makers";

const kept = "verification-reports/notes/bodies";
let begun: string | undefined;
/** Another one once anything has changed that people are made of, or move by. */
function codeOf() {
	const times = [
		"src/people/**/*",
		"src/acting/**/*.ts",
		"src/crowd/**/*.ts",
		"scripts/play/*.ts",
		"src/play/**/*.ts",
	]
		.flatMap((it) => [...new Bun.Glob(it).scanSync({ cwd: root })])
		.map((it) => `${it} ${statSync(join(root, it)).mtimeMs}`);
	return Bun.hash(times.sort().join("\n")).toString(36);
}
let makers: Promise<ReturnType<typeof createMakers>> | undefined;
type Person = Parameters<ReturnType<typeof createMakers>["body"]>[0];
export async function bodyOf(person: Person): Promise<Body> {
	begun ??= codeOf();
	const name = Bun.hash(begun + JSON.stringify(person)).toString(36);
	const file = Bun.file(join(root, kept, `${name}.json`));
	if (await file.exists()) return file.json();
	const body = (await (makers ??= people().then(createMakers))).body(person);
	await Bun.write(file, JSON.stringify(body));
	return body;
}
