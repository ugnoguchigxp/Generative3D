/** Toothed wheels, one by one (./wheel.ts) and set to run on one another (./gearing.ts). */
export {
	gearing,
	gearings,
	type Gearing,
	type GearingName,
	type Wheel,
} from "./gearing";
export { gear, rack, worm, type GearAsked } from "./wheel";
