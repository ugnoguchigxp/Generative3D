/** The example of a note: taken out as it stands there, tried, and made ready to be drawn. */
import { basename, dirname, join } from "node:path";
import { check, timetables } from "../../src/play";
import { partIn } from "../../film/json/form";
import { root } from "../film/build";
import { programOf } from "../film/json/source";
import { registered } from "../play/registered";
import { bodyOf } from "./bodies";
import { hasScript } from "./known";

/** What is wrong with a script, and the seconds that each of its events takes. */
export async function tried(raw: unknown) {
	const judged = check(raw, registered);
	const { work } = judged;
	const faults = judged.faults.map((it) =>
		[it.of, it.why, it.may?.length && `使える名前: ${it.may.join(" ")}`]
			.filter(Boolean)
			.join(" "),
	);
	if (!work || faults.length) return { faults, events: [], beats: [] };
	const bodies = Object.fromEntries(
		await Promise.all(
			work.cast.map(
				async ({ id, person }) => [id, await bodyOf(person)] as const,
			),
		),
	);
	const does = new Map(
		work.scenes.flatMap((it) =>
			it.beats.flatMap((beat) => beat.events.map((one) => [one.id, one.do])),
		),
	);
	const events = timetables(judged, registered, { bodies }).flatMap((it) =>
		it.events.map((one) => ({ ...one, does: does.get(one.id) ?? "" })),
	);
	/** From when to when each beat goes, and what is to be seen in it. */
	const beats = work.scenes.flatMap((scene) =>
		scene.beats.map((beat) => {
			const own = events.filter((it) =>
				beat.events.some((one) => one.id === it.id),
			);
			const shows = beat.events.flatMap((it) =>
				Object.entries(it).flatMap(([key, to]) =>
					["who", "what", "on", "with"].includes(key) ? [String(to)] : [],
				),
			);
			return {
				id: beat.id,
				from: Math.min(...own.map((it) => it.from)),
				to: Math.max(...own.map((it) => it.to)),
				shows: [...new Set(shows)],
			};
		}),
	);
	return { faults, events, beats };
}

type Timed = { from: number; to: number; does: string };
/** The seconds at which there is something to be seen of such events; `brief`: of what a hand opens only how it is in the end. */
export function momentsOf(events: readonly Timed[], brief = false) {
	const all = events
		.filter((it) => it.to > it.from)
		.flatMap((it) =>
			(it.does === "wait"
				? [0.5]
				: it.does === "comeOpen"
					? [0.6]
					: brief && it.does === "open"
						? []
						: [0.3, 0.6, 0.9]
			).map(
				(part) => Math.round(10 * (it.from + part * (it.to - it.from))) / 10,
			),
		);
	return all.length ? [...new Set(all)].sort((a, b) => a - b) : [0];
}

/** The place that a model has in a note that no script can name: what it says there of where it can be had. */
export const inWorks = "作品（`works/`）の JSON だけ";
/** Whether this is the film of such an example, and not a script. */
export const isFilm = (file: string) => basename(file) === "main.json";
export const block = (text: string, kind: string) =>
	new RegExp("```" + kind + "\\n([\\s\\S]*?)```").exec(text)?.[1];

/** The seconds at which a film of an example shows it from the front, from behind, from its right and left, from above, and near. */
const VIEWS = [
	[0, 0.1, 1],
	[0, 0.1, -1],
	[1, 0.1, 0],
	[-1, 0.1, 0],
	[0.01, 1, 0],
	[0.4, 0.2, 0.4],
];
const RUNS = 4;
/** The film that shows such an example, which is a part of a work in JSON (docs/film-json.md): what it gives first puts the model in a scene, and may answer with what it does each moment. */
const shownBy = (part: string, gives: string) => ({
	format: "film",
	needs: { "../../../scripts/notes/stage": ["staged"], [part]: [gives] },
	film: {
		duration: RUNS + VIEWS.length,
		fps: 24,
		size: [1280, 720],
		seed: 1,
		create: {
			$async: ["{ renderer, width, height }"],
			do: [
				{
					let: {
						stage: {
							$: ["staged", "=renderer", "=width / height", RUNS, VIEWS],
						},
					},
				},
				{ let: { each: { $await: { $: [gives, "=stage.scene"] } } } },
				{ if: "each", do: [["each", 1]] },
				["stage.ready"],
				{
					give: {
						draw: {
							$fn: ["{ time }"],
							do: [
								{ if: "each", do: [["each", "=stage.second(time)"]] },
								["stage.draw", "=time"],
							],
						},
						inspect: {
							$fn: [],
							give: { "大きさ（幅 × 高さ × 奥行き、m）": "=stage.size()" },
						},
						dispose: { $fn: [], do: [] },
					},
				},
			],
		},
	},
});
export const takenTo = (name: string) =>
	`verification-reports/notes/${name.replaceAll("/", "-")}`;
/** Puts a script back into the note that it was taken out of, as it is written there. */
export const putBack = (text: string, script: string) =>
	text.replace(
		/(```json\n)[\s\S]*?(```)/,
		(_, from, to) => from + script.trimEnd() + "\n" + to,
	);
/** Written only if it is another one: pictures that are younger than a script are of it. */
export async function keep(file: string, text: string) {
	const own = Bun.file(join(root, file));
	if (!(await own.exists()) || (await own.text()) !== text)
		await own.write(text);
}
/** Takes the example out of a note, and tells where to. */
export async function takenOut(name: string, text: string) {
	const script = block(text, "json");
	if (!script) return undefined;
	const file = `${takenTo(name)}.json`;
	await keep(file, script);
	if (hasScript(name)) return file;
	const film = `${takenTo(name)}/main.json`;
	const gives = JSON.parse(script).gives?.[0] ?? "placed";
	const part = `../${basename(file, ".json")}`;
	await keep(film, JSON.stringify(shownBy(part, gives)));
	return film;
}
/** A part in JSON cannot be read by the check of types, which then finds no such file. What an example takes from it is looked for in what it gives. */
async function fromParts(file: string, faults: readonly string[]) {
	const { needs = {} } = partIn(await Bun.file(join(root, file)).json());
	const each = faults.map(async (fault) => {
		const path = /Cannot find module '([^']+)'/.exec(fault)?.[1] ?? "";
		const part = Bun.file(join(root, dirname(file), `${path}.json`));
		if (!needs[path] || !(await part.exists())) return [fault];
		const { gives = [] } = partIn(await part.json());
		return needs[path]
			.map((name) => name.split(" as ")[0]!)
			.filter((name) => name !== "*" && !gives.includes(name))
			.map((name) => `${path} は「${name}」を出しません`);
	});
	return (await Promise.all(each)).flat();
}
/** What is wrong with the film of an example: a file, a name or a value that is not there, or a slip in it. */
export async function misfits(file: string) {
	const checked = (path: string) => {
		const { stdout, stderr } = Bun.spawnSync(["bun", "check", path], {
			cwd: root,
		});
		return faultsIn(`${stdout}${stderr}`, path);
	};
	const told = (all: string[]) =>
		all.map((it) => `例が物に合いません: ${it.slice(0, 160)}`);
	const part = `${dirname(file)}.json`;
	const typed = `${dirname(file)}.ts`;
	try {
		if (!partIn(await Bun.file(join(root, part)).json()).gives?.length)
			return ["例の `gives` に、物を場面に置く関数の名前がありません"];
		await Bun.write(join(root, typed), (await programOf(join(root, part)))!);
	} catch (error) {
		return told(
			(error as Error).message.split("\n").filter((it) => it && it !== part),
		);
	}
	const faults = checked(typed).filter((it) => plain.test(it));
	return told(await fromParts(part, faults));
}
/** What is sure to be a slip in a program that has no types of its own: a file, a name or a value that is not there. */
const plain =
	/Cannot find (?:module|name)|has no exported member|may only specify known properties|Expected \d.* arguments|^Type '"/;
/** What `bun check` says of a file: it writes that in one way for agents, and in another for people. */
export function faultsIn(said: string, file: string) {
	const lines = said.split("\n");
	return lines.flatMap((it, i) =>
		it.startsWith(`<error file="${file}"`)
			? [lines[i + 1] ?? it]
			: it.startsWith(`${file}(`)
				? [it.slice(it.indexOf("): ") + 3)]
				: [],
	);
}
