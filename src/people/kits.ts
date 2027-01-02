/**
 * Teams as rows of colours: a row names one of the roles of ./worlds/sport.ts for how the clothes are cut, and says
 * what is told from its like. Whoever wants a team of their own writes the same values under `wear` and `hair`.
 */
import type { Asked } from "./asked";
import type { Hairdo } from "./hair";
import type { Outfit } from "./outfit";
import { nines } from "./kits-baseball";
import { nations } from "./kits-nations";

export interface Kit {
	name: string;
	label: string;
	/** The costume it is cut as. */
	costume: string;
	wear: Partial<Outfit>;
	hair?: Partial<Hairdo>;
}
/** The four colours that a football team has: shirt, what goes with it, shorts, stockings. */
export type Four = [
	shirt: string,
	second: string,
	shorts: string,
	socks: string,
];
export const kits: Kit[] = [...nations, ...nines];

/** Who wears other things than the team: these take its colours, and nothing of its cut. */
const apart: Record<string, (wear: Partial<Outfit>) => Partial<Kit>> = {
	"sport.catcher": (wear) => ({
		// Before, the protector hides the number.
		wear: { ...wear, overColour: wear.blocksColour, numberFront: "none" },
		hair: {},
	}),
	"sport.keeper": ({ topColour }) => ({ wear: { blocksColour: topColour } }),
};

/** Somebody in the clothes of a team: whatever is asked for by name goes before what the row says. */
export function kitted(asked: Asked): Asked {
	const { kit, ...rest } = asked;
	const team = kits.find(({ name }) => name === kit);
	if (!team) return asked;
	const costume = rest.costume ?? team.costume;
	const row = apart[costume]?.(team.wear) ?? team;
	return {
		...rest,
		costume,
		wear: { ...row.wear, ...rest.wear },
		hair: { ...row.hair, ...rest.hair },
	};
}
