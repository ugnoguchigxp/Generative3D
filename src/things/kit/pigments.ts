import type { StuffName } from "../../parts/household/kinds";

/** A colour picked up on a brush has the same material as it has on the palette. */
export const pigments = {
	white: "white-paint",
	yellow: "sign-yellow",
	ochre: "ink-yellow",
	orange: "sign-orange",
	red: "ink-red",
	rose: "petal-rose",
	magenta: "sign-magenta",
	violet: "sign-violet",
	indigo: "sign-indigo",
	blue: "ink-blue",
	cyan: "sign-cyan",
	green: "ink-green",
	lime: "sign-lime",
	brown: "brown-edge",
	grey: "grey-body",
	black: "ink-black",
} as const satisfies Record<string, StuffName>;

export const colours = Object.keys(pigments) as (keyof typeof pigments)[];
