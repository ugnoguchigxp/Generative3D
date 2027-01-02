import type { Palm, Request } from "../../algorithms/archipelago";
import type { MassifMaps } from "../mountains/maps";
import { makeAll } from "../making";

export type ReefOrder = { values: Request; seed: number };
export type ReefMaps = MassifMaps & { palms: Palm[]; masks: Uint8Array };

export const makeReefs = (
	orders: readonly ReefOrder[],
	put: (index: number, made: ReefMaps) => void,
	failed: () => void,
) =>
	makeAll(
		() =>
			new Worker(new URL("./reef-worker.ts", import.meta.url), {
				type: "module",
			}),
		orders,
		put,
		failed,
	);
