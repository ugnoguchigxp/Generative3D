/** All cars that go by a name: those out of the one table of values, and those that are drawn each on its own. */
import type { Asked, WordedValues } from "../values";
import { beetle } from "./beetle";
import { buses, busOf, busValues, type BusValues } from "./bus";
import { deliveryTruck } from "./delivery-truck";
import { kinds, values, type CarValues } from "./frame";
import { jeep } from "./jeep";
import { modelT } from "./model-t";
import { toyodaAA } from "./toyoda-aa";
import { skinned, type Car } from "./whole";

const alone = {
	"model-t": modelT,
	"toyoda-aa": toyodaAA,
	beetle,
	jeep,
	"delivery-truck": deliveryTruck,
} as const;
export type CarName =
	keyof typeof kinds | keyof typeof alone | keyof typeof buses;
/** What may be asked of the car of that name. */
export type Changes<N extends CarName = CarName> = N extends keyof typeof alone
	? Partial<Asked<(typeof alone)[N]["values"]>>
	: N extends keyof typeof buses
		? Partial<BusValues>
		: Partial<CarValues>;
export const carNames = [
	...Object.keys(kinds),
	...Object.keys(alone),
	...Object.keys(buses),
] as CarName[];
/** Whether it is drawn on its own; of a name that no car has it says so. */
function isAlone(name: CarName): name is keyof typeof alone {
	if (!carNames.includes(name))
		throw new RangeError(
			`a car is one of ${carNames.join(", ")}, not ${String(name)}`,
		);
	return Object.hasOwn(alone, name);
}

const isBus = (name: CarName): name is keyof typeof buses =>
	Object.hasOwn(buses, name);
/** The same table with what one of them has in place of the usual. */
const with1 = (table: WordedValues, own: Readonly<Record<string, unknown>>) =>
	Object.fromEntries(
		Object.entries(table).map(([key, it]) => [
			key,
			{ ...it, usual: own[key] ?? it.usual },
		]),
	) as WordedValues;

/** What may be asked of it, with what it has if nothing is. */
export const valuesOf = (name: CarName): WordedValues =>
	isAlone(name)
		? alone[name].values
		: isBus(name)
			? with1(busValues, buses[name])
			: with1(values, kinds[name]);
export const made = (
	name: CarName,
	changes: Readonly<Record<string, unknown>>,
	seed: number,
	detail: number,
): Car =>
	isAlone(name)
		? alone[name].made(changes, detail)
		: isBus(name)
			? busOf({ ...buses[name], ...changes }, detail)
			: skinned({ ...kinds[name], ...changes }, seed, detail);
