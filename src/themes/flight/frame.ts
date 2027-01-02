import type { Program } from "../../parts/backdrop-gl";
import type { Atmosphere } from "../../parts/climate/atmosphere";
import type { SkyState } from "../../parts/sky/lamps";
import type { Vision } from "../../parts/vision/kinds";
import type { Vent } from "../../parts/volcano";
import type { FlightPose } from "./course";
import type { FlightCountry } from "./environment";
import type { MapPlace } from "./height-map";

import type { lampOf } from "./sun";
import type { View } from "./view";

/** What one picture of the flight is drawn from, worked out once at its start (./scene.ts). */
export type Frame = {
	land: FlightCountry;
	vision: Vision;
	pose: FlightPose;
	light: Atmosphere;
	seconds: number;
	/** One picture that stays: the stars do not twinkle. */
	still: boolean;
	/** Towards the lamp that lights the land. */
	sunDir: ReturnType<typeof lampOf>;
	heaven: SkyState;
	view: View;
	/** The land's own program. */
	ground: Program;
	map: MapPlace;
	/** The level of the water that shows the land upside down, if any does. */
	water: number | undefined;
	/** Origin of the nearest grove, in absolute metres. */
	grove: { x: number; z: number } | undefined;
	toGrove: number;
	/** The craters round the flight, the nearest first, counted from the corner of its tile; none in other countries. */
	vents: readonly Vent[];
};
