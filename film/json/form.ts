/** The form of a work in JSON (docs/film-json.md): one file is one part, and main.json is the film itself. */
import { z } from "zod";

/** A number, a word, or a formula in text; data made of them; or one of the forms that begin with "$". */
export type Value =
	null | boolean | number | string | Value[] | { [key: string]: Value };
/** What is done: a call as a list (`["scene.add", "=table"]`), or one of the forms below. */
export type Step = "break" | "continue" | Value[] | { [key: string]: unknown };

/** For a form with a key `then`: written out, that would look like a promise. */
const keyed = (...keys: [string, z.ZodType][]) =>
	z.strictObject(Object.fromEntries(keys));
const formula = z.string().min(1);
const names = z.array(z.string().min(1));
const value: z.ZodType<Value> = z.lazy(() =>
	z.union([
		z.null(),
		z.boolean(),
		z.number(),
		z.string(),
		z.array(value),
		data,
		...forms,
	]),
) as z.ZodType<Value>;
const data = z.record(z.string().regex(/^(?!\$)/), value);
const steps: z.ZodType<Step[]> = z.lazy(() => z.array(step));
/** The name of what is called, and what it is given. */
const call = z.tuple([formula], value);
const made = z.record(formula, value);

const some = z.array(value).min(2);
const one = z.tuple([value]);
const pair = z.tuple([value, value]);
const inData = {
	method: z.literal(true).optional(),
	getter: z.literal(true).optional(),
};
const functions = ["$fn", "$async", "$gen"].flatMap((it) => [
	z.strictObject({ [it]: names, do: steps, ...inData }),
	z.strictObject({ [it]: names, give: value, ...inData }),
]);
const assigns = z
	.string()
	.regex(/^(?:\*\*|<<|>>>?|\?\?|\|\||&&|[-+*/%|&^])?=$/);
const forms = [
	z.strictObject({ $asset: z.string().regex(/^(?:\.{1,2}\/|=)/) }),
	z.strictObject({ "$...": value }),
	z.strictObject({ $: call }),
	z.strictObject({ $then: z.tuple([value], z.union([formula, call])) }),
	z.strictObject({ $run: value, with: z.array(value) }),
	keyed(["$if", value], ["then", value], ["else", value]),
	z.strictObject({ $await: value }),
	z.strictObject({ $set: formula, by: assigns, is: value }),
	...functions,
	z.strictObject({ "$&&": some }),
	z.strictObject({ "$||": some }),
	z.strictObject({ "$??": some }),
	z.strictObject({ "$!": one }),
	z.strictObject({ $typeof: one }),
	z.strictObject({ $void: one }),
	z.strictObject({ "$-": z.union([one, pair]) }),
	...["+", "*", "/", "%", "**", "===", "!==", "<", ">", "<=", ">="].map((it) =>
		z.strictObject({ [`$${it}`]: pair }),
	),
	z.strictObject({ $in: pair }),
	z.strictObject({ $instanceof: pair }),
];

const member = z.union([
	z.strictObject({
		field: formula,
		is: value,
		static: z.literal(true).optional(),
	}),
	z.strictObject({
		constructor: z.literal("constructor"),
		takes: names,
		keeps: names.optional(),
		do: steps,
	}),
	...["method", "get", "sets"].map((it) =>
		z.strictObject({ [it]: formula, takes: names, do: steps }),
	),
]);
const step: z.ZodType<Step> = z.lazy(() =>
	z.union([
		call,
		z.enum(["break", "continue"]),
		z.strictObject({ let: made }),
		z.strictObject({ set: made, of: value.optional() }),
		...["def", "async", "gen"].map((it) =>
			z.strictObject({ [it]: formula, takes: names, do: steps }),
		),
		z.strictObject({ give: value }),
		z.strictObject({ if: value, do: steps, else: steps.optional() }),
		z.strictObject({ for: formula, of: value, do: steps }),
		z.strictObject({ for: formula, in: value, do: steps }),
		z.strictObject({ for: formula, from: value, below: value, do: steps }),
		z.strictObject({ for: formula, from: value, to: value, do: steps }),
		z.strictObject({ "for await": formula, of: value, do: steps }),
		keyed(
			["loop", z.string()],
			["while", z.string()],
			["then", z.string()],
			["do", steps],
		),
		z.strictObject({ while: formula, do: steps }),
		z.strictObject({ again: formula, do: steps }),
		z.strictObject({
			choose: value,
			cases: z.array(z.strictObject({ is: value.optional(), do: steps })),
		}),
		z.strictObject({ try: steps, finally: steps }),
		z.strictObject({
			try: steps,
			catch: z.string(),
			do: steps.optional(),
			finally: steps.optional(),
		}),
		z.strictObject({ fail: value }),
		z.strictObject({ run: value }),
		z.strictObject({ do: steps }),
		z.strictObject({ label: formula, do: steps }),
		z.strictObject({ break: formula }),
		z.strictObject({ continue: formula }),
		z.strictObject({
			class: formula,
			of: formula.optional(),
			members: z.array(member),
		}),
		z.strictObject({ note: z.string() }),
	]),
) as z.ZodType<Step>;

/** What a work reads: its own parts, the shared ones, and three. */
const place = z.string().regex(/^(?:\.{1,2}\/|three(?:$|\/))/);
export const form = z.strictObject({
	/** It tells such a file from the data beside it, and from the scripts of src/play. */
	format: z.literal("film"),
	needs: z.record(place, names).optional(),
	/** Names of other parts that are to be had from this one as well; ["*"] for all. */
	passes: z.record(place, names).optional(),
	gives: names.optional(),
	do: steps.optional(),
	/** The film itself: seconds, frames in a second, size, seed, and what makes a shot of it (film/types.ts). */
	film: value.optional(),
});
export type Part = z.infer<typeof form>;

type Issue = z.core.$ZodIssue;
type Fault = { path: PropertyKey[]; why: string; odd?: true };
const kinds: Record<string, string> = {
	string: "文字",
	array: "並び",
	record: "項目の表",
	object: "項目の表",
};
const within = (it: unknown, path: readonly PropertyKey[]) =>
	path.reduce<unknown>(
		(at, key) => (at as Record<PropertyKey, unknown> | undefined)?.[key],
		it,
	);
/** The fault in `it` that lies deepest: of all that a value might have been, it came closest to that. */
function deepest(issue: Issue, it: unknown): Fault {
	const { path } = issue;
	if (issue.code === "unrecognized_keys")
		return {
			path,
			why: `知らない項目「${issue.keys.join("、")}」`,
			odd: true,
		};
	if (issue.code === "invalid_type")
		return {
			path,
			why: `${kinds[issue.expected] ?? issue.expected}が入る所です`,
		};
	// (A key that begins with "$" is of a form, and not of plain data.)
	if (issue.code === "invalid_key")
		return {
			path: path.slice(0, -1),
			why: `知らない項目「${String(path.at(-1))}」`,
		};
	if (issue.code !== "invalid_union") return { path, why: issue.message };
	const at = within(it, path);
	const ways = issue.errors
		// (Where a key is missing that a form must have, it is not that form which was meant.)
		.filter((issues) =>
			issues.every(
				(one) => one.path.length !== 1 || within(at, one.path) !== undefined,
			),
		)
		.map((issues) => farthest(issues.map((one) => deepest(one, at)))!);
	const best = farthest(ways);
	if (best?.path.length)
		return { path: [...path, ...best.path], why: best.why };
	// (It has all that such a form must have, and more.)
	const more = ways.find(({ odd }) => odd);
	return { path, why: more?.why ?? "知らない書き方です" };
}
const farthest = (faults: readonly Fault[]) =>
	faults.toSorted((a, b) => b.path.length - a.path.length)[0];
export const placeOf = (path: readonly PropertyKey[]) =>
	path
		.map((it) => (typeof it === "number" ? `[${it}]` : `.${String(it)}`))
		.join("")
		.replace(/^\./, "");

/** Reads a part, or tells what in it cannot be read. */
export function partIn(json: unknown): Part {
	const read = form.safeParse(json);
	if (read.success) return read.data;
	throw new Error(
		read.error.issues
			.map((issue) => deepest(issue, json))
			.map(
				({ path, why }) =>
					`${placeOf(path)}：${why}　${JSON.stringify(within(json, path))?.slice(0, 80) ?? ""}`,
			)
			.join("\n"),
	);
}
/** Whether a file is one of these, and not the data or the script of another kind. */
export const isPart = (json: unknown): boolean =>
	typeof json === "object" &&
	json !== null &&
	"format" in json &&
	json.format === "film";
