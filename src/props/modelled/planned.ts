import type { PropPlan } from "../../play/registered";
import { scale as scaled } from "../../algorithms/vector";
import type { Model } from "./plans";

const own = <T>(all: Readonly<Record<string, T>>, name: string) =>
	Object.hasOwn(all, name) ? all[name] : undefined;

/** What whoever writes a script and whoever checks it have to know of a model. */
export const planned = ({
	version,
	means,
	can,
	alike,
	of,
	paints,
	size,
	scale = 1,
	ahead,
	solid,
	full,
	opens,
	falls,
	wears,
	fold,
	carries,
	straight,
	looksBack,
	pages,
	held,
	talks,
	peeps,
	breathes,
	pulls,
	treats,
	bears,
	seat,
	pocket,
	shown,
	plunges,
	hollow,
	handled,
}: Model): PropPlan => ({
	version,
	means,
	can,
	...(alike && { alike }),
	...((of || paints) && {
		values: {
			...(of && {
				[of.name]: { means: of.means, usual: of.usual, of: of.of },
			}),
			...paints,
		},
	}),
	...(fold && {
		uses: ["open", "close"] as const,
		states: ["closed", "open"] as const,
	}),
	...(held && { hand: "one" as const }),
	...(talks && { uses: ["call"] as const }),
	...(breathes && { uses: ["breathe"] as const }),
	...(pulls && { uses: ["pull"] as const }),
	...(treats && { uses: ["treat"] as const }),
	...(bears && { bears: () => bears }),
	...(seat && { sits: () => seat }),
	...(carries && { carries }),
	...(straight !== undefined && { straight: straight * scale }),
	// (Which way it looks is asked for only by a lens that has to be straight before it.)
	...(looksBack && straight !== undefined && { looksBack }),
	...(pages && {
		page: (asked) =>
			own(pages, String((of && asked[of.name]) ?? of?.usual)) ?? pages.any,
	}),
	...(wears && { wears, uses: ["put-on", "take-off"] as const }),
	...(plunges && { uses: ["plunge"] as const }),
	...(hollow && { hollow: true as const }),
	...(handled && {
		handled: (asked) =>
			own(handled, String((of && asked[of.name]) ?? of?.usual ?? "")) !==
			undefined,
	}),
	// (Into what stands on its own they look with a gesture.)
	...(((peeps && held) || pocket || shown) && {
		uses: [
			...(peeps && held ? (["peep"] as const) : []),
			...(pocket ? (["take-out", "put-away"] as const) : []),
			...(shown ? (["show"] as const) : []),
		],
	}),
	room: () => ({
		size: scaled(size, scale),
		...(ahead !== undefined && { ahead: ahead * scale }),
		...(solid && { solid }),
		...(full && { full }),
		// (Where nothing may be there is no room.)
		...((opens || falls) && {
			in: opens?.room ?? falls?.room ?? [0, 0, 0],
		}),
	}),
});
