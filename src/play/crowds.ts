/** Many who are one thing of a work and go about by themselves, as ranks of soldiers do: they are seen where they are by then, not where the thing was put. */
import type { Crowd, Registered, Spot } from "./registered";
import type { Work } from "./script";
import type { Timetable } from "./timetable";
import { onStage } from "./ways";

/** Those of a work, as they are asked for, by its things. */
export const crowdsOf = (
	{ props }: Pick<Work, "props">,
	plans: Registered["props"],
): ReadonlyMap<string, Crowd> =>
	new Map(
		props.flatMap(({ id, prop, values = {} }) => {
			const crowd = plans[prop]?.crowd?.(values);
			return crowd ? [[id, crowd] as const] : [];
		}),
	);

/** Whether two things that are put at one place are never in each other's way: one of them is a troop far off. */
export const apart = (one?: Crowd, other?: Crowd) => !one?.far !== !other?.far;

/** Where the middle of them is at a second, for a thing that is put there; nothing, if it is no such thing. */
export function crowdAt(
	{ crowds, opens }: Pick<Timetable, "crowds" | "opens">,
	what: string,
	lies: { at: Spot; yaw?: number },
	t: number,
): Spot | undefined {
	const crowd = crowds?.get(what);
	if (!crowd) return undefined;
	const [x, z] = crowd.at(Math.max(0, t - (opens.get(what)?.from ?? t)));
	return onStage({ at: lies.at, yaw: lies.yaw ?? 0 }, [x, 0, z]);
}
