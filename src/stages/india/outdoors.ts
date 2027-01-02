import type { Site } from "../../algorithms/india";
import { indiaPlace } from "../../places/india";
import { Build } from "../../places/india/builder";
import { calcutta } from "../../places/india/calcutta";
import { gwalior } from "../../places/india/gwalior";
import { kerala } from "../../places/india/kerala";
import { goods } from "./goods";
import { ready } from "./plan";

export type OutdoorSite = Exclude<Site, "laboratory">;
export function createOutdoorStage(site: OutdoorSite, seed = 41) {
	const b = new Build(seed);
	const record = site === "gwalior" ? gwalior(b) : undefined;
	if (site === "calcutta") calcutta(b);
	if (site === "kerala") kerala(b);
	goods(b);
	return ready(site, indiaPlace(site, b, record));
}
