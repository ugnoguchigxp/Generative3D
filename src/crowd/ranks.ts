/** Soldiers behind the cast, on the ways of ./marches.ts, or on horseback on those of ./riding.ts. */
import { Group } from "three";
import { mended, understood } from "../algorithms/values";
import type { PropDrawn } from "../player";
import type { Model } from "../people/model";
import { FLAT } from "../play/falling";
import { shooting } from "./archers";
import { cavalry, type Ground, level } from "./cavalry";
import { type Adjust, type Extra, makeCrowd } from "./index";
import { marches, onWay, type Side } from "./marches";
import { members, uniforms } from "./people";
import { type Era, ranks, rankSize } from "./plan";
import { formation } from "./riding";
import { hits, LOTS, shotAt } from "./volley";
import { shower, volley } from "./volley-drawn";

/** Those who have a bow. */
const ARCHERS: ReadonlySet<Era> = new Set(["mongol", "scythian"]);
/** Degrees to the left of those on foot at which they shoot. */
const OVER = 80;
/** Seconds after which the last of them has lowered the bow. */
const SHOOTING = 28;

function dress(
	era: Era,
	side: Side,
): Pick<Extra, "equipment" | "coat" | "bottom" | "outfit"> {
	const other = side !== "red";
	const coat = uniforms[era][other ? 1 : 0];
	if (era === "greek" && side === "tan")
		return { equipment: "woven", coat, outfit: "jumper", bottom: "#544e49" };
	if (era === "greek" && side === "pale")
		return { equipment: era, coat: "#bbb095" };
	if (other && era === "continental")
		return { equipment: "line-infantry", coat };
	if (other && era === "ww1-german") return { equipment: "ww1", coat };
	return { equipment: era, coat };
}
export const soldiers =
	(model: Model) =>
	(asked: Readonly<Record<string, unknown>> = {}): PropDrawn => {
		const { does, era, mount } = understood(
			ranks.values,
			mended(ranks.values, asked),
		);
		const paths = marches[does];
		const rides = mount === "horse";
		const shoots = does === "shoot" && ARCHERS.has(era);
		const extras: Extra[] = paths.map(({ side, i }) => ({
			seed: 1400 + i,
			age: "young",
			sex: 1,
			hair: "crop",
			skin: 0.46 + (i % 5) * 0.05,
			mount,
			...dress(era, side),
			...(shoots && { free: true as const }),
		}));
		const cast = makeCrowd(model, extras);
		const [width, high, depth] = rankSize;
		const lies = high / 2;
		const object = new Group();
		object.matrixAutoUpdate = false;
		object.add(cast.object);
		// All the soldiers have one build. Sample each gait once and play it by distance travelled.
		const { built, scale } = members(model, [extras[0]!])[0]!;
		const motion = (
			gait?: typeof built.run,
			adjust?: Adjust,
			seconds = 8,
			often = 2,
		) =>
			cast.cycle(
				gait?.seconds ?? seconds,
				often * seconds,
				() => ({ at: [0, 0], yaw: 0 }),
				{},
				(_, pose, t) => {
					adjust?.(_, pose, t);
					if (!gait) return;
					const { bones } = pose;
					const step = gait.at(t);
					bones.hips.copy(step.hips);
					bones.turns.clear();
					for (const [name, turn] of step.turns) bones.turns.set(name, turn);
				},
			);
		const stand = motion(),
			walk = motion(built.walk),
			run = motion(built.run);
		/** Those who fall lie there: one frame more than it takes, so that it does not begin again. */
		const falling = (how: "flat" | "prone") => {
			const [frames, long] = [24, FLAT];
			return cast.cycle(long * (1 + 1 / frames), frames + 1, (t) => ({
				at: [0, 0],
				yaw: 0,
				startle: { how, since: t, long },
			}));
		};
		// (Riders keep the saddle: the arrows come down about them.)
		const hurt = does === "under-fire" && !rides ? hits : [];
		const struck = new Map(hurt.map((it) => [it.i, it] as const));
		const falls = struck.size
			? { flat: falling("flat"), prone: falling("prone") }
			: undefined;
		const lots = shoots
			? Array.from({ length: LOTS }, (_, lot) =>
					motion(
						undefined,
						(own, pose, t) => shooting(own, pose, shotAt(lot, t), OVER, false),
						SHOOTING,
						12,
					),
				)
			: undefined;
		function onFoot(since: number, ground: Ground = level) {
			const t = Math.max(0, since);
			paths.forEach(({ stops, phase, delay }, i) => {
				const { x, z, from: a, goes } = onWay(stops, t);
				const yaw = (-a.spin * Math.PI) / 180;
				const at = [x, -lies + ground(x, z), z] as const;
				const hit = struck.get(i);
				if (hit && t >= hit.at) {
					const since = Math.min(t - hit.at, FLAT);
					falls![hit.prone ? "prone" : "flat"](i, at, yaw, since);
					return;
				}
				if (lots) {
					lots[i % LOTS]!(i, at, yaw, Math.min(t, SHOOTING - 1));
					return;
				}
				if (!goes) {
					stand(i, at, yaw, (Number.isFinite(t) ? t : a.at) + 8 * phase);
					return;
				}
				const { to: b, u } = goes;
				const length = Math.hypot(b.x - a.x, b.z - a.z);
				const dt = b.at - a.at;
				const fast = length / dt > 1.8;
				const speed = scale * (fast ? built.run : built.walk).speed;
				const step = fast ? run : walk;
				step(i, at, yaw, (u * length) / speed + delay);
			});
		}
		const pose = rides ? cavalry(cast, paths, does, -lies, shoots) : onFoot;
		const riderAt = formation(does);
		const more = shoots
			? volley(cast, paths.length, {
					lies,
					high: rides ? 2.3 : 1.5,
					at: (i, time) =>
						rides ? riderAt(paths[i]!, time) : onWay(paths[i]!.stops, time),
					clock: (i, time) =>
						rides ? (riderAt(paths[i]!, time).on?.since ?? -Infinity) : time,
				})
			: does === "under-fire"
				? shower(
						cast,
						lies,
						paths.map((one) => (rides ? riderAt(one, 0) : onWay(one.stops, 0))),
						hurt,
					)
				: undefined;
		if (more) object.add(more.object);
		function draw(since: number, ground: Ground = level) {
			pose(since, ground);
			more?.draw(Math.max(0, since), ground);
		}
		draw(0);
		return {
			object,
			lies,
			floats: 0,
			grips: {
				left: { palm: [width / 2, 0, 0], into: [-1, 0, 0] },
				right: { palm: [-width / 2, 0, 0], into: [1, 0, 0] },
				thick: depth / 2 + 0.01,
			},
			bulks: () => [],
			runs: (since, _, ground) => draw(since, ground),
			dispose() {
				cast.dispose();
				more?.dispose();
			},
		};
	};
