/** What of a shower of arrows is to be seen: the bows and arrows of those who shoot, and all that comes down on the others. */
import { Matrix4, Quaternion, Vector3 } from "three";
import type { V } from "../algorithms/vector";
import { arrows, bows } from "./archers";
import type { Ground } from "./cavalry";
import type { makeCrowd } from "./index";
import {
	flies,
	flight,
	gone,
	type hits,
	landing,
	LOTS,
	rain,
	shotAt,
	SHOT,
	TARGET,
} from "./volley";

type Cast = ReturnType<typeof makeCrowd>;
type Spot = { x: number; z: number };

/** Metres from the middle of an arrow in the air to its outside. */
const FLYING = 0.02;

/** The bows of as many archers as there are, and their arrows until these are down. `at`: where one of them was then, and `clock` how long they had been at it. */
export function volley(
	cast: Cast,
	count: number,
	{
		lies,
		high,
		at,
		clock,
	}: {
		lies: number;
		/** Metres up to where an arrow goes off. */
		high: number;
		at: (i: number, time: number) => Spot;
		clock: (i: number, time: number) => number;
	},
) {
	const held = bows(cast.builtOf(0), count, (i, side) =>
		cast.boneOf(i, `${side}_hand`),
	);
	const flying = arrows(count, FLYING);
	held.object.add(flying.mesh);
	return {
		object: held.object,
		draw(time: number, ground: Ground) {
			for (let i = 0; i < count; i++) {
				const own = clock(i, time);
				held.put(i, shotAt(i % LOTS, own));
				const shot = gone(i % LOTS, own);
				flying.put(i, shot && inAir(i, shot, time, ground));
			}
		},
		dispose() {
			held.dispose();
			flying.dispose();
		},
	};
	function inAir(
		i: number,
		{ which, since }: { which: number; since: number },
		time: number,
		ground: Ground,
	) {
		if (since > SHOT.every) return undefined;
		const { x, z } = at(i, time - since);
		const [tx, tz] = landing(i, which);
		const from: V = [x, high - lies + ground(x, z), z];
		const to: V = [tx, ground(tx, tz) - lies, tz];
		return since < flies(from, to) ? flight(from, to, since) : undefined;
	}
}

/** So much of an arrow is in the ground. */
const DEEP = 0.12;
/** Where those are about whom it comes from, so many seconds after they have set out: riders have come by then, and those on foot stand not so far to the side that it would show. */
const from = (time: number, lies: number): V => [
	Math.min(7 * Math.max(0, time), 0.6 * TARGET.x),
	2.2 - lies,
	-4,
];
/** How an arrow is in somebody's breast, in the frame of that. */
const stuck = (() => {
	const way = new Vector3(0.12, -0.3, -1).normalize();
	return new Matrix4().compose(
		new Vector3(0.03, 0.02, 0.06).addScaledVector(way, -0.92),
		new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), way),
		new Vector3(1, 1, 1),
	);
})();

/** The arrows that come down on a troop: they stay in the ground, and in whoever is `struck`. */
export function shower(
	cast: Cast,
	lies: number,
	stands: readonly Spot[],
	struck: typeof hits,
) {
	const all = arrows(rain.length + struck.length);
	return {
		object: all.mesh,
		draw(time: number, ground: Ground) {
			const comes = (k: number, down: number, to: V) => {
				const long = flies(from(down - 2, lies), to);
				const since = time - (down - long);
				const start = from(down - long, lies);
				if (since < 0) all.put(k);
				else all.put(k, { ...flight(start, to, since), head: true });
			};
			rain.forEach(({ at, x, z }, k) => {
				const to: V = [x, ground(x, z) - lies, z];
				if (time < at) return comes(k, at, to);
				const start = from(at - 2, lies);
				const { way } = flight(start, to, flies(start, to));
				const deep = new Vector3(...way).setLength(DEEP).toArray();
				all.put(k, {
					at: [to[0] + deep[0], to[1] + deep[1], to[2] + deep[2]],
					way,
					head: true,
				});
			});
			struck.forEach(({ i, at, prone }, k) => {
				const index = rain.length + k;
				const { x, z } = stands[i]!;
				if (time < at) comes(index, at, [x, ground(x, z) + 1.25 - lies, z]);
				else if (prone) all.put(index);
				else all.stick(index, cast.boneOf(i, "spine_3"), stuck);
			});
		},
		dispose: all.dispose,
	};
}
