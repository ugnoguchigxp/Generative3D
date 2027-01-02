import { expect, test } from "bun:test";
import { stepAt } from "../src/play/ways";
import { boat } from "../src/things/boat";
import { readPart } from "../scripts/film/json/source";
import type { Crew, Paths, Timing } from "../scripts/film/vinland/parts";

const { stations, watchAt } = await readPart<Crew>("works/vinland/crew.json");
const { paths } = await readPart<Paths>("works/vinland/paths.json");
const { lines, lead, moment } = await readPart<Timing>(
	"works/vinland/timing.json",
);

test("三十五人の語り、帆上げ、帰路では全員が持ち場に着き、浜には無人の船が残る", () => {
	const spoken = lines.find((l) => l.text.includes("三十五人"))!;
	for (let dt = 0; dt < spoken.seconds; dt += 1 / 24) {
		const shot = moment(lead + spoken.at + dt);
		expect(watchAt(shot.i).all).toBeTrue();
	}
	for (const cut of [1, 55, 74, 83, 153, 155, 157, 170, 171]) {
		const view = watchAt(cut);
		expect(
			view.sailing && view.all && view.foreRail && view.aftRail,
		).toBeTrue();
	}
	for (const cut of [11, 13, 18, 20, 34, 80, 81, 158, 162, 165]) {
		expect(Object.values(watchAt(cut)).some(Boolean)).toBeFalse();
	}
});

test("船倉に載せた木材の両脇を空け、歩く二人とレイフの間隔を保つ", () => {
	const knarr = boat({ kind: "sail", rig: "knarr", hoist: 0 });
	const stern = knarr.spots!.aft!.at[2];
	const { aft, fore, waist, captain, lookout, elder } = stations;
	const spots = [...aft, ...fore, ...waist];
	const places = [
		captain,
		lookout,
		elder,
		...spots.map(([, x, z]) => [x, z] as const),
	];
	for (const [i, [x, z]] of places.entries()) {
		for (const [a, b] of places.slice(i + 1))
			expect(Math.hypot(x - a, z - b)).toBeGreaterThan(0.57);
	}
	for (const [, x] of waist)
		expect(Math.abs(x)).toBeGreaterThan(knarr.spots!.hold!.wide / 2 - 0.02);
	const moving = paths.filter((row) => row.cut === 54);
	expect(moving.map((row) => row.role)).toEqual(["sailor", "tyrkir"]);
	const fixed = [
		...spots.map(([, x, z]) => [x, z] as const),
		[0, stern + 0.56] as const,
	];
	for (const { way } of moving) {
		for (let k = 0; k < 96; k++) {
			const [along, across] = stepAt(way, k / 24).at;
			const x = -across,
				z = stern + along;
			expect(Math.abs(x)).toBeLessThan(1);
			for (const [a, b] of fixed)
				expect(Math.hypot(x - a, z - b)).toBeGreaterThan(0.5);
		}
	}
});
