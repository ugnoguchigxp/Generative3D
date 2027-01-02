import { clamp, mix } from "../../../algorithms/vector";
import { boughs } from "../../../parts/trees/growing";
import { willow } from "../../../parts/trees/riverside";

const planted = 0.36;
export const summers = [0.44, 0.58, 0.73, 0.87, 1] as const;
export const spring = (year: number) => 0.9 + 1.9 * year;

/** These five springs are also the cues for watering the willow. */
export function season(seconds: number) {
	const year = Math.max(
		0,
		summers.findLastIndex((_, i) => seconds >= spring(i)),
	);
	const t = seconds - spring(year);
	const summer = summers[year]!;
	const before = summers[year - 1] ?? planted;
	return {
		summer,
		progress: mix(before, summer, 1 - (1 - clamp(t / 0.7)) ** 2),
		open: clamp(t / 0.93),
		autumn: year === summers.length - 1 ? 0 : clamp((t - 1.05) / 0.82),
	};
}

export function youngWillow() {
	const habit = {
		...willow.habit,
		height: 3.3,
		girth: 0.015,
		tip: 0.003,
		leader: { ...willow.habit.leader, until: 0.38 },
		crown: { ...willow.habit.crown, base: 0.28, wide: 0.3 },
		internode: { long: 0.16 },
	};
	const foliage = {
		...willow.foliage,
		long: 0.42,
		wide: 0.21,
		hang: 0.9,
		droop: 0.6,
	};
	return boughs(
		{ ...willow, habit, foliage },
		{
			leaves: 62,
			leaf: [0.069, 0.113],
			wide: 0.225,
			shape: "lance",
			stalk: [0.004, 0.01],
		},
		[0.794, 3.14, 0.332],
		summers,
	);
}
