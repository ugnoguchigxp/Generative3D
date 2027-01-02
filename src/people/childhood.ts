/** What goes for whoever has not grown up, whatever is asked for: they are dressed, and nothing of a grown face is on theirs. */
import type { Person } from "./asked";
import { childish, GROWN } from "./growth";
import { garments } from "./wear-kinds";

const named = (slot: "top" | "bottom", name: string) =>
	garments[slot].find((it) => it.name === name);
const clad = (wear: Person["wear"]): Person["wear"] => {
	const top =
		wear.top === "none" && !named("bottom", wear.bottom)?.alone
			? "tee"
			: wear.top;
	const bottom =
		wear.bottom === "none" && !named("top", top)?.dress
			? "straight"
			: wear.bottom === "shortSkirt"
				? "pleatedSkirt"
				: wear.bottom;
	return { ...wear, top, bottom };
};
export function asChild(person: Person): Person {
	const { age, look, hair, body } = person;
	if (age >= GROWN) return person;
	const most = 0.2 + 1.8 * (1 - childish(age));
	return {
		...person,
		body: {
			...body,
			...(body.muscle !== undefined && {
				muscle: Math.min(most, body.muscle),
			}),
		},
		wear: clad(person.wear),
		hair: { ...hair, grey: 0, recess: 0, bald: "none" },
		look: {
			...look,
			beard: "none",
			tattoo: "none",
			browGrey: 0,
			nasolabial: 0,
			eyeBags: 0,
			lowerLid: 0,
			browFurrow: 0,
			foreheadLines: 0,
			lipColour: Math.min(0.2, look.lipColour),
			shadow: 0,
			liner: 0,
		},
	};
}
