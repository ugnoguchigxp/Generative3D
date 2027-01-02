/** The common theater template, and the Studio editor preview made from it. */
import { join } from "node:path";
import { check, type Work } from "../../src/play";
import type { Track } from "../../src/player";
import { heldFiles } from "../../src/parts/household/held-files";
import { setFiles } from "../../src/parts/household/set-files";
import { frontierFiles } from "../../src/parts/frontier/load";
import { kitchenFiles } from "../../src/parts/household/kitchen-files";
import { filesOf, householdPieces, stockPieces } from "../../src/props/pieces";
import { fileNames } from "../../src/props/modelled/load";
import {
	filesFor,
	type ModelName,
	models,
} from "../../src/props/modelled/plans";
import { fileNames as inKitchen } from "../../src/stages/kitchen/layout";
import type { WordedValues } from "../../src/algorithms/values";
import { stations, type StationStage } from "../../src/stages/station/plan";
import { asks as onTitles } from "../../src/props/titlepiece/plan";
import { fileIn } from "../../src/props/made";
import { made } from "./made";
import { stockFor } from "./stock";
import { type PartName, parts, partsOf } from "./parts";
import { registered } from "./registered";
import { begins, keeper, programOf } from "./program";
import { carried } from "./worker";
import { exhibitFiles } from "./exhibit-plans";

/** What the one page of all episodes (./page.html) has a place for. */
type Inside = {
	title: string;
	/** Of the application that it is opened from; without it, its place stays, for one to put it there. */
	header?: string;
	/** Elements with what the code reads. */
	data?: string;
	/** A script to be run before the code, and the code. */
	worker: string;
	code: string;
};
/** The page of an episode. Whatever plays, it is the same one: ./controls.ts has its buttons. */
export async function framed(
	root: string,
	{ title, header = "<!--header-->", data = "", ...run }: Inside,
): Promise<string> {
	const text = await Bun.file(join(root, "scripts/play/page.html")).text();
	const script = (code: string) => code.replaceAll(/<\/script/gi, "<\\/script");
	const all: Record<string, string> = {
		"<!--title-->": Bun.escapeHTML(title),
		"<!--header-->": header,
		"<!--data-->": data,
		"/*worker*/": script(run.worker),
		"/*code*/": script(run.code),
	};
	// (All at once: what is put in may have such a sign in it itself.)
	return text.replace(/<!--\w+-->|\/\*\w+\*\//g, (sign) => all[sign] ?? sign);
}

/** An element with what has to be said of the people, for a page that has the data with it that they are made of. */
export const licenceOf = async (root: string) =>
	`<script type="text/plain" id="licence">The people here are made with data of Google's GNM (https://github.com/google/gnm), changed: fewer corners,
rounded numbers, each eye moved as one with its lids, middling faces taken out of its generator. Its licence:

${await Bun.file(join(root, "src/people/assets/GNM-LICENSE.txt")).text()}</script>`;

/** What is known of people, as a page that is one file has it with it. */
const peopleIn = new Map<string, Promise<string>>();
async function peopleFor(root: string) {
	const [licence, model] = await Promise.all([
		licenceOf(root),
		Bun.file(join(root, "src/people/assets/people.bin")).bytes(),
	]);
	return `${licence}
	<script type="application/octet-stream" id="model">${Buffer.from(Bun.gzipSync(model, { level: 9 })).toString("base64")}</script>`;
}

/** The parts that a work is played with: one with faults has them all, for its page says what there is to choose from. */
export const partsFor = (work: unknown): PartName[] =>
	check(work, registered).faults.length
		? (Object.keys(parts) as PartName[])
		: partsOf(work);
async function codeFor(root: string, work: unknown) {
	const { scripts, page, sources } = await programOf(root);
	return {
		code: page(partsFor(work))
			.map((name) => scripts.get(name)!)
			.join("\n"),
		sources,
	};
}

/** What draws the cart is a model of its own (../../src/props/goats). */
const drawing = ["goats"];
/** All the models that a page may have with it. */
const names: readonly string[] = [
	...fileNames,
	...Object.keys({
		...kitchenFiles,
		...heldFiles,
		...setFiles,
		...householdPieces,
		...stockPieces,
		...frontierFiles,
	}),
	...drawing,
];

/** The models that a work is drawn with. (One with faults has a page as well, which lists them: it may be anything.) */
const each = (all: unknown) =>
	(Array.isArray(all) ? all : []).map(
		(it: unknown) => Object(it) as Record<string, unknown>,
	);
/** Its things, and those that it puts into its stages. */
export const thingsIn = (work: unknown) => {
	const { props, stages } = Object(work) as Record<string, unknown>;
	return [
		...each(props),
		...each(Object.values(Object(stages) as object)).flatMap(({ set }) =>
			each((Object(set) as Record<string, unknown>).things),
		),
	];
};
function modelsIn(work: unknown): string[] {
	const { scenes, stages } = Object(work) as Record<string, unknown>;
	const isFrontier = (stage: unknown) => stage === "frontier-street";
	return [
		...thingsIn(work).flatMap(({ prop, values }) => {
			if (typeof prop !== "string" || stockFor(prop, Object(values))) return [];
			if (Object.hasOwn(models, prop))
				return [
					...filesFor(
						prop as ModelName,
						Object(values) as Record<string, unknown>,
					),
					...(prop === "goatcart" ? drawing : []),
				];
			const own = Object.hasOwn(made, prop) && made[prop]!.make;
			if (!own) return [];
			const file = fileIn(own, Object(values));
			const pieces = own.pieces?.(Object(values)) ?? [];
			return [...(file ? [file] : []), ...filesOf(pieces)];
		}),
		...(each(scenes).some(({ stage }) => stage === "kitchen") ? inKitchen : []),
		...(each(scenes).some(({ stage }) => isFrontier(stage)) ||
		each(Object.values(Object(stages) as object)).some(({ like }) =>
			isFrontier(like),
		)
			? Object.keys(frontierFiles)
			: []),
	];
}

/** Only embed the library models used by this work in the single-file player. */
function stockIn(work: unknown) {
	const stock = new Set<string>();
	for (const { prop, values } of thingsIn(work)) {
		const asked = Object(values);
		const file = stockFor(prop, asked);
		if (file) stock.add(file);
		for (const name of exhibitFiles(prop, asked)) stock.add(name);
	}
	return [...stock];
}

/** All that is written on its things and on the signs of its stages, one after the other. */
export function wordsIn(work: unknown) {
	const { stages } = Object(work) as Record<string, unknown>;
	const among = (of: WordedValues = {}, values: unknown) =>
		Object.entries(Object(values) as Record<string, unknown>)
			.filter(([name]) => Object.hasOwn(of, name) && "longest" in of[name]!)
			.map(([, given]) => String(given));
	return [
		...thingsIn(work).flatMap(({ prop, values }) =>
			prop === "titlepiece"
				? [onTitles.title.usual, ...among(onTitles, values)]
				: typeof prop === "string" && Object.hasOwn(made, prop)
					? among(made[prop]!.make.values, values)
					: [],
		),
		...each(Object.values(Object(stages) as object)).flatMap(
			({ like, values }) =>
				typeof like === "string" && Object.hasOwn(stations, like)
					? among(stations[like as StationStage].values, values)
					: [],
		),
	].join("");
}

function people(root: string) {
	let data = peopleIn.get(root);
	if (!data) {
		data = peopleFor(root);
		peopleIn.set(root, data);
		// (What failed once may not fail again.)
		data.catch(() => peopleIn.delete(root));
	}
	return data;
}

export async function workersFor(
	root: string,
	work: Work,
	keep?: (base64: string) => Promise<string>,
) {
	const { code, sources } = await codeFor(root, work);
	const used = modelsIn(work);
	const without = names
		.filter((name) => !used.includes(name))
		.map((name) => `${name}.glb`);
	// (A town may have a model of the same name as a prop: which is meant is told by whose code is in the page.)
	return carried(
		root,
		code,
		without,
		wordsIn(work),
		sources,
		stockIn(work),
		keep,
	);
}

/**
 * `root` is the repository. `header` is the hosting application's HTML, when opened from an application.
 */
export async function pageOf(
	work: Work,
	root: string,
	track?: Track,
	header = "",
): Promise<string> {
	const [{ code }, data, worker] = await Promise.all([
		codeFor(root, work),
		people(root),
		workersFor(root, work),
	]);
	const written = (id: string, it: unknown) =>
		`<script type="application/json" id="${id}">${JSON.stringify(it).replaceAll("<", "\\u003c")}</script>`;
	return framed(root, {
		title: String(Object(work).title || "シアター"),
		header,
		data: [written("work", work), written("track", track ?? null), data].join(
			"\n\t",
		),
		worker: [worker, keeper, code].join("\n"),
		code: begins.page,
	});
}
