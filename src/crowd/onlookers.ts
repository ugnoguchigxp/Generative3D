/** A few people standing on a level mark. Only scenes placing the group have them. */
import { Group } from "three";
import type { Bulk, PropDrawn } from "../player";
import { dice } from "../people/asked";
import type { Model } from "../people/model";
import { type Extra, makeCrowd } from "./index";
import { across, deep, layout } from "./plan";

const turn = {
	front: 0,
	back: Math.PI,
	left: -Math.PI / 2,
	right: Math.PI / 2,
};
type Asked = Readonly<Record<string, unknown>>;
export const standing =
	(model: Model) =>
	(asked: Asked = {}): PropDrawn => {
		const { seed, count, columns, rows, age, facing, does, size } =
			layout(asked);
		const lies = size[1] / 2,
			yaw = turn[facing];
		const random = dice(seed);
		const places = Array.from({ length: count }, (_, i) => {
			const row = Math.floor(i / columns);
			const n = Math.min(columns, count - row * columns);
			const x =
				((i % columns) - (n - 1) / 2) * across + random.in(-0.055, 0.055);
			const z = ((rows - 1) / 2 - row) * deep + random.in(-0.05, 0.05);
			const at = [
				x * Math.cos(yaw) + z * Math.sin(yaw),
				-lies,
				z * Math.cos(yaw) - x * Math.sin(yaw),
			] as const;
			const person: Extra = {
				seed: Math.floor(random.in(1, 1000000000)),
				...(age !== "mixed" && { age }),
			};
			return {
				person,
				at,
				yaw:
					yaw -
					Math.atan2(x, 5 - z + (rows * deep) / 2) +
					random.in(-0.12, 0.12),
				delay: random.in(0, 8),
			};
		});
		const cast = makeCrowd(
			model,
			places.map((p) => p.person),
		);
		const object = new Group();
		object.matrixAutoUpdate = false;
		object.add(cast.object);
		const clap = does === "clap";
		const play = cast.cycle(clap ? 3 : 8, clap ? 36 : 16, (t) => ({
			at: [0, 0],
			yaw: 0,
			...(clap && { gesture: { how: "clap", since: t, long: 3 } }),
		}));
		const shadows: Bulk[] = places.map(({ at: [x, y, z] }, i) => ({
			from: [x, y + 0.15, z],
			to: [x, y + cast.body(i).tall! - 0.1, z],
			round: 0.16,
		}));
		function draw(t: number) {
			places.forEach(({ at, yaw, delay }, i) => play(i, at, yaw, t + delay));
		}
		draw(0);
		return {
			object,
			lies,
			floats: 0,
			grips: {},
			bulks: () => shadows,
			runs(since, second) {
				draw(second ?? (Number.isFinite(since) ? since : 0));
			},
			dispose: cast.dispose,
		};
	};
