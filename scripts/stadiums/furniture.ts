/** The bench and the lamp of the repository's things that stand outside a ground, here and on the page. */
import type { GivenThings } from "../../src/parts/stadiums/three";
import { bench } from "../../src/things/bench";
import { lamppost } from "../../src/things/lamppost";

export const furniture = {
	bench: bench({ wide: 1.9 }),
	lamppost: lamppost({ kind: "modern", high: 5 }),
} satisfies GivenThings;
