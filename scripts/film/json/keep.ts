import { partIn } from "../../../film/json/form";
import { moduleOf } from "../../../film/json/module";

/** (A text that would be read as a formula is told to be none.) */
const plain = (value: unknown): unknown =>
	typeof value === "string"
		? value.replace(/^(?=['=])/, "'")
		: Array.isArray(value)
			? value.map(plain)
			: value && typeof value === "object"
				? Object.fromEntries(
						Object.entries(value).map(([name, it]) => [name, plain(it)]),
					)
				: value;

/**
 * Keeps what a script has found out for a work, such as how long each voice is, as a part of that work in JSON.
 * `gives` has the values by their names; the address of a file beside it is written `{ $asset: "./voices/1.mp3" }`.
 */
export async function keepPart(
	file: string,
	note: string,
	gives: Record<string, unknown>,
) {
	const part = {
		format: "film",
		gives: Object.keys(gives),
		do: [{ note }, { let: plain(gives) }],
	};
	moduleOf(partIn(part));
	await Bun.write(file, `${JSON.stringify(part, null, "\t")}\n`);
	if (
		await Bun.spawn([process.execPath, "fmt", file], { stdout: "ignore" })
			.exited
	)
		throw new Error(`整形できません：${file}`);
}
