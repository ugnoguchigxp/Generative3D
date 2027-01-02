/** All the things of a household. */
import { heldFiles } from "./held-files";
import { kitchenFiles } from "./kitchen-files";
import { otherFiles } from "./other-files";
import type { Thing } from "./pile";
import { fetchThings } from "./read";
import { roomFiles } from "./room-files";
import { setFiles } from "./set-files";
import { kitchenVessels, otherVessels, vesselsOf } from "./vessels";

export const profiles = { ...kitchenVessels, ...otherVessels };
const sources = {
	...roomFiles,
	...otherFiles,
	...kitchenFiles,
	...heldFiles,
	...setFiles,
	...vesselsOf(profiles),
};
export type ThingName = keyof typeof sources;

export type Household = Readonly<Record<ThingName, Thing>>;
export const loadHousehold = (): Promise<Household> => fetchThings(sources);
