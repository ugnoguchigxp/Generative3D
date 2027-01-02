/** What moves about the letters of a title, by the names that ../plan.ts has for them. */
import type { Moves } from "../kit";
import type { Moving } from "../plan";
import { balance } from "./balance";
import { bearings } from "./bearings";
import { bee } from "./bee";
import { beetles } from "./beetles";
import { bridges } from "./bridges";
import { cams } from "./cams";
import { cat } from "./cat";
import { cells } from "./cells";
import { curtain } from "./curtain";
import { dial } from "./dial";
import { doors } from "./doors";
import { drops } from "./drops";
import { folding } from "./folding";
import { gasbag } from "./gasbag";
import { glyphs } from "./glyphs";
import { hammer } from "./hammer";
import { hoof } from "./hoof";
import { hooked } from "./hooked";
import { leaf } from "./leaf";
import { leaning } from "./leaning";
import { level } from "./level";
import { marks } from "./marks";
import { mats } from "./mats";
import { needles } from "./needles";
import { noon } from "./noon";
import { olive } from "./olive";
import { paws } from "./paws";
import { pendulum } from "./pendulum";
import { rocket } from "./rocket";
import { serpent } from "./serpent";
import { spike } from "./spike";
import { swimmers } from "./swimmers";
import { tape } from "./tape";
import { turning } from "./turning";
import { years } from "./years";

export const moves: Readonly<Partial<Record<Moving, Moves>>> = {
	balance,
	bearings,
	bee,
	beetles,
	bridges,
	cams,
	cat,
	cells,
	curtain,
	dial,
	doors,
	drops,
	folding,
	gasbag,
	glyphs,
	hammer,
	hoof,
	hooked,
	leaf,
	leaning,
	level,
	marks,
	mats,
	needles,
	noon,
	olive,
	paws,
	pendulum,
	rocket,
	serpent,
	spike,
	swimmers,
	tape,
	turning,
	years,
};
