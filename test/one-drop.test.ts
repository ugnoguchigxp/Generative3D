import { expect, test } from "bun:test";
import { join } from "node:path";
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from "three";
import { fetched } from "../src/props/modelled/load";
import { oneDrop } from "../src/props/modelled/one-drop";
import { oneDropDesk, PEA } from "../src/props/modelled/one-drop-desk";
import { oneDropHands } from "../src/props/modelled/one-drop-hands";
import { oneDropLife } from "../src/props/modelled/one-drop-life";
import { FILL, oneDropSeen } from "../src/props/modelled/one-drop-seen";
import {
	COUNT,
	DARTS,
	WRIGGLE,
	DAYS,
	SOME,
	WAITS,
	oneDropViews,
} from "../src/props/modelled/one-drop-views";
import { fileOf, type Model } from "../src/props/modelled/plans";
import {
	playedAt,
	playing,
	type Played,
	type Plays,
} from "../src/props/modelled/playing";
import { standIn } from "./stand-ins";

const names = Object.keys(oneDrop) as (keyof typeof oneDrop)[];

test("a flock is counted as the words say: thirty rows of twenty", () => {
	const { plays, size } = oneDropLife.sheepflock;
	expect(
		Object.keys(plays[""]).filter((it) => it.startsWith("row-")),
	).toHaveLength((20 * 30) / 10);
	expect(size[2] / 30).toBeGreaterThan(1);
	// The lines that show how many wide and how many deep come later, and go along with it.
	for (const line of ["front", "side"] as const) {
		expect(playedAt(plays[""][line]!, 1).seen).toBe(false);
		expect(playedAt(plays[""][line]!, 12).seen).toBe(true);
		expect(playedAt(plays[""][line]!, 12).to[2]).toBeCloseTo(
			playedAt(plays[""]["row-0"]!, 12).to[2],
			1,
		);
	}
});

test("in the water of the lake they dart about on little legs, each its own way, and none leaves the glass", () => {
	const { plays } = oneDropViews.lakeview;
	const lake = plays[""];
	const rowers = ["rower-0", "rower-1", "rower-2"];
	// (No one over another while they are told of, or neither its legs nor its fins are seen.)
	for (let at = 0; at < 28; at += 0.25) {
		const [a, b, c] = rowers.map((part) => playedAt(lake[part]!, at).to);
		for (const [one, other] of [
			[a, b],
			[b, c],
			[a, c],
		])
			expect(
				Math.hypot(one![0] - other![0], one![1] - other![1]),
			).toBeGreaterThan(0.35);
	}
	for (const part of rowers) {
		const own = lake[part]!;
		const places = Array.from({ length: 240 }, (_, i) => playedAt(own, i / 4));
		for (const { to, seen } of places) {
			expect(seen).not.toBe(false);
			expect(Math.hypot(to[0], to[1])).toBeLessThan(0.9);
		}
		// (Up and down, and to both sides.)
		for (const axis of [0, 1] as const) {
			const all = places.map(({ to }) => to[axis]);
			expect(Math.max(...all) - Math.min(...all)).toBeGreaterThan(0.3);
		}
		for (const limb of ["leg-up", "leg-down", "fin-up", "fin-down"])
			expect(lake[`${limb}-${part.at(-1)}`]).toMatchObject({ with: part });
	}
});

test("in clean rain there is none for three days, and on the fourth there are a very few", () => {
	const { plays } = oneDropViews.rainview;
	const days = plays["rain-days"];
	const alive = (at: number) =>
		Object.entries(days).filter(
			([part, own]) =>
				part.startsWith("few-") && playedAt(own, at).seen !== false,
		).length;
	expect(SOME).toBeGreaterThan(DAYS[3]);
	expect([0, DAYS[1], DAYS[3], SOME - 0.1].map(alive)).toEqual([0, 0, 0, 0]);
	expect([SOME + 0.1, 40].map(alive)).toEqual([3, 3]);
	// One number at a time stands beside it.
	for (const [i, from] of DAYS.entries())
		expect(
			[1, 2, 3, 4].filter(
				(day) => playedAt(days[`day-${day}`]!, from + 0.1).seen !== false,
			),
		).toEqual([i + 1]);
});

test("the table of days has a sun for each: two and perhaps a third, three weeks, and four", () => {
	const all = oneDropViews.waitdays.plays[""];
	const suns = (at: number) =>
		Object.entries(all).filter(
			([part, own]) => part.startsWith("sun-") && playedAt(own, at).seen,
		).length;
	expect(
		[WAITS.antoni - 0.1, WAITS.rain - 0.1, WAITS.rain + 5].map(suns),
	).toEqual([2, 2 + 21, 2 + 21 + 4]);
});

test("a hair becomes as thick as the thumb, and the mite is filled from its head on", () => {
	const { hair } = oneDropSeen.seenclose.plays["hair-thumb"];
	expect(playedAt(hair!, 1).size[0]).toBeLessThan(0.05);
	expect(playedAt(hair!, 3).size[0]).toBe(1);
	const filled = oneDropSeen.mitefill.plays[""];
	const full = (at: number) =>
		Object.entries(filled).filter(
			([part, own]) => part.startsWith("lump-") && playedAt(own, at).seen,
		).length;
	const half = FILL.first + 14 * FILL.each;
	expect([0, FILL.first - 0.1, 30].map(full)).toEqual([0, 0, 28]);
	expect(full(half)).toBeWithin(1, 28);
});

test("no hand is over the lake or the dish until it is time, and the phial comes up full", () => {
	const dip = oneDropHands.lakedip.plays[""];
	const drip = oneDropHands.dropwork.plays["vinegar-drop"];
	for (const { hold } of [dip, drip]) {
		expect(playedAt(hold!, 0).seen).toBe(false);
		expect(playedAt(hold!, 0.5).seen).toBe(true);
	}
	const lowest = playedAt(dip.hold!, 1.4).to[1];
	expect(lowest).toBeLessThan(playedAt(dip.hold!, 0.4).to[1]);
	expect(playedAt(dip.hold!, 6).to[1]).toBeGreaterThan(lowest);
	for (const [at, full] of [
		[1, false],
		[6, true],
	] as const) {
		expect(playedAt(dip.full!, at).seen).toBe(full);
		expect(playedAt(dip.empty!, at).seen).toBe(!full);
	}
});

test("thirty parts of the pipe light up one after the other, and what swims in the first is shown larger", async () => {
	const { "": plays } = oneDropViews.pipecount.plays;
	const lit = (at: number) =>
		Object.entries(plays).filter(
			([part, own]) => part.startsWith("cell-") && playedAt(own, at).seen,
		).length;
	expect([0, COUNT.near, 30].map(lit)).toEqual([0, 1, 30]);
	expect(playedAt(plays.round!, COUNT.near + 2).size[0]).toBe(1);
	// What was seen in one, how many times, and what it comes to, one after the other.
	for (const [part, at] of [
		["thousand", COUNT.thousand],
		["thirty", COUNT.rest],
		["whole", COUNT.whole],
		["ninety", COUNT.ninety],
		["million", COUNT.million],
	] as const) {
		expect(playedAt(plays[part]!, at - 0.5).seen).toBe(false);
		expect(playedAt(plays[part]!, at + 0.1).seen).toBe(true);
	}
	// What it came to is taken again, in the place of the thousand, as many times as a whole drop is larger.
	for (const part of ["thousand", "thirty"] as const)
		expect(playedAt(plays[part]!, COUNT.drop + 0.1).seen).toBe(false);
	expect(playedAt(plays.whole!, COUNT.ninety)).toMatchObject({
		to: [-0.56, 0.82, 0],
		seen: true,
	});
});

test("a pea of water is ninety-one grains of millet, and what is in it is told after that", () => {
	// (Of the letter of the 23rd of March 1677: a pea is four and a half grains across.)
	expect(Math.floor(4.5 ** 3)).toBe(91);
	expect(1000 * 30 * 91).toBe(2_730_000);
	const { "": plays } = oneDropDesk.peadrop.plays;
	for (const part of ["large", "times", "whole"] as const) {
		expect(playedAt(plays[part]!, PEA[part] - 0.5).seen).toBe(false);
		expect(playedAt(plays[part]!, PEA[part] + 0.1).size[0]).toBe(1);
	}
});

test("on the tables: the book is written from its first line on, the drop is gone as the vinegar spreads, the box opens, and the ship goes over", () => {
	const book = oneDropDesk.minutebook.plays[""];
	const written = (at: number) =>
		[0, 1, 2, 3, 4].filter(
			(i) => playedAt(book["line-" + i]!, at).size[0] === 1,
		).length;
	const steps = [0, 3, 4.4, 6, 7.6, 9].map(written);
	expect(steps).toEqual(steps.toSorted((a, b) => a - b));
	expect([steps[0], steps.at(-1)]).toEqual([0, 5]);
	const drip = oneDropDesk.vinegardrip.plays[""];
	expect(playedAt(drip.drop!, 1.4).seen).toBe(true);
	expect(playedAt(drip.drop!, 3).seen).toBe(false);
	expect(playedAt(drip["stain-0"]!, 1.4).seen).toBe(false);
	expect(playedAt(drip["stain-0"]!, 6).size[0]).toBe(1);
	const { lid } = oneDropDesk.silverbox.plays[""];
	expect([0, 3].map((at) => playedAt(lid!, at).tip)).toEqual([72, 0]);
	const { ship } = oneDropDesk.seaway.plays[""];
	expect(playedAt(ship!, 0).to[0]).toBe(0);
	expect(playedAt(ship!, 9).to[0]).toBeCloseTo(-0.23);
});

test("the letter goes out and returns, and the nib stays at the end of the ink", () => {
	const modes = oneDrop.inkpost.plays;
	const outward = modes["to-london"].post!;
	const home = modes["to-delft"].post!;
	expect(playedAt(outward, 0).to[0]).toBeGreaterThan(0);
	expect(playedAt(home, 0).to[0]).toBeLessThan(0);
	expect(playedAt(home, 4).to).toEqual(playedAt(outward, 0).to);
	expect(playedAt(outward, 4).to).toEqual(playedAt(home, 0).to);
	const { ink, quill } = modes["quill-pen"];
	for (const t of [0, 0.5, 1, 2.1, 3])
		expect(playedAt(quill!, t).to[0]).toBeCloseTo(
			playedAt(ink!, t).size[0] * 0.264,
			6,
		);
});

test.each(names)(
	"%s is a small file, and has all the parts used in each view",
	async (name) => {
		const file = Bun.file(
			join(import.meta.dir, "../src/props/modelled/assets", name + ".glb"),
		);
		expect(await file.exists()).toBe(true);
		expect(file.size).toBeLessThanOrEqual(20_000);
		const model: Model = oneDrop[name];
		const page = standIn();
		try {
			const pieces = await fetched(name);
			const parts = new Set(pieces.map((p) => p.part));
			for (const [mode, plays] of Object.entries(model.plays ?? { "": {} })) {
				expect(fileOf(name, mode ? { does: mode } : undefined)).toBe(name);
				for (const part of Object.keys(plays))
					expect(parts.has(part)).toBe(true);
			}
			for (const piece of pieces) piece.geometry.dispose();
		} finally {
			page.restore();
		}
	},
);

test("only the broad end leads the moving oval, including after each reversal", () => {
	const { plays } = oneDropViews.pepperview;
	const egg = plays["broad-first"]["egg-0"]!;
	expect(playedAt(plays["pepper-dust"]["egg-0"]!, 1).seen).toBe(false);
	expect(playedAt(plays["slant-first"]["crumb-0-0"]!, 1).seen).toBe(false);
	const timeline = playing(plays["broad-first"], [0, 1, 0]);
	for (const t of [1, 0.4, 2.6, 4.8, 6.5, 9.2, 13.6, 1]) {
		timeline.set(t);
		const forward = new Vector3(1, 0, 0).transformDirection(
			timeline.groups.get("egg-0")!.matrix,
		);
		const dx = playedAt(egg, t + 0.01).to[0] - playedAt(egg, t).to[0];
		expect(dx * forward.x).toBeGreaterThan(0);
	}
	// It stops on its way.
	expect(playedAt(egg, 1.6).to).toEqual(playedAt(egg, 2).to);
});

test("dust goes up and down and gets nowhere", () => {
	const dust = oneDropViews.pepperview.plays["pepper-dust"];
	const crumbs = Object.entries(dust).filter(([it]) => it.startsWith("crumb-"));
	expect(crumbs).toHaveLength(4 * 6);
	for (const [, crumb] of crumbs) {
		const at = Array.from({ length: 120 }, (_, i) => playedAt(crumb, i / 6).to);
		const goes = (axis: 0 | 1) => {
			const all = at.map((to) => to[axis]);
			return Math.max(...all) - Math.min(...all);
		};
		expect(goes(1)).toBeGreaterThan(0.09);
		expect(goes(1)).toBeLessThan(0.25);
		expect(goes(0)).toBeLessThan(0.03);
	}
});

test("vinegar stops all of them one after the other, and they lie where they stopped", async () => {
	const modes = oneDropViews.witnessglass.plays;
	const swimmers = Object.keys(modes["swimming-specks"]).filter((it) =>
		/^(grain|rod|dot)-/.test(it),
	);
	expect(swimmers).toHaveLength(37 + 25 + 32);
	const goes = (own: Played, at: number) => {
		const [a, b] = [playedAt(own, at).to, playedAt(own, at + 0.7).to];
		return Math.hypot(a[0] - b[0], a[1] - b[1]) > 1e-6;
	};
	const going = (mode: keyof typeof modes, at: number) =>
		swimmers.filter((it) => goes(modes[mode][it]!, at)).length;
	expect(going("swimming-specks", 30)).toBeGreaterThan(72);
	expect(going("vinegar-stops", 0.5)).toBeGreaterThan(72);
	const half = going("vinegar-stops", 4);
	expect(half).toBeGreaterThan(0);
	expect(half).toBeLessThan(going("vinegar-stops", 1));
	expect(going("vinegar-stops", 12)).toBe(0);
	expect(going("still-specks", 0)).toBe(0);
	for (const it of swimmers)
		expect(playedAt(modes["still-specks"][it]!, 0).to).toEqual(
			playedAt(modes["vinegar-stops"][it]!, 40).to,
		);
});

test("the pike darts across, now from the one side and now from the other, while the tops turn where they are", () => {
	const motion = oneDropViews.mouthview.plays["darts-first"];
	const dart = motion.dart!;
	const across = (one: number) => {
		const at = DARTS.first + DARTS.every * one;
		return playedAt(dart, at + 1.2).to[0] - playedAt(dart, at + 0.05).to[0];
	};
	expect(across(0)).toBeGreaterThan(2);
	expect(across(1)).toBeLessThan(-2);
	expect(playedAt(dart, DARTS.first + 1.5).seen).toBe(false);
	const top = motion["top-0"]!;
	expect(playedAt(top, 1).turn).toBeGreaterThan(180);
	expect(
		Math.hypot(
			playedAt(top, 9).to[0] - playedAt(top, 0).to[0],
			playedAt(top, 9).to[1] - playedAt(top, 0).to[1],
		),
	).toBeLessThan(0.2);
});

test("the little eels in vinegar wriggle as one piece each, and stay in the glass", () => {
	const eels: Plays = oneDropViews.eelview.plays[""];
	for (let at = 0; at < WRIGGLE - 0.2; at += 0.37)
		for (let eel = 0; eel < 5; eel++) {
			const body = Array.from({ length: 14 }, (_, joint) =>
				playedAt(eels["eel-" + (eel * 14 + joint)]!, at),
			);
			for (const [i, { to, size }] of body.entries()) {
				expect(Math.hypot(to[0], to[1])).toBeLessThan(1.25);
				// (A joint is 0.09 long between its round ends, and 0.084 thick.)
				const next = body[i + 1];
				if (next)
					expect(
						Math.hypot(to[0] - next.to[0], to[1] - next.to[1]),
					).toBeLessThan(0.05 * (size[0] + next.size[0]));
			}
		}
	const goes = [0, 0.5].map((at) => playedAt(eels["eel-7"]!, at).to[1]);
	expect(Math.abs(goes[0]! - goes[1]!)).toBeGreaterThan(0.02);
});

test("looking through the actual aperture reveals gold, blue and gold in turn", async () => {
	const page = standIn();
	const mat = new MeshBasicMaterial({ side: DoubleSide });
	try {
		const pieces = await fetched("threadfinder");
		const glass = oneDrop.threadfinder.plays[""].finder;
		const meshes = pieces.map(({ geometry }) => new Mesh(geometry, mat));
		const seen = [0, 1.3, 3].map((t) => {
			const x = playedAt(glass, t).to[0];
			for (const [i, mesh] of meshes.entries()) {
				if (pieces[i]!.part === "finder") mesh.position.x = x;
				mesh.updateMatrixWorld();
			}
			const ray = new Raycaster(new Vector3(x, 1, 0), new Vector3(0, -1, 0));
			const hit = ray.intersectObjects<Mesh>(meshes)[0]!;
			expect(hit.point.y).toBeLessThan(0.13);
			const colors = hit.object.geometry.getAttribute("color");
			const index = hit.face!.a;
			return colors.getX(index) > colors.getZ(index) ? "gold" : "blue";
		});
		expect(seen).toEqual(["gold", "blue", "gold"]);
		for (const mesh of meshes) mesh.geometry.dispose();
	} finally {
		mat.dispose();
		page.restore();
	}
});
