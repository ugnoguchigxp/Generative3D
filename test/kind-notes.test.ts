/** What is chosen by name in one algorithm is looked for by what people call it: every kind has a row of its own in a note (docs/catalog.md). */
import { expect, test } from "bun:test";
import { join } from "node:path";
import { cityValues } from "../src/algorithms/american-city";
import { controls as sites } from "../src/algorithms/americas-town";
import { atoll, lagoon, twins } from "../src/algorithms/archipelago";
import { bridgeNames } from "../src/algorithms/bridge";
import { carNames } from "../src/algorithms/car";
import { known as castles } from "../src/algorithms/castle";
import { escalator, lift, ramp, stairs } from "../src/algorithms/climbs";
import { duneKinds } from "../src/algorithms/dune";
import { edoValues, landmarks, wares } from "../src/algorithms/edo";
import { regions } from "../src/algorithms/european-town/regions";
import { layings } from "../src/algorithms/floors";
import { fountainValues } from "../src/algorithms/fountain";
import { tradeNames } from "../src/algorithms/frontier";
import { gearings } from "../src/algorithms/gear";
import { poleis } from "../src/algorithms/greek-town/districts";
import { layouts } from "../src/algorithms/grounds";
import { coats, horseValues, motion } from "../src/algorithms/horse";
import { styles as houses } from "../src/algorithms/house";
import { sites as indianSites } from "../src/algorithms/india";
import { houses as japaneseHouses } from "../src/algorithms/japanese-house/plan";
import { jettyStyles } from "../src/algorithms/jetty";
import { landmarkNames, valuesOf } from "../src/algorithms/landmark";
import { bridgeNames as crossings } from "../src/algorithms/manhattan";
import { profiles } from "../src/algorithms/medina/district";
import { mountainKinds } from "../src/algorithms/mountain";
import { houseStyles } from "../src/algorithms/norse-house";
import { districts } from "../src/algorithms/nyc";
import { houseNames } from "../src/algorithms/olympus/plan";
import { rockForms } from "../src/algorithms/rock";
import { rocketNames } from "../src/algorithms/rocket";
import { doors, shapes, windows } from "../src/algorithms/rooms";
import { names as bodies } from "../src/algorithms/solar/bodies";
import { station } from "../src/algorithms/station";
import { terrainKinds } from "../src/algorithms/terrain";
import { trainKinds } from "../src/algorithms/train/kinds";
import { parkValues } from "../src/algorithms/urban-park";
import { districts as venetian } from "../src/algorithms/venice";
import { kinds as gymKinds } from "../src/algorithms/gym";
import { kinds as stadiumKinds } from "../src/algorithms/stadium";
import { kinds as venueKinds } from "../src/algorithms/venue";
import { waterfallKinds } from "../src/algorithms/waterfall";
import * as made from "../src/algorithms/works";
import { boat } from "../src/things/boat";

/** What puts the parts of a work together, and is no part. */
const helpers = new Set(["works", "meshOf", "randomOf", "frameAt", "corner"]);
const all: Record<string, { kinds: readonly string[]; notes?: string[] }> = {
	"american-city": { kinds: cityValues.district.of },
	"americas-town": { kinds: Object.keys(sites) },
	archipelago: { kinds: Object.keys({ twins, atoll, lagoon }) },
	bridge: { kinds: bridgeNames },
	// (Those that a script cannot have are in a note of their own.)
	car: { kinds: carNames, notes: ["props/car", "algorithms/car/index"] },
	castle: { kinds: Object.keys(castles) },
	climbs: { kinds: [stairs, ramp, escalator, lift].map((it) => it.name) },
	dune: { kinds: Object.keys(duneKinds) },
	edo: {
		kinds: [
			...edoValues.district.of,
			...edoValues.focus.of,
			...Object.keys(landmarks),
			...Object.keys(wares),
		],
	},
	"european-town": { kinds: Object.keys(regions) },
	floors: { kinds: Object.keys(layings) },
	fountain: { kinds: fountainValues({ style: "tiered" }).style.of },
	frontier: { kinds: tradeNames },
	gear: {
		kinds: Object.keys(gearings),
		notes: ["props/gears", "algorithms/gear/index"],
	},
	"greek-town": { kinds: poleis },
	horse: { kinds: horseValues.breed.of, notes: ["props/horse"] },
	"horse, its coats and gaits": {
		kinds: [...coats, ...Object.keys(motion.gaits)],
		notes: ["algorithms/horse/index"],
	},
	grounds: { kinds: Object.keys(layouts) },
	house: { kinds: Object.keys(houses) },
	india: { kinds: Object.keys(indianSites) },
	"japanese-house": { kinds: Object.keys(japaneseHouses) },
	jetty: { kinds: Object.keys(jettyStyles) },
	landmark: {
		kinds: [
			...landmarkNames.filter((it) => it !== "japanese-castle"),
			...valuesOf("japanese-castle").style.of,
		],
	},
	manhattan: { kinds: crossings },
	medina: { kinds: Object.keys(profiles) },
	mountain: { kinds: Object.keys(mountainKinds) },
	"norse-house": { kinds: Object.keys(houseStyles) },
	nyc: { kinds: Object.keys(districts) },
	olympus: { kinds: houseNames },
	rock: { kinds: Object.keys(rockForms) },
	rocket: { kinds: rocketNames },
	rooms: {
		kinds: [...shapes, ...Object.keys(windows), ...Object.keys(doors)],
	},
	solar: { kinds: bodies },
	station: { kinds: [...station.size.of, ...station.laid.of] },
	terrain: { kinds: terrainKinds },
	train: { kinds: Object.keys(trainKinds), notes: ["props/train-model"] },
	"urban-park": { kinds: parkValues.layout.of },
	venice: { kinds: venetian },
	gym: { kinds: gymKinds },
	stadium: { kinds: stadiumKinds },
	venue: { kinds: venueKinds },
	waterfall: {
		kinds: Object.keys(waterfallKinds),
		notes: ["stages/waterfall"],
	},
	works: {
		kinds: [
			...Object.entries(made)
				.filter(([name, it]) => typeof it === "function" && !helpers.has(name))
				.map(([name]) => name),
			...made.stuffs,
		],
	},
	boat: {
		kinds: [
			...boat.values.kind.of.filter((it) => it !== "sail"),
			...boat.values.rig.of,
		],
		notes: ["props/boat"],
	},
};
/** `| \`dutch\`（初め） | its name | what else it is called | its look |`; one that is called like a prop stands without the marks (scripts/notes/faults.ts). */
const row =
	/^\| `?([\w-]+)`?[^|]*\| [^|]*[^\s|][^|]* \| [^|]*[^\s|][^|]* \| [^|]*[^\s|][^|]* \|$/gm;

test.each(Object.entries(all))(
	"every kind of %s has one row with what it is called",
	async (algorithm, { kinds, notes = [`algorithms/${algorithm}/index`] }) => {
		const texts = await Promise.all(
			notes.map((it) =>
				Bun.file(join(import.meta.dir, `../catalog/${it}.md`)).text(),
			),
		);
		const rows = texts.flatMap((it) => [...it.matchAll(row)].map((m) => m[1]!));
		expect(kinds.length).toBeGreaterThan(1);
		expect(rows.filter((it) => kinds.includes(it)).sort()).toEqual(
			[...kinds].sort(),
		);
	},
);
