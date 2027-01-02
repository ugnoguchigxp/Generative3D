/** Who makes what is seen, by the names in ./registered.ts. */
import type { Makers } from "../../src/player";
import { createBaby } from "../../src/props/baby";
import { createDughole } from "../../src/props/dughole";
import { createGiantPeach } from "../../src/props/giant-peach";
import { stationery, riverChopsticks } from "./stationery";
import { modelled } from "../../src/props/modelled";
import { createWillow } from "../../src/props/modelled/planting";
import { createCutcar } from "../../src/props/modelled/cutcar";
import { createGogame } from "../../src/props/gogame";
import { createHorseProp } from "../../src/props/horse";
import { createLanding } from "../../src/props/landing";
import { screensDrawn } from "../../src/props/screens";
import { createTitlepiece } from "../../src/props/titlepiece";
import { createVeil } from "../../src/props/veil";
import { islandStage } from "../../src/stages/archipelago";
import { islandNames } from "../../src/stages/archipelago/plan";
import { createBambooPath } from "../../src/stages/bamboo-path";
import { createCockpit } from "../../src/stages/rooms/cockpit";
import { createFlight } from "../../src/stages/flight";
import { createGardenPond } from "../../src/stages/garden-pond";
import { createGround } from "../../src/stages/grounds";
import { type PresetName, presets } from "../../src/stages/grounds/presets";
import { createKitchen } from "../../src/stages/kitchen";
import { createMountainTrail } from "../../src/stages/mountain-trail";
import { createOldHouse } from "../../src/stages/old-house";
import { createRiverBank } from "../../src/stages/river-bank";
import { createRoom } from "../../src/stages/rooms";
import { makeShip } from "../../src/stages/ship";
import { shipNames } from "../../src/stages/ship/plan";
import { createStation } from "../../src/stages/station";
import { stationStages } from "../../src/stages/station/plan";
import { createPlainRoad, createSandRoad } from "../../src/stages/sand-road";
import { createSteamStreet } from "../../src/stages/steam-street";
import { createStoneSquare } from "../../src/stages/stone-square";
import { createCastleStage } from "../../src/stages/japanese-castle";
import { createVeniceStage } from "../../src/stages/venice";
import { createTempleVeranda } from "../../src/stages/temple-veranda";
import { createWaterfallBasin } from "../../src/stages/waterfall-basin";
import { createWaterfallStage } from "../../src/stages/waterfalls";
import { createActors } from "../../src/acting";
import { tierseats } from "../../src/crowd/seats";
import { chessrows } from "../../src/crowd/chess";
import { soldiers } from "../../src/crowd/ranks";
import { stoa } from "../../src/crowd/stoa";
import { standing } from "../../src/crowd/onlookers";
import type { Model } from "../../src/people";
import { made } from "./made";
import { spells } from "./spells";
import { exhibitMakers } from "./exhibits";
import { chatModelMakers } from "../../src/props/chat-models";

export const createMakers = (
	model: Model,
): Makers & ReturnType<typeof createActors> => ({
	stages: {
		"river-bank": createRiverBank,
		"old-house": createOldHouse,
		"garden-pond": createGardenPond,
		"temple-veranda": createTempleVeranda,
		"stone-square": createStoneSquare,
		"japanese-castle": createCastleStage,
		venice: createVeniceStage,
		...Object.fromEntries(
			stationStages.map((name) => [name, createStation(name)]),
		),
		"waterfall-basin": createWaterfallBasin,
		"mountain-trail": createMountainTrail,
		"bamboo-path": createBambooPath,
		"steam-street": createSteamStreet,
		"sand-road": createSandRoad,
		"plain-road": createPlainRoad,
		kitchen: createKitchen,
		room: createRoom,
		cockpit: createCockpit,
		...Object.fromEntries(shipNames.map((name) => [name, makeShip(name)])),
		flight: createFlight,
		waterfall: createWaterfallStage,
		...Object.fromEntries(islandNames.map((name) => [name, islandStage(name)])),
		...Object.fromEntries(
			Object.keys(presets).map((name) => [
				name,
				createGround(name as PresetName),
			]),
		),
	},
	props: {
		"giant-peach": createGiantPeach,
		baby: createBaby,
		dughole: createDughole,
		horse: createHorseProp,
		potwillow: createWillow,
		cutcar: createCutcar,
		gogame: createGogame,
		landing: createLanding,
		...screensDrawn,
		titlepiece: createTitlepiece,
		veil: createVeil,
		...Object.fromEntries(
			Object.entries(made).map(([name, { make }]) => [
				name,
				stationery(name, make),
			]),
		),
		...modelled,
		...exhibitMakers,
		...chatModelMakers,
		chopsticks: riverChopsticks,
		tierseats: tierseats(model),
		chessrows: chessrows(model),
		onlookers: standing(model),
		stoa: stoa(model),
		ranks: soldiers(model),
	},
	spells: Object.fromEntries(
		Object.entries(spells).map(([name, { make }]) => [name, make]),
	),
	...createActors(model),
});
