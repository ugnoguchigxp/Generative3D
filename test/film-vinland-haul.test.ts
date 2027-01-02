import { expect, test } from "bun:test";
import { Vector3 } from "three";
import { readPart } from "../scripts/film/json/source";
import type { Haul, Script, Timing } from "../scripts/film/vinland/parts";

const { haulAt } = await readPart<Haul>("works/vinland/haul.json");
const { moment } = await readPart<Timing>("works/vinland/timing.json");
const { fps } = await readPart<Script>("works/vinland/script.json");

test("二度の帆綱の持ち替えで左右の掌を向かい合わせ、片手で引く間にもう片手を外から戻す", () => {
	for (const start of [130, 159]) {
		let previous = haulAt(0);
		for (let k = 0; k < 4 * fps; k++) {
			const b = moment(start + k / fps);
			expect(b.i).toBe(start === 130 ? 28 : 35);
			const a = haulAt(b.u);
			const axis = new Vector3(Math.sin(a.tilt), Math.cos(a.tilt), 0);
			const hand = (side: "right" | "left") => new Vector3(...a[side].to);
			expect(hand("left").distanceTo(hand("right"))).toBeGreaterThan(0.2);
			expect(a.left.palm[0]).toBeLessThan(0);
			expect(a.right.palm[0]).toBeGreaterThan(0);
			expect(a.left.held).not.toBe(a.right.held);
			for (const side of ["right", "left"] as const) {
				const grip = a[side];
				const pos = hand(side);
				expect(pos.distanceTo(new Vector3(...previous[side].to))).toBeLessThan(
					0.04,
				);
				if (!grip.held) continue;
				expect(grip.curl).toBeGreaterThan(0.85);
				const contact = new Vector3(...grip.contact);
				expect(
					contact
						.clone()
						.sub(new Vector3(...a.anchor))
						.cross(axis)
						.length(),
				).toBeLessThan(1e-6);
				const offset = contact.clone().sub(pos);
				expect(offset.length()).toBeLessThan(0.035);
				expect(offset.dot(new Vector3(...grip.palm))).toBeGreaterThan(0);
				if (previous[side].held) {
					const moved = pos.sub(new Vector3(...previous[side].to));
					const rope = new Vector3(...a.anchor).sub(
						new Vector3(...previous.anchor),
					);
					expect(moved.distanceTo(rope)).toBeLessThan(1e-6);
				}
			}
			previous = a;
		}
	}
});
