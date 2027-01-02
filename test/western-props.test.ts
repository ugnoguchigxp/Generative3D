import { expect, test } from "bun:test";
import { Vector3 } from "three";
import { roomFor } from "../src/stages/rooms/plan";
import { handSkin, palmOf, placed } from "./acting.fixture";
import {
	extremes,
	middleOf,
	offGrip,
	played,
	things,
} from "./acting-two.fixture";

test.each(["rifle", "shotgun"] as const)(
	"both hands support the %s during walking and showing, without swinging it end over end",
	(what) => {
		for (const performer of [extremes.tall, extremes.short]) {
			const scene = played(
				[performer, extremes.old],
				[
					{ do: "pickUp", who: "one", what },
					{ do: "walk", who: "one", to: "table" },
					{ do: "use", who: "one", what, how: "show" },
					{ do: "putDown", who: "one", what },
				],
				{ one: "here", two: "beside", [what]: "here" },
			);
			const actor = scene.cast.one;
			const hands = (["left", "right"] as const).map(
				(side) => [side, palmOf(actor, side)] as const,
			);
			const moments = scene.events
				.filter(({ id }) => id === "e1" || id === "e2")
				.flatMap(({ from, to }) =>
					[0.25, 0.5, 0.75].map((part) => from + (to - from) * part),
				);
			const samples = moments.map((second) => {
				const { acted, now } = scene.at("one", second);
				const grip = acted.holds!;
				const body = placed(actor, acted);
				for (const [side, skin] of hands) {
					const palm = middleOf(body.shape(skin));
					expect(
						offGrip(things[what].grips, now.turned, side, palm, grip)!,
					).toBeLessThan(0.01);
				}
				return new Vector3(1, 0, 0).transformDirection(grip);
			});
			const inShow = samples.slice(3);
			for (const axis of inShow) {
				expect(Math.abs(axis.y)).toBeLessThan(0.2);
				expect(axis.dot(inShow[0]!)).toBeGreaterThan(0.99);
			}
			const second = moments.at(-1)!;
			const held = scene.at("one", second).acted.holds!.elements.slice();
			scene.at("one", 0);
			expect(Array.from(scene.at("one", second).acted.holds!.elements)).toEqual(
				held,
			);
		}
	},
);

test.each(["rifle", "shotgun"] as const)(
	"both hands on the %s stay above the tabletop when taking and setting it down",
	(what) => {
		const { stage } = roomFor({ table: "wood", wide: 8, deep: 7 });
		const top = stage.places!["table-middle"]!.high!;
		const scene = played(
			[
				{ seed: 83129, sex: -0.78, age: 52, body: { height: 0.44 } },
				extremes.old,
			],
			[
				{ do: "pickUp", who: "one", what },
				{ do: "putDown", who: "one", what, at: "table-middle" },
			],
			{ one: "behind-table", two: "floor-middle", [what]: "table-middle" },
			{ floor: stage },
		);
		const actor = scene.cast.one;
		const hands = (["left", "right"] as const).map((side) => ({
			side,
			palm: palmOf(actor, side),
			skin: handSkin(actor, side),
		}));
		for (const { from, to } of scene.events) {
			for (const part of [0.46, 0.5, 0.56]) {
				const { acted, now } = scene.at("one", from + (to - from) * part);
				const body = placed(actor, acted);
				for (const { side, palm, skin } of hands) {
					const near = offGrip(
						things[what].grips,
						now.turned || now.lift?.lies.turned,
						side,
						middleOf(body.shape(palm)),
						acted.holds!,
					)!;
					expect(near).toBeLessThan(0.012);
					const vertices = body.shape(skin);
					let lowest = Infinity;
					for (let i = 1; i < vertices.length; i += 3)
						lowest = Math.min(lowest, vertices[i]!);
					expect(lowest).toBeGreaterThan(top);
				}
			}
		}
	},
);
