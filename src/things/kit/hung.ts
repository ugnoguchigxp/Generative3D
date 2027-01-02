/** Cloth and paper on a wall, and how large they are and how high up, if that is not said (../hanging.ts). */
import type { StuffName } from "../../parts/household/kinds";

/** What the cloth or the paper is of, and what is written on it with. */
export const colours = {
	indigo: ["wool-ink", "chalk-white"],
	white: ["sheet", "ink-black"],
	red: ["cushion-red", "chalk-white"],
	green: ["wool-green", "chalk-white"],
	yellow: ["memo", "ink-black"],
	cream: ["paper", "ink-black"],
	brown: ["kraft", "ink-black"],
} as const satisfies Record<string, readonly [StuffName, StuffName]>;
export type Colour = keyof typeof colours;
export const kinds = ["noren", "scroll", "poster", "strips", "banner"] as const;
export type Kind = (typeof kinds)[number];
/** What is usual of each, if that is not said: its colour, how wide and how high it is, and how high its upper edge hangs. */
export const usual: Readonly<
	Record<Kind, { colour: Colour; wide: number; high: number; top: number }>
> = {
	noren: { colour: "indigo", wide: 1.2, high: 0.6, top: 2.1 },
	scroll: { colour: "cream", wide: 0.45, high: 1.3, top: 2.1 },
	poster: { colour: "white", wide: 0.6, high: 0.84, top: 2.2 },
	strips: { colour: "cream", wide: 1.2, high: 0.55, top: 2.2 },
	banner: { colour: "white", wide: 2.6, high: 0.5, top: 2.35 },
};
/** Metres from the floor to its foot, where it hangs on a wall. */
export const upOf = (asked: { kind: Kind; wide: number; long: number }) =>
	usual[asked.kind].top - sizeFor(asked.kind, asked).high;
export const sizeFor = (kind: Kind, asked: { wide: number; long: number }) => ({
	wide: Math.max(0.2, asked.wide || usual[kind].wide),
	high: Math.max(0.2, asked.long || usual[kind].high),
});
