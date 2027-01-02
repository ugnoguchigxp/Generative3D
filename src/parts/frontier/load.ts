/** What stands in the street of a frontier town and is too much for a few values (scripts/frontier/make.ts). */
import type { ModelName } from "../../algorithms/grounds";
import { fetchProps } from "../models/read";

export const frontierFiles: Record<ModelName, URL> = {
	wagon: new URL("./assets/wagon.glb?no-inline", import.meta.url),
	stagecoach: new URL("./assets/stagecoach.glb?no-inline", import.meta.url),
	windpump: new URL("./assets/windpump.glb?no-inline", import.meta.url),
	saddle: new URL("./assets/saddle.glb?no-inline", import.meta.url),
};
/** Fetches those that are asked for. The caller disposes of the shapes. */
export const loadFrontier = (names: readonly ModelName[]) =>
	fetchProps<ModelName>(
		Object.fromEntries(
			names.map((name) => [name, frontierFiles[name]]),
		) as Record<ModelName, URL>,
	);
