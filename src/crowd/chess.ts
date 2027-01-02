/** Thirty boards from scripts/stage-props/chess.py. The same tables, clocks and chairs
 * are there once everyone has left. */
import { Vector3 } from "three";
import type { PropDrawn } from "../player";
import { drawnModel } from "../props/modelled";
import { kindOf } from "../props/modelled/plans";
import { dice } from "../people/asked";
import type { Model } from "../people/model";
import { arm, laid } from "../acting/arms";
import { type Extra, makeCrowd } from "./index";

const tables = drawnModel("chessrows");
const spacing = 1.02,
	aisle = 0.85,
	pitch = 1.72,
	distance = 0.6;

export const chessrows =
	(model: Model) =>
	(asked: Readonly<Record<string, unknown>> = {}): PropDrawn => {
		const hall = tables(asked);
		if (kindOf("chessrows", asked) === "seats-empty") return hall;
		const random = dice(1989);
		const seats = Array.from({ length: 60 }, (_, i) => {
			const board = Math.floor(i / 2);
			const x =
				((board % 6) - 2.5) * spacing + (board % 6 < 3 ? -aisle : aisle);
			const z = (Math.floor(board / 6) - 2) * pitch;
			const side = i % 2 ? 1 : -1;
			const person: Extra = {
				seed: 7719 + i,
				sex: random.next() < 0.68 ? 1 : -1,
				age: random.of([
					"young",
					"middle",
					"young",
					"middle",
					"elder",
				] as const),
				outfit: random.of([
					"jumper",
					"shirt",
					"suit",
					"tee",
					"jumper",
				] as const),
			};
			return {
				person,
				at: [x, -hall.lies, z + side * distance] as const,
				yaw: (side === 1 ? Math.PI : 0) + random.in(-0.08, 0.08),
				delay: random.in(0, 8),
				how:
					random.next() < 0.35
						? "think"
						: i % 2 === board % 2
							? "reach"
							: "wait",
			} as const;
		});
		const players = makeCrowd(
			model,
			seats.map(({ person }) => person),
		);
		hall.object.add(players.object);
		const motion = (how: (typeof seats)[number]["how"]) =>
			players.cycle(
				8,
				16,
				(t) => ({
					at: [0, 0.29],
					yaw: 0,
					sits: {
						kind: "chair",
						on: "seat",
						high: 0.4575,
						back: 0.29,
						how: 1,
						drawn: 0,
						draws: 0,
					},
					looks: { at: "board", how: 1 },
					manners: {
						arms: [],
						weight: 0,
						rests: [
							{
								how: "forward",
								much: 0.58 + 0.22 * Math.cos((t * Math.PI) / 4),
							},
						],
					},
					...(how === "think" && {
						gesture: { how: "think", since: t + 2, long: 12 },
					}),
				}),
				{ seen: () => new Vector3(0, 0.77, distance) },
				(built, { bones, root }, t) => {
					// Rest at the near edge. Only one of the two reaches over the board.
					const part =
						how === "reach" ? Math.max(0, Math.cos((t * Math.PI) / 4)) ** 2 : 0;
					const along = new Vector3(-0.5, 0, 1).normalize();
					const palm = new Vector3(
						0.17 - 0.12 * part,
						0.793 + 0.12 * part,
						0.31 + 0.2 * part,
					).applyMatrix4(root.clone().invert());
					const target = { palm, into: new Vector3(0, -1, 0), along };
					laid(
						bones,
						arm(bones, built, "left", target, {
							aside: 36,
							curl: 0.2,
							along,
							firm: 1,
							low: 0.7,
						}).turns,
						1,
					);
				},
			);
		const plays = {
			wait: motion("wait"),
			reach: motion("reach"),
			think: motion("think"),
		};
		function draw(t: number) {
			seats.forEach(({ at, yaw, delay, how }, i) =>
				plays[how](i, at, yaw, t + delay),
			);
		}
		draw(0);
		return {
			...hall,
			runs(since, second) {
				hall.runs?.(since, second);
				draw(second ?? (Number.isFinite(since) ? since : 0));
			},
			dispose() {
				players.dispose();
				hall.dispose();
			},
		};
	};
