/**
 * Things of a household that lie in files (../parts/household), as people on a stage have to do with them: how large they
 * are and how a hand has them. Numbers alone; ./made-drawn.ts has the files fetched and draws them.
 */
import { block, meshOf, solid } from "../algorithms/solid";
import type { V } from "../algorithms/vector";
import type { heldFiles } from "../parts/household/held-files";
import type { StuffName } from "../parts/household/kinds";
import type { setFiles } from "../parts/household/set-files";
import { alike, type Made, thing } from "../things/kit/thing";
import { onStage, type Staged } from "./made";

export type HouseholdFile = keyof typeof heldFiles | keyof typeof setFiles;
/** What one hand has shows its front to its owner. These have a face, which is to look at those who watch: they are drawn half round. */
export const facing: ReadonlySet<HouseholdFile> = new Set<HouseholdFile>([
	"C06_rabbit",
	"B13_alarm_clock",
]);

/** So far from its middle and so high is the palm. */
type Palm = readonly [x: number, y: number];
/**
 * How it is held: one hand closes round it from the side (`round`), or it lies flat and one hand has it by its face
 * (`flat`), as far along and so high as is said; or it hangs from the hand by a handle; or both hands have it at its ends.
 * What is no box says where its sides are.
 */
export type HeldBy =
	| "round"
	| "both"
	| { round: Palm }
	| { both: Palm }
	| { hangs: number; before: number; about: number }
	| { flat: Palm; along?: V; about?: number };

function gripsOf([wide, high]: V, held: HeldBy): NonNullable<Made["grips"]> {
	if (held === "round")
		return gripsOf([wide, high, 0], { round: [wide / 2, high / 2] });
	if (held === "both")
		return gripsOf([wide, high, 0], { both: [wide / 2, high / 2] });
	if ("both" in held)
		return { both: alike({ palm: [...held.both, 0], into: [-1, 0, 0] }) };
	if ("round" in held) {
		const palm = [...held.round, 0] as const;
		return { one: { palm, into: [-1, 0, 0], about: 2 * palm[0] } };
	}
	if ("hangs" in held) {
		const { hangs, before, about } = held;
		// (The arm hangs, so the fingers point down, and the bag hangs on under them.)
		const palm = [0, hangs, before] as const;
		const along = [0, -1, 0] as const;
		return { one: { palm, into: [0, 0, -1], along, about, hangs: true } };
	}
	const { flat, along, about = flat[1] } = held;
	const palm = [...flat, 0] as const;
	return { one: { palm, into: [0, -1, 0], about, ...(along && { along }) } };
}

/** As much as it takes up: what it looks like is in its file. */
function roomIn([wide, high, deep]: V): Made["parts"] {
	const room = solid();
	block(room, [-wide / 2, 0, -deep / 2], [wide / 2, high, deep / 2], 0);
	return [{ name: "room", stuff: "white-paint", shape: meshOf(room) }];
}

/**
 * `size`: wide, high and deep, of what is in the file. `pours`: what, and where from; `uses`: what else one can do with it;
 * `within`: what it is of where it is bitten off.
 */
export function household(
	file: HouseholdFile,
	{
		means,
		size,
		held,
		pours,
		uses = {},
		within,
		gild,
	}: {
		means: string;
		size: V;
		held: HeldBy;
		pours?: { at: V; stuff: StuffName };
		uses?: Made["uses"];
		within?: StuffName;
		/** The one surface that may be gilded, leaving the rest of the file alone. */
		gild?: StuffName;
	},
): Staged {
	const parts = roomIn(size);
	const made = thing({
		means,
		values: gild
			? {
					skin: {
						means: "finish of the skin",
						usual: "natural",
						of: ["natural", "gold"],
					},
				}
			: {},
		make: () => ({
			parts,
			grips: gripsOf(size, held),
			uses: { ...uses, ...(pours && { pour: { at: pours.at } }) },
			...(pours && {
				pours: { ...pours, way: [-0.3, 0.95, 0] as const },
			}),
		}),
	});
	const twoHands =
		held === "both" || (typeof held === "object" && "both" in held);
	return Object.assign(
		onStage(made, {
			...(!twoHands && { hand: "one" as const }),
			...(within && { within }),
		}),
		{ file, ...(gild && { gild }) },
	);
}

/** One of a set: its file, how large it is, and how it is held, if hands have it. */
export type Kind = { file: HouseholdFile; size: V; held?: HeldBy };
/**
 * Several of them that are asked for by one name and a `kind`, the first of them if nothing is said. All are held by as many
 * hands, or by none (`stands`). `shows`: whoever has one can hold it up to somebody.
 */
export function householdSet<const K extends string>(
	means: string,
	{ hand, shows, stands }: Pick<Staged, "hand" | "stands"> & { shows?: true },
	kinds: Readonly<Record<K, Kind>>,
): Staged {
	const names = Object.keys(kinds) as K[];
	const made = thing({
		means,
		values: { kind: { of: names, usual: names[0]!, means: "which it is" } },
		make({ kind }) {
			const { size, held } = kinds[kind as K];
			return {
				parts: roomIn(size),
				...(held && { grips: gripsOf(size, held) }),
				...(shows && { uses: { show: { at: [0, size[1] / 2, 0] } } }),
			};
		},
	});
	return Object.assign(
		onStage(made, { ...(hand && { hand }), ...(stands && { stands }) }),
		{
			file: ({ kind }: Readonly<Record<string, unknown>> = {}) =>
				kinds[names.find((name) => name === kind) ?? names[0]!].file,
		},
	);
}
