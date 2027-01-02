/** Draws the pictures that give their own light: ./plan.ts says what there are. */
import { mended, understood } from "../../algorithms/values";
import type { PropDrawn } from "../../player/drawn";
import { fivethousand, soundwaves } from "./counted";
import { cutbalance } from "./cutbalance";
import { foldstring, foldwall, shapescreen } from "./folded";
import { letterwall } from "./letters";
import { paddlegame } from "./paddle";
import { periodictable } from "./periodic-table";
import { type As, asksOf, type ScreenName } from "./plan";
import { movetree } from "./tree";
import { type Own, pictured, type Shown } from "./window";

const shows: {
	[N in ScreenName]: (own: Own, does: never) => Shown;
} = {
	cutbalance,
	fivethousand,
	foldstring,
	foldwall,
	letterwall,
	movetree,
	paddlegame,
	periodictable,
	shapescreen,
	soundwaves,
};
/** What is a part of far more. */
const goesOn: ReadonlySet<ScreenName> = new Set([
	"foldwall",
	"letterwall",
	"movetree",
]);
const drawnScreen =
	(name: ScreenName) =>
	(asked: Readonly<Record<string, unknown>> = {}): PropDrawn => {
		const values = asksOf[name];
		const said: Record<string, unknown> = understood(
			values,
			mended(values, asked),
		);
		return pictured(
			said.as as As,
			(own) => shows[name](own, (said.does ?? said.game) as never),
			goesOn.has(name),
		);
	};
export const screensDrawn = Object.fromEntries(
	(Object.keys(asksOf) as ScreenName[]).map((name) => [
		name,
		drawnScreen(name),
	]),
) as Record<ScreenName, ReturnType<typeof drawnScreen>>;
