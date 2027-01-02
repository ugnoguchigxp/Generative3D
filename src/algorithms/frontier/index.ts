/** The houses of a frontier town: who has them, how their fronts are, and where their boards hang. Numbers and names alone (docs/grounds.md). */
export { type Front, frontier, fits, UP } from "./building";
export { type EndName, endSizes } from "./ends";
export type { SignPut } from "./signs";
export {
	frontShapes,
	paints,
	type PorchKind,
	porchKinds,
	type Trade,
	type TradeName,
	tradeNames,
	trades,
} from "./trades";
export { lanternsOf } from "./dress";
export { postsOf } from "./porch";
export { boardwalk, STEP } from "./walk";
export { crossing, POLE, pole, wires } from "./street";
export { roundsOf, ware, type WareKind, wareKinds, wareSizes } from "./wares";
