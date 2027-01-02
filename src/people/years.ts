/** The same person at another age or weight: what a registered look has fixed by hand is brought along. */
import { clamp } from "../algorithms/vector";
import type { Person } from "./asked";
import { type Origin, origins } from "./choices";

const faded = ["grey", "silver", "white"];

/** The colour that most have where they come from. */
function ownHair({ origin }: Person) {
	const names = Object.keys(origins) as Origin[];
	const main = names.reduce((a, b) =>
		(origin[b] ?? 0) > (origin[a] ?? 0) ? b : a,
	);
	return origins[main].hair[0]!;
}

/** Fat is put on at the waist: the bones stay as broad as they were, and the arms are not a strong man's. */
const flesh = { shoulderWidth: -0.7, armThickness: -0.6, chestDepth: -0.2 };
export function weighed(body: Person["body"], weight: number): Person["body"] {
	const more = Math.max(0, weight) - Math.max(0, body.weight ?? 0);
	const then: Person["body"] = { ...body, weight };
	if (more)
		for (const [name, by] of Object.entries(flesh))
			then[name] = (body[name] ?? 0) + by * more;
	return then;
}

export function aged(person: Person, age: number): Person {
	const { look, hair, face } = person;
	if (age === person.age) return person;
	if (age > person.age) {
		/** Of what the years bring from one age on: what they have, and its share of the rest. */
		const more = (from: number, over: number) => {
			const was = clamp((person.age - from) / over);
			const is = clamp((age - from) / over);
			const rest = was < 1 ? (1 - is) / (1 - was) : 1;
			return (own = 0) => 1 - (1 - own) * rest;
		};
		const [grey, lines] = [more(42, 33), more(42, 48)];
		return {
			...person,
			age,
			hair: { ...hair, grey: grey(hair.grey) },
			face: { ...face, sag: Math.max(face.sag ?? 0, lines()) },
			look: {
				...look,
				browGrey: grey(look.browGrey),
				nasolabial: lines(look.nasolabial),
				eyeBags: lines(look.eyeBags),
				foreheadLines: lines(look.foreheadLines),
			},
		};
	}
	/** How much of their own years is left: none at 28. */
	const left = clamp((age - 28) / Math.max(1, person.age - 28));
	const dark = faded.includes(look.hair) && age < Math.min(50, person.age - 4);
	return {
		...person,
		age,
		hair: {
			...hair,
			grey: dark ? clamp((age - 32) / 18) : hair.grey * left,
			recess: hair.recess * left,
			line: Math.min(hair.line, hair.line * left),
			bald: age < Math.min(35, person.age - 4) ? "none" : hair.bald,
		},
		face: { ...face, sag: Math.min(face.sag ?? 0, (face.sag ?? 0) * left) },
		look: {
			...look,
			hair: dark ? ownHair(person) : look.hair,
			browGrey: look.browGrey * left,
			nasolabial: look.nasolabial * left,
			eyeBags: look.eyeBags * left,
			browFurrow: look.browFurrow * left,
			foreheadLines: look.foreheadLines * left,
		},
	};
}
