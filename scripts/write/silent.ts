/**
 * A work, and the form of its edits, without what they say of how a work is heard (../../src/play/heard.ts): whoever
 * writes a tale is not troubled with it. It stays in the work as it was, for edits change only what they name.
 */
import type { Work } from "../../src/play";

export const unheard = (work: Work) => ({
	...work,
	sound: undefined,
	cast: work.cast.map((it) => ({ ...it, voice: undefined })),
	scenes: work.scenes.map(({ beats, ...scene }) => ({
		...scene,
		sound: undefined,
		beats: beats.map((beat) => ({
			...beat,
			events: beat.events.map((it) => ({
				...it,
				sounds: undefined,
				voice: undefined,
			})),
		})),
	})),
});

type Schema = { [name: string]: unknown };
const HEARD = ["sound", "sounds", "voice"];
/** The schema of a form, without the fields for it, and without what only they used; the shorter it is, the better. */
export function silent(schema: object): object {
	const without = (it: unknown): unknown => {
		if (Array.isArray(it)) return it.map(without);
		if (typeof it !== "object" || it === null) return it;
		// (All of one thing, and nothing said of it: that thing.)
		if ("allOf" in it && Object.keys(it).length === 1) {
			const all = it.allOf as unknown[];
			if (all.length === 1) return without(all[0]);
		}
		// (Whatever is one thing, or one of some, is of their kind.)
		const literal = "type" in it && ("const" in it || "enum" in it);
		const own = Object.entries(it).flatMap(
			([name, one]): [string, unknown][] =>
				literal && name === "type"
					? []
					: [
							[
								name,
								name === "properties" ? fields(one as Schema) : without(one),
							],
						],
		);
		return Object.fromEntries(own);
	};
	const fields = (all: Schema) =>
		Object.fromEntries(
			Object.entries(all).flatMap(([name, it]) =>
				HEARD.includes(name) ? [] : [[name, without(it)]],
			),
		);
	const { definitions = {}, ...rest } = without(schema) as Schema & {
		definitions?: Schema;
	};
	const used = new Map<string, unknown>();
	/** What is named in one place only. */
	const once = new Set<string>();
	const follow = (it: unknown) => {
		for (const [, name = ""] of JSON.stringify(it).matchAll(
			/"#\/definitions\/([^"]+)"/g,
		)) {
			if (used.has(name)) {
				once.delete(name);
				continue;
			}
			once.add(name);
			used.set(name, definitions[name]);
			follow(definitions[name]);
		}
	};
	follow(rest);
	/** With what is named once written out where it is named. */
	const whole = (it: unknown): unknown => {
		if (Array.isArray(it)) return it.map(whole);
		if (typeof it !== "object" || it === null) return it;
		const { $ref, allOf: _, ...own } = it as Schema;
		const name = String($ref).replace("#/definitions/", "");
		if (once.has(name)) return whole(used.get(name));
		const all = Object.fromEntries(
			Object.entries(it).map(([key, one]) => [key, whole(one)]),
		);
		const [one, ...more] = (all.allOf ?? []) as Schema[];
		// (Nothing beside a name counts, so what is said of that stays apart from it.)
		return one &&
			!more.length &&
			!Object.keys(one).some((key) => key === "$ref" || key in own)
			? { ...own, ...one }
			: all;
	};
	const shared = [...used].filter(([name]) => !once.has(name));
	const all = JSON.stringify(
		told({
			...(whole(rest) as Schema),
			...(shared.length && {
				definitions: Object.fromEntries(
					shared.map(([name, it]) => [name, whole(it)]),
				),
			}),
		}),
	);
	// (What Zod calls __schema12 is named more than a hundred times.)
	return JSON.parse(all.replaceAll("__schema", "t")) as object;
}

/** Shorter than this, whatever is there twice is as short as its name. */
const LONG = 90;
/** With what is there word for word in several places told once, and named there. */
function told(schema: Schema & { definitions?: Schema }): Schema {
	const often = new Map<string, number>();
	const count = (it: unknown) => {
		if (typeof it !== "object" || it === null) return;
		if (!Array.isArray(it) && ("type" in it || "enum" in it)) {
			const text = JSON.stringify(it);
			if (text.length > LONG) often.set(text, (often.get(text) ?? 0) + 1);
		}
		for (const one of Object.values(it)) count(one);
	};
	count(schema);
	const names = new Map(
		[...often]
			.filter(([, times]) => times > 1)
			.map(([text], i) => [text, `s${i}`]),
	);
	const named = (it: unknown, within = true): unknown => {
		if (Array.isArray(it)) return it.map((one) => named(one));
		if (typeof it !== "object" || it === null) return it;
		const name = within && names.get(JSON.stringify(it));
		if (name) return { $ref: `#/definitions/${name}` };
		return Object.fromEntries(
			Object.entries(it).map(([key, one]) => [key, named(one)]),
		);
	};
	const { definitions, ...rest } = named(schema) as typeof schema;
	if (!definitions && !names.size) return rest;
	return {
		...rest,
		definitions: {
			...definitions,
			...Object.fromEntries(
				[...names].map(([text, name]) => [
					name,
					named(JSON.parse(text), false),
				]),
			),
		},
	};
}
