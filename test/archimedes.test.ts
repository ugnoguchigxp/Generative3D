import { expect, test } from "bun:test";
import { join } from "node:path";
import { Matrix4, Vector3 } from "three";
import tale from "../scripts/play/tales/archimedes.json" with { type: "json" };
import { isMp3 } from "../scripts/sound/mp3";
import { eventOf, recordingsOf, saidIn, takesOf } from "../scripts/sound/score";
import { scores } from "../scripts/sound/scores";
import {
	bath,
	fallingWater,
	lipTransit,
	solveWater,
} from "../src/algorithms/vessel-water";
import { form } from "../src/play";
import { sectionAt } from "../src/props/screens/cutbalance";
import { archimedes } from "../src/props/modelled/archimedes";
import { playedAt, playing } from "../src/props/modelled/playing";
import { fileOf, type Model } from "../src/props/modelled/plans";
import { vesselTrial } from "../src/props/modelled/vessel-water";

const score = scores.archimedes!;

test.each(Object.keys(archimedes) as (keyof typeof archimedes)[])(
	"%s has a Blender source and every action uses one GLB of at most 20,000 bytes",
	async (name) => {
		const source = Bun.file(
			join(import.meta.dir, "../scripts/stage-props", name + ".blend"),
		);
		const file = Bun.file(
			join(import.meta.dir, "../src/props/modelled/assets", name + ".glb"),
		);
		expect(await source.exists()).toBe(true);
		expect(await file.slice(0, 4).text()).toBe("glTF");
		expect(file.size).toBeLessThanOrEqual(20_000);
		const model: Model = archimedes[name];
		for (const does of model.of?.of ?? [""]) {
			expect(fileOf(name, { does })).toBe(name);
			expect(Object.keys(model.plays![does]!)).not.toHaveLength(0);
		}
	},
);

test("three equal masses displace different volumes, and each trial ends at the brim", () => {
	const { metals, crown } = archimedes.refillchart.plays;
	const fraction = [1, 10.5 / 19.3, 0.7 * (10.5 / 19.3) + 0.3];
	const vessels = archimedes.dipvessel.plays;
	for (const [i, name] of (["silver", "gold", "crown"] as const).entries()) {
		const trial = vessels[name];
		const level = trial.level!;
		const missing = 1 - playedAt(level, 3.2).size[1];
		expect(missing).toBeCloseTo(0.3 * fraction[i]!, 6);
		const vessel = vesselTrial(name);
		const water = solveWater(vessel);
		expect(
			Math.max(...vessel.rim.map((_, k) => water.head(k, 0.5))),
		).toBeGreaterThan(0.015);
		expect(vessel.rim.some((_, k) => water.head(k, 1.5) > 0)).toBeFalse();
		expect(vessel.rim.filter((_, k) => water.wet(k, 1.5) > 0)).not.toHaveLength(
			0,
		);
		expect(
			vessel.rim.every((p, k) => p.canSpill || water.wet(k, 1.5) === 0),
		).toBeTrue();
		expect(water.height(0, 0, 5.5)).toBeCloseTo(0.966, 6);
		expect(playedAt(level, 5.5).size[1]).toBe(1);
		expect(playedAt(crown["bar-" + i]!, 2).size[1]).toBeCloseTo(
			fraction[i]!,
			6,
		);
	}
	expect(playedAt(metals["bar-2"]!, 10).seen).toBe(false);
	expect(playedAt(crown["bar-2"]!, 0).size[1]).toBe(0);
});

test("the bath spills over changing parts of the rim where the moving surface rises above it", () => {
	const water = solveWater(bath);
	const over = (t: number) => bath.rim.map((_, i) => water.head(i, t));
	expect(over(0).every((h) => h === 0)).toBeTrue();
	const early = over(0.4);
	const late = over(0.85);
	const a = bath.rim[early.indexOf(Math.max(...early))]!;
	const b = bath.rim[late.indexOf(Math.max(...late))]!;
	expect(Math.max(...early)).toBeGreaterThan(0.018);
	expect(Math.max(...late)).toBeGreaterThan(0.01);
	expect(a.nx * b.nx + a.nz * b.nz).toBeLessThan(0.35);
	for (const time of [0.4, 0.85]) {
		for (const [i, p] of bath.rim.entries())
			expect(water.head(i, time)).toBeCloseTo(
				Math.max(0, water.height(p.x, p.z, time) - p.y),
				8,
			);
	}
	const amounts = bath.rim.map((_, i) => water.wet(i, 2.4));
	expect(amounts.some((amount) => amount > 0)).toBeTrue();
	expect(amounts.every((amount, i) => amount >= water.wet(i, 0.5))).toBeTrue();
	expect(over(2.4).every((h) => h === 0)).toBeTrue();
	expect(water.height(0, 0, 3.6)).toBeLessThan(bath.initial);
	const lip = fallingWater(a, 0.02, lipTransit);
	const first = fallingWater(a, 0.02, lipTransit + 0.16);
	const second = fallingWater(a, 0.02, lipTransit + 0.32);
	expect(second.y).toBeLessThan(lip.y - 2 * (lip.y - first.y));
	expect(second.d).toBeGreaterThan(first.d);
});

test("the bath's wet footprints appear one at a time after the overflow", () => {
	const action = archimedes.brimwater.plays[""];
	for (let i = 0; i < 3; i++) {
		const step = action["print-" + i]!;
		expect(playedAt(step, 8 + i * 0.34).seen).toBeFalse();
		expect(playedAt(step, 8.2 + i * 0.34).seen).toBeTrue();
	}
});

test("the single weight balances two or three at the corresponding mark and hangs vertically", () => {
	for (const n of [2, 3] as const) {
		const action = archimedes.notchbeam.plays[n === 2 ? "two" : "three"];
		const motion = playing(action, [0, 0, 0]);
		for (const t of [4, 0, 1.75, 0.35, 4]) {
			motion.set(t);
			motion.object.updateMatrixWorld(true);
			const right = motion.groups.get("weight-0")!;
			expect(motion.groups.get("weight-3")!.visible).toBe(n === 3);
			const at = (y: number) =>
				new Vector3(0.27, y, 0).applyMatrix4(right.matrixWorld);
			expect(at(0.91).x).toBeCloseTo(at(0.696).x, 6);
			if (t === 4) {
				expect(at(0.91).x).toBeCloseTo(0.27 * n, 6);
				expect(at(0.91).y).toBeCloseTo(0.91, 6);
			}
		}
	}
});

test("the hanging chain joins the spar and hook, the prow follows it and the stern stays afloat", () => {
	const motion = playing(archimedes.ironhand.plays[""], [0, 0, 0]);
	const at = (part: string, x: number, y: number) =>
		new Vector3(x, y, 0).applyMatrix4(motion.groups.get(part)!.matrixWorld);
	let raised: Matrix4 | undefined;
	for (const t of [2, ...Array.from({ length: 97 }, (_, i) => i / 24)]) {
		motion.set(t);
		motion.object.updateMatrixWorld(true);
		expect(
			at("chain", -0.55, 1.32).distanceTo(at("spar", -0.55, 1.32)),
		).toBeLessThan(0.00001);
		expect(
			at("chain", -0.55, 0.792).distanceTo(at("claw", -0.55, 0.792)),
		).toBeLessThan(0.00001);
		expect(
			at("hull", -0.55, 0.62).distanceTo(at("claw", -0.55, 0.62)),
		).toBeLessThan(0.00001);
		expect(at("hull", -1.61, 0.22).y).toBeCloseTo(0.22, 6);
		if (t === 2) {
			const hull = motion.groups.get("hull")!.matrixWorld;
			if (raised) expect(hull.equals(raised)).toBe(true);
			raised = hull.clone();
			expect(at("hull", -0.55, 0.62).y).toBeGreaterThan(1);
		}
	}
	expect(at("hull", -0.55, 0.62).y).toBeCloseTo(0.62, 6);
});

test("the text is perpendicular and the thin script remains when the prayer layer is lifted", () => {
	const { read, reuse } = archimedes.underleaf.plays;
	expect(playedAt(reuse.vellum, 0).turn).toBe(90);
	expect(playedAt(reuse.vellum, 2).turn).toBe(0);
	expect(playedAt(read.vellum, 0.68).turn).toBe(0);
	expect(playedAt(read.vellum, 1.33).turn).toBeCloseTo(45);
	expect(playedAt(read.vellum, 2).turn).toBe(90);
	expect(playedAt(read.prayer, 2).seen).toBe(true);
	expect(playedAt(read.prayer, 2.3).seen).toBe(false);
	expect(playedAt(read.under, 2.3).seen).toBe(true);
});

test("the bracket and two red tiles precede the answer by at least three seconds", () => {
	const { bracket, cone, sphere } = archimedes.sixparts.plays[""];
	expect(playedAt(bracket, 1).seen).toBe(true);
	expect(playedAt(cone, 1).seen).toBe(false);
	expect(playedAt(cone, 2.1).seen).toBe(true);
	expect(playedAt(sphere, 5.1).seen).toBe(false);
	expect(playedAt(sphere, 5.4).seen).toBe(true);
});

test("the lower corner remains on the floor on the way to both readings", () => {
	for (const { vellum } of Object.values(archimedes.underleaf.plays)) {
		for (let i = 0; i <= 200; i++) {
			const { turn, to } = playedAt(vellum, i / 100);
			const angle = (turn * Math.PI) / 180;
			const bottom =
				0.92 +
				to[1] -
				0.725 * Math.abs(Math.sin(angle)) -
				0.92 * Math.abs(Math.cos(angle));
			expect(Math.abs(bottom)).toBeLessThan(0.0003);
		}
	}
});

test("areas balance for every cut and mirror slices of the cylinder meet at the first mark", () => {
	for (let i = 0; i <= 100; i++) {
		const depth = i / 100;
		const { ball, cone, left, right } = sectionAt(depth);
		expect((ball ** 2 + cone ** 2) * left).toBeCloseTo(right, 10);
		expect((right + sectionAt(1 - depth).right) / 2).toBeCloseTo(1, 10);
	}
	expect(sectionAt(0.5)).toEqual({ ball: 0.5, cone: 0.5, left: 2, right: 1 });
});

test("the enlarged waterlines preserve the difference for a 20 cm opening", () => {
	const { liquid, detail, upper } = archimedes.rimscale.plays[""];
	const pure = 1000 / 19.3;
	const mixed = 700 / 19.3 + 300 / 10.5;
	const mm = (10 * (mixed - pure)) / (100 * Math.PI);
	expect(mm).toBeCloseTo(0.41, 2);
	expect(playedAt(liquid, -1).to[1] / 1.32).toBeCloseTo(mm / 200, 7);
	expect(playedAt(detail, -1).seen).toBe(false);
	expect(playedAt(detail, 2).seen).toBe(true);
	expect(playedAt(upper, 2).size[1] - 1).toBeCloseTo(mm, 7);
});

test("the wetted weight rises, then the red crown rises on either side and balances again in air", () => {
	const { one, pair, swap, lift } = archimedes.crownscale.plays;
	expect(playedAt(one["tub-0"]!, 4).seen).toBe(false);
	expect(playedAt(one["tub-1"]!, 4).seen).toBe(true);
	expect(playedAt(one.arm!, 4).turn).toBeLessThan(0);
	for (const [i, trial] of [pair, swap].entries()) {
		const motion = playing(trial, [0, 0, 0]);
		const at = (name: string, x: number, y: number) =>
			motion.placed(name, new Vector3(x, y, 0));
		for (const t of [4, 0, 1.7, 2, 2.35, 2.7, 4]) {
			motion.set(t);
			const red = at("red", -0.92, 1.755);
			const white = at("white", 0.92, 1.755);
			expect(Math.sign(red.x)).toBe(i ? 1 : -1);
			expect(red.y > white.y).toBe(t > 2);
			for (const [side, x] of [-0.92, 0.92].entries()) {
				const cord = "cord-" + side;
				const leaf = "leaf-" + side;
				expect(at(cord, x, 1.94).distanceTo(at("arm", x, 1.94))).toBeLessThan(
					1e-6,
				);
				expect(at(cord, x, 1.28).distanceTo(at(leaf, x, 1.28))).toBeLessThan(
					1e-6,
				);
				expect(at(cord, x, 1).x).toBeCloseTo(side === i ? red.x : white.x, 6);
				if (t >= 1.7) {
					expect(at(cord, x, 1).y).toBeGreaterThan(0.135);
					expect(at(leaf, x, 1.21).y).toBeLessThan(0.8);
				}
			}
		}
	}
	for (const name of Object.keys(swap))
		expect(playedAt(lift[name]!, 0)).toEqual(playedAt(swap[name]!, 4));
	expect(playedAt(lift.arm!, 4).turn).toBe(0);
	expect(playedAt(lift.arm!, 4).to[1]).toBe(0);
});

test("the physical models, cast and both voices are in the play with the intended sound cues", () => {
	const work = form.parse(tale);
	const lines = saidIn(work, score.heard);
	expect(lines).toHaveLength(73);
	expect(
		lines.filter((it) => it.who === "letter").map((it) => it.events),
	).toEqual([["s2b4voice"], ["buoyancy-start-voice"], ["s9b4voice"]]);
	expect(work.cast.map(({ id }) => id)).toEqual(["letter", "hieron"]);
	for (const { id, person } of work.cast) {
		expect(person.portrait).toBe(true);
		expect(
			work.scenes.some(
				({ begins, seen, beats }) =>
					seen === "as-film" &&
					typeof begins === "object" &&
					Object.hasOwn(begins.at, id) &&
					beats.some(({ events }) =>
						events.some((event) => event.do === "shot" && event.on === id),
					),
			),
			id,
		).toBe(true);
	}
	expect([...new Set(work.props.map((it) => it.prop))].sort()).toEqual(
		[
			"wreathscale",
			"brimwater",
			"dipvessel",
			"refillchart",
			"rimscale",
			"crownscale",
			"letter",
			"mug",
			"pen",
		].sort(),
	);
	expect(Object.keys(score.heard.scenes)).toEqual(
		work.scenes.map((it) => it.id),
	);
	expect(score.heard.closing).toBe("music-end-1");
	// (And the title before them.)
	expect(work.scenes).toHaveLength(12);
	const takes = new Set(
		Object.entries(score.sounds).flatMap(([id, sound]) => takesOf(id, sound)),
	);
	for (const { id } of work.scenes) {
		const { music, around } = score.heard.scenes[id]!;
		expect(music).toEqual([`music-${id}-1`]);
		expect(around).toHaveLength(1);
		for (const clip of [...music, ...around])
			expect(takes.has(clip)).toBe(true);
	}
	expect(score.heard.deeds).toHaveLength(25);
	for (const id of ["one-wet", "plunge", "reverse", "lift"]) {
		const beat = work.scenes.flatMap((s) => s.beats).find((b) => b.id === id)!;
		const speech = beat.events.find((e) => e.do === "narrate")!;
		expect(speech.voice!.after!).toBeGreaterThanOrEqual(3.5);
		const show = beat.events.find((e) => e.do === "comeOpen")!;
		expect(
			score.heard.deeds.some(
				(e) => e.event === show.id && e.after === (id === "lift" ? 3.55 : 2),
			),
		).toBe(true);
	}
	for (const { event, clip } of score.heard.deeds) {
		expect(eventOf(work, event)).toBe(event);
		expect(takes.has(clip)).toBe(true);
	}
});

test("the episode has an MP3 for every voice, effect, ambience and movement", async () => {
	const folder = join(import.meta.dir, "..", recordingsOf(score));
	const needed = new Set(
		saidIn(form.parse(tale), score.heard).map(({ name }) => "voices/" + name),
	);
	for (const steps of Object.values(score.heard.steps))
		for (const clip of steps) needed.add(clip);
	if (score.heard.closing) needed.add(score.heard.closing);
	for (const { music, around } of Object.values(score.heard.scenes))
		for (const clip of [...music, ...around]) needed.add(clip);
	for (const { clip } of score.heard.deeds) needed.add(clip);
	for (const clip of needed) {
		const file = Bun.file(join(folder, clip + ".mp3"));
		expect(isMp3(await file.slice(0, 4096).bytes()), clip).toBe(true);
	}
});
