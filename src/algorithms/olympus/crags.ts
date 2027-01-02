/** The faces of the ledges: walls of bare rock (../crag), from under each floor down into the clouds, or to the ledge below. */
import { crag, type Crag, type Foot, wall, whole } from "../crag";
import { smooth } from "../vector";
import { outsideOf } from "./tracts";
import { type Fall, endOf, type Ledges, LEAN, round, worn } from "./ledges";

/** Nothing is seen farther down, however low the clouds are asked to lie. */
const LOW = -47;
const breaks = {
	block: [4.4, 3],
	push: 0.9,
	relief: 0.9,
	step: 1.15,
	lean: 0,
} as const;

/** `at`: how high the ground is there, by all that carries it. */
export function cragsOf(
	ledges: Ledges,
	at: (x: number, z: number) => number,
	falls: readonly Fall[],
	seed: number,
): Crag[] {
	/** Those that stand near each other are one shape. */
	const shapes = new Map<string, Crag>();
	ledges.solids.forEach((tract, own) => {
		const middle = outsideOf(tract, 0, (tract.from + tract.to) / 2);
		const key = middle.map((v) => Math.round(v / 62)).join();
		const shape = shapes.get(key) ?? crag();
		shapes.set(key, shape);
		const places = round(tract, 1.7).map((it) => {
			const { at: from, way } = it;
			const end = endOf(ledges, tract, it);
			const place = (w: number) =>
				[from[0] + way[0] * w, from[1] + way[1] * w] as const;
			const [x, z] = place(end + 0.35);
			// (The rock stands a hand over the ground that lies on it.)
			const high = Math.min(
				ledges.groundOn(tract, x, z, end) + 0.2,
				ledges.ceiling(x, z, ledges.near(x, z)),
			);
			const below = Math.min(at(...place(end + 1.6)), at(...place(end + 3.4)));
			return { x, z, way, high, low: Math.max(LOW, below - 2.2), below };
		});
		// Nothing of it shows where the ground goes on as high as it is. (Over its ends it runs on into the other rock.)
		const shown = places.map(({ below, high }) => below < high - 0.7);
		const many = places.length;
		const feet = places.map((it, k): Foot | undefined => {
			const beside = [0, 1, -1, 2, -2]
				.map((by) => (k + by + many) % many)
				.find((by) => shown[by]);
			if (beside === undefined) return undefined;
			const { x, z, way, high } = it;
			const low = Math.min(high - 1, places[beside]!.low);
			const water = worn(falls, x, z);
			const lies = LEAN * (1 - water) * (high - low);
			return {
				x,
				z,
				low,
				high,
				back: [
					[way[0] * lies, way[1] * lies],
					[0, 0],
				],
				rough: (1 - 0.65 * water) * smooth(0.5, 5, high - low),
			};
		});
		const runs: Foot[][] = [];
		const first = feet.indexOf(undefined);
		if (first < 0) {
			// (All the way round: its ends lie one over the other.)
			const all = feet as Foot[];
			runs.push([...all, all[0]!, all[1]!]);
		} else {
			let run: Foot[] = [];
			for (let k = 1; k <= feet.length; k++) {
				const foot = feet[(first + k) % feet.length];
				if (foot) run.push(foot);
				if (foot && k < feet.length) continue;
				if (run.length > 1) runs.push(run);
				run = [];
			}
		}
		for (const [k, run] of runs.entries()) {
			const tallest = Math.max(...run.map(({ low, high }) => high - low));
			whole(
				wall(
					shape,
					run,
					{
						...breaks,
						push: Math.min(breaks.push, tallest * 0.45),
						relief: tallest > 9 ? breaks.relief : 0,
						seed: seed + own * 17 + k * 3,
					},
					true,
				),
			);
		}
	});
	const all = [...shapes.values()].filter(({ index }) => index.length);
	// (Here and there a block stands out so far that it would come up through the floor below.)
	for (const { position } of all)
		for (let i = 0; i < position.length; i += 3) {
			const [x, z] = [position[i]!, position[i + 2]!];
			const least = ledges.ceiling(x, z, ledges.near(x, z));
			if (position[i + 1]! > least) position[i + 1] = least;
		}
	return all;
}
