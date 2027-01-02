/** The colonnade of scripts/stage-props/athens.py, relative to bench-beside. */
import type { PropDrawn } from "../player";
import { drawnModel } from "../props/modelled";
import { kindOf } from "../props/modelled/plans";
import { dice } from "../people/asked";
import type { Model } from "../people/model";
import { type Extra, makeCrowd } from "./index";

const hall = drawnModel("stoa");
// Each group beneath the roof stays through the cut from the crowded square to the quiet one.
const talking = [
	[-8.3, -12.9, -7.4, -12.9],
	[-7.3, -12.8, -8.4, -12.9],
	[-7.9, -13.7, -7.8, -12.6],
	[0.6, -13.1, 1.6, -13],
	[1.7, -13, 0.6, -13.1],
	[7.4, -12.9, 8.4, -13.1],
	[8.5, -13.2, 7.4, -12.9],
	[7.8, -14.1, 8, -12.9],
	[-12.2, -3.2, -12.4, -2.2],
	[-12.4, -2.1, -12.2, -3.4],
	[12.3, -4.9, 12.4, -3.8],
	[12.5, -3.7, 12.3, -5],
	[-11.9, 6.2, -12.1, 7.3],
	[-12.2, 7.4, -11.9, 6],
	[12.1, 6.8, -2, 0],
] as const;
const cloth = ["#c2b396", "#855e52", "#78888c", "#ab8c60", "#898d6f"];
export const stoa =
	(model: Model) =>
	(asked: Readonly<Record<string, unknown>> = {}): PropDrawn => {
		const base = hall(asked);
		const who = kindOf("stoa", asked);
		if (who === "nobody") return base;
		const random = dice(422);
		const stand = (
			x: number,
			z: number,
			height: number,
			tx: number,
			tz: number,
		) => {
			const person: Extra = {
				seed: Math.floor(random.in(1, 1000000)),
				sex: 1,
				age: random.of(["young", "middle", "young", "elder"] as const),
				outfit: "tunic",
				skin: random.in(0.38, 0.71),
				coat: random.of(cloth),
			};
			return {
				person,
				at: [x - 3.61, height + 0.003 - base.lies, z + 4.16] as const,
				yaw: Math.atan2(tx - x, tz - z) + random.in(-0.14, 0.14),
				delay: random.in(0, 8),
			};
		};
		const places = talking.map(([x, z, tx, tz]) => stand(x, z, 0.45, tx, tz));
		if (who === "crowd") {
			// Keep feet centred on the 32 cm steps at 15 and 30 cm above the square.
			const jitter = () => random.in(-0.12, 0.12);
			function watch(x: number, z: number, h: number) {
				places.push(stand(x, z, h, -2.2, -3.4));
			}
			for (let i = 0; i < 23; i++)
				watch(
					-9.6 + (19.2 * i) / 22 + jitter(),
					i % 2 ? -11.22 : -10.7,
					i % 2 ? 0.15 : 0,
				);
			for (let i = 0; i < 13; i++)
				watch(
					-8.6 + (17.2 * i) / 12 + jitter(),
					i % 2 ? 13.94 : 13.28,
					i % 2 ? 0.3 : 0,
				);
			for (const side of [-1, 1]) {
				for (let i = 0; i < (side < 0 ? 14 : 15); i++)
					watch(
						side * (i % 2 ? 10.22 : 9.75),
						-9.2 + (22 * i) / 14 + jitter(),
						i % 2 ? 0.15 : 0,
					);
			}
		}
		const cast = makeCrowd(
			model,
			places.map((p) => p.person),
		);
		base.object.add(cast.object);
		const watch = cast.cycle(8, 16, () => ({ at: [0, 0], yaw: 0 }));
		const think = cast.cycle(8, 24, (t) => ({
			at: [0, 0],
			yaw: 0,
			gesture: { how: "think", since: t, long: 8 },
		}));
		function draw(t: number) {
			places.forEach(({ at, yaw, delay }, i) =>
				(i % 9 === 4 ? think : watch)(i, at, yaw, t + delay),
			);
		}
		draw(0);
		return {
			...base,
			runs(since, second) {
				draw(second ?? (Number.isFinite(since) ? since : 0));
			},
			dispose() {
				cast.dispose();
				base.dispose();
			},
		};
	};
