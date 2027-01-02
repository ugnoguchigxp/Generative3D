/**
 * Things as a child has them. A child acts on a stage that is drawn as many times as small as they are, and what they
 * hold is as large as it is for anybody: so on that stage it is so many times as large. Only its numbers are; whoever
 * draws the thing itself draws it as it is.
 */
import type { Grip, Grips, Hold, PropDrawn } from "../player";
import { kept } from "./kept";

type V = Grip["palm"];
const larges = new WeakMap<PropDrawn, number>();
/** How many times as large as it is drawn a thing is for whoever has it. */
export const largeness = (thing: PropDrawn) => larges.get(thing) ?? 1;

/** The same thing each time for the same one: what is worked out of its grips is kept by these. */
export function enlarging(much: number) {
	const known = new WeakMap<PropDrawn, PropDrawn>();
	const held = new WeakMap<object, object>();
	const at = ([x, y, z]: V): V => [x * much, y * much, z * much];
	const grip = <T extends Grip>(it: T): T => ({
		...it,
		palm: at(it.palm),
		...(it.about !== undefined && { about: it.about * much }),
	});
	const hold = <T extends Hold>(it: T): T =>
		kept(held, it, () => ({
			...it,
			...(it.left && { left: grip(it.left) }),
			...(it.right && { right: grip(it.right) }),
			...(it.thick !== undefined && { thick: it.thick * much }),
		})) as T;
	const made = (thing: PropDrawn): PropDrawn => {
		const { uses, topples, works, steers, draws, fills, opens } = thing;
		const out: PropDrawn = {
			...thing,
			grips: hold(thing.grips),
			lies: thing.lies * much,
			floats: thing.floats * much,
			...(uses && {
				uses: Object.fromEntries(
					Object.entries(uses).map(([how, it]) => [
						how,
						{
							...it,
							at: at(it.at),
							...(it.round !== undefined && { round: it.round * much }),
							...(it.bites && { bites: it.bites.map(at) }),
						},
					]),
				),
			}),
			...(topples && { topples: { ...topples, feet: topples.feet * much } }),
			...(works && { works: (...all) => grip(works(...all)) }),
			...(steers && {
				steers: {
					...steers,
					grips(near, turned) {
						const { left, right } = steers.grips(near, turned);
						return { left: grip(left), right: grip(right) };
					},
				},
			}),
			...(draws && {
				draws: {
					...draws,
					string: (pulled) => at(draws.string(pulled)),
					limb: (slack) => grip(draws.limb(slack)),
				},
			}),
			...(fills && {
				fills: {
					...fills,
					brim: fills.brim * much,
					top: (full) => fills.top(full) * much,
				},
			}),
			...(opens && {
				opens: {
					...opens,
					grips: (open): Grips => hold(opens.grips(open)),
					inside: at(opens.inside),
				},
			}),
		};
		larges.set(out, much);
		return out;
	};
	return (thing: PropDrawn) => kept(known, thing, () => made(thing));
}
