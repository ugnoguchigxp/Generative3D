/** Both sides of the same leaf. Keep the hand on it long enough to start it, then clear the edge. */
import { expect, test } from "bun:test";
import { roomFor } from "../src/stages/rooms/plan";
import { placed } from "./acting.fixture";
import { played } from "./acting-two.fixture";

test.each(["push", "pull"])(
	"%s: the hand reaches the door and the body clears the moving leaf and jambs",
	(how) => {
		const pull = how === "pull";
		const { stage } = roomFor({ entrance: "swing", table: "none" });
		const guest = {
			seed: 3209,
			sex: -1,
			age: 29,
			body: { height: 0.1, weight: 0, muscle: 0, shoulderWidth: 0 },
		};
		const scene = played(
			[guest, { seed: 3 }],
			[
				{ do: "use", what: "door", how: "open", who: "one" },
				{ do: "walk", to: pull ? "outside-door" : "floor-middle", who: "one" },
			],
			{ one: pull ? "inside-door" : "outside-door", two: "by-the-window" },
			{ floor: stage },
		);
		const { built } = scene.cast.one;
		const [x, z] = stage.fixtures!.door!.at;
		const walk = scene.events[1]!.from;
		let touch = Infinity;
		let gap = Infinity;
		let head = Infinity;
		let knob = Infinity;
		for (let frame = 0; frame / 24 < scene.seconds; frame++) {
			const time = frame / 24;
			const { acted } = scene.at("one", time);
			const body = placed(scene.cast.one, acted);
			// The default door is in the left wall, 4 cm thick and hung 40.2 cm off centre.
			const turn = (scene.scene(time).all.things.get("door")!.much ?? 0) * 1.5;
			const c = Math.cos(turn);
			const s = Math.sin(turn);
			if (time < walk)
				head = Math.min(head, (pull ? 1 : -1) * (body.joint("head").x - x));
			for (const piece of [built.skin, built.fists.left, built.fists.right]) {
				const points = body.shape(piece);
				for (let i = 0; i < points.length; i += 3) {
					const across = z - points[i + 2]! + 0.402;
					const into = points[i]! - x;
					const u = across * c + into * s;
					const v = into * c - across * s;
					const leaf = Math.max(-u, u - 0.804, -v - 0.04, v);
					gap = Math.min(gap, leaf);
					if (time < walk && piece === built.fists.left)
						touch = Math.min(touch, leaf);
					if (pull && turn > 0.05 && turn < 0.16 && piece === built.fists.left)
						knob = Math.min(
							knob,
							Math.hypot(u - 0.744, points[i + 1]! - 0.98, v - 0.044),
						);
					if (into >= -0.16 && into <= 0)
						gap = Math.min(
							gap,
							0.406 - Math.abs(across - 0.402),
							2.006 - points[i + 1]!,
						);
				}
			}
		}
		expect(gap).toBeGreaterThanOrEqual(0);
		if (pull) expect(knob).toBeLessThan(0.03);
		else expect(touch).toBeLessThan(0.01);
		expect(head).toBeGreaterThan(0.15);
	},
);
