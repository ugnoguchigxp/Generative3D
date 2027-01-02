/** All that a script may name. When one of the versions has to go up is said in docs/play.md; test/versions.test.ts looks. */
import type { Registered } from "../../src/play";
import { joinedStages } from "../../src/play/own-stages";
import { bambooPath } from "../../src/stages/bamboo-path/plan";
import { cockpitStages } from "../../src/stages/rooms/cockpit-plan";
import { islandPlans } from "../../src/stages/archipelago/plan";
import { flightStages } from "../../src/stages/flight/plan";
import { gardenPond } from "../../src/stages/garden-pond/plan";
import { kitchen } from "../../src/stages/kitchen/plan";
import { mountainTrail } from "../../src/stages/mountain-trail/plan";
import { oldHouse } from "../../src/stages/old-house/plan";
import { riverBank } from "../../src/stages/river-bank/plan";
import { modelPlans } from "../../src/props/modelled/plans";
import { roomStages } from "../../src/stages/rooms/plan";
import { plainRoad, sandRoad } from "../../src/stages/sand-road/plan";
import { shipStages } from "../../src/stages/ship/plan";
import { stations } from "../../src/stages/station/plan";
import { steamStreet } from "../../src/stages/steam-street/plan";
import { stoneSquare } from "../../src/stages/stone-square/plan";
import { castlePlan } from "../../src/stages/japanese-castle/plan";
import { venicePlan } from "../../src/stages/venice/plan";
import { templeVeranda } from "../../src/stages/temple-veranda/plan";
import { waterfallBasin } from "../../src/stages/waterfall-basin/plan";
import { waterfallStages } from "../../src/stages/waterfalls/plan";
import { dughole } from "../../src/props/dughole/plan";
import { potwillow } from "../../src/props/modelled/planting/plan";
import { cutcar } from "../../src/props/modelled/cutcar/plan";
import { gogame } from "../../src/props/gogame/plan";
import { horse } from "../../src/props/horse/plan";
import { landing } from "../../src/props/landing/plan";
import { screens } from "../../src/props/screens/plan";
import { titlepiece } from "../../src/props/titlepiece/plan";
import { veil } from "../../src/props/veil/plan";
import { sounds, voices } from "../sound/shelf";
import { large, misasked } from "./asked";
import { onlookers, ranks } from "../../src/crowd/plan";
import { timesOf } from "../../src/spells/plans";
import { plans } from "./made";
import { spells } from "./spells";
import { squares } from "./squares";
import { exhibits } from "./exhibit-plans";
import { chatModelPlans } from "../../src/props/chat-models/plans";

export const registered: Registered = {
	stages: joinedStages(
		{
			"river-bank": riverBank,
			"old-house": oldHouse,
			"garden-pond": gardenPond,
			"temple-veranda": templeVeranda,
			"stone-square": stoneSquare,
			"japanese-castle": castlePlan,
			venice: venicePlan,
		},
		stations,
		shipStages,
		{
			"waterfall-basin": waterfallBasin,
			"mountain-trail": mountainTrail,
			"bamboo-path": bambooPath,
			"steam-street": steamStreet,
			"sand-road": sandRoad,
			"plain-road": plainRoad,
			kitchen,
		},
		roomStages,
		cockpitStages,
		flightStages,
		waterfallStages,
		islandPlans,
		squares,
	),
	// Keep the getters in plans: spreading the values here would build every prop.
	props: Object.defineProperties(
		{
			"giant-peach": {
				version: 2,
				means:
					"A peach so large that it takes both arms, and has room for a baby in it",
				can: ["pickUp", "putDown", "drift", "open"],
				slows: 0.7,
				room: () => ({ size: [0.4, 0.36, 0.36], in: [0.31, 0.14, 0.15] }),
			},
			baby: {
				version: 2,
				means: "A newborn, wrapped up, who sleeps",
				can: ["pickUp", "putDown"],
				slows: 0.85,
				room: () => ({ size: [0.302, 0.131, 0.145] }),
			},
			dughole,
			potwillow,
			cutcar,
			gogame,
			onlookers,
			ranks,
			horse,
			landing,
			...screens,
			titlepiece,
			veil,
			...exhibits,
			...chatModelPlans,
		},
		{
			...Object.getOwnPropertyDescriptors(plans),
			...Object.getOwnPropertyDescriptors(modelPlans),
		},
	),
	spells: Object.fromEntries(
		Object.entries(spells).map(([name, { version, make }]) => [
			name,
			{
				version,
				means: make.means,
				values: make.values,
				times: (far?: number) => timesOf(make, far),
				...(make.changes !== undefined && { changes: make.changes }),
			},
		]),
	),
	/** Who somebody is that is asked for, how they look, and how they move (./acting). */
	people: { version: 9, misasked, large },
	sounds,
	voices,
};
