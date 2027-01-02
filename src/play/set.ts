/**
 * What a work puts into a room of its own: what stands there and where people act, each only by where it is of something
 * else. No places in numbers: those are found for it (../stages/rooms/set), so that nothing and nobody is in anything.
 */
import { z } from "zod";

/** Parts of a room as whoever watches sees it: they look from its front to its back. */
export const regions = [
	"middle",
	"back",
	"front",
	"left",
	"right",
	"back-left",
	"back-right",
	"front-left",
	"front-right",
] as const;
/** Sides of a thing, or of a spot: its own left and right, by where its front looks. */
export const sides = ["front", "back", "left", "right"] as const;
/** How far off it is from what it is beside. */
export const gaps = ["touching", "near", "steps", "far"] as const;
/** Whom or what somebody or something is turned to. */
export const ways = ["audience", "back", "left", "right"] as const;
/** So much may be written into one room. */
export const MOST = { things: 30, spots: 16 } as const;

/** `name`: the form of a name; `values`: of what is asked of a thing, if anything is. (Both are of ./script.ts, which reads this.) */
export function setWith<N extends z.ZodType<string>, V extends z.ZodType>(
	name: N,
	values: V,
) {
	const region = z.strictObject({ in: z.enum(regions) });
	const beside = z.strictObject({
		of: name,
		side: z.enum(sides),
		gap: z.enum(gaps).optional(),
		/** Of what stands there more than once: one beside each of them, called as it is and "-1", "-2" and so on as those are. */
		each: z.literal(true).optional(),
	});
	const on = z.strictObject({
		on: name,
		each: z.literal(true).optional(),
	});
	const faces = z.union([z.enum(ways), z.strictObject({ to: name })]);
	const means = z.string().max(120).optional();
	return z.strictObject({
		/** In the order in which they are put down: each beside something before it, or in a part of the room. */
		things: z
			.array(
				z.strictObject({
					id: name,
					means,
					prop: name,
					values,
					at: z.union([region, beside, on]),
					/** Where its front looks. If that is not said: a seat at a table looks at that, what is beside something else as that does, and all else to whoever watches. */
					faces: faces.optional(),
					/** Metres that the floor is higher there: it stands on a platform. */
					raised: z.number().min(0).max(0.6).optional(),
					/** So many of it, side by side and one row behind another, called as it is and "-1", "-2" and so on. */
					row: z
						.strictObject({
							across: z.int().min(1).max(12),
							deep: z.int().min(1).max(6).optional(),
						})
						.optional(),
				}),
			)
			.max(MOST.things),
		/** Where people act: the marks of the stage. */
		spots: z
			.array(
				z.strictObject({
					id: name,
					means,
					/** Before a seat, to sit down on it; beside something; or in a part of the room. */
					at: z.union([z.strictObject({ sits: name }), region, beside]),
					/** For one who stands: to what they stand beside, if that is not said, and else to whoever watches. */
					faces: faces.optional(),
					/** Metres that they are further off than others would be: for whoever is broad, or wears much. */
					room: z.number().min(0).max(0.3).optional(),
				}),
			)
			.max(MOST.spots),
		/**
		 * By which rules it is laid out, so that a room that was there stays as it was when better ones are found. 2: what is
		 * high is put where it hides nobody from those who watch, if there is such a place, and a thing takes the ground on
		 * which it is drawn, and not that which it was said to take (../stages/rooms/set/drawn.json). Without it neither is so.
		 */
		laid: z.literal(2).optional(),
	});
}
type Side = (typeof sides)[number];
export type Beside = {
	of: string;
	side: Side;
	gap?: (typeof gaps)[number] | undefined;
	each?: true | undefined;
};
export type On = { on: string; each?: true | undefined };
export type Region = { in: (typeof regions)[number] };
export type Faces = (typeof ways)[number] | { to: string };
export type SetThing = {
	id: string;
	means?: string | undefined;
	prop: string;
	values?: Record<string, number | string> | undefined;
	at: Region | Beside | On;
	faces?: Faces | undefined;
	raised?: number | undefined;
	row?: { across: number; deep?: number | undefined } | undefined;
};
export type SetSpot = {
	id: string;
	means?: string | undefined;
	at: { sits: string } | Region | Beside;
	faces?: Faces | undefined;
	room?: number | undefined;
};
export type WorkSet = {
	things: SetThing[];
	spots: SetSpot[];
	laid?: 2 | undefined;
};

/**
 * What nothing could be made of: what is beside or on something that is not there, who sits on what is no seat, what there is
 * no room for, and what stands between somebody and those who watch.
 */
export type Amiss = {
	id: string;
	is: "nothing" | "seat" | "full" | "hides";
	of: string;
};
