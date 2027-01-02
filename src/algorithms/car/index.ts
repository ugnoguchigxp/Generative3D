/**
 * Cars, from one of 1908 to a bus: `car(name, changes, seed)`. Each is a skin that is one smooth surface at first and is
 * then cut into its panels, with what sits on it, in it and under it. Metres; +z the front, +x its left side, the ground at
 * y = 0 and its middle over x = 0 and z = 0. A part says what it is of, and has no colour.
 */
import { carNames, made, valuesOf, type CarName, type Changes } from "./named";
import type { Car } from "./whole";

export { stuffs, type Joined, type Part, type StuffName } from "./kit";
export { paints, type Paint } from "./frame";
export { carNames, valuesOf, type Car, type CarName, type Changes };

/** `changes`: other values than it has (`valuesOf`); `seed`: what of it is left to chance; `detail`: 0 coarse to 3 fine. */
export const car = <N extends CarName>(
	name: N,
	changes: Changes<N> = {} as Changes<N>,
	seed = 0,
	detail = 2,
): Car => made(name, changes, seed, detail);
