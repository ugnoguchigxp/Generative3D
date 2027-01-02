/**
 * What is said in a work, how each line is to be read, and where it is kept: its voices.json gives `lines`,
 * made here. ../sound/fill.ts has them said.
 *   bun scripts/film/lines.ts works/<work> reads      whether they are read as they are meant (../sound/reads.ts)
 */
import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { readOut } from "../../src/player/reading";
import { tellReads } from "../sound/reads";
import { clipOf } from "../sound/score";
import { voices } from "../sound/shelf";
import { root } from "./build";
import { readPart } from "./json/source";

const TELLER = "語り";
type Said = { id: string; text: string; who?: string };
export type SpokenLine = ReturnType<typeof linesOf>[number];
export function linesOf({
	kept,
	said,
	readers,
	dictionary,
}: {
	/** The folder of its recordings. */
	kept: URL;
	/** `who` is one of the readers; without it, the teller speaks. */
	said: readonly Said[];
	/** The names of voices in ../sound/theater-voices.json, by who speaks; 語り tells the story. */
	readers: Readonly<Record<string, string>>;
	dictionary?: Readonly<Record<string, string>>;
}) {
	return said.map(({ id, text, who = TELLER }) => {
		const name = readers[who];
		const voice = name && voices[name];
		if (!voice) throw new Error(`${id}：${who} の声「${name}」がありません`);
		const read = readOut(text, dictionary)
			.replace(/^……|　/g, "")
			.replace(/……$/, "。");
		const key = clipOf(read, { ...voice, pace: 1 });
		const file = fileURLToPath(new URL(`${key}.mp3`, kept));
		return { id, text, read, who, voice, file };
	});
}
/** The lines of a work, if it has its voices in JSON (those in ./json/older.ts have a script for them). */
export async function linesIn(work: string): Promise<SpokenLine[] | undefined> {
	const file = join(root, work, "voices.json");
	if (!existsSync(file)) return undefined;
	return (await readPart<{ lines: SpokenLine[] }>(file)).lines;
}

if (import.meta.main) {
	const [work = "", action] = process.argv.slice(2);
	const lines = await linesIn(work);
	if (!lines || action !== "reads")
		throw new Error(
			"bun scripts/film/lines.ts works/<作品> reads（voices.json のある作品）",
		);
	if (await tellReads(lines)) process.exitCode = 1;
}
