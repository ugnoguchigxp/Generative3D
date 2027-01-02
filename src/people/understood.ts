/** What may come in from outside: a saved person, or an address somebody passed on. */
import type { Asked } from "./asked";
import { waists } from "./aprons";
import { shoulders } from "./capes";
import {
	beards,
	blends,
	brows,
	type Feature,
	hairs,
	irises,
	kindOf,
	kinds,
	origins,
	tattoos,
	tights,
} from "./choices";
import {
	bodyDials,
	type Dial,
	faceDials,
	hairDials,
	lookDials,
	hemDials,
	moodDials,
	type Range,
	jewelDials,
	patternDials,
	shodDials,
	wearDials,
} from "./dials";
import { costumes } from "./costumes";
import { extras } from "./extras";
import { YOUNGEST } from "./growth";
import { type Hairdo, hairKinds, hats } from "./hair";
import { baldness } from "./hairline";
import { legWraps } from "./leg-wraps";
import { kits } from "./kits";
import { hands, mitts } from "./mitts";
import { type Outfit, plainWear } from "./outfit";
import { poses } from "./pose";
import { shoes } from "./shoes";
import { shoeTies } from "./shoes-turned";
import { slungs } from "./slung";
import { stockings } from "./stockings";
import { blockings, bottomBlockings, marks } from "./wear-blocks";
import { belts, garments, patterns } from "./wear-kinds";
import { isNumber, numberFronts } from "./wear-number";
import { undershirts } from "./wear-order";

/** Every list out of which something is worn. */
export const closet = {
	...garments,
	shoes,
	shoeTie: shoeTies,
	wraps: legWraps,
	pattern: patterns,
	overPattern: patterns,
	bottomPattern: patterns,
	blocks: blockings,
	overBlocks: blockings,
	mark: marks,
	bottomBlocks: bottomBlockings,
	numberFront: numberFronts,
	undershirt: undershirts,
	stockings,
	mitt: mitts,
	mittHand: hands,
	belt: belts,
	shoulders,
	waist: waists,
	slung: slungs,
	tights,
	...extras,
} satisfies Partial<Record<keyof Outfit, { name: string; label: string }[]>>;

/** Whatever of a text from outside may be asked for: known names and numbers in reason, and no more. */
export function understood(raw: unknown): Asked {
	const said = (it: unknown): it is Record<string, unknown> =>
		!!it && typeof it === "object" && !Array.isArray(it);
	const of = (it: unknown) => (said(it) ? it : {});
	const number = (it: unknown, low: number, high: number) =>
		typeof it === "number" && Number.isFinite(it)
			? Math.min(high, Math.max(low, it))
			: undefined;
	const numbers = (it: unknown, names: string[], low: number, high: number) =>
		Object.fromEntries(
			names.flatMap((name) => {
				const n = number(of(it)[name], low, high);
				return n === undefined ? [] : [[name, n]];
			}),
		);
	const one = (it: unknown, names: readonly string[]) =>
		typeof it === "string" && names.includes(it) ? it : undefined;
	const named = (list: readonly { name: string }[]) =>
		list.map(({ name }) => name);
	const colour = (it: unknown) =>
		typeof it === "string" && /^#[0-9a-f]{6}$/i.test(it) ? it : undefined;
	const numbered = (it: unknown, list: Range[]) =>
		set(
			Object.fromEntries(
				list.map(([name, , low, high]) => [
					name,
					number(of(it)[name], low, high),
				]),
			),
		);
	const set = <T extends object>(it: T) =>
		Object.fromEntries(
			Object.entries(it).filter(([, value]) => value !== undefined),
		) as T;
	const all = of(raw);
	const look = of(all.look);
	const hair = of(all.hair);
	const wear = of(all.wear);
	const shares = numbers(all.origin, Object.keys(origins), 0, 1);
	const whole = (it: unknown) => {
		const n = number(it, 0, 2 ** 32 - 1);
		return n === undefined ? undefined : Math.trunc(n);
	};
	return set({
		seed: whole(all.seed),
		portrait: all.portrait === true ? true : undefined,
		bodySeed: whole(all.bodySeed),
		costume: one(all.costume, named(costumes)),
		kit: all.kit === undefined ? undefined : one(all.kit, named(kits)),
		sex: number(all.sex, -1, 1),
		age: number(all.age, YOUNGEST, 85),
		times: number(all.times, 1, 4),
		strong: all.strong === "left" ? "left" : undefined,
		variety: number(all.variety, 0, 1.6),
		looks: number(all.looks, 0, 1),
		drawn: number(all.drawn, 0, 1),
		likeness: number(all.likeness, 0, 1),
		origin: Object.values(shares).some((n) => n > 0) ? shares : undefined,
		kinds: set(
			Object.fromEntries(
				(Object.keys(kinds) as Feature[]).map((feature) => {
					// Keep the spelling of saved scripts for validation. The
					// person maker resolves the retired mouth before modelling.
					const saved = of(all.kinds)[feature];
					return [
						feature,
						typeof saved === "string" && kindOf(feature, saved)
							? saved
							: undefined,
					];
				}),
			),
		),
		face: turned(all.face, faceDials),
		// These two are thrown by the seed unless something, be it nothing, is said of them.
		body: said(all.body) ? turned(all.body, bodyDials) : undefined,
		mood: said(all.mood) ? numbered(all.mood, moodDials) : undefined,
		pose: one(all.pose, Object.keys(poses)),
		blend: one(all.blend, named(blends)),
		hair: set({
			kind: one(hair.kind, named(hairKinds)),
			hat: one(hair.hat, named(hats)),
			hatColour: colour(hair.hatColour),
			hatTrimColour: colour(hair.hatTrimColour),
			bald: one(hair.bald, baldness) as Hairdo["bald"] | undefined,
			...numbered(hair, hairDials),
		}),
		wear: set({
			neckwearColour: colour(wear.neckwearColour),
			...Object.fromEntries(
				Object.entries(closet).map(([name, list]) => [
					name,
					one(wear[name], named(list)),
				]),
			),
			...Object.fromEntries(
				(Object.keys(plainWear) as (keyof Outfit)[])
					.filter((name) => name.endsWith("Colour"))
					.map((name) => [name, colour(wear[name])]),
			),
			number:
				wear.number === "" || isNumber(wear.number) ? wear.number : undefined,
			...numbered(wear, [
				...wearDials,
				...hemDials,
				...shodDials,
				...patternDials,
				...jewelDials,
			]),
		}),
		look: set({
			...numbered(look, Object.values(lookDials).flat()),
			hair: one(look.hair, Object.keys(hairs)),
			iris: one(look.iris, Object.keys(irises)),
			brow: one(look.brow, named(brows)),
			beard: one(look.beard, named(beards)),
			tattoo: one(look.tattoo, named(tattoos)),
		}),
	}) as Asked;
	function turned(it: unknown, sets: Record<string, Dial[]>) {
		return set(
			Object.fromEntries(
				Object.values(sets)
					.flat()
					.map(({ name, low, high }) => [
						name,
						number(of(it)[name], low, high),
					]),
			),
		);
	}
}
