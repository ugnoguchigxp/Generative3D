import {
	templateNames,
	templates,
	expand,
} from "../../src/explain/core/templates";
/** What the code knows of a model, by the name that a script or its file has for it. The facts of a note come from here. */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { WordedValues } from "../../src/algorithms/values";
import type { Making } from "../../src/things/kit/thing";
import { worlds } from "../../src/people/costumes";
import { parts as theaterParts, partsOf } from "../play/parts";
import { root } from "../film/build";
import { catalog } from "../film/catalog";
import { exhibitFiles, exhibits } from "../play/exhibit-plans";
import { nameOf, propNameOf, spellOf, wordOf } from "../play/japanese";
import { registered } from "../play/registered";
import { guidesOf, runsOf, tablesOf } from "./guides";
import { nearTo } from "./near";
import { doneWith, shownWith } from "./uses";
import { besideOf, hashOf, isFile, saidIn, sourcesOf } from "./sources";

export const kinds = ["stages", "spells", "props"] as const;
export const known = { ...registered, spells: registered.spells ?? {} };
const scan = (glob: string) =>
	[...new Bun.Glob(glob).scanSync({ cwd: root, onlyFiles: true })].sort();
export const read = (path: string) => readFileSync(join(root, path), "utf8");
export const finishedOf = (name: string) => `catalog/${name}.md`;
/** One that is still being written: git does not see it, so whoever commits meanwhile does not take it along. */
export const draftedOf = (name: string) => `catalog/${name}.draft.md`;
export const noteOf = (name: string) =>
	existsSync(join(root, draftedOf(name))) ? draftedOf(name) : finishedOf(name);
export const noted = () =>
	scan("catalog/**/*.md")
		.filter((it) => !it.endsWith(".draft.md"))
		.map((it) => it.slice("catalog/".length, -3));

type TaleSource = { file: string; scene: string; title: string };
let taleSources: Map<string, TaleSource> | undefined;

export function episodeNoteSource(name: string) {
	if (name.startsWith("scenes/tale-")) {
		taleSources ??= new Map(
			scan("scripts/play/tales/*.json").flatMap((file) => {
				const episode = file.split("/").at(-1)!.slice(0, -5);
				const work = JSON.parse(read(file)) as {
					scenes: { id: string; as?: string }[];
					title: string;
				};
				return work.scenes
					.filter((scene) => scene.as !== "title")
					.map(({ id }) => [
						`scenes/tale-${episode}-${id}`,
						{ file, scene: id, title: work.title },
					]);
			}),
		);
		const tale = taleSources.get(name);
		if (tale) return { kind: "tale" as const, ...tale };
	}
	const film =
		/^scenes\/film-([a-z0-9]+(?:-[a-z0-9]+)*)-chapter-([1-9]\d*)$/.exec(name);
	if (!film) return;
	const [, episode, chapter] = film;
	const file = `works/${episode}/episode.json`;
	const main = `works/${episode}/main.json`;
	if (existsSync(join(root, file)) && existsSync(join(root, main)))
		return {
			kind: "film" as const,
			file,
			main,
			chapter,
			preview: `/episodes/${episode}?chapter=${chapter}`,
		};
}

/** What a script may call by this name (`props/boat`), if any may. */
export function planOf(name: string) {
	const [kind, own, ...rest] = name.split("/");
	const all = kinds.find((it) => it === kind);
	return own && !rest.length && all && Object.hasOwn(known[all], own)
		? { kind: all, own }
		: undefined;
}
/** One note per wardrobe, using its source file name. The individual actors stay in the cast registry. */
const wardrobes = new Map(
	worlds.map((world) => [
		"people/worlds/" +
			world.name.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase()),
		world,
	]),
);
export const wardrobeOf = (name: string) => wardrobes.get(name);
export const hasScript = (name: string) =>
	!!planOf(name) || wardrobes.has(name);
/** A model that no script can name yet has the name of its file, as `film catalog` gives it. */
export const fileOf = (name: string) =>
	["", "src/", "scripts/"]
		.flatMap((at) =>
			[".ts", ".glb", "/index.ts", ".json", ""].map((end) => at + name + end),
		)
		.find((it) => existsSync(join(root, it)));
/** A thing that scripts have as a prop has its note as that, and no other. */
export const propOf = (name: string) => {
	const own = /^(?:models\/)?things\/([^/]+)$/.exec(name)?.[1];
	return own && planOf(`props/${own}`) ? `props/${own}` : undefined;
};
/** What is built into stages is not called by its own name there. */
export const fixturesOf = (own: string) =>
	Object.entries(known.stages).flatMap(([stage, it]) => {
		const within = ({ fixtures = {} }: Pick<typeof it, "fixtures">) =>
			Object.entries(fixtures)
				.filter(([, one]) => one.prop === own)
				.map(([fixture]) => fixture);
		// (A room has a door that can be opened only if one asks for a way in.)
		const { entrance } = it.values ?? {};
		const asked =
			it.as && entrance && "of" in entrance
				? entrance.of.map(
						(one) =>
							[
								`${stage}（entrance ${one}）`,
								it.as!({ entrance: one }),
							] as const,
					)
				: [];
		const always = within(it);
		return [
			...always.map((fixture) => ({ stage, fixture })),
			...asked.flatMap(([name, one]) =>
				within(one)
					.filter((fixture) => !always.includes(fixture))
					.map((fixture) => ({ stage: name, fixture })),
			),
		];
	});

/** It moves of itself once it is told to, and no hand has anything to do with it, as most that was made to explain something. */
export function movesAlone(name: string) {
	const plan = planOf(name);
	const it = plan?.kind === "props" && known.props[plan.own];
	return (
		it &&
		it.can.every((one) => one === "comeOpen") &&
		it.can.length > 0 &&
		!it.uses?.length &&
		!it.wears
	);
}
/** Our own function that makes a thing of this name, if there is one: it has a table of what may be asked of it, and tells how large it is. */
function makingOf(name: string) {
	const own = /^things\/([\w-]+)$/.exec(name)?.[1];
	const file = own && fileOf(name);
	const it = file ? require(join(root, file))[own] : undefined;
	return typeof it === "function" && it.values ? (it as Making) : undefined;
}

let same: Map<string, string[]> | undefined;
/** The files of all of its kinds. */
const kindsOf = (exhibit: "instrument" | "farm-animal" | "public-equipment") =>
	(exhibits[exhibit].values!.kind as { of: readonly string[] }).of.flatMap(
		(kind) =>
			exhibitFiles(exhibit, { kind }).map((file) => `models/${file}.glb`),
	);
const exhibitSources: Record<keyof typeof exhibits, readonly string[]> = {
	car: ["src/parts/cars/three.ts", "src/algorithms/car/named.ts"],
	instrument: kindsOf("instrument"),
	"farm-animal": kindsOf("farm-animal"),
	"public-equipment": kindsOf("public-equipment"),
	"solar-system": exhibitFiles("solar-system", {}).map(
		(file) => `models/${file}.glb`,
	),
	"celestial-globe": exhibits["celestial-globe"].values.body.of.flatMap(
		(body) =>
			exhibitFiles("celestial-globe", { body }).map(
				(file) => `models/${file}.glb`,
			),
	),
	"moon-phases": ["src/parts/solar/discs.ts"],
	"dinosaur-model": ["film/iguanodon/animal.ts"],
	"train-model": ["src/parts/trains/three.ts", "src/algorithms/train/kinds.ts"],
	"grand-piano": exhibitFiles("grand-piano", {}).map(
		(file) => `models/${file}.glb`,
	),
};
/** The files that a registered model is made of. */
export function filesOf(name: string) {
	const world = wardrobeOf(name);
	if (world)
		return [
			...new Set([
				`src/${name}.ts`,
				...partsOf({ costume: world.name }).flatMap(
					(part) => theaterParts[part].files,
				),
			]),
		];
	const exhibit = name.startsWith("props/") ? name.slice(6) : "";
	// The renderer is shared by these exhibits, but the model library files are outside src/props' asset directories.
	if (Object.hasOwn(exhibitSources, exhibit))
		return [
			"scripts/play/exhibit-plans.ts",
			"scripts/play/exhibits.ts",
			...exhibitSources[exhibit as keyof typeof exhibits],
		];
	same ??= new Map(
		kinds.flatMap((kind) =>
			Object.keys(known[kind]).map((own) => [
				`${kind}/${own}`,
				["things", kind].flatMap((dir) => fileOf(`${dir}/${own}`) ?? []),
			]),
		),
	);
	return sourcesOf(name, same);
}
/** It is another one once the model is, in what can be asked of it, its size, its places or its making: a note that was written for the one before has to be read again. */
export function editionOf(name: string) {
	if (wardrobeOf(name)) return hashOf(filesOf(name));
	const scene = templateNames.get(name);
	if (scene) return scene;
	const plan = planOf(name);
	if (!plan) {
		const file = fileOf(name);
		return file && isFile(file) ? hashOf(besideOf(file)) : "";
	}
	const it = known[plan.kind][plan.own]!;
	const size = "room" in it ? it.room?.({}) : undefined;
	return `${it.version}-${hashOf(filesOf(name), JSON.stringify([it, size]))}`;
}

let texts: Map<string, string> | undefined;
/** The scripts of the repository that have it. */
export function usedIn(kind: (typeof kinds)[number], own: string) {
	texts ??= new Map(
		["scripts/play/*.json", "scripts/play/tales/*.json"]
			.flatMap(scan)
			.map((path) => [path, read(path)]),
	);
	const key = kind === "spells" ? "how" : "prop|like|stage";
	const is = new RegExp(`"(?:${key})":\\s*"${own}"`);
	return [...texts].filter(([, text]) => is.test(text)).map(([path]) => path);
}

/** What scripts do with a prop, and how often; most is said with the first few. */
export const deedsOf = (own: string) =>
	doneWith(own, usedIn("props", own).map(read))
		.slice(0, 8)
		.map(([it, times]) => `${it} ${times}`);

/** Where scripts put a prop, and from how near they show it: a note that was tried in one place only is wrong of the others. */
export function shownOf(own: string) {
	const { at, seen } = shownWith(own, usedIn("props", own).map(read));
	const told = (all: typeof at) =>
		all
			.slice(0, 6)
			.map(([it, times]) => `${it} ${times}`)
			.join("、");
	return { at: told(at), seen: told(seen) };
}

export const metres = (size: readonly number[]) =>
	size.map((it) => it.toFixed(2)).join(" × ");
const valuesOf = (values: WordedValues = {}) =>
	Object.entries(values).map(([name, it]) => {
		const may =
			"of" in it
				? it.of.join(" | ")
				: "least" in it
					? `${it.least}〜${it.most}`
					: "文字";
		return `  ${name} = ${it.usual}（${may}）: ${it.means}`;
	});
const named = (
	title: string,
	all: Readonly<Record<string, { means: string }>> = {},
) =>
	Object.keys(all).length
		? [
				`${title}:`,
				...Object.entries(all).map(([name, it]) => `  ${name}: ${it.means}`),
			]
		: [];

function stageFacts(own: string) {
	const it = known.stages[own]!;
	return [
		...named("立ち位置", it.marks),
		...named("置き場", it.places),
		...named("備え付け", it.fixtures),
		...named("流れ", it.streams),
		...named(`見る場所（初めは ${it.opening}）`, it.shots),
	];
}
function spellFacts(own: string) {
	const { leaves, lands, ends } = known.spells[own]!.times(3);
	return [
		`秒（3 m 先の相手に）: 放つ ${leaves.toFixed(1)}、当たる ${lands?.toFixed(1) ?? "無い"}、終わる ${ends.toFixed(1)}`,
	];
}
function propFacts(own: string) {
	const it = known.props[own]!;
	const usual = it.room && metres(it.room({}).size);
	const inside = it.room?.({}).in;
	const sizes = Object.entries(it.values ?? {}).flatMap(([value, choice]) =>
		"of" in choice && it.room
			? choice.of.flatMap((one) => {
					const size = metres(it.room!({ [value]: one }).size);
					return size === usual ? [] : [`  ${value}: ${one} = ${size}`];
				})
			: [],
	);
	const streams = it.can.includes("drift")
		? Object.entries(known.stages).flatMap(([stage, { streams }]) =>
				Object.entries(streams).map(
					([along, { from, under }]) =>
						`  ${stage}: ${from} から ${along}${under ? `、橋の下は ${under.high.toFixed(1)} m${under.opens ? `（${under.opens} を開ければ上も）` : ""}` : ""}`,
				),
			)
		: [];
	// (To look for it takes all stages to be planned: only what is built in is worth that.)
	const built = it.built
		? fixturesOf(own).map((at) => `${at.stage} の ${at.fixture}`)
		: [];
	return [
		`台本の出来事: ${it.can.join(" ") || (it.uses ? "無い" : "無い（置くだけ）")}`,
		...(it.uses ? [`use の how: ${it.uses.join(" ")}`] : []),
		...(it.built
			? [
					`舞台の備え付けで、props には書けない。台本での名前: ${built.join("、")}`,
				]
			: []),
		...(it.states
			? [`状態: 初めは ${it.states[0]}、変わると ${it.states[1]}`]
			: []),
		...(it.wears ? [`身に着ける所: ${it.wears}`] : []),
		...(it.hand ? ["片手で持つ"] : []),
		...(usual ? [`大きさ（幅 × 高さ × 奥行き、m）: ${usual}`, ...sizes] : []),
		...(inside ? [`中の広さ（幅 × 高さ × 奥行き、m）: ${metres(inside)}`] : []),
		...(streams.length ? ["流せる所:", ...streams] : []),
	];
}

const called = (kind: (typeof kinds)[number], all: readonly string[]) =>
	all.map((it) => `${it} ${japaneseOf(kind, it)}`).join(" / ");
/** What else there is that somebody might take for it. */
function besides(kind: (typeof kinds)[number], own: string) {
	if (kind !== "props")
		return [
			`ほかの${kind === "stages" ? "舞台" : "魔法"}: ${called(
				kind,
				Object.keys(known[kind]).filter((it) => it !== own),
			)}`,
		];
	const here = saidIn(kind, own)[0]?.path;
	const same = movesAlone(`props/${own}`)
		? Object.keys(known.props).filter(
				(it) => it !== own && saidIn(kind, it)[0]?.path === here,
			)
		: [];
	return [
		`似た物（名前と登録の説明から選んだ候補）: ${called(kind, nearTo(own))}`,
		...(same.length && same.length <= 20
			? [`同じ話のために作った物: ${called(kind, same)}`]
			: []),
	];
}
const runFacts = (own: string) => {
	const runs = runsOf(own);
	const all = runs.map(
		({ kind, seconds, ever }) =>
			`${kind ? `${kind} ` : ""}${seconds.toFixed(1)}秒${ever ? "（その後も揺れ続ける）" : ""}`,
	);
	return runs.length
		? [`動き出してから、最後の形になるまで: ${all.join("、")}`]
		: [];
};
/** What the code says of other models that a note names: whether they are what it takes them for. */
export const namedIn = (name: string, text: string) =>
	[
		...new Set(
			[
				...text
					.split("```")[0]!
					.matchAll(/`((?:props|stages|spells)\/[\w-]+)`/g),
			].map((it) => it[1]!),
		),
	]
		.filter((it) => it !== name && planOf(it))
		.map((it) => {
			const { kind, own } = planOf(it)!;
			const { can = [], means } = { can: [], ...known[kind][own]! };
			const guide = guidesOf(own)
				.map((one) => one.text)
				.join(" ");
			const does =
				kind === "props" ? `（${can.join(" ") || "動かせない"}）` : "";
			return `  ${it}: ${japaneseOf(kind, own)}${does}。${means.slice(0, 200)} ${guide.slice(0, 260)}`;
		});

export function factsOf(name: string): string[] {
	const world = wardrobeOf(name);
	if (world)
		return [
			`${world.label}の衣装（JSON の台本、演者の costume）`,
			`作り元: src/${name}.ts`,
			...world.roles.map((role) => `${world.name}.${role.name} ${role.label}`),
			`版: ${editionOf(name)}`,
		];
	const scene = templateNames.get(name);
	if (scene) {
		const info = templates[scene];
		return [
			"Generative3D の対話型解説",
			info.title,
			"版: " + scene,
			"引数: " + JSON.stringify(info.args),
			"役: " + JSON.stringify(info.roles),
			...expand(scene).nodes.map((n) => n.id + " " + n.version),
		];
	}
	const source = episodeNoteSource(name);
	if (source)
		return [
			`原本: ${source.file}`,
			source.kind === "tale"
				? `${source.title} ／ 場面 ${source.scene}`
				: `第${source.chapter}章 ${source.preview}`,
		];

	const plan = planOf(name);
	const edition = `版: ${editionOf(name)}`;
	if (!plan) {
		const it = parts(name).find((one) => one.name === name);
		const making = makingOf(name);
		return it
			? [
					"JSON の台本からは、まだ使えない",
					...(making
						? [
								`大きさ（幅 × 高さ × 奥行き、m）: ${metres(making().size)}`,
								"値:",
								...valuesOf(making.values),
							]
						: ["値と大きさは、作り元で調べて説明文に書く"]),
					`作り元: ${it.source}`,
					it.description,
					`出している物: ${it.symbols.join(" ")}`,
					`使っている例（舞台の中は含まない）: ${it.usage.join(" ") || "無い"}`,
					edition,
				]
			: [];
	}
	const { kind, own } = plan;
	const facts = { stages: stageFacts, props: propFacts, spells: spellFacts };
	return [
		`${japaneseOf(kind, own)}。${known[kind][own]!.means}`,
		...facts[kind](own),
		...(kind === "props" ? runFacts(own) : []),
		"値:",
		...valuesOf(known[kind][own]!.values),
		...(guidesOf(own).length
			? ["docs の説明:", ...guidesOf(own).map((it) => `  ${it.at} ${it.text}`)]
			: []),
		...(tablesOf(own).length
			? [
					"その表の前の文（表の物の全部に当てはまる。設計書の場所も）:",
					...tablesOf(own).map((it) => `  ${it.at} ${it.text}`),
				]
			: []),
		...besides(kind, own),
		`使っている台本: ${usedIn(kind, own).join(" ") || "無い"}`,
		...(kind === "props" && deedsOf(own).length
			? [`台本での使われ方（回数）: ${deedsOf(own).join("、")}`]
			: []),
		...(kind === "props" && shownOf(own).at
			? [
					`台本での置き場所（場面の数）: ${shownOf(own).at}`,
					`台本での寄り（回数）: ${shownOf(own).seen || "この物に寄る絵は無い"}`,
				]
			: []),
		`コードの中: ${saidIn(kind, own)
			.map((it) => `${it.path}:${it.line}`)
			.join(" ")}`,
		edition,
	];
}

const japaneseOf = (kind: (typeof kinds)[number], own: string) =>
	(kind === "spells" ? spellOf : kind === "props" ? propNameOf : nameOf)(own);

let all: ReturnType<typeof catalog> | undefined;
/** A work's own models can be described by file name. Keep its other files out of general searches. */
export const parts = (requested?: string) =>
	(all ??= catalog()).filter(({ name, source }) =>
		name.startsWith("works/")
			? name === requested &&
				[".ts", ".json"].some((end) => source === name + end)
			: !/^(examples|play|people|props|stages|spells)\//.test(name) &&
				!propOf(name),
	);

/** The things of our own that no script has yet: these are the ones with a note under the name of their file. */
export const unnamed = () =>
	parts()
		.map((it) => it.name)
		.filter((it) => /^things\/[^/]+$/.test(it));

/** Words are the same whether they are written as one or not, and in small letters or not. */
const plain = (text: string) => text.toLowerCase().replace(/[\s_-]+/g, "");
/** Whether all the words of a search are there. */
const search = (words: string) => {
	const all = words
		.split(/[\s　]+/)
		.map(plain)
		.filter(Boolean);
	return (text: string) => all.every((it) => plain(text).includes(it));
};
/** The lines of a note that tell what the model is, and not when it is of use, what else there is or what it is not for. */
export function ownLines(text: string) {
	const lines = text.split("```")[0]!.split("\n");
	const fields = lines.findIndex((it) => it.startsWith("- "));
	return [
		...lines.slice(0, fields),
		...lines.filter((it) => it.startsWith("- 別名:")),
	];
}
/** How far a model is from what was looked for. It is that: its name says so, or its heading ends so (what a thing is stands last in Japanese), or it is also called so. Or else its heading has the word, another name of it does, or only what it looks like. */
function farFrom(words: string, name: string, own: readonly string[]) {
	const [heading = "", ...rest] = own;
	const names = rest.findLast((it) => it.startsWith("- 別名:")) ?? "";
	const plan = planOf(name);
	const is = search(words);
	const same = (it: string) => plain(it) === plain(words);
	const near = [
		plan && same(japaneseOf(plan.kind, plan.own)),
		plain(heading.split("（")[0]!).endsWith(plain(words)),
		names.replace("- 別名:", "").split("、").some(same),
		is(heading),
		is(names),
	].indexOf(true);
	return near < 0 ? Number.POSITIVE_INFINITY : near;
}
/** What the code says of a model that is registered, in both languages, and of each that one may choose. */
export function saidOf(kind: (typeof kinds)[number], own: string) {
	const { means, values = {} } = known[kind][own]!;
	return {
		itself: `${own} ${japaneseOf(kind, own)} ${means}`,
		told: guidesOf(own)
			.map((it) => it.text)
			.join(" "),
		choices: Object.entries(values).flatMap(([value, it]) =>
			"of" in it
				? it.of.map((one) => ({ value, one, text: `${one} ${wordOf(one)}` }))
				: [],
		),
	};
}
/** Which of these words a search finds this note by, as what it is or when it is of use. */
export function wordsIn(name: string, words: readonly string[]) {
	const text = read(noteOf(name));
	const use = /^- 向く: .*/m.exec(text)?.[0] ?? "";
	const own = [...ownLines(text), use].join("\n");
	return words.map((it) => ({ word: it, found: search(it)(own) }));
}

/** How many letters have to be changed to come from one to the other. */
function apart(a: string, b: string) {
	let row = Array.from({ length: b.length + 1 }, (_, i) => i);
	for (const [i, x] of [...a].entries()) {
		const next = [i + 1];
		for (const [j, y] of [...b].entries())
			next.push(
				Math.min(row[j]! + Number(x !== y), row[j + 1]! + 1, next[j]! + 1),
			);
		row = next;
	}
	return row.at(-1)!;
}
/** Names that are nearly this one. */
export function like(name: string) {
	const own = name.split("/").at(-1)!;
	return kinds.flatMap((kind) =>
		Object.keys(known[kind])
			.filter((it) => apart(it, own) <= Math.max(1, Math.floor(own.length / 3)))
			.map((it) => `${kind}/${it}`),
	);
}

/**
 * What there is by these words, all of them. A note that has them only among what the model is not for, or beside what it
 * is like, is told of apart: whoever looks for a gondola is not to take the boat for one.
 */
export function foundBy(words: string): string[] {
	const all = foundByAll(words);
	const each = words.split(/[\s　]+/).filter(Boolean);
	if (all.length || each.length < 2) return all;
	return each.flatMap((it) => [
		`== 全部は当たらないので「${it}」だけで`,
		...foundByAll(it),
	]);
}
function foundByAll(words: string) {
	const is = search(words);
	const have = noted();
	const near: { far: number; line: string }[] = [];
	const scenes: string[] = [];
	const aside: string[] = [];
	for (const name of have) {
		const text = read(noteOf(name)).split("```")[0]!;
		const mine = ownLines(text);
		const line = (it: string) => `  ${name}: ${it.slice(0, 90)}`;
		const use = /^- 向く: .*/m.exec(text)?.[0] ?? "";
		const beside = text.split("\n").find(is);
		if (is(mine.join("\n")))
			near.push({
				far: farFrom(words, name, mine),
				line: line(mine.find(is) ?? mine[0]!),
			});
		else if (is([...mine, use].join("\n"))) scenes.push(line(use));
		else if (beside) aside.push(line(beside));
	}
	const own = near
		.toSorted((a, b) => (a.far === b.far ? 0 : a.far - b.far))
		.map((it) => it.line);
	const others: string[] = [];
	const described: string[] = [];
	const chosen: string[] = [];
	for (const kind of kinds)
		for (const it of Object.keys(known[kind])) {
			const name = `${kind}/${it}`;
			if (own.some((line) => line.startsWith(`  ${name}:`))) continue;
			const { itself, told, choices } = saidOf(kind, it);
			const note = have.includes(name) ? "（説明文あり）" : "";
			const line = `  ${name}${note}: ${itself.slice(it.length + 1, 140)}`;
			const one = choices.find((choice) => is(`${itself} ${choice.text}`));
			if (is(itself)) others.push(line);
			else if (is(`${itself} ${told}`)) described.push(line);
			else if (one)
				chosen.push(
					`  ${name}${note} の値 ${one.value} = ${one.one}: ${itself.slice(it.length + 1, 110)}`,
				);
		}
	const code = parts()
		.filter(
			(it) =>
				!have.includes(it.name) &&
				is([it.name, it.description, ...it.symbols].join(" ")),
		)
		.map((it) => {
			const symbols = it.symbols.filter(is).join(" ");
			return `  ${it.name}${symbols && ` の ${symbols}`}: ${it.description.slice(0, 120)}`;
		});
	// What a script has comes first, how shapes are reckoned last.
	const docs = [
		...new Set([
			"docs/play.md",
			"docs/things.md",
			...scan("docs/*.md").filter((it) => !it.endsWith("/algorithms.md")),
			"docs/algorithms.md",
		]),
	].flatMap((path) =>
		read(path)
			.split("\n")
			.flatMap((line, i) =>
				is(line) ? [`  ${path}:${i + 1}: ${line.trim().slice(0, 110)}`] : [],
			),
	);
	const part = (title: string, found: readonly string[], most = 25) =>
		found.length
			? [
					`${title}（${found.length}）:`,
					...found.slice(0, most),
					...(found.length > most
						? [`  ほか ${found.length - most}。言葉を長くすると絞れる`]
						: []),
				]
			: [];
	return [
		...part("説明文が、この物だと言っている", own),
		...part("説明文が、使う場面に挙げている", scenes),
		...part("台本から使える", others),
		...part("台本から使える物で、docs の説明にある", described, 15),
		...part("台本から使える物の、値の1つ", chosen, 12),
		...part("台本からは使えない部品と模型", code),
		...part("説明文が、ほかの物として挙げている", aside),
		...part("docs の中", docs, 12),
	];
}
