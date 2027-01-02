import { expect, test } from "bun:test";
import { Vector3 } from "three";
import { type Page, writer } from "../film/writing";
import { acting } from "../src/acting/act";
import type { Around } from "../src/player";
import roles from "../examples/film/song/cast.json" with { type: "json" };
import { placed } from "./acting.fixture";
import { one } from "./acting-two.fixture";

const TOP = 0.78;

test("縦書きの字の場所を渡すと、筆先がそこへ行き、指は軸をつまんだまま", () => {
	const person = one(roles["shen-old"] as Parameters<typeof one>[0]);
	const act = acting(person.built);
	const pens = writer(undefined, { wide: 0.31, deep: 0.4 });
	const gaps: number[] = [];
	// 右の列の上から下へ、次の列の上へ。最後は、左のはし。
	for (const [x, z] of [
		[-0.112, 0.03],
		[-0.112, -0.05],
		[-0.112, -0.13],
		[-0.076, 0.03],
		[0.1, -0.05],
	] as const) {
		const page: Page = {
			at: [-0.03, -0.14],
			high: TOP,
			since: 6,
			mark: [x, 0.001, z],
		};
		const around = {
			groundAt: () => 0,
			sits: () => false,
			seen: (name: string) =>
				name === "seat"
					? new Vector3(0, 0.46, -0.72)
					: pens.seen(page).page.clone(),
			...pens.around,
		} as unknown as Around;
		const acted = act(
			{
				at: [0, -0.72],
				yaw: 0,
				looks: { at: "page", before: "page", how: 1 },
				feels: { mood: "calm", before: "calm", how: 1, since: 5, was: 5 },
				sits: {
					on: "seat",
					kind: "chair",
					high: 0.46,
					back: 0.1,
					how: 1,
					draws: 0,
					drawn: 0,
				},
				...pens.now(page),
			},
			2,
			around,
		);
		const tip = new Vector3(0, 0, 0.1).applyMatrix4(acted.holds!);
		const asked = new Vector3(-0.03 + x, TOP + 0.003, -0.14 + z);
		expect(tip.distanceTo(asked)).toBeLessThan(0.001);
		const finger = placed(person, acted)
			.joint("right_hand_index_3")
			.applyMatrix4(acted.holds!.clone().invert());
		gaps.push(Math.hypot(finger.x, finger.y));
	}
	pens.dispose();
	expect(Math.max(...gaps)).toBeLessThan(0.03);
	expect(Math.max(...gaps) - Math.min(...gaps)).toBeLessThan(0.001);
});
