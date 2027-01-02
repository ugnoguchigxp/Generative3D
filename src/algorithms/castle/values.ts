/** What may be asked of a castle: the land it stands on, the ideas of the time it was built in, and who built it. */
import { wideKinds } from "../terrain/wide";
import type { Asked, Values } from "../values";

export const castleValues = {
	land: {
		means: "the land it stands on",
		usual: "hill",
		of: wideKinds,
	},
	age: {
		means:
			"whose ideas it follows: earth and timber (11th century), a strong tower (12th), walls within walls (13th), a palace (16th), a castle to be looked at (19th)",
		usual: "keep",
		of: ["timber", "keep", "concentric", "palace", "romantic"],
	},
	added: {
		means: "what later owners have added to it",
		usual: "none",
		of: ["none", "walls", "house", "both"],
	},
	region: {
		means: "whose stone, roofs and tops of towers it has",
		usual: "wales",
		of: ["wales", "loire", "castile", "bavaria", "baltic", "levant"],
	},
	rank: {
		means: "how great its lord is",
		usual: "great",
		of: ["small", "great", "royal"],
	},
	state: {
		means: "how it has come down to us",
		usual: "used",
		of: ["used", "old", "ruin"],
	},
	relief: {
		means: "how high the land rises, as a part of what is usual for it",
		usual: 1,
		least: 0.7,
		most: 1.3,
	},
	free: {
		means: "whether ideas and regions that never met may be put together",
		usual: "no",
		of: ["no", "yes"],
	},
} as const satisfies Values;
export type CastleValues = Asked<typeof castleValues>;
export type Land = CastleValues["land"];
export type Age = CastleValues["age"];
export type Region = CastleValues["region"];

/** Puts right what never was: what is changed is told. */
export function matched(v: CastleValues, told: string[]): CastleValues {
	const out = { ...v };
	const put = <K extends keyof CastleValues>(
		key: K,
		to: CastleValues[K],
		why: string,
	) => {
		told.push(`${key} is ${to}, not ${out[key]}: ${why}`);
		out[key] = to;
	};
	// (These two are not a matter of taste: there would be nothing to build.)
	if (out.age === "timber" && out.state === "ruin")
		put("state", "old", "timber leaves no walls to stand as a ruin");
	if ((out.age === "palace" || out.age === "romantic") && out.added !== "none")
		put("added", "none", "it is the last to have been built");
	if (out.free === "yes") return out;
	if (out.region === "levant" && out.age === "palace")
		put("region", "loire", "the crusaders had long left by then");
	if (out.region === "levant" && out.age === "romantic")
		put("region", "bavaria", "the crusaders had long left by then");
	if (
		out.region === "levant" &&
		(out.added === "house" || out.added === "both")
	)
		put(
			"added",
			out.added === "both" ? "walls" : "none",
			"no palace was built in the castles of the crusaders",
		);
	return out;
}

/** The same makers asked for what some that are known had. They are a measure for the makers, not a survey. */
export const known = {
	motte: {
		land: "hill",
		age: "timber",
		region: "wales",
		rank: "small",
		relief: 0.7,
	},
	gaillard: { land: "spur", age: "keep", region: "loire", rank: "great" },
	krak: {
		land: "hill",
		age: "concentric",
		region: "levant",
		rank: "royal",
		relief: 1.2,
	},
	beaumaris: {
		land: "flat",
		age: "concentric",
		region: "wales",
		rank: "royal",
	},
	segovia: {
		land: "crag",
		age: "keep",
		region: "castile",
		rank: "royal",
		added: "house",
	},
	chambord: { land: "flat", age: "palace", region: "loire", rank: "royal" },
	neuschwanstein: {
		land: "ridge",
		age: "romantic",
		region: "bavaria",
		rank: "great",
	},
	chillon: {
		land: "lake",
		age: "keep",
		region: "loire",
		rank: "small",
		added: "house",
	},
} as const satisfies Record<string, Partial<CastleValues>>;
export type KnownName = keyof typeof known;
/** Which seed shows best what each is known for. */
export const knownSeeds: Record<KnownName, number> = {
	motte: 2,
	gaillard: 3,
	krak: 2,
	beaumaris: 2,
	segovia: 7,
	chambord: 8,
	neuschwanstein: 5,
	chillon: 4,
};
