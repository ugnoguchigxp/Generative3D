import {
	archipelago,
	twins,
	atoll,
	lagoon,
} from "../../algorithms/archipelago";
import { heightAt } from "../../algorithms/field";
import type { IslandName } from "./plan";

const kinds = { "twin-islands": twins, atoll, "lagoon-island": lagoon };
/** The original islands at scale. The local origin is on dry ground and -z looks over water. */
export function shoreOf(name: IslandName) {
	const seed = 7;
	const group = archipelago(kinds[name], seed);
	const s = group.stages[0]!,
		east = name === "twin-islands";
	const ox = s.x + (east ? 63 : 42),
		oz = s.z + (east ? 21 : -28);
	const local = (x: number, z: number) =>
		east ? ([z - oz, ox - x] as const) : ([x - ox, z - oz] as const);
	const groundAt = (x: number, z: number) =>
		heightAt(group.bed, ox + (east ? -z : x), oz + (east ? x : z)) - s.y;
	return {
		group,
		seed,
		local,
		groundAt,
		turn: east ? -Math.PI / 2 : 0,
		level: -s.y,
	};
}
export type Shore = ReturnType<typeof shoreOf>;
