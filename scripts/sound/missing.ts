/**
 * Reads what works have to be heard with, and tells of which lines, sounds and pieces of music there is no MP3 file.
 * It asks LARM for nothing and writes nothing.
 *   bun scripts/sound/missing.ts                     all works: those that lack something, and the first of what they lack
 *   bun scripts/sound/missing.ts <work>...           these works, and all that they lack
 *   bun scripts/sound/missing.ts <work>... --list    what is there as well, each with its file
 * A tale goes by its name or by its script (scripts/play/tea.json), a film by its folder (works/pascal).
 * The file of a line is called after its words, how they are read and whose voice it is (./score.ts): once the script says
 * something else, what was said before is no longer its file. A file that breaks off or is no sound counts as missing.
 * It exits with 1 if anything is missing. ./fill.ts has it made.
 */
import { existsSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import { parseArgs } from "node:util";
import type { Work } from "../../src/play";
import { own } from "../../src/play/registered";
import { older } from "../film/json/older";
import { linesIn } from "../film/lines";
import { repositoryRoot } from "../root";
import { sampleFile } from "./kept";
import { breaksOff } from "./larm";
import { isMp3, secondsOfMp3 } from "./mp3";
import { clipsIn, eventOf, recordingsOf, saidIn, takesOf } from "./score";
import { scoreOf } from "./score-of";
import { scores } from "./scores";
import { sounds as shelf } from "./shelf";

export type Line = {
	/** Where in the script: the ids of its events, or its shot. */
	at: string;
	who?: string;
	text: string;
	read: string;
	voice: { voice: string; model?: string };
	file: string;
};
type Kind = "声" | "効果音" | "BGM";
/** One file that has to be there. `file` is not known of what the ledger of the work does not have. */
type Need = { kind: Kind; at: string; means: string; file?: string };
type Heard = {
	/** Each recording once. */
	lines: Line[];
	sounds: Need[];
	/** What is wrong without a file being missing. */
	notes: string[];
	/** The file that says what is spoken. */
	script: string;
	/** Where its page goes, from the root of this repository. */
	out: string;
};
export type Listed = {
	name: string;
	/** What the turn at the work is called: ../sound.ts takes the same for a tale. */
	turn: string;
	heard: () => Promise<Heard>;
	/** What bun runs when all of it is there: what makes the page of a tale, */
	page?: string[];
	/** and what then tells how it is heard, by what that is about. */
	checks: Readonly<Record<string, string[]>>;
	/** What is left to do by hand then. */
	left?: string;
};

const root = repositoryRoot();
const once = <T extends { file?: string }>(all: readonly T[]) => [
	...new Map(all.map((it) => [it.file ?? it, it])).values(),
];

function tale(name: string): Listed {
	return {
		name,
		turn: `sound-${basename(name, ".json")}`,
		async heard() {
			const { work, out, sounds, heard, script } = await scoreOf(name);
			const kept = join(root, recordingsOf({ work, out }));
			const said: Work = script ?? (await Bun.file(join(root, work)).json());
			const asked = Object.entries(sounds).flatMap(([sound, it]) =>
				takesOf(sound, it).map((at): Need & { file: string } => ({
					kind: it.task === "music" ? "BGM" : "効果音",
					at,
					means: it.means,
					file: join(kept, `${at}.mp3`),
				})),
			);
			const known = new Set(asked.map(({ at }) => at));
			const others = [...clipsIn(heard)].filter((it) => !known.has(it));
			const quiet = said.scenes.filter(
				({ id }) => !heard.scenes[id]?.music.length,
			);
			const lost = heard.deeds.flatMap(({ event, clip }) => {
				try {
					eventOf(said, event);
					return [];
				} catch {
					return [`${clip} を鳴らす出来事「${event}」が、台本に無い`];
				}
			});
			return {
				lines: once(
					saidIn(said, heard).map(({ events, name: file, ...it }) => ({
						...it,
						at: events.join(","),
						file: join(kept, "voices", `${file}.mp3`),
					})),
				),
				sounds: [
					...asked,
					...others.map((at): Need => {
						const sample = own(shelf, at);
						return {
							kind: at.startsWith("music") ? "BGM" : "効果音",
							at,
							means: sample?.label ?? "台帳に頼み方が無い",
							...(sample && { file: sampleFile(root, at) }),
						};
					}),
				],
				notes: [
					...lost,
					...(quiet.length
						? [
								`BGM の指定が無い場面 ${quiet.length}/${said.scenes.length}（わざとなら、このままでよい）`,
							]
						: []),
				],
				script: join(root, work),
				out,
			};
		},
		page: ["scripts/sound.ts", name],
		checks: {
			台本のとおりに読んだか: ["scripts/sound/check.ts", name, "reads"],
			"音の大きさ、間、長い無言、BGM の長さ": ["scripts/sound/check.ts", name],
		},
	};
}

/** The MP3 files that a film names itself: `{ "$asset": "./music/1.mp3" }`. */
async function namedIn(folder: string): Promise<string[]> {
	const all = [...new Bun.Glob("**/*.json").scanSync(join(root, folder))];
	const files = await Promise.all(
		all.toSorted().map(async (it) => {
			const file = join(root, folder, it);
			const code = await Bun.file(file).text();
			return Array.from(
				code.matchAll(/"\$asset":\s*"([^"]+\.mp3)"/g),
				([, named]) => resolve(dirname(file), named!),
			);
		}),
	);
	return [...new Set(files.flat())];
}
/** This one takes its sounds from the recordings of a tale, by their names, where it mixes them. */
async function mixedIn(work: string): Promise<string[]> {
	if (work !== "works/helen-on-stage") return [];
	const mix = join(root, "scripts/film/helen-on-stage/mix.ts");
	// (Several takes go by turns: `"wash-" + (1 + (i % 3))`.)
	const calls = /\bfx\(\s*"([^"]+)"(?:\s*\+\s*\(1 \+ \(i % (\d+)\)\))?/g;
	return [...(await Bun.file(mix).text()).matchAll(calls)].flatMap(
		([, key = "", takes]) =>
			Array.from({ length: Number(takes ?? 1) }, (_, i) =>
				join(
					root,
					"scripts/play/tales",
					`${key.includes("/") ? key : `helen-answers/${key}`}${takes ? i + 1 : ""}.mp3`,
				),
			),
	);
}

type FilmLine = Omit<Line, "at"> & { id?: string; view?: string };
/** `reads` tells how its lines are read; a film in which nobody speaks only names its files. */
async function film(
	work: string,
	reads?: string[],
	spoken: readonly FilmLine[] = [],
): Promise<Listed> {
	const script = ["script.json", "voices.json", "main.json"]
		.map((name) => join(root, work, name))
		.find((file) => existsSync(file))!;
	const mixer = older.has(basename(work))
		? `${dirname(reads?.[0] ?? "")} の cues と mix`
		: `bun scripts/film/mix.ts ${work}`;
	return {
		name: work,
		turn: `sound-film-${basename(work)}`,
		async heard() {
			const lines = once(
				spoken.map(({ id, view, ...it }) => ({ ...it, at: id ?? view ?? "" })),
			);
			const said = new Set(lines.map(({ file }) => file));
			const named = [...(await namedIn(work)), ...(await mixedIn(work))];
			return {
				lines,
				sounds: [...new Set(named)]
					.filter((file) => !said.has(file))
					.map((file) => ({
						kind: /\/voices\//.test(file)
							? "声"
							: /\/music\/|\/music-[^/]+$/.test(file)
								? "BGM"
								: "効果音",
						at: relative(join(root, work), file).replace(/\.mp3$/, ""),
						means: "映像のコードが名前で呼ぶ",
						file,
					})),
				notes: [],
				script,
				out: join("verification-reports/film", basename(work)),
			};
		},
		checks: reads ? { 台本のとおりに読んだか: reads } : {},
		...(reads && {
			left: `${mixer}、そのあと bun run film page ${work}/main.json`,
		}),
	};
}
async function films(): Promise<Listed[]> {
	const recorders = new Map(
		await Promise.all(
			Array.from(
				new Bun.Glob("**/voices.ts").scanSync(join(root, "scripts")),
				async (it) => {
					const file = join("scripts", it);
					const { lines } = (await import(join(root, file))) as {
						lines: FilmLine[];
					};
					const home = join(root, "works/");
					const own = lines.find((it) => it.file.startsWith(home));
					if (!own) throw new Error(`${file} keeps no voices in works`);
					const work = relative(root, dirname(dirname(own.file)));
					const reads = [file, "reads"];
					return [work, { reads, lines }] as const;
				},
			),
		),
	);
	const all = Array.from(
		new Bun.Glob("*/main.json").scanSync(join(root, "works")),
		async (it) => {
			const work = join("works", dirname(it));
			let lines: readonly FilmLine[] | undefined;
			try {
				lines = await linesIn(work);
			} catch (why) {
				// (It is told where this work is looked at. Others go on without it.)
				const listed = await film(work);
				return { ...listed, heard: () => Promise.reject(why as Error) };
			}
			const own = lines
				? { reads: ["scripts/film/lines.ts", work, "reads"], lines }
				: recorders.get(work);
			return own || (await namedIn(work)).length
				? film(work, own?.reads, own?.lines)
				: undefined;
		},
	);
	return (await Promise.all(all)).filter((it) => it !== undefined);
}

/** All works that are heard, or the ones that are asked for. */
export async function works(names: readonly string[] = []): Promise<Listed[]> {
	const scripts = names.filter((it) => it.endsWith(".json"));
	const tales = new Set(Object.keys(scores));
	for (const it of new Bun.Glob("*.json").scanSync(
		join(root, "scripts/play/tales"),
	))
		tales.add(basename(it, ".json"));
	const all = [...tales].toSorted().map(tale);
	if (!names.length || names.some((it) => it.startsWith("works/")))
		all.push(
			...(await films()).toSorted((a, b) => a.name.localeCompare(b.name)),
		);
	if (!names.length) return all;
	return names.map((name) => {
		if (scripts.includes(name)) return tale(name);
		const found = all.find((it) => it.name === name.replace(/\/$/, ""));
		if (!found)
			throw new Error(
				`${name} という作品はありません。あるのは ${all.map((it) => it.name).join("、")}（映像の作品は works/pascal のように書く）`,
			);
		return found;
	});
}

/** What is wrong with a file, if anything; `read` is what is to be said in it. */
export async function faultOf(
	path: string | undefined,
	read?: string,
): Promise<string | undefined> {
	if (!path || !existsSync(path)) return "無い";
	const file = Bun.file(path);
	// (Its first frame says how long it is. Only what is told of a file before that may be longer than this.)
	const head = await file.slice(0, 65_536).bytes();
	if (!isMp3(head) && !isMp3(await file.bytes())) return "壊れている";
	if (read === undefined) return undefined;
	const seconds = secondsOfMp3(head);
	return seconds !== undefined && breaksOff(seconds, read)
		? "途中で切れている"
		: undefined;
}
/** The lines whose files are missing or no good. */
export async function unsaid(lines: readonly Line[]): Promise<Line[]> {
	const faults = await Promise.all(
		lines.map(({ file, read }) => faultOf(file, read)),
	);
	return lines.filter((_, i) => faults[i] !== undefined);
}

const kinds: readonly Kind[] = ["声", "効果音", "BGM"];
/** So many of what a work lacks are told where many works are asked for. */
const FIRST = 5;
async function main() {
	const { values, positionals: names } = parseArgs({
		allowPositionals: true,
		options: { list: { type: "boolean" } },
	});
	const all = await works(names);
	const total = new Map(kinds.map((it) => [it, 0]));
	let lacking = 0;
	for (const { name, heard } of all) {
		let found: Heard;
		try {
			found = await heard();
		} catch (why) {
			lacking++;
			console.log(`✗ ${name}：台本を読めない。${String(why)}`);
			continue;
		}
		const needs = [
			...found.lines.map(({ at, who, text, file, read }) => ({
				kind: "声" as const,
				at,
				means: `${who ?? "語り"}「${text}」`,
				file,
				read,
			})),
			...found.sounds.map((it) => ({ ...it, read: undefined })),
		];
		const rows = await Promise.all(
			needs.map(async (it) => ({
				...it,
				fault: await faultOf(it.file, it.read),
			})),
		);
		const bad = rows.filter(({ fault }) => fault);
		const lost = found.notes.some((it) => it.endsWith("台本に無い"));
		if (bad.length || lost) lacking++;
		else if (!names.length) continue;
		const counts = kinds.flatMap((kind) => {
			const own = rows.filter((it) => it.kind === kind);
			const gone = own.filter(({ fault }) => fault).length;
			total.set(kind, total.get(kind)! + gone);
			if (!own.length) return [];
			return [`${kind} ${own.length - gone}/${own.length}`];
		});
		console.log(
			`${bad.length || lost ? "✗" : "✓"} ${name}：${counts.join("、")}`,
		);
		for (const it of found.notes) console.log(`    ${it}`);
		const told = values.list ? rows : bad;
		const shown = names.length ? told : told.slice(0, FIRST);
		for (const { kind, at, means, file, fault } of shown)
			console.log(
				`  ${fault ? "✗" : "✓"} ${kind} ${at} ${means}${fault ? `　${fault}` : ""}${file ? ` ${relative(root, file)}` : ""}`,
			);
		if (shown.length < told.length)
			console.log(
				`    ほか ${told.length - shown.length} 件（作品の名前を付けると全部出る）`,
			);
	}
	console.log(
		`${all.length}作品のうち、抜けがあるのは${lacking}作品。無い mp3 は、${kinds.map((it) => `${it} ${total.get(it)}`).join("、")}`,
	);
	if (lacking) process.exitCode = 1;
}

if (import.meta.main) await main();
