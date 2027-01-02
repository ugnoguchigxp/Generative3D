/**
 * How what a car is of looks (../../algorithms/car, `stuffs`): its colour, how rough and how much of a metal it is, and how
 * clear a lacquer is on it. Colours carry grey in them, as the pictures of this place do (AGENTS.md).
 */
import type { Paint, StuffName } from "../../algorithms/car";

export type CarLook = {
	colour: number;
	rough: number;
	metal?: number;
	/** A clear lacquer over it. */
	coat?: number;
	/** How much of what is behind it is hidden; all of it, if it is not said. */
	hides?: number;
	/** How much it shines by itself. */
	glow?: number;
	/** It is seen from both sides. */
	both?: true;
};
export const carPaints: Record<Paint, number> = {
	white: 0xd6d6d0,
	silver: 0x9ea3a6,
	graphite: 0x42464b,
	black: 0x232427,
	navy: 0x2e3e58,
	moss: 0x56624e,
	wine: 0x703032,
	sand: 0xb0a086,
	sky: 0x7a96a6,
	yellow: 0xc49a3c,
	cream: 0xc9c0a4,
};
export const carLooks: Record<StuffName, CarLook> = {
	paint: { colour: 0x969696, rough: 0.42, metal: 0.35, coat: 1 },
	second: { colour: 0x232427, rough: 0.5, coat: 0.6 },
	trim: { colour: 0x2c2e31, rough: 0.68 },
	gloss: { colour: 0x16171a, rough: 0.2, coat: 1 },
	glass: { colour: 0x121719, rough: 0.03, hides: 0.74 },
	lens: { colour: 0x788084, rough: 0.02, hides: 0.16 },
	bowl: { colour: 0x606368, rough: 0.28, metal: 0.8 },
	lit: { colour: 0xf6f6f0, rough: 0.4, glow: 1.1 },
	red: { colour: 0x801a1a, rough: 0.12, coat: 1, glow: 0.12 },
	// (The clear red over a tail lamp, and what shines behind it.)
	ruby: { colour: 0x7c1a1a, rough: 0.04, coat: 1, hides: 0.6 },
	ember: { colour: 0xc03a30, rough: 0.35, glow: 0.7 },
	amber: { colour: 0xce8030, rough: 0.2, coat: 1 },
	alu: { colour: 0xb0b3b6, rough: 0.32, metal: 0.9 },
	chrome: { colour: 0xced0d2, rough: 0.12, metal: 1 },
	brass: { colour: 0xa98c50, rough: 0.24, metal: 1 },
	wood: { colour: 0x8a6a45, rough: 0.6 },
	steel: { colour: 0x787b7e, rough: 0.5, metal: 0.6 },
	rubber: { colour: 0x222325, rough: 0.86 },
	dark: { colour: 0x0f1012, rough: 0.92, both: true },
	seat: { colour: 0x585450, rough: 0.85, both: true },
	load: { colour: 0xcecfcb, rough: 0.5, coat: 0.3 },
	cloth: { colour: 0x2b2a28, rough: 0.95, both: true },
	plate: { colour: 0xd8d4c2, rough: 0.5 },
};
