/**
 * What there is for a request before a word of it is written: the writer says what place and what things it needs, in words
 * of its own, and those are looked for among the scenes, stages and things that have notes. What is found is only told: the
 * writer says whether it will do.
 */
import { join } from "node:path";
import { z } from "zod";
import type { Registered, Work } from "../../src/play";
import { indexPath, updateIndex } from "../notes/fill";
import { withRuri } from "../notes/ruri";
import {
	type Match,
	prepareVectors,
	textSearch,
	together,
} from "../notes/search";
import { repositoryRoot } from "../root";
import { openReader, readSnapshot } from "../sqlite";
import places from "./places.json";
import type { Ask } from "./round";
import { silent } from "./silent";

const needs = z.strictObject({
	place: z
		.string()
		.max(80)
		.describe(
			"in Japanese: the place where it is played, with its land and time if they matter; empty if no new place is needed",
		),
	things: z
		.array(z.string().max(40))
		.max(14)
		.describe(
			"in Japanese, each a thing in a few words: first what one knows the place by at the first look, then what is used in the tale",
		),
});
export type Needs = z.infer<typeof needs>;
let schema: object | undefined;

/** What a request needs: nothing, if whoever is asked does not say it in time or in form. */
export async function neededFor(
	text: string,
	work: Work,
	ask: Ask,
	signal?: AbortSignal,
): Promise<Needs | undefined> {
	schema ??= silent(z.toJSONSchema(needs, { target: "draft-7" }));
	const there = work.scenes.map(({ id, title, stage }) => ({
		id,
		title,
		stage,
	}));
	try {
		const { text: told } = await ask(
			{
				system:
					"Short scenes are staged in 3D with people, furniture and things. Before a request is written as a scene, you say what it needs: the place, and the things that stand or are used there. You name what one would see there in truth, not what might be had. If the request only changes something small in a work that is there, such as a line, a face or a colour, no place and no things are needed.",
				user: `The scenes that there are: ${JSON.stringify(there)}\n\nThe request:\n${JSON.stringify(text)}`,
				schema,
			},
			signal,
		);
		return needs.safeParse(JSON.parse(told)).data;
	} catch (error) {
		if (signal?.aborted) throw error;
		return undefined;
	}
}

/** How many of each are told of. */
const MANY = { scenes: 4, stages: 3, things: 3 } as const;
/** Letters of a scene that are told at the most. */
const LONG = 6000;

type Note = { name: string; title: string; about: string; details: string };
const useOf = ({ details }: Note) => /^- 向く: (.+)$/m.exec(details)?.[1] ?? "";
const aboutOf = ({ about }: Note) =>
	about
		.split("\n")
		.filter((line) => line && !line.startsWith("- 別名:"))
		.slice(1)
		.join(" ")
		.slice(0, 400);

/** What a phrase is made of, its last word first, which is what the thing is: 壁に掛かる古い時計 is 時計 before it is 壁. */
export function piecesOf(query: string): string[] {
	const words = query
		.split(
			/[、。・,./()（）「」\s]+|(?<=[^ぁ-ん])[のやとでにをがはへも](?=[^ぁ-ん])/,
		)
		// (What is written in hiragana alone is not told from what joins the words: 女湯ののれん.)
		.concat(/[^の]の([ぁ-ん]{2,})$/.exec(query)?.[1] ?? [])
		.flatMap((it) => [it, ...(it.match(/[一-龠々ヶ]+|[ァ-ヴー]+/g) ?? [])])
		.map((it) => it.trim())
		.filter(
			(it) =>
				it &&
				it !== query &&
				!/^[ぁ-ん]$/.test(it) &&
				([...it].length > 1 || query.endsWith(it)),
		);
	// (One sign alone is in many notes: it counts where it is what the thing is.)
	const at = (it: string) => query.lastIndexOf(it) + it.length;
	return [...new Set(words)]
		.toSorted((a, b) => at(b) - at(a) || b.length - a.length)
		.slice(0, 5);
}

/** Looks for all of it at once: by words, and by what they mean if the embeddings can be had. */
async function search(queries: readonly string[], file: string) {
	using db = openReader(file);
	const near = await withRuri((ruri) => prepareVectors(db, ruri, queries))
		.then((find) => readSnapshot(db, () => find(60)))
		.catch(() => undefined);
	return readSnapshot(db, () => {
		const noted = db.query<Note, [string]>(
			"SELECT name,title,about,details FROM parts WHERE name=?",
		);
		return queries.map((query, i) => {
			const found: Match[][] = [
				textSearch(db, query, 40),
				// (A whole phrase is seldom in a note word for word.)
				...piecesOf(query).map((it) => textSearch(db, it, 20)),
				...(near ? [near[i]!] : []),
			];
			// (All of it is read here: the index is closed when this is done.)
			const all = together(found, 60).flatMap(({ parts }) =>
				parts.map(({ name }) => noted.get(name)!),
			);
			return (kind: string, some: (id: string) => boolean, most: number) =>
				all
					.filter(
						({ name }) =>
							name.startsWith(`${kind}/`) && some(name.slice(kind.length + 1)),
					)
					.slice(0, most);
		});
	});
}

type Told = Record<string, unknown>;
/** What stands in a scene of a script, by the link in its note: the room that it is played in, its things, and where all begin. */
async function inScript(
	root: string,
	{ details }: Note,
): Promise<Told | undefined> {
	const link =
		/\((?:\.\.\/)+((?:scripts\/play\/tales|works)\/[\w./-]+\.json)\) の `([\w-]+)`/.exec(
			details,
		);
	if (!link) return undefined;
	const file = Bun.file(join(root, link[1]!));
	if (!(await file.exists())) return undefined;
	const work = (await file.json()) as Work;
	const at = work.scenes?.findIndex(({ id }) => id === link[2]) ?? -1;
	if (at < 0) return undefined;
	const { stage } = work.scenes[at]!;
	// (One that goes on from another begins as that does.)
	const begins = work.scenes
		.slice(0, at + 1)
		.findLast((it) => it.begins !== "as-left")?.begins;
	const marks = begins && begins !== "as-left" ? begins.at : {};
	return {
		stage: work.stages?.[stage] ?? { like: stage },
		props: work.props
			.filter(({ id }) => marks[id])
			.map(({ id, prop, values }) => ({
				prop,
				...(values && { values }),
				at: marks[id],
			})),
		people: work.cast.flatMap(({ id }) => (marks[id] ? [marks[id]] : [])),
	};
}
/** Places that were made for explanations, as a stage of a work: what stands in them is in ./places.json, or is one thing that is all of it. */
async function inPlace(root: string, id: string): Promise<Told | undefined> {
	if (Object.hasOwn(places, id))
		return { stage: places[id as keyof typeof places] };
	const file = Bun.file(join(root, "src/explain/core/templates/rooms.json"));
	const rooms = (await file.json()) as Record<
		string,
		{ stage: string; room: object; item: string; at: string }
	>;
	const own = rooms[`${id}@1`];
	return (
		own && {
			stage: {
				like: own.stage.replace(/^stages\/|@\d+$/g, ""),
				values: own.room,
			},
			props: [{ prop: own.item, at: own.at }],
		}
	);
}

/** What was found for a request, told to whoever writes it. */
export async function foundFor(
	{ place, things }: Needs,
	registered: Registered,
	root = repositoryRoot(),
): Promise<string[]> {
	const file = join(root, indexPath);
	const wanted = things.filter((it) => it.trim());
	const queries = [...(place.trim() ? [place] : []), ...wanted];
	if (!queries.length) return [];
	// (It is not kept by git, and may have been cleaned away: by words alone it is made in a few seconds.)
	if (root === repositoryRoot() && !(await Bun.file(file).exists()))
		await updateIndex("all", true, () => {});
	if (!(await Bun.file(file).exists())) return [];
	const found = await search(queries, file);
	const where = place.trim() ? found[0] : undefined;
	const scenes = await Promise.all(
		(where?.("scenes", (id) => !id.includes("."), 16) ?? []).map(
			async (note) => {
				const id = note.name.slice("scenes/".length);
				const holds = (await inScript(root, note)) ?? (await inPlace(root, id));
				const told = {
					title: note.title,
					about: aboutOf(note),
					use: useOf(note),
				};
				const whole = JSON.stringify({ ...told, ...holds });
				return {
					holds: holds && JSON.stringify(holds.stage),
					told: whole.length > LONG ? JSON.stringify(told) : whole,
				};
			},
		),
	);
	// (What one can take over comes before what is only a picture of such a place, and one scene of a place is as good as five.)
	const some = [
		...scenes
			.filter(
				({ holds }, i) =>
					holds && scenes.findIndex((it) => it.holds === holds) === i,
			)
			.slice(0, MANY.scenes - 1),
		...scenes.filter(({ holds }) => !holds).slice(0, 1),
	];
	const stages =
		where?.("stages", (id) => !!registered.stages[id], MANY.stages) ?? [];
	const parts = found.slice(where ? 1 : 0).flatMap((of, i) => {
		const own = of(
			"props",
			(id) => !!registered.props[id] && !registered.props[id].built,
			MANY.things,
		).map((note) => ({
			prop: note.name.slice("props/".length),
			title: note.title,
			use: useOf(note).slice(0, 120),
		}));
		return own.length ? [{ wanted: wanted[i], props: own }] : [];
	});
	return [
		...(some.length
			? [
					`Scenes that there are already and that came nearest to "${place}". A search always finds something: take one only if it is such a place. If it is, begin with its "stage" as it is, and put into its "set" what the request needs besides; if none is, make the place anew:\n${some.map(({ told }) => told).join("\n")}`,
				]
			: []),
		...(stages.length
			? [
					`Stages that came nearest to it:\n${JSON.stringify(stages.map((note) => ({ stage: note.name.slice("stages/".length), title: note.title, use: useOf(note).slice(0, 160) })))}`,
				]
			: []),
		...(parts.length
			? [
					`Props that came nearest to what one would see there. Take those that are what is wanted, and leave out the others:\n${parts.map((it) => JSON.stringify(it)).join("\n")}`,
				]
			: []),
	];
}

/** What is told of what there is for a request. */
export type Finding = (
	text: string,
	work: Work,
	signal?: AbortSignal,
) => Promise<string[]>;

/** Milliseconds after which it is written without what is looked for: others may be before it, where the embeddings are made. */
const LONGEST = 20_000;
/** What comes of it, if it comes in time: it may go on for nobody after that, and once it is called off. */
function inTime<T>(
	of: Promise<T>,
	otherwise: T,
	signal?: AbortSignal,
): Promise<T> {
	return new Promise((resolve, reject) => {
		signal?.throwIfAborted();
		const late = setTimeout(() => resolve(otherwise), LONGEST);
		const off = () => reject(signal!.reason);
		signal?.addEventListener("abort", off, { once: true });
		of.then(resolve, reject).finally(() => {
			clearTimeout(late);
			signal?.removeEventListener("abort", off);
		});
	});
}
/** Has whoever writes say what is needed, and looks for that. If it cannot be found out, the work is written without it. */
export const findingWith =
	(ask: Ask, registered: () => Registered, root?: string): Finding =>
	async (text, work, signal) => {
		const need = await neededFor(text, work, ask, signal);
		if (!need) return [];
		const found = foundFor(need, registered(), root).catch(() => []);
		return await inTime(found, [], signal);
	};
