/** The empty stepped hall of scripts/stage-props/asking.py, with a bench on each tier.
 * The same audience is there before and after the laughter. */
import { Vector3 } from "three";
import type { PropDrawn } from "../player";
import { drawnModel } from "../props/modelled";
import { kindOf } from "../props/modelled/plans";
import { dice } from "../people/asked";
import type { Model } from "../people/model";
import { type Extra, makeCrowd } from "./index";
import {
	arc,
	benchHeight,
	centre,
	level,
	radius,
	tierBenches,
} from "./benches";

const wood = drawnModel("tierseats");

function audience(who: string, middle: number) {
	const students = who === "students" || who === "laughing",
		uniforms = who === "uniforms";
	const random = dice(1845);
	const rows: {
		person: Extra;
		at: [number, number, number];
		yaw: number;
		delay: number;
	}[] = [];
	for (let row = 0; row < 4; row++) {
		// The longest shoe reaches 56 cm in front of the seated hips.
		const r = radius(row) + 0.56;
		const count = [4, 6, 7, 7][row]!;
		for (let j = 0; j < count; j++) {
			const a = arc * ((2 * (j + 0.5 + random.in(-0.08, 0.08))) / count - 1);
			const i = rows.length;
			const sex = students || uniforms || random.next() < 0.6 ? 1 : -1;
			const person: Extra = {
				seed: 1741 + 13 * i,
				sex,
				age:
					students || uniforms
						? "young"
						: random.of(["young", "middle", "middle", "elder"] as const),
				outfit: uniforms
					? "uniform"
					: sex === 1
						? random.of(["suit", "shirt", "suit", "jumper"] as const)
						: random.of(["dress", "jumper", "suit"] as const),
				skin: random.in(0.18, 0.55),
				...(uniforms && {
					hairColour: "#292528",
					hair: random.of(["crop", "part"] as const),
				}),
			};
			rows.push({
				person,
				at: [r * Math.sin(a), level(row) - middle, centre - r * Math.cos(a)],
				yaw: -a + random.in(-0.1, 0.1),
				delay: random.in(0, 8),
			});
		}
	}
	return rows;
}

export const tierseats =
	(model: Model) =>
	(asked: Readonly<Record<string, unknown>> = {}): PropDrawn => {
		const who = kindOf("tierseats", asked)!;
		const hall = wood({ who: "nobody" });
		const benches = tierBenches(hall.lies);
		const dispose = () => {
			benches.dispose();
			benches.geometry.dispose();
			benches.material.dispose();
		};
		hall.object.add(benches);
		if (who === "nobody")
			return {
				...hall,
				dispose() {
					dispose();
					hall.dispose();
				},
			};
		const rows = audience(who, hall.lies);
		const group = makeCrowd(
			model,
			rows.map(({ person }) => person),
		);
		hall.object.add(group.object);
		const laughing = who === "town" || who === "laughing";
		const motion = (how?: "laugh" | "think") => {
			const duration = how === "laugh" ? 4 : 8;
			return group.cycle(
				duration,
				how ? 32 : 16,
				(t) => ({
					at: [0, 0.29],
					yaw: 0,
					sits: {
						kind: "chair",
						on: "bench",
						high: benchHeight,
						back: 0.29,
						how: 1,
						drawn: 0,
						draws: 0,
					},
					looks: { at: "speaker", how: 1 },
					...(how && {
						gesture: { how, since: t, long: duration },
					}),
				}),
				{ seen: () => new Vector3(0, 0.54, 4) },
			);
		};
		const watch = motion(),
			thinking = motion("think");
		const laugh = laughing && motion("laugh");
		function draw(since: number, second: number) {
			rows.forEach(({ at, yaw, delay }, i) => {
				if (laugh && since >= 0 && Number.isFinite(since))
					laugh(i, at, yaw, since + delay);
				else (i % 8 === 2 ? thinking : watch)(i, at, yaw, second + delay);
			});
		}
		draw(-Infinity, 0);
		return {
			...hall,
			runs(since, second) {
				draw(since, second ?? (Number.isFinite(since) ? since : 0));
			},
			dispose() {
				group.dispose();
				dispose();
				hall.dispose();
			},
		};
	};
