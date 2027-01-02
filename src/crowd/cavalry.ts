/** Draws the riders of the ranks where ./riding.ts has them. */
import { strideAt } from "../algorithms/horse/motion";
import { shooting } from "./archers";
import type { Adjust, makeCrowd } from "./index";
import type { marches } from "./marches";
import { formation, type Journey, measures, type Soldier } from "./riding";
import { aside, LOTS, shotAt } from "./volley";

/** How much higher the ground is there than under the mark. */
export type Ground = (x: number, z: number) => number;
export const level: Ground = () => 0;

export function cavalry(
	cast: ReturnType<typeof makeCrowd>,
	paths: readonly Soldier[],
	does: keyof typeof marches,
	floor: number,
	shoots = false,
) {
	const riderAt = formation(does);
	/** Has those of a lot shoot as they go: all of them from about where the middle one is. */
	const bends = (lot: number, journey?: Journey) =>
		shoots
			? (...[built, pose, t]: Parameters<Adjust>) =>
					shooting(
						built,
						pose,
						shotAt(lot, journey ? t : -Infinity),
						aside(1 + (journey?.gone(t) ?? 0), -4.4, Math.PI / 2),
						true,
					)
			: undefined;
	const stand = cast.cycle(
		8,
		24,
		() => ({ at: [0, 0], yaw: 0 }),
		undefined,
		bends(0),
	);
	const shows = Array.from(
		{ length: shoots ? LOTS : 1 },
		() => new Map<Journey, ReturnType<typeof cast.cycle>>(),
	);
	// Sample a whole journey including the short steps at either end. Leave one
	// extra sample for the final halted pose so the loop never wraps mid-stride.
	function show(journey: Journey, index: number) {
		const lot = index % shows.length;
		let shown = shows[lot]!.get(journey);
		if (!shown) {
			const { gait, total, way, seconds, gone } = journey;
			const steps = strideAt({ gait, total, gone: 0 }, measures.high).many * 16;
			shown = cast.cycle(
				seconds * (1 + 1 / steps),
				steps + 1,
				(t) => ({
					at: [0, 0],
					yaw: 0,
					going: { gait, total, gone: gone(t), way },
				}),
				undefined,
				bends(lot, journey),
			);
			shows[lot]!.set(journey, shown);
		}
		return shown;
	}
	return (since: number, ground: Ground = level) => {
		const time = Math.max(0, since);
		paths.forEach((soldier, index) => {
			const { x, z, yaw, on } = riderAt(soldier, time);
			const at = [x, floor + ground(x, z), z] as const;
			if (on) show(on.journey, index)(index, at, yaw, on.since);
			else
				stand(
					index,
					at,
					yaw,
					(Number.isFinite(time) ? time : 0) + soldier.phase * 8,
				);
		});
	};
}
