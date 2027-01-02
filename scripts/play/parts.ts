/**
 * What the program of the theater has apart: nobody loads any of it but for a work that names it. One row is one part:
 * the files that it is made of, and the words by which a work asks for it. All the rest is in the program of every work.
 *
 * The sources know nothing of this. They import each other as ever, and so do tests and scripts; only as the program is
 * made (./program.ts) is an import by one of `hubs` of a file of a part cut, and looked for among what was loaded.
 */
import { kits } from "../../src/people/kits";
import { worlds } from "../../src/people/costumes";
import { hanHats } from "../../src/people/worlds/han-hats";
import { asgardHats } from "../../src/people/worlds/asgard-hats";
import { japanHats } from "../../src/people/worlds/japan-hats";
import { greekHats } from "../../src/people/worlds/greek-hats";
import { greekHelmets } from "../../src/people/worlds/greek-helmets";
import { campHats, edoHair } from "../../src/people/worlds/jidaigeki-hair";
import { courtHats } from "../../src/people/worlds/baroque-hats";
import { courtHair } from "../../src/people/worlds/baroque-hair";
import {
	painterCurls,
	painterHats,
} from "../../src/people/worlds/impressionism-hair";
import {
	renaissanceCuts,
	renaissanceHats,
	renaissancePuffs,
} from "../../src/people/worlds/renaissance-hair";
import { BALL_MOVES } from "../../src/play/ballgames";
import { chatModelPlans } from "../../src/props/chat-models/plans";
import { asking } from "../../src/props/modelled/asking";
import { blankPlace } from "../../src/props/modelled/blank-place";
import { blasts } from "../../src/props/modelled/blasts";
import { darwin } from "../../src/props/modelled/darwin";
import { darwinSeeds } from "../../src/props/modelled/darwin-seeds";
import { faraday } from "../../src/props/modelled/faraday";
import { fluffline } from "../../src/props/modelled/fluffline";
import { hisashige } from "../../src/props/modelled/hisashige";
import { kaitai } from "../../src/props/modelled/kaitai";
import { karakuri } from "../../src/props/modelled/karakuri";
import { mendeleev } from "../../src/props/modelled/mendeleev";
import { modelPlans } from "../../src/props/modelled/plans";
import { road } from "../../src/props/modelled/road";
import { turing } from "../../src/props/modelled/turing";
import { whichLight } from "../../src/props/modelled/which-light";
import { screens } from "../../src/props/screens/plan";
import { islandPlans } from "../../src/stages/archipelago/plan";
import { flightStages } from "../../src/stages/flight/plan";
import { grounds } from "../../src/stages/grounds/presets";
import { cockpitStages } from "../../src/stages/rooms/cockpit-plan";
import { roomStages } from "../../src/stages/rooms/plan";
import { shipStages } from "../../src/stages/ship/plan";
import { stations } from "../../src/stages/station/plan";
import { waterfallStages } from "../../src/stages/waterfalls/plan";
import { exhibits } from "./exhibit-plans";
import { spells } from "./spells";

export type Part = {
	/** From the folder of the repository. */
	files: readonly string[];
	/** Whatever text in a work is one of these asks for it; so does one that goes on after a dot, as `western.sheriff`. */
	words: readonly string[];
	/** Other parts that it does not do without. */
	needs?: readonly string[];
	/** How it is where nobody asked for it: unless told otherwise, a name of it is not registered then. */
	away?: "fails" | "world";
};

/** A stage that a folder has, drawn by its index.ts; `plan` is what scripts are checked by. */
const stage = (
	folder: string,
	words: readonly string[] = [folder],
	{ draw = "index", plan = "plan" } = {},
): Part => ({
	files: [draw, plan].map((name) => `src/stages/${folder}/${name}.ts`),
	words,
});
const own = Object.keys;
const world = (file: string): Part => {
	const path = `src/people/worlds/${file}.ts`;
	const name = file.replace(/-(\w)/g, (_, letter: string) =>
		letter.toUpperCase(),
	);
	const { garments = {} } = worlds.find((it) => it.name === name)!;
	return {
		files: [path],
		// (Whoever wears what is worn in one world only belongs there.)
		words: [
			name,
			...Object.values(garments).flatMap((all) => all.map((it) => it.name)),
		],
		away: "world",
	};
};
/** What is worn in them is asked for by name alone: whoever is asked for without a costume is of today. */
const clothes = {
	work: world("work"),
	occasion: world("occasion"),
	"old-japan": world("old-japan"),
	taisho: world("taisho"),
	ancient: world("ancient"),
	medieval: world("medieval"),
	gaslight: world("gaslight"),
	midcentury: world("midcentury"),
	lands: world("lands"),
	future: world("future"),
	norse: world("norse"),
	western: world("western"),
	sport: world("sport"),
};

/** People who are many have on what their time wore, whatever that is. */
const crowd = (file: string, word: string): Part => ({
	files: [`src/crowd/${file}.ts`],
	words: [word],
	needs: own(clothes),
});
const prop = (
	folder: string,
	words: readonly string[] = [folder.split("/").at(-1)!],
): Part => ({ files: [`src/props/${folder}/index.ts`], words });
/** The things of one tale, modelled for it: how they are held and what they do is much, and nobody else has use for it. */
const tale = (file: string, models: object): Part => ({
	files: [`src/props/modelled/${file}.ts`],
	words: own(models),
});
const tales = {
	asking: tale("asking", asking),
	blasts: tale("blasts", blasts),
	"blank-place": tale("blank-place", blankPlace),
	darwin: tale("darwin", darwin),
	"darwin-seeds": tale("darwin-seeds", darwinSeeds),
	faraday: tale("faraday", faraday),
	fluffline: tale("fluffline", fluffline),
	hisashige: tale("hisashige", hisashige),
	kaitai: tale("kaitai", kaitai),
	karakuri: tale("karakuri", karakuri),
	mendeleev: tale("mendeleev", mendeleev),
	road: tale("road", road),
	turing: tale("turing", turing),
	"which-light": tale("which-light", whichLight),
};

export const parts = {
	...clothes,
	asgard: {
		...world("asgard"),
		// Norse cuts and shoes, and the eye patch shared with Xiahou Dun.
		needs: ["norse", "asgard-attire", "han-attire"],
	},
	"asgard-attire": {
		files: [
			"src/people/worlds/asgard-hats.ts",
			"src/people/worlds/asgard-trim.ts",
		],
		words: own(asgardHats),
	},
	jidaigeki: {
		...world("jidaigeki"),
		needs: ["old-japan", "japan-periods", "jidaigeki-attire"],
	},
	"jidaigeki-attire": {
		files: [
			"src/people/worlds/jidaigeki-hair.ts",
			"src/people/worlds/jidaigeki-trim.ts",
 "src/people/worlds/sengoku-attach.ts",
		],
		words: [...own(campHats), ...own(edoHair)],
	},
	"japan-periods": {
		...world("japan-periods"),
		// The armour also uses the shared bracers and skirt panels.
		needs: ["japan-attire", "han-attire"],
	},
	"japan-attire": {
		files: [
			"src/people/worlds/japan-hats.ts",
			"src/people/worlds/japan-trim.ts",
		],
		words: own(japanHats),
	},
	"greek-myth": {
		...world("greek-myth"),
		needs: ["ancient", "greek-attire", "baroque-attire", "han-attire"],
	},
	"greek-attire": {
		files: [
			"src/people/worlds/greek-hats.ts",
			"src/people/worlds/greek-helmets.ts",
			"src/people/worlds/greek-trim.ts",
			"src/people/worlds/greek-embroidery.ts",
		],
		words: [...own(greekHats), ...own(greekHelmets)],
	},
	impressionism: {
		...world("impressionism"),
		needs: ["impressionism-attire", "han-attire"],
	},
	"impressionism-attire": {
		files: [
			"src/people/worlds/impressionism-hair.ts",
			"src/people/worlds/impressionism-trim.ts",
		],
		words: [...own(painterHats), ...own(painterCurls), "violets"],
	},
	baroque: {
		...world("baroque"),
		needs: ["baroque-attire"],
	},
	"baroque-attire": {
		files: [
			"src/people/worlds/baroque-hair.ts",
			"src/people/worlds/baroque-hats.ts",
			"src/people/worlds/baroque-trim.ts",
		],
		words: [...own(courtHats), ...own(courtHair)],
	},
	renaissance: {
		...world("renaissance"),
		// Leonardo wears the long beard also used for Guan Yu.
		needs: ["renaissance-attire", "han-attire"],
	},
	"renaissance-attire": {
		files: [
			"src/people/worlds/renaissance-hair.ts",
			"src/people/worlds/renaissance-trim.ts",
		],
		words: [
			...own(renaissanceHats),
			...own(renaissanceCuts),
			...own(renaissancePuffs),
		],
	},
	// The Qin soldiers in ranks have their own equipment. Only the named actors use these.
	"three-kingdoms": {
		...world("three-kingdoms"),
		needs: ["han-attire"],
	},
	"han-attire": {
		files: [
			"src/people/worlds/han-hats.ts",
			"src/people/worlds/han-finishes.ts",
			"src/people/worlds/han-patch.ts",
		],
		words: [...own(hanHats), "flowingBeard", "tigerBeard", "eyePatch"],
	},
	teams: {
		files: ["src/people/kits.ts"],
		words: kits.map(({ name }) => name),
		needs: ["sport"],
		away: "fails",
	},
	ballgames: {
		files: ["src/acting/ballgames.ts"],
		words: own(BALL_MOVES),
		away: "fails",
	},
	"river-bank": stage("river-bank"),
	"old-house": stage("old-house"),
	"garden-pond": stage("garden-pond"),
	"temple-veranda": stage("temple-veranda"),
	"stone-square": stage("stone-square"),
	"japanese-castle": stage("japanese-castle"),
	venice: stage("venice"),
	station: stage("station", own(stations)),
	"waterfall-basin": stage("waterfall-basin"),
	"mountain-trail": stage("mountain-trail"),
	"bamboo-path": stage("bamboo-path"),
	"steam-street": stage("steam-street"),
	"sand-road": stage("sand-road", ["sand-road", "plain-road"]),
	kitchen: stage("kitchen"),
	room: stage("rooms", own(roomStages)),
	cockpit: stage("rooms", own(cockpitStages), {
		draw: "cockpit",
		plan: "cockpit-plan",
	}),
	ship: stage("ship", own(shipStages)),
	flight: stage("flight", own(flightStages)),
	waterfall: stage("waterfalls", own(waterfallStages)),
	archipelago: stage("archipelago", own(islandPlans)),
	grounds: {
		files: [
			"src/stages/grounds/index.ts",
			"src/stages/grounds/presets.ts",
			"scripts/play/squares.ts",
		],
		words: own(grounds),
	},

	// Many people at once.
	ranks: crowd("ranks", "ranks"),
	onlookers: crowd("onlookers", "onlookers"),
	seats: crowd("seats", "tierseats"),
	chess: crowd("chess", "chessrows"),
	stoa: crowd("stoa", "stoa"),

	// Things, by who draws them; of some, what scripts are checked by is apart as well.
	modelled: {
		files: ["src/props/modelled/index.ts"],
		words: [...own(modelPlans), "cutcar", "potwillow"],
	},
	cutcar: prop("modelled/cutcar"),
	potwillow: prop("modelled/planting", ["potwillow"]),
	...tales,
	landing: prop("landing"),
	horse: {
		files: ["src/props/horse/index.ts", "src/props/horse/plan.ts"],
		words: ["horse"],
	},
	boat: { files: ["src/things/boat.ts"], words: ["boat"] },
	screens: prop("screens", own(screens)),
	titlepiece: prop("titlepiece"),
	"chat-models": prop("chat-models", own(chatModelPlans)),
	exhibits: {
		files: ["scripts/play/exhibits.ts", "scripts/play/exhibit-plans.ts"],
		words: own(exhibits),
	},
	wordmark: { files: ["src/things/wordmark.ts"], words: ["wordmark"] },
	logo: { files: ["src/things/logo.ts"], words: ["logo"] },
	spells: { files: ["scripts/play/spells.ts"], words: own(spells) },
} satisfies Record<string, Part>;
export type PartName = keyof typeof parts;

/** Whose imports of a part's files are cut. These list what there is, or do something for whoever asks for it. */
export const hubs: readonly string[] = [
	"scripts/play/makers.ts",
	"scripts/play/registered.ts",
	"scripts/play/made.ts",
	"scripts/play/japanese.ts",
	"src/props/modelled/plans.ts",
	"src/people/costumes.ts",
	"src/people/hat-shapes.ts",
	"src/people/hair-cuts.ts",
	"src/people/hair-curls.ts",
	"src/people/hair-tied.ts",
	"src/people/hair-beard.ts",
	"src/people/extras-face.ts",
	"src/people/wear-details.ts",
	"src/people/wear-blocks.ts",
	"src/people/asked.ts",
	"src/people/understood.ts",
	"src/acting/act.ts",
	"src/acting/gestures.ts",
	"src/acting/ballgame-things.ts",
];

/** What people have on and how they play ball: a film has these in a program of its own, beside what it draws itself. */
export const withCrowds = [
	...own(clothes),
	"teams",
	"ballgames",
] as readonly PartName[];
export const ofPeople: readonly PartName[] = [
	...withCrowds,
	"asgard",
	"asgard-attire",
	"jidaigeki",
	"jidaigeki-attire",
	"japan-periods",
	"japan-attire",
	"greek-myth",
	"greek-attire",
	"impressionism",
	"impressionism-attire",
	"baroque",
	"baroque-attire",
	"renaissance",
	"renaissance-attire",
	"three-kingdoms",
	"han-attire",
];
/** The same as `partsOf` for a source of a film: whatever it has in quotes may be a name. */
export function peopleIn(source: string): PartName[] {
	const words = new Set<string>();
	// (A name before a colon is what something is called there, and not said of anybody.)
	for (const [, word] of source.matchAll(
		/["'`]([\w-]+)(?=[."'`])(?!["'`]\s*:)/g,
	))
		words.add(word!);
	return withNeeds(
		ofPeople.filter((name) => parts[name].words.some((it) => words.has(it))),
	);
}

/** All that is written in a work, as names of things and as what is said of them. */
function wordsOf(it: unknown, into = new Set<string>()) {
	if (typeof it === "string") {
		into.add(it);
		into.add(it.split(".", 1)[0]!);
	} else if (it && typeof it === "object")
		for (const part of Object.values(it)) wordsOf(part, into);
	return into;
}
/** The parts that a work is played with. One word too many costs room, and nothing else. */
export function partsOf(work: unknown): PartName[] {
	const words = wordsOf(work);
	return withNeeds(
		(own(parts) as PartName[]).filter((name) =>
			parts[name].words.some((word) => words.has(word)),
		),
	);
}
function withNeeds(names: readonly PartName[]) {
	const all = new Set<PartName>();
	const add = (name: PartName) => {
		if (all.has(name)) return;
		all.add(name);
		const { needs = [] }: Part = parts[name];
		for (const other of needs) add(other as PartName);
	};
	for (const name of names) add(name);
	return [...all];
}
